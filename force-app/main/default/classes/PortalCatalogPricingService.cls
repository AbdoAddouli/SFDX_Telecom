/**
 * @description Read-only catalogue and price preview for the customer portal.
 *
 * The portal LWC sends only the shopper's choices (plan, commitment and optional
 * device). The account segment and postal code are derived from the logged-in
 * portal user's Contact, and every monetary value comes from PricingService.
 * No client-supplied price, segment, AccountId or ContactId is trusted.
 */
public with sharing class PortalCatalogPricingService {
    private static final List<String> OFFER_TYPES = new List<String>{
        'Mobile',
        'Fiber',
        'Landline'
    };

    public class PlanView {
        @AuraEnabled public Id productId { get; set; }
        @AuraEnabled public String productCode { get; set; }
        @AuraEnabled public String name { get; set; }
        @AuraEnabled public String family { get; set; }
        @AuraEnabled public String planType { get; set; }
        @AuraEnabled public Decimal dataGb { get; set; }
        @AuraEnabled public Decimal speedMbps { get; set; }
        @AuraEnabled public Boolean requiresCommitment { get; set; }
        @AuraEnabled public Boolean activationBlocked { get; set; }
        @AuraEnabled public String deviceImageUrl { get; set; }
        @AuraEnabled public Decimal previewPrice { get; set; }
    }

    public class DeviceView {
        @AuraEnabled public Id productId { get; set; }
        @AuraEnabled public String productCode { get; set; }
        @AuraEnabled public String name { get; set; }
        @AuraEnabled public String family { get; set; }
        @AuraEnabled public String imageUrl { get; set; }
    }

    public class CommitmentView {
        @AuraEnabled public String code { get; set; }
        @AuraEnabled public String label { get; set; }
        @AuraEnabled public Decimal monthlyTotal { get; set; }
    }

    public class PriceView {
        @AuraEnabled public Id productId { get; set; }
        @AuraEnabled public String productName { get; set; }
        @AuraEnabled public String commitmentCode { get; set; }
        @AuraEnabled public Decimal listPrice { get; set; }
        @AuraEnabled public Decimal adjustmentTotal { get; set; }
        @AuraEnabled public Decimal finalPrice { get; set; }
        @AuraEnabled public Decimal monthlyTotal { get; set; }
        @AuraEnabled public List<String> appliedRules { get; set; }
        @AuraEnabled public List<String> blockingReasons { get; set; }
        @AuraEnabled public List<String> warningReasons { get; set; }
        @AuraEnabled public String breakdownText { get; set; }
    }

    public class CatalogResult {
        @AuraEnabled public List<PlanView> plans { get; set; }
        @AuraEnabled public List<DeviceView> devices { get; set; }
        @AuraEnabled public List<CommitmentView> commitments { get; set; }
        @AuraEnabled public PriceView price { get; set; }
        @AuraEnabled public String segment { get; set; }
        @AuraEnabled public String message { get; set; }
        @AuraEnabled public String currencyCode { get; set; }
    }

    private class CustomerContext {
        private String segment = 'Consumer';
        private String postalCode;
        private String message;
    }

    /**
     * Loads the eligible catalogue and the server-computed price for the
     * current selection. productId and deviceId must exist in the returned
     * catalogue; arbitrary Product2 ids are ignored.
     */
    @AuraEnabled(cacheable=true)
    public static CatalogResult load(
        String commitmentCode,
        Id productId,
        Id deviceId
    ) {
        CatalogResult result = new CatalogResult();
        result.plans = new List<PlanView>();
        result.devices = new List<DeviceView>();
        result.commitments = commitments();
        result.price = null;
        result.currencyCode = UserInfo.getDefaultCurrency();

        CustomerContext context = resolveCustomerContext();
        result.segment = context.segment;
        result.message = context.message;

        List<CatalogQueryService.ProductView> catalogue = new List<CatalogQueryService.ProductView>();
        for (String offerType : OFFER_TYPES) {
            catalogue.addAll(CatalogQueryService.getPlans(offerType, commitmentCode));
        }
        catalogue = CatalogQueryService.filterByEligibility(
            catalogue,
            context.postalCode
        );

        PlanView selectedPlan;
        for (CatalogQueryService.ProductView view : catalogue) {
            PlanView plan = toPlan(view);
            plan.previewPrice = previewPrice(
                plan,
                commitmentCode,
                context.segment
            );
            result.plans.add(plan);
            if (productId != null && productId == view.productId) {
                selectedPlan = plan;
            }
        }

        DeviceView selectedDevice;
        for (CatalogQueryService.ProductView view : CatalogQueryService.getDevices()) {
            DeviceView device = toDevice(view);
            result.devices.add(device);
            if (deviceId != null && deviceId == view.productId) {
                selectedDevice = device;
            }
        }

        if (deviceId != null && selectedDevice == null) {
            appendMessage(result, 'The selected device is no longer available.');
        }

        if (selectedPlan != null) {
            result.price = buildPrice(
                selectedPlan,
                selectedDevice,
                commitmentCode,
                context.segment
            );
            for (CommitmentView option : result.commitments) {
                if (option.code == result.price.commitmentCode) {
                    option.monthlyTotal = result.price.monthlyTotal;
                } else {
                    option.monthlyTotal = commitmentMonthlyTotal(
                        selectedPlan,
                        selectedDevice,
                        option.code,
                        context.segment
                    );
                }
            }
        }
        return result;
    }

    private static Decimal commitmentMonthlyTotal(
        PlanView plan,
        DeviceView device,
        String commitmentCode,
        String segment
    ) {
        if (!isPlanOfferedForCommitment(plan, commitmentCode)) {
            return null;
        }
        return buildPrice(plan, device, commitmentCode, segment).monthlyTotal;
    }

    private static Boolean isPlanOfferedForCommitment(
        PlanView plan,
        String commitmentCode
    ) {
        List<String> offerTypes = String.isBlank(plan.planType)
            ? OFFER_TYPES
            : new List<String>{ plan.planType };
        for (String offerType : offerTypes) {
            for (
                CatalogQueryService.ProductView view :
                CatalogQueryService.getPlans(offerType, commitmentCode)
            ) {
                if (view.productId == plan.productId) {
                    return true;
                }
            }
        }
        return false;
    }

    private static PriceView buildPrice(
        PlanView plan,
        DeviceView device,
        String commitmentCode,
        String segment
    ) {
        String normalizedCommitment = PricingScope.normalizeCommitment(commitmentCode);
        Set<String> planCompanions = device == null
            ? new Set<String>()
            : new Set<String>{ device.family };

        PriceView price;
        try {
            price = toPriceView(PricingService.price(
                plan.productId,
                normalizedCommitment,
                segment,
                Date.today(),
                planCompanions
            ));
        } catch (Exception exceptionRecord) {
            price = emptyPrice(plan, normalizedCommitment);
            price.blockingReasons.add('This plan cannot be priced right now.');
        }

        if (device != null) {
            try {
                PriceView devicePrice = toPriceView(PricingService.price(
                    device.productId,
                    normalizedCommitment,
                    segment,
                    Date.today(),
                    new Set<String>{ plan.family }
                ));
                price.monthlyTotal += devicePrice.finalPrice;
                price.appliedRules.addAll(devicePrice.appliedRules);
                price.warningReasons.addAll(devicePrice.warningReasons);
                price.blockingReasons.addAll(devicePrice.blockingReasons);
                price.breakdownText += ' Device: ' + devicePrice.breakdownText;
            } catch (Exception exceptionRecord) {
                price.warningReasons.add('The device could not be priced with this plan.');
            }
        }
        return price;
    }

    private static PriceView toPriceView(PricingService.PriceBreakdown breakdown) {
        PriceView view = emptyPrice(null, breakdown.commitmentCode);
        view.productId = breakdown.productId;
        view.productName = breakdown.productName;
        view.commitmentCode = breakdown.commitmentCode;
        view.listPrice = breakdown.listPrice;
        view.adjustmentTotal = breakdown.adjustmentTotal;
        view.finalPrice = breakdown.finalPrice;
        view.monthlyTotal = breakdown.finalPrice;

        if (breakdown.appliedRules != null) {
            for (PricingService.AppliedRule rule : breakdown.appliedRules) {
                view.appliedRules.add(rule.label + ': ' + String.valueOf(rule.amount));
            }
        }
        if (breakdown.warningReasons != null) {
            view.warningReasons.addAll(breakdown.warningReasons);
        }
        if (breakdown.blockingReasons != null) {
            view.blockingReasons.addAll(breakdown.blockingReasons);
        }
        view.breakdownText = 'List ' + String.valueOf(breakdown.listPrice) +
            ', adjustments ' + String.valueOf(breakdown.adjustmentTotal) +
            ', monthly ' + String.valueOf(breakdown.finalPrice) +
            '. Rules: ' + String.join(view.appliedRules, ' | ');
        return view;
    }

    private static PriceView emptyPrice(PlanView plan, String commitmentCode) {
        PriceView view = new PriceView();
        view.productId = plan == null ? null : plan.productId;
        view.productName = plan == null ? '' : plan.name;
        view.commitmentCode = commitmentCode;
        view.listPrice = 0;
        view.adjustmentTotal = 0;
        view.finalPrice = 0;
        view.monthlyTotal = 0;
        view.appliedRules = new List<String>();
        view.warningReasons = new List<String>();
        view.blockingReasons = new List<String>();
        view.breakdownText = '';
        return view;
    }

    private static Decimal previewPrice(
        PlanView plan,
        String commitmentCode,
        String segment
    ) {
        try {
            return PricingService.price(
                plan.productId,
                PricingScope.normalizeCommitment(commitmentCode),
                segment,
                Date.today()
            ).finalPrice;
        } catch (Exception exceptionRecord) {
            return null;
        }
    }

    private static PlanView toPlan(CatalogQueryService.ProductView source) {
        PlanView view = new PlanView();
        view.productId = source.productId;
        view.productCode = source.productCode;
        view.name = source.name;
        view.family = source.family;
        view.planType = source.planType;
        view.dataGb = source.dataGb;
        view.speedMbps = source.speedMbps;
        view.requiresCommitment = source.requiresCommitment;
        view.activationBlocked = source.activationBlocked;
        view.deviceImageUrl = source.deviceImageUrl;
        return view;
    }

    private static DeviceView toDevice(CatalogQueryService.ProductView source) {
        DeviceView view = new DeviceView();
        view.productId = source.productId;
        view.productCode = source.productCode;
        view.name = source.name;
        view.family = source.family;
        view.imageUrl = source.deviceImageUrl;
        return view;
    }

    private static List<CommitmentView> commitments() {
        List<CommitmentView> result = new List<CommitmentView>();
        result.add(commitment('NOCOMMIT', 'No commitment'));
        result.add(commitment('COMMIT12', '12-month commitment'));
        result.add(commitment('COMMIT24', '24-month commitment'));
        return result;
    }

    private static CommitmentView commitment(String code, String label) {
        CommitmentView view = new CommitmentView();
        view.code = code;
        view.label = label;
        return view;
    }

    private static CustomerContext resolveCustomerContext() {
        CustomerContext context = new CustomerContext();
        List<User> users = [
            SELECT ContactId
            FROM User
            WHERE Id = :UserInfo.getUserId()
            LIMIT 1
        ];
        Id contactId = users.isEmpty() ? null : users[0].ContactId;
        if (contactId == null) {
            context.message = 'Standard consumer pricing is shown until your account segment is linked.';
            return context;
        }

        // System-mode read because MailingPostalCode is a compound address
        // component and is not exposed to portal users as a field permission.
        // The value never leaves the server; only the eligibility result does.
        List<Contact> contacts = [
            SELECT MailingPostalCode, Account.Segment__c
            FROM Contact
            WHERE Id = :contactId
            LIMIT 1
        ];
        if (contacts.isEmpty()) {
            context.message = 'Standard consumer pricing is shown because your customer record could not be read.';
            return context;
        }
        context.postalCode = contacts[0].MailingPostalCode;
        if (contacts[0].Account != null
            && String.isNotBlank(contacts[0].Account.Segment__c)) {
            context.segment = contacts[0].Account.Segment__c;
        }
        return context;
    }

    private static void appendMessage(CatalogResult result, String messageText) {
        result.message = String.isBlank(result.message)
            ? messageText
            : result.message + ' ' + messageText;
    }
}
