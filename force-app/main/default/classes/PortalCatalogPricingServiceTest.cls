@IsTest
private class PortalCatalogPricingServiceTest {
    private static final String MOBILE_CODE = 'PORTAL_MOBILE_20';
    private static final String DEVICE_CODE = 'PORTAL_DEVICE';
    private static final String COMMIT_CODE = 'PORTAL_COMMIT_MOBILE';

    @TestSetup
    static void createTestData() {
        Account account = new Account(
            Name = 'Portal Pricing Access Test',
            Segment__c = 'Consumer'
        );
        insert account;
        insert new Contact(
            LastName = 'Portal Pricing Access',
            AccountId = account.Id
        );

        Pricebook2 pricebook = new Pricebook2(
            Name = 'Portal Pricing Test Pricebook',
            IsActive = true
        );
        insert pricebook;

        List<Product2> products = new List<Product2>{
            new Product2(
                Name = 'Portal Mobile 20',
                Family = 'TELCO_MOBILE',
                Plan_Type__c = 'Mobile',
                Data_GB__c = 20,
                Unlimited_Calls__c = true,
                Unlimited_SMS__c = true,
                Recurring__c = true,
                Requires_Commitment__c = false,
                IsActive = true,
                Is_Active__c = true,
                ATS_Product_Code__c = MOBILE_CODE,
                Specs__c = 'Portal mobile specs'
            ),
            new Product2(
                Name = 'Portal Device',
                Family = 'TELCO_DEVICE',
                Recurring__c = false,
                Requires_Commitment__c = true,
                IsActive = true,
                Is_Active__c = true,
                ATS_Product_Code__c = DEVICE_CODE,
                Device_Image_URL__c = 'https://example.com/portal-device.png',
                Specs__c = 'Portal device specs'
            ),
            new Product2(
                Name = 'Portal Commitment Mobile',
                Family = 'TELCO_MOBILE',
                Plan_Type__c = 'Mobile',
                Data_GB__c = 5,
                Recurring__c = true,
                Requires_Commitment__c = true,
                IsActive = true,
                Is_Active__c = true,
                ATS_Product_Code__c = COMMIT_CODE
            )
        };
        insert products;

        Map<String, Product2> byCode = new Map<String, Product2>();
        for (Product2 product : products) {
            byCode.put(product.ATS_Product_Code__c, product);
        }

        Id standardPricebookId = Test.getStandardPricebookId();
        insert new List<PricebookEntry>{
            entry(standardPricebookId, byCode.get(MOBILE_CODE).Id, 100),
            entry(standardPricebookId, byCode.get(DEVICE_CODE).Id, 1000),
            entry(standardPricebookId, byCode.get(COMMIT_CODE).Id, 120)
        };
        insert new List<PricebookEntry>{
            entry(pricebook.Id, byCode.get(MOBILE_CODE).Id, 100),
            entry(pricebook.Id, byCode.get(DEVICE_CODE).Id, 1000),
            entry(pricebook.Id, byCode.get(COMMIT_CODE).Id, 120)
        };
    }

    @IsTest
    static void loadReturnsCatalogueAndServerComputedPrice() {
        Product2 mobile = productByCode(MOBILE_CODE);

        Test.startTest();
        PortalCatalogPricingService.CatalogResult result =
            PortalCatalogPricingService.load('NOCOMMIT', mobile.Id, null);
        Test.stopTest();

        System.assert(!result.plans.isEmpty(), 'Portal plans should be returned.');
        System.assert(!result.devices.isEmpty(), 'Portal devices should be returned.');
        System.assertEquals(3, result.commitments.size(), 'Three commitments should be offered.');
        System.assertEquals(
            100.00,
            commitmentByCode(result.commitments, 'NOCOMMIT').monthlyTotal,
            'The portal should quote the selected plan for each commitment option.'
        );
        System.assertEquals(UserInfo.getDefaultCurrency(), result.currencyCode, 'Currency should come from the org.');
        System.assertNotEquals(null, result.price, 'Selected plan should be priced.');
        System.assertEquals(mobile.Id, result.price.productId);
        System.assertEquals(100.00, result.price.monthlyTotal);
    }

    @IsTest
    static void loadRejectsProductsOutsideThePortalCatalogue() {
        Product2 hidden = new Product2(
            Name = 'Hidden Product',
            Family = 'TELCO_MOBILE',
            Plan_Type__c = 'Mobile',
            Data_GB__c = 2,
            IsActive = true,
            Is_Active__c = false,
            ATS_Product_Code__c = 'PORTAL_HIDDEN'
        );
        insert hidden;

        Test.startTest();
        PortalCatalogPricingService.CatalogResult result =
            PortalCatalogPricingService.load('NOCOMMIT', hidden.Id, null);
        Test.stopTest();

        System.assertEquals(null, result.price, 'Arbitrary product ids must not be priced.');
    }

