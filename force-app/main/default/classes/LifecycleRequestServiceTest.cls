@IsTest
private class LifecycleRequestServiceTest {
    private class Fixture {
        Account account;
        Contact contact;
        Subscription__c subscription;
        Engagement__c engagement;
    }

    @IsTest
    static void actionableRequestCreatesLinkedCaseAndRoutesFeeAboveThreshold() {
        Fixture fixture = createFixture(-18, 6);

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(
            input('Cancellation', fixture, 'Advisor', false, null)
        );
        Test.stopTest();

        System.assertEquals(true, output.success);
        System.assertNotEquals(null, output.caseId);
        System.assertEquals('Awaiting_Approval', output.status);
        System.assertEquals(35.99, output.fee);
        System.assertNotEquals(null, output.requestNumber);

        Customer_Request__c request = [
            SELECT Id, Name, Case__c, Impacted_Engagement__c, Calculated_Fee__c, Status__c
            FROM Customer_Request__c
            WHERE Id = :output.requestId
        ];
        System.assertEquals(request.Name, output.requestNumber);
        System.assertEquals(output.caseId, request.Case__c);
        System.assertEquals(fixture.engagement.Id, request.Impacted_Engagement__c);
        System.assertEquals(35.99, request.Calculated_Fee__c);

        Case linkedCase = [SELECT Id, Request_Link__c FROM Case WHERE Id = :output.caseId];
        System.assertEquals(request.Id, linkedCase.Request_Link__c);
    }

    @IsTest
    static void zeroFeeRequestIsApproved() {
        Fixture fixture = createFixture(-18, 6);

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(
            input('Suspension', fixture, 'Advisor', false, null)
        );
        Test.stopTest();

        System.assertEquals(true, output.success);
        System.assertEquals('Approved', output.status);
        System.assertEquals(0, output.fee);

        Customer_Request__c request = [
            SELECT Approved_By__c, Approved_On__c
            FROM Customer_Request__c
            WHERE Id = :output.requestId
        ];
        System.assertNotEquals(null, request.Approved_By__c);
        System.assertNotEquals(null, request.Approved_On__c);
    }

    @IsTest
    static void planChangeRequiresSelectedPlan() {
        Fixture fixture = createFixture(0, 24);
        LifecycleRequestService.RequestInput input =
            input('PlanChange', fixture, 'Portal', false, null);
        input.requestedProduct = '';
        input.deviceProduct = '';
        input.commitmentOption = '';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(false, output.success);
        System.assert(
            output.message.toLowerCase().contains('plan'),
            output.message
        );
        System.assertEquals(0, [SELECT COUNT() FROM Customer_Request__c]);
    }

    @IsTest
    static void planChangeStoresSelectedPlanAndServerQuote() {
        Fixture fixture = createFixture(0, 24);

        Pricebook2 pricebook = new Pricebook2(
            Name = 'Lifecycle Plan Change Test Pricebook',
            IsActive = true
        );
        insert pricebook;
        Product2 plan = new Product2(
            Name = 'Lifecycle Plan Change Plan',
            Family = 'TELCO_MOBILE',
            Plan_Type__c = 'Mobile',
            Data_GB__c = 20,
            Recurring__c = true,
            Requires_Commitment__c = false,
            IsActive = true,
            Is_Active__c = true,
            ATS_Product_Code__c = 'LIFECYCLE_PLAN_CHANGE_TEST'
        );
        insert plan;
        Id standardPricebookId = Test.getStandardPricebookId();
        insert new List<PricebookEntry>{
            new PricebookEntry(
                Pricebook2Id = standardPricebookId,
                Product2Id = plan.Id,
                UnitPrice = 24.99,
                IsActive = true,
                UseStandardPrice = false
            ),
            new PricebookEntry(
                Pricebook2Id = pricebook.Id,
                Product2Id = plan.Id,
                UnitPrice = 24.99,
                IsActive = true,
                UseStandardPrice = false
            )
        };

        LifecycleRequestService.RequestInput input =
            input('PlanChange', fixture, 'Portal', false, null);
        input.requestedProduct = plan.Id;
        input.commitmentOption = 'COMMIT12';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(true, output.success, output.message);
        Customer_Request__c request = [
            SELECT Requested_Product__c, Commitment_Option_Code__c,
                Quoted_Monthly_Amount__c, Price_Breakdown__c
            FROM Customer_Request__c
            WHERE Id = :output.requestId
        ];
        Decimal expected = PricingService.price(
            plan.Id,
            'COMMIT12',
            fixture.account.Segment__c,
            Date.today(),
            new Set<String>()
        ).finalPrice;
        System.assertEquals(plan.Id, request.Requested_Product__c);
        System.assertEquals('COMMIT12', request.Commitment_Option_Code__c);
        System.assertEquals(expected, request.Quoted_Monthly_Amount__c);
        System.assert(
            request.Price_Breakdown__c.contains('Server-computed'),
            'Stored breakdown should be server-generated.'
        );
    }

