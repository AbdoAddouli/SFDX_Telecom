public with sharing class PublicServiceRequestService {
    // LWR Apex calls populate @AuraEnabled properties, not public fields.
    // Keep these as properties so the public Start Service form receives values.
    public class RequestInput {
        @AuraEnabled public String fullName { get; set; }
        @AuraEnabled public String mobile { get; set; }
        @AuraEnabled public String email { get; set; }
        @AuraEnabled public String cityRegion { get; set; }
        @AuraEnabled public String desiredPlan { get; set; }
        @AuraEnabled public String planCode { get; set; }
        @AuraEnabled public Date preferredStartDate { get; set; }
        @AuraEnabled public String notes { get; set; }
    }

    public class PublicPlanView {
        @AuraEnabled public String productCode { get; set; }
        @AuraEnabled public String name { get; set; }
        @AuraEnabled public String family { get; set; }
        @AuraEnabled public String planType { get; set; }
        @AuraEnabled public Decimal monthlyPrice { get; set; }
        @AuraEnabled public String currencyCode { get; set; }
        @AuraEnabled public Boolean priceAvailable { get; set; }

        public PublicPlanView() {
            this.priceAvailable = false;
        }
    }

    /**
     * Public catalogue and indicative list prices for the guest Start Service
     * page. Only the final customer-facing price is returned; rule details,
     * margins and account context stay on the server.
     */
    @AuraEnabled(cacheable=true)
    public static List<PublicPlanView> getPublicPlans() {
        List<CatalogQueryService.ProductView> plans = CatalogQueryService.getPublicPlans();
        List<PublicPlanView> result = new List<PublicPlanView>();
        if (plans.isEmpty()) {
            return result;
        }

        Set<Id> productIds = new Set<Id>();
        for (CatalogQueryService.ProductView plan : plans) {
            productIds.add(plan.productId);
        }

        Map<Id, Decimal> prices = new Map<Id, Decimal>();
        try {
            prices = CatalogQueryService.getPublicPlanPrices(productIds);
        } catch (Exception e) {
            // Public pricing is indicative. If the pricebook is temporarily
            // unavailable, keep the form usable and let the prospect submit
            // the request without a displayed price.
            prices.clear();
        }

        String currencyCode = UserInfo.getDefaultCurrency();
        for (CatalogQueryService.ProductView plan : plans) {
            PublicPlanView view = new PublicPlanView();
            view.productCode = plan.productCode;
            view.name = plan.name;
            view.family = plan.family;
            view.planType = plan.planType;
            view.currencyCode = currencyCode;

            Decimal listPrice = prices.get(plan.productId);
            if (listPrice != null) {
                view.monthlyPrice = listPrice;
                view.priceAvailable = true;
            }
            result.add(view);
        }
        return result;
    }

    @AuraEnabled
    public static Id createNewServiceRequest(RequestInput input) {
        if (input == null) {
            throw new AuraHandledException('Missing request data.');
        }
        if (String.isBlank(input.fullName) || String.isBlank(input.mobile) || String.isBlank(input.email)
                || String.isBlank(input.cityRegion)
                || (String.isBlank(input.desiredPlan) && String.isBlank(input.planCode))) {
            throw new AuraHandledException('Please complete all required fields.');
        }

        Id ownerId = resolveQueueId();

        CatalogQueryService.ProductView plan = null;
        try {
            plan = resolvePublicPlan(input.planCode, input.desiredPlan);
        } catch (Exception e) {
            // Catalogue/pricing availability must never block a prospect from
            // submitting a request. Fall back to the text they selected.
            plan = null;
        }

        String planName = plan == null ? safe(input.desiredPlan) : plan.name;
        if (String.isBlank(planName)) {
            planName = safe(input.planCode);
        }
        String planCode = plan == null ? safe(input.planCode) : plan.productCode;
        String priceLine = buildIndicativePriceLine(plan);

        Lead l = new Lead();
        l.LastName = input.fullName.trim().length() > 80 ? input.fullName.trim().substring(0, 80) : input.fullName.trim();
        l.Company = String.isBlank(input.fullName) ? 'Prospect - New Service Request' : (input.fullName.trim() + ' (Prospect)');
        l.Email = input.email.trim();
        l.Phone = input.mobile.trim();
        l.City = safe(input.cityRegion);
        l.LeadSource = 'Web';
        l.Status = 'Open - Not Contacted';
        l.Description = 'City/Region: ' + safe(input.cityRegion)
            + '\nDesired plan/offer: ' + planName
            + (String.isBlank(planCode) ? '' : '\nPlan code: ' + planCode)
            + priceLine
            + '\nPreferred start date: ' + (input.preferredStartDate == null ? '' : String.valueOf(input.preferredStartDate))
            + '\nNotes: ' + safe(input.notes);
        l.OwnerId = ownerId;

        insert l;
        return l.Id;
    }

    private static Id resolveQueueId() {
        List<Group> queues = [
            SELECT Id
            FROM Group
            WHERE Type = 'Queue' AND DeveloperName = 'New_Service_Requests'
            LIMIT 1
        ];
        if (!queues.isEmpty()) {
            return queues[0].Id;
        }

        // Defensive fallback for test and disaster-recovery orgs where the
        // queue's developer name differs from the production name.
        queues = [
            SELECT Id
            FROM Group
            WHERE Type = 'Queue' AND Name = 'New Service Requests'
            LIMIT 1
        ];
        if (!queues.isEmpty()) {
            return queues[0].Id;
        }

        // A missing queue must not drop a prospect's request. The running user
        // owns the Lead until an admin repairs the queue configuration.
        return UserInfo.getUserId();
    }

    private static CatalogQueryService.ProductView resolvePublicPlan(
        String planCode,
        String desiredPlan
    ) {
        List<CatalogQueryService.ProductView> plans = CatalogQueryService.getPublicPlans();
        for (CatalogQueryService.ProductView plan : plans) {
            if (!String.isBlank(planCode) && planCode.equalsIgnoreCase(plan.productCode)) {
                return plan;
            }
        }
        for (CatalogQueryService.ProductView plan : plans) {
            if (!String.isBlank(desiredPlan)
                    && (desiredPlan.equalsIgnoreCase(plan.name)
                        || desiredPlan.equalsIgnoreCase(plan.productCode))) {
                return plan;
            }
        }
        return null;
    }

    private static String buildIndicativePriceLine(CatalogQueryService.ProductView plan) {
        if (plan == null) {
            return '';
        }
        try {
            Map<Id, Decimal> prices = CatalogQueryService.getPublicPlanPrices(
                new Set<Id>{ plan.productId }
            );
            Decimal listPrice = prices.get(plan.productId);
            if (listPrice == null) {
                return '';
            }
            return '\nIndicative monthly price: '
                + formatPrice(listPrice, UserInfo.getDefaultCurrency())
                + ' (excluding taxes and fees)';
        } catch (Exception e) {
            return '';
        }
    }

    private static String formatPrice(Decimal amount, String currencyCode) {
        if (amount == null) {
            return '';
        }
        String code = String.isBlank(currencyCode) ? UserInfo.getDefaultCurrency() : currencyCode;
        return amount.setScale(2, RoundingMode.HALF_UP).format() + ' ' + code;
    }

    private static String safe(String v) {
        return v == null ? '' : v.trim();
    }
}
