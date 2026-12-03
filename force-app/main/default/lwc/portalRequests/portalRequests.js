import { LightningElement, api } from 'lwc';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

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

const STEPS = ['Submitted', 'Awaiting approval', 'Completed'];
const COMPLETED_STATUSES = new Set(['Completed', 'Rejected', 'Cancelled']);

export default class PortalRequests extends LightningElement {
    @api requests = [];
    @api subscriptions = [];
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

    get initials() {
        const name = (this.contactName || '').trim();
        if (!name) return 'U';
        const parts = name.split(/\s+/);
        const a = parts[0] && parts[0][0] ? parts[0][0] : '';
        const b = parts[1] && parts[1][0] ? parts[1][0] : '';
        return (a + b).toUpperCase() || 'U';
    }

    selectedId;

    get rows() {
        const names = new Map();
        asArray(this.subscriptions).forEach((record) => {
            names.set(field(record, 'Id'), displayText(field(record, 'Display_Name__c')));
        });

        return asArray(this.requests)
            .map((record) => {
                const id = field(record, 'Id');
                const type = displayText(field(record, 'Request_Type__c'));
                const status = displayText(field(record, 'Status__c'));
                const subscriptionName = names.get(field(record, 'Subscription__c')) || '';
                const fee = field(record, 'Calculated_Fee__c');
                return {
                    id,
                    number: maskRequestNumber(displayText(field(record, 'Name'))),
                    type,
                    typeLabel: REQUEST_TYPE_LABELS[type] || type || 'Request',
                    submitted: formatDate(field(record, 'CreatedDate')),
                    status,
                    statusLabel: statusLabel(status),
                    chipClass: 'chip ' + statusClass(status),
                    feeLabel: fee === null || fee === undefined ? 'Calculated by ATS' : formatCurrency(fee),
                    title: `${REQUEST_TYPE_LABELS[type] || type || 'Request'}${subscriptionName ? ' · ' + subscriptionName : ''}`
                };
            })
            .sort((a, b) => (toDate(field(this.requestById(b.id), 'CreatedDate')) || 0) - (toDate(field(this.requestById(a.id), 'CreatedDate')) || 0));
    }

    get hasRows() {
        return this.rows.length > 0;
    }

    get requestCountLabel() {
        const count = this.rows.length;
        return `${count} ${count === 1 ? 'request' : 'requests'}`;
    }

    requestById(id) {
        return asArray(this.requests).find((record) => field(record, 'Id') === id);
    }

    get selected() {
        const row = this.rows.find((item) => item.id === this.selectedId) || this.rows[0];
        if (!row) {
            return null;
        }
        const completedIndex = COMPLETED_STATUSES.has(row.status) ? 2 : row.status === 'Awaiting_Approval' || row.status === 'Approved' || row.status === 'In_Fulfilment' ? 1 : 0;
        return {
            ...row,
            steps: STEPS.map((label, index) => ({
                id: `step-${index}`,
                label: `${index + 1} ${label}`,
                chipClass: 'chip ' + (index <= completedIndex ? 'ok' : 'mut')
            }))
        };
    }

    handleSelect(event) {
        this.selectedId = event.currentTarget.dataset.id;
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

function maskRequestNumber(value) {
    if (!value) {
        return 'REQ-•••';
    }
    const tail = value.slice(-3);
    return `REQ-••• ${tail}`;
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

function formatCurrency(value) {
    const amount = Number(value);
    if (Number.isNaN(amount)) {
        return displayText(value);
    }
    return new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' }).format(amount);
}

function statusLabel(status) {
    if (!status) {
        return 'Unknown';
    }
    return status.replace(/_/g, ' ');
}

function statusClass(status) {
    if (status === 'Completed' || status === 'Approved') {
        return 'ok';
    }
    if (status === 'Cancelled' || status === 'Rejected' || status === 'Draft') {
        return 'mut';
    }
    return 'wa';
}
