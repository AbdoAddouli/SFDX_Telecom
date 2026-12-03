@IsTest
private class PublicServiceRequestServiceTest {
    @TestSetup
    static void createCatalogue() {
        Product2 plan = new Product2(
            Name = 'Public Test Mobile',
            Family = 'TELCO_MOBILE',
            Plan_Type__c = 'Mobile',
            Data_GB__c = 20,
            Unlimited_Calls__c = true,
            Unlimited_SMS__c = true,
            Recurring__c = true,
            Requires_Commitment__c = false,
            IsActive = true,
            Is_Active__c = true,
            ATS_Product_Code__c = 'PUBLIC_TEST_MOBILE'
        );
        insert plan;

        Pricebook2 pricebook = new Pricebook2(
            Name = 'Public Test Pricebook',
            IsActive = true
        );
        insert pricebook;

        // The org's standard pricebook is inactive but Salesforce still requires
        // a standard price before a custom-price entry can be created.
        insert new PricebookEntry(
            Pricebook2Id = Test.getStandardPricebookId(),
            Product2Id = plan.Id,
            UnitPrice = 12.34,
            IsActive = true,
            UseStandardPrice = false
        );
        insert new PricebookEntry(
            Pricebook2Id = pricebook.Id,
            Product2Id = plan.Id,
            UnitPrice = 12.34,
            IsActive = true,
            UseStandardPrice = false
        );
    }

    @IsTest
    static void getPublicPlansReturnsFinalPrice() {
        Test.startTest();
        List<PublicServiceRequestService.PublicPlanView> plans =
            PublicServiceRequestService.getPublicPlans();
        Test.stopTest();

        System.assertEquals(1, plans.size());
        PublicServiceRequestService.PublicPlanView view = plans[0];
        System.assertEquals('PUBLIC_TEST_MOBILE', view.productCode);
        System.assertEquals('Public Test Mobile', view.name);
        System.assert(view.priceAvailable);
        System.assertEquals(12.34, view.monthlyPrice);
        System.assertEquals(UserInfo.getDefaultCurrency(), view.currencyCode);
    }

    @IsTest
    static void createNewServiceRequestStoresPlanAndPrice() {
        PublicServiceRequestService.RequestInput input =
            new PublicServiceRequestService.RequestInput();
        input.fullName = 'Public Test Prospect';
        input.mobile = '15550101234';
        input.email = 'public.test@example.com';
        input.cityRegion = 'Casablanca';
        input.desiredPlan = 'Public Test Mobile';
        input.planCode = 'PUBLIC_TEST_MOBILE';
        input.notes = 'Automated test request.';

        Test.startTest();
        Id leadId = PublicServiceRequestService.createNewServiceRequest(input);
        Test.stopTest();

        Lead created = [
            SELECT OwnerId, Description, LeadSource, Status, City
            FROM Lead
            WHERE Id = :leadId
        ];
        List<Group> queues = [
            SELECT Id
            FROM Group
            WHERE Type = 'Queue' AND DeveloperName = 'New_Service_Requests'
            LIMIT 1
        ];
        Id expectedOwner = queues.isEmpty() ? UserInfo.getUserId() : queues[0].Id;
        System.assertEquals(expectedOwner, created.OwnerId);
        System.assertEquals('Web', created.LeadSource);
        System.assertEquals('Open - Not Contacted', created.Status);
        System.assertEquals('Casablanca', created.City);
        System.assert(created.Description.contains('Desired plan/offer: Public Test Mobile'));
        System.assert(created.Description.contains('Plan code: PUBLIC_TEST_MOBILE'));
        System.assert(created.Description.contains('Indicative monthly price: 12.34'));
        System.assert(created.Description.contains('excluding taxes and fees'));
    }
}