    @IsTest
    static void infoRequestCreatesNoCase() {
        Fixture fixture = createFixture(0, 24);
        LifecycleRequestService.RequestInput input = new LifecycleRequestService.RequestInput();
        input.requestType = 'Info';
        input.accountId = fixture.account.Id;
        input.contactId = fixture.contact.Id;
        input.channel = 'Advisor';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(true, output.success);
        System.assertEquals(null, output.caseId);
        System.assertEquals('Completed', output.status);

        Customer_Request__c request = [
            SELECT Case__c
            FROM Customer_Request__c
            WHERE Id = :output.requestId
        ];
        System.assertEquals(null, request.Case__c);
    }

    @IsTest
    static void goodwillWaiverRequiresJustification() {
        Fixture fixture = createFixture(-18, 6);

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(
            input('Cancellation', fixture, 'Advisor', true, null)
        );
        Test.stopTest();

        System.assertEquals(false, output.success);
        System.assert(output.message.contains('Goodwill justification'));
        System.assertEquals(0, [SELECT COUNT() FROM Customer_Request__c]);
    }

    @IsTest
    static void cancellationRequiresAValidPicklistReason() {
        Fixture fixture = createFixture(-18, 6);
        LifecycleRequestService.RequestInput input =
            input('Cancellation', fixture, 'Portal', false, null);
        input.cancellationReason = 'Moving soon';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(false, output.success);
        System.assert(output.message.contains('valid cancellation reason'));
        System.assertEquals(0, [SELECT COUNT() FROM Customer_Request__c]);
    }

    @IsTest
    static void cancellationReasonAcceptsCaseAndWhitespaceVariants() {
        Fixture fixture = createFixture(-18, 6);
        LifecycleRequestService.RequestInput input =
            input('Cancellation', fixture, 'Portal', false, null);
        input.cancellationReason = ' service_quality ';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(true, output.success, output.message);
        Customer_Request__c request = [
            SELECT Cancellation_Reason__c
            FROM Customer_Request__c
            WHERE Id = :output.requestId
        ];
        System.assertEquals('Service_Quality', request.Cancellation_Reason__c);
    }

    @IsTest
    static void cancellationRejectsDatesInsideTheNoticePeriod() {
        Fixture fixture = createFixture(-18, 6);
        LifecycleRequestService.RequestInput input =
            input('Cancellation', fixture, 'Portal', false, null);
        input.cancellationEffectiveDate = Date.today().addDays(29);

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(false, output.success);
        System.assert(output.message.contains('at least 30 days'));
        System.assertEquals(0, [SELECT COUNT() FROM Customer_Request__c]);
    }

    @IsTest
    static void goodwillWaiverWithJustificationRequiresApprovalAndStampsEngagement() {
        Fixture fixture = createFixture(-18, 6);

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(
            input('Cancellation', fixture, 'Advisor', true, 'Loyalty recovery')
        );
        Test.stopTest();

        System.assertEquals(true, output.success);
        System.assertEquals('Awaiting_Approval', output.status);

        Engagement__c engagement = [
            SELECT Goodwill_Waiver__c, Goodwill_Justification__c
            FROM Engagement__c
            WHERE Id = :fixture.engagement.Id
        ];
        System.assertEquals(true, engagement.Goodwill_Waiver__c);
        System.assertEquals('Loyalty recovery', engagement.Goodwill_Justification__c);
    }

