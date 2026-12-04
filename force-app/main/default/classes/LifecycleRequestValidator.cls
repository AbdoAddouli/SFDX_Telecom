/**
 * Pure lifecycle intake rules. No SOQL or DML; safe to call per batch row.
 */
public with sharing class LifecycleRequestValidator {
    public static String validate(
        LifecycleRequestService.RequestInput input,
        Map<Id, Subscription__c> subscriptions
    ) {
        if (input == null) {
            return 'Request details are required.';
        }
        if (!LifecycleRequestPolicy.VALID_TYPES.contains(input.requestType)) {
            return 'A valid Request Type is required.';
        }
        if (input.accountId == null) {
            return 'Account is required.';
        }
        if (input.contactId == null) {
            return 'Contact is required.';
        }
        if (!LifecycleRequestPolicy.VALID_CHANNELS.contains(input.channel)) {
            return 'A valid Channel is required.';
        }
        Boolean actionable = input.requestType != LifecycleRequestPolicy.TYPE_INFO;
        if (
            actionable &&
            input.requestType != LifecycleRequestPolicy.TYPE_NEW_SUBSCRIPTION &&
            input.subscriptionId == null
        ) {
            return 'Subscription is required for ' + input.requestType + '.';
        }
        if (
            input.subscriptionId != null &&
            !subscriptions.containsKey(input.subscriptionId)
        ) {
            return 'Subscription could not be found.';
        }
        if (
            input.requestType == LifecycleRequestPolicy.TYPE_PLAN_CHANGE &&
            String.isBlank(input.requestedProduct)
        ) {
            return 'Select the plan you want to change to.';
        }
        if (input.requestType == CancellationPolicy.REQUEST_TYPE) {
            String reason = normalizeCancellationReason(input.cancellationReason);
            if (reason == null) {
                return 'Select a valid cancellation reason.';
            }
            input.cancellationReason = reason;
            if (
                input.cancellationEffectiveDate != null &&
                input.cancellationEffectiveDate <
                    CancellationPolicy.earliestEffectiveDate(Date.today())
            ) {
                return 'The cancellation date must be at least ' +
                    CancellationPolicy.NOTICE_DAYS + ' days from today.';
            }
        }
        if (input.goodwillWaiver == true && String.isBlank(input.goodwillJustification)) {
            return 'Goodwill justification is required when a waiver is requested.';
        }
        return null;
    }

    private static String normalizeCancellationReason(String reason) {
        if (String.isBlank(reason)) {
            return null;
        }
        String trimmed = reason.trim();
        for (String allowed : CancellationPolicy.VALID_REASONS) {
            if (allowed.equalsIgnoreCase(trimmed)) {
                return allowed;
            }
        }
        return null;
    }
}
