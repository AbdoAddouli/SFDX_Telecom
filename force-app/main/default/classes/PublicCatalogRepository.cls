/**
 * @description Public catalogue data access for the unauthenticated Start
 * Service page.
 *
 * Apex class sharing is deliberately disabled here: site guests have no
 * Product2 or PricebookEntry permissions, and secure guest record access can
 * hide standard reference records even when WITH SYSTEM_MODE is used. Only
 * client-safe product fields are selected, and callers must never expose
 * record IDs or internal fields. Do not reuse this class for authenticated
 * catalogue reads.
 */
public without sharing class PublicCatalogRepository {
    public static List<Product2> findPublicPlans(String planType) {
        return [
            SELECT Id, Name, Family, ATS_Product_Code__c, Plan_Type__c,
                Data_GB__c, Speed_Mbps__c, Unlimited_Calls__c, Unlimited_SMS__c,
                Recurring__c, Requires_Commitment__c, Device_Image_URL__c, Specs__c
            FROM Product2
            WHERE IsActive = true
                AND Is_Active__c = true
                AND Plan_Type__c = :planType
                AND Family IN ('TELCO_MOBILE', 'TELCO_FIBER', 'TELCO_LANDLINE')
            WITH SYSTEM_MODE
            ORDER BY Data_GB__c ASC, Speed_Mbps__c ASC, Name ASC
        ];
    }

    /**
     * Returns the active list price for each public plan. This is the
     * indicative no-commitment "from" price shown to prospects; it deliberately
     * avoids PricingService because guest users cannot read the pricing custom
     * metadata types. Taxes, fees and commitment/bundle adjustments are not
     * applied here and are disclosed on the page.
     */
    public static Map<Id, Decimal> findPublicListPrices(Set<Id> productIds) {
        Map<Id, Decimal> prices = new Map<Id, Decimal>();
        if (productIds == null || productIds.isEmpty()) {
            return prices;
        }

        List<PricebookEntry> entries = [
            SELECT Product2Id, UnitPrice
            FROM PricebookEntry
            WHERE Product2Id IN :productIds
                AND IsActive = true
                AND Pricebook2.IsActive = true
            WITH SYSTEM_MODE
            ORDER BY Product2Id ASC, Pricebook2.IsStandard ASC,
                Pricebook2.Name ASC, Pricebook2Id ASC
        ];
        for (PricebookEntry entry : entries) {
            if (!prices.containsKey(entry.Product2Id)) {
                prices.put(entry.Product2Id, entry.UnitPrice);
            }
        }
        return prices;
    }
}