    @IsTest
    static void newSubscriptionStoresServerRecomputedQuote() {
        Fixture fixture = createFixture(0, 24);

        Pricebook2 pricebook = new Pricebook2(
            Name = 'Lifecycle Intake Test Pricebook',
            IsActive = true
        );
        insert pricebook;
        Product2 plan = new Product2(
            Name = 'Lifecycle Intake Plan',
            Family = 'TELCO_MOBILE',
            Plan_Type__c = 'Mobile',
            Data_GB__c = 10,
            Recurring__c = true,
            Requires_Commitment__c = false,
            IsActive = true,
            Is_Active__c = true,
            ATS_Product_Code__c = 'LIFECYCLE_INTAKE_PLAN'
        );
        Product2 device = new Product2(
            Name = 'Lifecycle Intake Device',
            Family = 'TELCO_DEVICE',
            Recurring__c = false,
            IsActive = true,
            Is_Active__c = true,
            ATS_Product_Code__c = 'LIFECYCLE_INTAKE_DEVICE'
        );
        insert new List<Product2>{ plan, device };
        Id standardPricebookId = Test.getStandardPricebookId();
        insert new List<PricebookEntry>{
            new PricebookEntry(
                Pricebook2Id = standardPricebookId,
                Product2Id = plan.Id,
                UnitPrice = 149.99,
                IsActive = true,
                UseStandardPrice = false
            ),
            new PricebookEntry(
                Pricebook2Id = pricebook.Id,
                Product2Id = plan.Id,
                UnitPrice = 149.99,
                IsActive = true,
                UseStandardPrice = false
            ),
            new PricebookEntry(
                Pricebook2Id = standardPricebookId,
                Product2Id = device.Id,
                UnitPrice = 49.99,
                IsActive = true,
                UseStandardPrice = false
            ),
            new PricebookEntry(
                Pricebook2Id = pricebook.Id,
                Product2Id = device.Id,
                UnitPrice = 49.99,
                IsActive = true,
                UseStandardPrice = false
            )
        };

        LifecycleRequestService.RequestInput input = new LifecycleRequestService.RequestInput();
        input.requestType = 'NewSubscription';
        input.accountId = fixture.account.Id;
        input.contactId = fixture.contact.Id;
        input.channel = 'Portal';
        input.requestedProduct = plan.Id;
        input.deviceProduct = device.Id;
        input.commitmentOption = 'COMMIT12';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(true, output.success, output.message);
        Customer_Request__c request = [
            SELECT Requested_Product__c, Commitment_Option_Code__c,
                Quoted_Monthly_Amount__c, Price_Breakdown__c
            FROM Customer_Request__c
            WHERE Id = :output.requestId
        ];
        Decimal expectedPlan = PricingService.price(
            plan.Id,
            'COMMIT12',
            fixture.account.Segment__c,
            Date.today(),
            new Set<String>{ device.Family }
        ).finalPrice;
        Decimal expectedDevice = PricingService.price(
            device.Id,
            'COMMIT12',
            fixture.account.Segment__c,
            Date.today(),
            new Set<String>{ plan.Family }
        ).finalPrice;
        Decimal expected = expectedPlan + expectedDevice;
        System.assertEquals(plan.Id, request.Requested_Product__c);
        System.assertEquals('COMMIT12', request.Commitment_Option_Code__c);
        System.assertEquals(expected, request.Quoted_Monthly_Amount__c);
        System.assert(
            request.Price_Breakdown__c.contains('Server-computed'),
            'Stored breakdown should be server-generated.'
        );
        System.assert(
            request.Price_Breakdown__c.contains('Device'),
            'Stored breakdown should include the selected device.'
        );
    }

    @IsTest
    static void actionableRequestWithoutSubscriptionIsRejected() {
        Fixture fixture = createFixture(0, 24);
        LifecycleRequestService.RequestInput input = new LifecycleRequestService.RequestInput();
        input.requestType = 'Cancellation';
        input.accountId = fixture.account.Id;
        input.contactId = fixture.contact.Id;
        input.channel = 'Advisor';
        input.cancellationReason = 'Price';

        Test.startTest();
        LifecycleRequestService.RequestOutput output = create(input);
        Test.stopTest();

        System.assertEquals(false, output.success);
        System.assert(output.message.contains('Subscription is required'));
    }

    private static LifecycleRequestService.RequestOutput create(
        LifecycleRequestService.RequestInput input
    ) {
        List<LifecycleRequestService.RequestOutput> outputs =
            LifecycleRequestService.createRequests(
                new List<LifecycleRequestService.RequestInput>{ input }
            );
        System.assertEquals(1, outputs.size());
        return outputs[0];
    }

    private static LifecycleRequestService.RequestInput input(
        String requestType,
        Fixture fixture,
        String channel,
        Boolean waiver,
        String justification
    ) {
        LifecycleRequestService.RequestInput input =
            new LifecycleRequestService.RequestInput();
        input.requestType = requestType;
        input.accountId = fixture.account.Id;
        input.contactId = fixture.contact.Id;
        input.subscriptionId = fixture.subscription.Id;
        input.channel = channel;
        input.cancellationReason = requestType == 'Cancellation' ? 'Price' : null;
        input.goodwillWaiver = waiver;
        input.goodwillJustification = justification;
        return input;
    }

    private static Fixture createFixture(
        Integer startMonthsAgo,
        Integer endMonthsAhead
    ) {
        Fixture fixture = new Fixture();
        fixture.account = new Account(Name = 'Lifecycle Intake Test', Segment__c = 'Consumer');
        insert fixture.account;

        fixture.contact = new Contact(LastName = 'Requester', AccountId = fixture.account.Id);
        insert fixture.contact;

        Asset assetRecord = new Asset(
            Name = 'Lifecycle Intake Asset',
            AccountId = fixture.account.Id,
            Service_Line_Type__c = 'Mobile'
        );
        insert assetRecord;

        fixture.subscription = new Subscription__c(
            Account__c = fixture.account.Id,
            Asset__c = assetRecord.Id,
            Service_Line_Type__c = 'Mobile',
            Status__c = 'PendingActivation',
            Monthly_Amount__c = 39.99
        );
        insert fixture.subscription;

        fixture.engagement = new Engagement__c(
            Account__c = fixture.account.Id,
            Subscription__c = fixture.subscription.Id,
            Start_Date__c = Date.today().addMonths(startMonthsAgo),
            End_Date__c = Date.today().addMonths(endMonthsAhead),
            Duration_Months__c = 24,
            Monthly_Amount__c = 39.99,
            Status__c = 'Active'
        );
        insert fixture.engagement;

        fixture.subscription.Engagement__c = fixture.engagement.Id;
        fixture.subscription.Status__c = 'Active';
        update fixture.subscription;
        return fixture;
    }
}
