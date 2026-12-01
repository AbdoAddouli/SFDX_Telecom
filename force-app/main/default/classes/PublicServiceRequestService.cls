public with sharing class PublicServiceRequestService {
    public class RequestInput {
        @AuraEnabled public String fullName;
        @AuraEnabled public String mobile;
        @AuraEnabled public String email;
        @AuraEnabled public String cityRegion;
        @AuraEnabled public String desiredPlan;
        @AuraEnabled public Date preferredStartDate;
        @AuraEnabled public String notes;
    }

    @AuraEnabled
    public static Id createNewServiceRequest(RequestInput input) {
        if (input == null) {
            throw new AuraHandledException('Missing request data.');
        }
        if (String.isBlank(input.fullName) || String.isBlank(input.mobile) || String.isBlank(input.email)
                || String.isBlank(input.cityRegion) || String.isBlank(input.desiredPlan)) {
            throw new AuraHandledException('Please complete all required fields.');
        }

        Group q = [
            SELECT Id
            FROM Group
            WHERE Type = 'Queue' AND DeveloperName = 'New_Service_Requests'
            LIMIT 1
        ];

        Lead l = new Lead();
        l.LastName = input.fullName.trim().length() > 80 ? input.fullName.trim().substring(0, 80) : input.fullName.trim();
        l.Company = String.isBlank(input.fullName) ? 'Prospect - New Service Request' : (input.fullName.trim() + ' (Prospect)');
        l.Email = input.email.trim();
        l.Phone = input.mobile.trim();
        l.City = safe(input.cityRegion);
        l.LeadSource = 'Web';
        l.Status = 'Open - Not Contacted';
        l.Description = 'City/Region: ' + safe(input.cityRegion)
            + '\nDesired plan/offer: ' + safe(input.desiredPlan)
            + '\nPreferred start date: ' + (input.preferredStartDate == null ? '' : String.valueOf(input.preferredStartDate))
            + '\nNotes: ' + safe(input.notes);
        l.OwnerId = q.Id;

        insert l;
        return l.Id;
    }

    private static String safe(String v) {
        return v == null ? '' : v.trim();
    }
}
