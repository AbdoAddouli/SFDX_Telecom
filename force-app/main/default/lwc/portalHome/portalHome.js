import { LightningElement, api } from 'lwc';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

const ACTIVE_STATUSES = new Set(['Active', 'PendingActivation']);
const OPEN_REQUEST_STATUSES = new Set([
    'Draft',
    'Submitted',
    'Eligibility_Checked',
    'Fee_Quoted',
    'Awaiting_Approval',
    'Approved',
    'In_Fulfilment'
]);

const REQUEST_TYPE_LABELS = {
    PlanChange: 'Plan change',
    Cancellation: 'Cancellation',
    Suspension: 'Suspension',
    Info: 'Information',
    Renewal: 'Renewal',
    Portability: 'Portability',
    EquipmentSwap: 'Equipment swap',
    Unfreeze: 'Unfreeze',
    NewSubscription: 'New subscription'
};

export default class PortalHome extends LightningElement {
    @api subscriptions = [];
    @api requests = [];
    @api contactName = '';
    @api homeUrl = '/';
    @api subscriptionsUrl = '/subscription';
    @api requestsUrl = '/requests';
    @api submitUrl = '/submit-a-request';
    @api logoutUrl = '/secur/logout.jsp?retUrl=%2Flogin';
    @api logoUrl = CMS_LOGO_URL;

    logoFailedOver = false;
    logoBroken = false;

    get showLogo() {
        return !this.logoBroken;
    }

    get logoSrc() {
        if (this.logoFailedOver) {
            return LOGO_FALLBACK;
        }
        return this.logoUrl || LOGO_FALLBACK;
    }

    handleLogoError() {
        if (this.logoFailedOver) {
            this.logoBroken = true;
        } else {
            this.logoFailedOver = true;
        }
    }

    get greetingName() {
        const first = (this.contactName || '').trim().split(/\s+/)[0];
        return first ? `, ${first}` : '';
    }

    get accountLabel() {
        return this.contactName || '';
    }

    get initials() {
        const name = (this.contactName || this.accountLabel || '').trim();
        if (!name) return 'U';
        const parts = name.split(/\s+/);
        const a = parts[0] && parts[0][0] ? parts[0][0] : '';
        const b = parts[1] && parts[1][0] ? parts[1][0] : '';
        return (a + b).toUpperCase() || 'U';
    }

    get subscriptionRows() {
        return asArray(this.subscriptions).map((record) => ({
            id: field(record, 'Id'),
            name: displayText(field(record, 'Display_Name__c')) || displayText(field(record, 'Service_Line_Type__c')),
            status: displayText(field(record, 'Status__c')),
            renewal: field(record, 'Next_Renewal_Date__c')
        }));
    }

    get requestRows() {
        const subscriptions = this.subscriptionRows;
        return asArray(this.requests).map((record) => {
            const subscriptionId = field(record, 'Subscription__c');
            const subscription = subscriptions.find((item) => item.id === subscriptionId);
            const type = displayText(field(record, 'Request_Type__c'));
            return {
                id: field(record, 'Id'),
                type,
                typeLabel: REQUEST_TYPE_LABELS[type] || type || 'Request',
                subscriptionName: subscription ? subscription.name : '',
                status: displayText(field(record, 'Status__c')),
                created: field(record, 'CreatedDate')
            };
        });
    }

    get activeLineCount() {
        return this.subscriptionRows.filter((row) => ACTIVE_STATUSES.has(row.status)).length;
    }

    get openRequestCount() {
        return this.requestRows.filter((row) => OPEN_REQUEST_STATUSES.has(row.status)).length;
    }

    get nextRenewal() {
        const dates = this.subscriptionRows
            .filter((row) => ACTIVE_STATUSES.has(row.status))
            .map((row) => toDate(row.renewal))
            .filter((date) => date)
            .sort((a, b) => a - b);
        return dates.length ? formatDate(dates[0]) : '—';
    }

    get recentActivity() {
        return this.requestRows
            .slice()
            .sort((a, b) => (toDate(b.created) || 0) - (toDate(a.created) || 0))
            .slice(0, 2)
            .map((row, index) => ({
                id: row.id || `activity-${index}`,
                label: row.subscriptionName ? `${row.typeLabel} · ${row.subscriptionName}` : row.typeLabel,
                statusLabel: statusLabel(row.status),
                chipClass: 'chip ' + statusClass(row.status)
            }));
    }

    get hasRecentActivity() {
        return this.recentActivity.length > 0;
    }
}

function asArray(value) {
    return Array.isArray(value) ? value : [];
}

function field(record, apiName) {
    if (!record) {
        return null;
    }
    if (record.fields && record.fields[apiName]) {
        const wrapped = record.fields[apiName];
        return wrapped.value !== undefined ? wrapped.value : wrapped.displayValue !== undefined ? wrapped.displayValue : null;
    }
    return record[apiName] !== undefined ? record[apiName] : null;
}

function displayText(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return typeof value === 'object' && value.value !== undefined ? String(value.value) : String(value);
}

function toDate(value) {
    if (!value) {
        return null;
    }
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
    const date = toDate(value);
    if (!date) {
        return '—';
    }
    return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function statusLabel(status) {
    if (!status) {
        return 'Unknown';
    }
    return status.replace(/_/g, ' ');
}

function statusClass(status) {
    if (status === 'Active' || status === 'Completed' || status === 'Approved') {
        return 'ok';
    }
    if (status === 'Cancelled' || status === 'Rejected' || status === 'Superseded' || status === 'Draft') {
        return 'mut';
    }
    return 'wa';
}