    @IsTest
    static void commitmentAndDeviceChoicesChangeTheServerPrice() {
        Product2 commitmentPlan = productByCode(COMMIT_CODE);
        Product2 device = productByCode(DEVICE_CODE);

        Test.startTest();
        PortalCatalogPricingService.CatalogResult noCommitment =
            PortalCatalogPricingService.load('NOCOMMIT', commitmentPlan.Id, null);
        PortalCatalogPricingService.CatalogResult withCommitment =
            PortalCatalogPricingService.load('COMMIT12', commitmentPlan.Id, device.Id);
        Test.stopTest();

        System.assertEquals(null, noCommitment.price, 'Commitment-only plans are hidden without a commitment.');
        System.assertNotEquals(null, withCommitment.price, 'Commitment plan should be priced.');
        System.assert(withCommitment.price.monthlyTotal > 0, 'Server price should include the device.');
        System.assertEquals(
            'COMMIT12',
            withCommitment.price.commitmentCode,
            'Normalized commitment should be echoed by the server.'
        );
        System.assert(
            commitmentByCode(withCommitment.commitments, 'COMMIT12').monthlyTotal > 0,
            'The selected commitment should show its monthly total.'
        );
        System.assertEquals(
            null,
            commitmentByCode(withCommitment.commitments, 'NOCOMMIT').monthlyTotal,
            'A commitment-only plan must not show a no-commitment price.'
        );
    }

    @IsTest
    static void portalPermissionSetCanLoadTheServerPricedCatalogue() {
        Profile portalProfile = [
            SELECT Id
            FROM Profile
            WHERE Name = 'ATS portal user'
            LIMIT 1
        ];
        Account account = [
            SELECT Id
            FROM Account
            WHERE Name = 'Portal Pricing Access Test'
            LIMIT 1
        ];
        Contact contact = [
            SELECT Id
            FROM Contact
            WHERE AccountId = :account.Id
            LIMIT 1
        ];

        String uniqueName = 'portal.pricing.' + System.currentTimeMillis() + '@example.com';
        User portalUser = new User(
            Username = uniqueName,
            Email = uniqueName,
            FirstName = 'Portal',
            LastName = 'Pricing Access',
            Alias = 'pptest',
            CommunityNickname = 'pp' + System.currentTimeMillis(),
            ContactId = contact.Id,
            ProfileId = portalProfile.Id,
            TimeZoneSidKey = 'Europe/Paris',
            LocaleSidKey = 'fr_FR',
            EmailEncodingKey = 'UTF-8',
            LanguageLocaleKey = 'en_US',
            IsActive = true
        );
        insert portalUser;

        PermissionSet portalPermissionSet = [
            SELECT Id
            FROM PermissionSet
            WHERE Name = 'ats_PortalUser'
            LIMIT 1
        ];
        insert new PermissionSetAssignment(
            AssigneeId = portalUser.Id,
            PermissionSetId = portalPermissionSet.Id
        );

        Product2 mobile = productByCode(MOBILE_CODE);
        Product2 device = productByCode(DEVICE_CODE);

        Test.startTest();
        System.runAs(portalUser) {
            PortalCatalogPricingService.CatalogResult result =
                PortalCatalogPricingService.load('COMMIT12', mobile.Id, device.Id);
            System.assert(
                !result.plans.isEmpty(),
                'Portal users must be able to read the eligible plan catalogue.'
            );
            System.assert(
                !result.devices.isEmpty(),
                'Portal users must be able to read the device catalogue.'
            );
            System.assertNotEquals(
                null,
                result.price,
                'Portal users must receive a server-computed price.'
            );
            System.assertEquals(mobile.Id, result.price.productId);
            System.assert(
                result.price.monthlyTotal > 0,
                'The server price should include the selected plan and device.'
            );

            Map<String, Schema.SObjectField> requestFields =
                Customer_Request__c.SObjectType.getDescribe().fields.getMap();
            System.assert(
                requestFields.get('Quoted_Monthly_Amount__c').getDescribe().isCreateable(),
                'Portal users must be able to store the server-computed monthly quote.'
            );
            System.assert(
                requestFields.get('Commitment_Option_Code__c').getDescribe().isCreateable(),
                'Portal users must be able to store the selected commitment code.'
            );
            System.assert(
                requestFields.get('Price_Breakdown__c').getDescribe().isCreateable(),
                'Portal users must be able to store the server price breakdown.'
            );
        }
        Test.stopTest();
    }

    private static PortalCatalogPricingService.CommitmentView commitmentByCode(
        List<PortalCatalogPricingService.CommitmentView> commitments,
        String code
    ) {
        for (PortalCatalogPricingService.CommitmentView option : commitments) {
            if (option.code == code) {
                return option;
            }
        }
        return null;
    }

    private static PricebookEntry entry(
        Id pricebookId,
        Id productId,
        Decimal unitPrice
    ) {
        return new PricebookEntry(
            Pricebook2Id = pricebookId,
            Product2Id = productId,
            UnitPrice = unitPrice,
            IsActive = true,
            UseStandardPrice = false
        );
    }

    private static Product2 productByCode(String productCode) {
        return [
            SELECT Id, Name, Family, ATS_Product_Code__c
            FROM Product2
            WHERE ATS_Product_Code__c = :productCode
            LIMIT 1
        ];
    }
}
