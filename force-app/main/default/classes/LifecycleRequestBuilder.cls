/**
 * Builds the Customer_Request__c/Case pair from a validated item. Fee
 * calculation is delegated to EngagementPenaltyService; no DML happens here.
 */
public with sharing class LifecycleRequestBuilder {
    public static void prepare(
        LifecycleRequestItem item,
        Decimal threshold,
        Date today
    ) {
        LifecycleRequestService.RequestInput input = item.input;
        Decimal fee = 0;
        String breakdown = 'No early-termination fee applies to this request type.';
        if (item.engagement != null && isPenaltyApplicable(input.requestType)) {
            EngagementPenaltyService.Result result =
                EngagementPenaltyService.calculate(
                    item.engagement,
                    item.account.Segment__c,
                    item.subscription.Service_Line_Type__c,
                    today
                );
            fee = result.fee;
            breakdown = result.breakdown;
        }
        item.fee = fee;
        if (input.goodwillWaiver == true) {
            breakdown += ' Goodwill waiver requested: ' +
                input.goodwillJustification;
        }

        Decimal quotedMonthlyAmount;
        String commitmentCode;
        String priceBreakdown;
        if ((input.requestType == LifecycleRequestPolicy.TYPE_NEW_SUBSCRIPTION
                || input.requestType == LifecycleRequestPolicy.TYPE_PLAN_CHANGE)
            && String.isNotBlank(input.requestedProduct)) {
            commitmentCode = PricingScope.normalizeCommitment(
                input.commitmentOption
            );
            QuoteResult quote = resolveServerQuote(
                input.requestedProduct,
                input.deviceProduct,
                commitmentCode,
                item.account == null ? null : item.account.Segment__c,
                today
            );
            if (quote != null) {
                quotedMonthlyAmount = quote.monthlyAmount;
                priceBreakdown = quote.breakdown;
            } else {
                priceBreakdown = 'Price preview unavailable; operations will confirm the quote.';
            }
        }

        String status = resolveStatus(input, fee, threshold);
        // Guardrail: org validation rule blocks Approved/Awaiting when Cancellation date is < 30 days.
        if (input.requestType == 'Cancellation'
            && input.cancellationEffectiveDate != null
            && input.cancellationEffectiveDate < CancellationPolicy.earliestEffectiveDate(today)
            && status != LifecycleRequestPolicy.STATUS_AWAITING) {
            status = LifecycleRequestPolicy.STATUS_AWAITING;
        }
        Id approvedBy;
        Datetime approvedOn;
        if (status == LifecycleRequestPolicy.STATUS_APPROVED) {
            approvedBy = UserInfo.getUserId();
            approvedOn = Datetime.now();
        }

        item.request = new Customer_Request__c(
            Account__c = item.resolvedAccountId,
            Contact__c = input.contactId,
            Subscription__c = input.subscriptionId,
            Impacted_Engagement__c = item.engagement == null ? null : item.engagement.Id,
            Request_Type__c = input.requestType,
            Channel__c = input.channel,
            // Flow String variables arrive as '' when no plan is selected.
            // Never assign a raw String to a Lookup (Id) field.
            Requested_Product__c = parseProductId(input.requestedProduct),
            Commitment_Option_Code__c = commitmentCode,
            Quoted_Monthly_Amount__c = quotedMonthlyAmount,
            Price_Breakdown__c = priceBreakdown == null
                ? null
                : priceBreakdown.left(1000),
            Cancellation_Reason__c = input.requestType == 'Cancellation'
                ? input.cancellationReason
                : null,
            Cancellation_Effective_Date__c = input.requestType == 'Cancellation'
                ? input.cancellationEffectiveDate
                : null,
            Customer_Comment__c = input.customerComment,
            Calculated_Fee__c = fee,
            Fee_Breakdown__c = breakdown.left(1000),
            Priority__c = normalizePriority(input.priority),
            Related_Quote__c = input.relatedQuoteId,
            Related_Order__c = input.relatedOrderId,
            Submitted_By__c = UserInfo.getUserId(),
            Status__c = status,
            Approved_By__c = approvedBy,
            Approved_On__c = approvedOn
        );

        if (input.requestType != LifecycleRequestPolicy.TYPE_INFO) {
            item.caseRecord = new Case(
                ContactId = input.contactId,
                Subject = input.requestType + ' request',
                Description = buildDescription(input),
                Origin = originFor(input.channel),
                Priority = casePriority(input.priority),
                Status = 'New'
            );
        }
    }

    private static Boolean isPenaltyApplicable(String requestType) {
        return LifecycleRequestPolicy.PENALTY_TYPES.contains(requestType);
    }

    private class QuoteResult {
        private Decimal monthlyAmount;
        private String breakdown;
    }

    /**
     * Reprocesses the selected plan and optional device through PricingService
     * at write time. The portal will never be trusted to submit a price; this
     * keeps the stored quote identical to the live portal preview.
     */
    private static QuoteResult resolveServerQuote(
        String requestedProduct,
        String deviceProduct,
        String commitmentCode,
        String segment,
        Date today
    ) {
        Id planId = parseProductId(requestedProduct);
        if (planId == null) {
            return null;
        }
        Product2 plan = PricingBatchRepository.loadProduct(planId);
        if (plan == null || plan.Family == 'TELCO_DEVICE') {
            return null;
        }

        Id deviceId = parseProductId(deviceProduct);
        Product2 device = deviceId == null
            ? null
            : PricingBatchRepository.loadProduct(deviceId);
        if (device != null && device.Family != 'TELCO_DEVICE') {
            device = null;
        }

        Set<String> planCompanions = new Set<String>();
        if (device != null && String.isNotBlank(device.Family)) {
            planCompanions.add(device.Family);
        }

        Decimal total = 0;
        List<String> parts = new List<String>();
        try {
            PricingService.PriceBreakdown planPrice = PricingService.price(
                planId,
                commitmentCode,
                segment,
                today,
                planCompanions
            );
            total += planPrice.finalPrice;
            parts.add('Plan ' + plan.Name + ': ' + planPrice.finalPrice);
        } catch (Exception exceptionRecord) {
            return null;
        }

        if (device != null) {
            try {
                Set<String> deviceCompanions = new Set<String>();
                if (String.isNotBlank(plan.Family)) {
                    deviceCompanions.add(plan.Family);
                }
                PricingService.PriceBreakdown devicePrice = PricingService.price(
                    deviceId,
                    commitmentCode,
                    segment,
                    today,
                    deviceCompanions
                );
                total += devicePrice.finalPrice;
                parts.add(
                    'Device ' + device.Name + ' (' + device.Id + '): ' +
                    devicePrice.finalPrice
                );
            } catch (Exception exceptionRecord) {
                parts.add('Device ' + device.Name + ' could not be priced.');
            }
        }

        QuoteResult result = new QuoteResult();
        result.monthlyAmount = total;
        result.breakdown = 'Server-computed monthly price: ' +
            String.valueOf(total) + '. Commitment: ' + commitmentCode + '. ' +
            String.join(parts, ' | ');
        return result;
    }

    private static Id parseProductId(String product) {
        if (String.isBlank(product)) {
            return null;
        }
        try {
            return (Id) product.trim();
        } catch (Exception exceptionRecord) {
            return null;
        }
    }

    private static String resolveStatus(
        LifecycleRequestService.RequestInput input,
        Decimal fee,
        Decimal threshold
    ) {
        if (input.requestType == LifecycleRequestPolicy.TYPE_INFO) {
            return LifecycleRequestPolicy.STATUS_COMPLETED;
        }
        if (input.goodwillWaiver == true || fee > threshold) {
            return LifecycleRequestPolicy.STATUS_AWAITING;
        }
        return LifecycleRequestPolicy.STATUS_APPROVED;
    }

    private static String buildDescription(
        LifecycleRequestService.RequestInput input
    ) {
        List<String> parts = new List<String>();
        if (input.requestType == 'Cancellation') {
            if (String.isNotBlank(input.cancellationReason)) {
                parts.add('Reason: ' + input.cancellationReason);
            }
            if (input.cancellationEffectiveDate != null) {
                parts.add('Effective: ' + input.cancellationEffectiveDate.format());
            }
        }
        if (String.isNotBlank(input.customerComment)) {
            parts.add(input.customerComment);
        }
        return String.join(parts, ' | ').left(4000);
    }

    private static String originFor(String channel) {
        return channel == 'Advisor' ? 'Phone' : 'Web';
    }

    private static String normalizePriority(String priority) {
        return LifecycleRequestPolicy.VALID_PRIORITIES.contains(priority)
            ? priority
            : 'Normal';
    }

    private static String casePriority(String priority) {
        if (priority == 'High' || priority == 'Critical') {
            return 'High';
        }
        return priority == 'Low' ? 'Low' : 'Medium';
    }
}
