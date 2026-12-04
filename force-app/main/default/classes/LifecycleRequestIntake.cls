/**
 * Shared lifecycle intake orchestration: load once, validate, prepare, write.
 */
public with sharing class LifecycleRequestIntake {
    public static List<LifecycleRequestService.RequestOutput> execute(
        List<LifecycleRequestService.RequestInput> inputs
    ) {
        List<LifecycleRequestService.RequestOutput> outputs =
            new List<LifecycleRequestService.RequestOutput>();
        if (inputs == null || inputs.isEmpty()) {
            return outputs;
        }
        for (Integer i = 0; i < inputs.size(); i++) {
            outputs.add(new LifecycleRequestService.RequestOutput());
        }

        LifecycleRequestRepository.Data data =
            LifecycleRequestRepository.load(inputs);
        List<LifecycleRequestItem> items = new List<LifecycleRequestItem>();
        List<String> errors = new List<String>();
        for (Integer i = 0; i < inputs.size(); i++) {
            String error = LifecycleRequestValidator.validate(
                inputs[i], data.subscriptions
            );
            if (error != null) {
                errors.add(error);
                continue;
            }
            LifecycleRequestItem item = new LifecycleRequestItem();
            item.index = i;
            item.input = inputs[i];
            item.output = outputs[i];
            item.subscription = inputs[i].subscriptionId == null
                ? null
                : data.subscriptions.get(inputs[i].subscriptionId);
            item.resolvedAccountId = item.subscription != null
                && item.subscription.Account__c != null
                ? item.subscription.Account__c
                : inputs[i].accountId;
            item.account = data.accounts.get(item.resolvedAccountId);
            if (item.account == null) {
                errors.add('Account could not be found.');
                continue;
            }
            if (item.subscription != null && item.subscription.Engagement__c != null) {
                item.engagement =
                    data.engagements.get(item.subscription.Engagement__c);
            }
            items.add(item);
        }
        if (!errors.isEmpty()) {
            String message = String.join(errors, ' ');
            for (LifecycleRequestService.RequestOutput output : outputs) {
                output.failed(message);
            }
            return outputs;
        }

        Savepoint savepoint = Database.setSavepoint();
        try {
            Decimal threshold = LifecycleRequestPolicy.approvalThreshold();
            Date today = Date.today();
            for (LifecycleRequestItem item : items) {
                LifecycleRequestBuilder.prepare(item, threshold, today);
            }
            LifecycleRequestWriter.write(items);
            List<Id> requestIds = new List<Id>();
            for (LifecycleRequestItem item : items) {
                requestIds.add(item.request.Id);
            }
            Map<Id, String> requestNumbers = new Map<Id, String>();
            for (Customer_Request__c request : [
                SELECT Id, Name
                FROM Customer_Request__c
                WHERE Id IN :requestIds
            ]) {
                requestNumbers.put(request.Id, request.Name);
            }
            for (LifecycleRequestItem item : items) {
                item.output.requestId = item.request.Id;
                item.output.requestNumber = requestNumbers.get(item.request.Id);
                item.output.caseId =
                    item.caseRecord == null ? null : item.caseRecord.Id;
                item.output.fee = item.fee;
                item.output.submitted(item.request.Status__c);
            }
        } catch (Exception exceptionRecord) {
            Database.rollback(savepoint);
            System.debug(
                LoggingLevel.ERROR,
                'Lifecycle request creation failed: ' +
                    exceptionRecord.getTypeName() + ' - ' +
                    exceptionRecord.getMessage() + '\n' +
                    exceptionRecord.getStackTraceString()
            );
            String userMessage = 'The request could not be created. Review the entries and retry.';
            if (exceptionRecord instanceof DmlException) {
                DmlException dmle = (DmlException) exceptionRecord;
                if (dmle.getNumDml() > 0) {
                    String msg = dmle.getDmlMessage(0);
                    if (String.isNotBlank(msg)) {
                        userMessage = msg;
                    }
                } else if (String.isNotBlank(dmle.getMessage())) {
                    userMessage = dmle.getMessage();
                }
            } else if (String.isNotBlank(exceptionRecord.getMessage())) {
                // Some validation errors surface as plain Exceptions
                userMessage = exceptionRecord.getMessage();
            }
            for (LifecycleRequestService.RequestOutput output : outputs) {
                output.failed(userMessage);
            }
        }
        return outputs;
    }
}
