import { LightningElement, api, wire } from 'lwc';
import { CurrentPageReference } from 'lightning/navigation';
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

const STEPS = ['Submitted', 'Under review', 'Completed'];
const CLOSED_STATUSES = new Set(['Completed', 'Rejected', 'Cancelled']);
const STATUS_LABELS = {
    Draft: 'Draft',
    Submitted: 'Submitted',
    Eligibility_Checked: 'Eligibility checked',
    Fee_Quoted: 'Fee quoted',
    Awaiting_Approval: 'Under review',
    Approved: 'Approved',
    In_Fulfilment: 'In progress',
    PendingActivation: 'Pending activation',
    Completed: 'Completed',
    Rejected: 'Closed',
    Cancelled: 'Closed'
};
const COMMITMENT_LABELS = {
    NOCOMMIT: 'No commitment',
    COMMIT12: '12-month commitment',
    COMMIT24: '24-month commitment'
};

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
    @api currencyCode = 'USD';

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
    deepLinkId = '';
    deepLinkScrolled = false;

    @wire(CurrentPageReference)
    wiredPageReference(pageReference) {
        if (!pageReference) {
            return;
        }
        const state = pageReference.state || {};
        this.applyDeepLink(state.requestId || state.c__requestId || '');
    }

    connectedCallback() {
        this.applyDeepLink(readQueryParam('requestId'));
    }

    applyDeepLink(requestId) {
        const value = (requestId || '').trim();
        if (!value) {
            return;
        }
        this.deepLinkId = value;
        if (!this.selectedId) {
            this.selectedId = value;
        }
    }

    renderedCallback() {
        if (this.deepLinkScrolled || !this.deepLinkId) {
            return;
        }
        if (!this.rows.some((row) => row.id === this.deepLinkId)) {
            return;
        }
        const detail = this.template.querySelector('.detail');
        if (!detail) {
            return;
        }
        this.deepLinkScrolled = true;
        if (typeof detail.scrollIntoView === 'function') {
            detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    get showDeepLinkNote() {
        return Boolean(this.deepLinkId && this.selected && this.selected.id === this.deepLinkId);
    }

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
                const quoteAmount = field(record, 'Quoted_Monthly_Amount__c');
                const commitmentCode = displayText(field(record, 'Commitment_Option_Code__c'));
                const hasQuote = quoteAmount !== null
                    && quoteAmount !== undefined
                    && quoteAmount !== '';
                return {
                    id,
                    number: maskRequestNumber(displayText(field(record, 'Name'))),
                    type,
                    typeLabel: REQUEST_TYPE_LABELS[type] || type || 'Request',
                    submitted: formatDate(field(record, 'CreatedDate')),
                    status,
                    statusLabel: statusLabel(status),
                    chipClass: 'chip ' + statusClass(status),
                    feeLabel: formatFee(fee, this.currencyCode),
                    hasQuote,
                    quoteAmountLabel: hasQuote ? formatCurrency(quoteAmount, this.currencyCode) : '',
                    commitmentLabel: hasQuote ? commitmentLabel(commitmentCode) : '',
                    title: `${REQUEST_TYPE_LABELS[type] || type || 'Request'}${subscriptionName ? ' · ' + subscriptionName : ''}`,
                    rowClass: `clickable${this.selectedId === id ? ' row-selected' : ''}`,
                    ariaCurrent: this.selectedId === id ? 'true' : null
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
        const cancelled = row.status === 'Rejected' || row.status === 'Cancelled';
        const labels = cancelled ? ['Submitted', 'Under review', 'Closed'] : STEPS;
        const completedIndex = CLOSED_STATUSES.has(row.status)
            ? 2
            : row.status === 'Awaiting_Approval'
                || row.status === 'Approved'
                || row.status === 'In_Fulfilment'
                || row.status === 'PendingActivation'
                ? 1
                : 0;
        return {
            ...row,
            steps: labels.map((label, index) => ({
                id: `step-${index}`,
                label: `${index + 1} ${label}`,
                chipClass: 'chip ' + (index <= completedIndex ? 'ok' : 'mut')
            }))
        };
    }

    handleSelect(event) {
        this.selectedId = event.currentTarget.dataset.id;
    }

    handleRowKey(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.handleSelect(event);
        }
    }
}

function readQueryParam(name) {
    try {
        if (typeof window === 'undefined' || !window.location) {
            return '';
        }
        return new URLSearchParams(window.location.search).get(name) || '';
    } catch (error) {
        return '';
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

function formatCurrency(value, currencyCode) {
    const amount = Number(value);
    if (Number.isNaN(amount)) {
        return displayText(value);
    }
    const currency = currencyCode || 'USD';
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency,
            currencyDisplay: 'code',
            maximumFractionDigits: 2
        }).format(amount);
    } catch (error) {
        return `${amount.toFixed(2)} ${currency}`;
    }
}

function formatFee(value, currencyCode) {
    if (value === null || value === undefined || value === '') {
        return 'To be confirmed';
    }
    const amount = Number(value);
    if (Number.isFinite(amount) && amount === 0) {
        return 'No fee';
    }
    return formatCurrency(value, currencyCode);
}

function commitmentLabel(code) {
    return COMMITMENT_LABELS[code] || 'Commitment to be confirmed';
}

function statusLabel(status) {
    if (!status) {
        return 'Unknown';
    }
    return STATUS_LABELS[status] || status.replace(/_/g, ' ');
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
