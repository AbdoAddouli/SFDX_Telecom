import { LightningElement, api, wire } from 'lwc';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';
import { getRecords } from 'lightning/uiRecordApi';

const ASSET_FIELDS = ['Asset.Name', 'Asset.SerialNumber', 'Asset.Status'];
const PAGE_SIZE = 5;

export default class PortalSubscriptions extends LightningElement {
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

    pageNumber = 1;
    assetsById = new Map();
    _assetKey = null;
    _assetRequests = [];

    @wire(getRecords, { records: '$assetRequests' })
    wiredAssets({ data, error }) {
        if (data && data.records) {
            const map = new Map();
            data.records.forEach((record) => map.set(record.Id, record));
            this.assetsById = map;
        } else if (error) {
            this.assetsById = new Map();
        }
    }

    get lines() {
        return asArray(this.subscriptions).map((record) => {
            const status = displayText(field(record, 'Status__c'));
            return {
                id: field(record, 'Id'),
                name: displayText(field(record, 'Display_Name__c')) || displayText(field(record, 'Service_Line_Type__c')) || 'Service line',
                maskedLine: maskLine(field(record, 'MSISDN__c') || field(record, 'Line_Number__c')),
                renewal: formatDate(field(record, 'Next_Renewal_Date__c')),
                status,
                statusLabel: statusLabel(status),
                chipClass: 'chip ' + statusClass(status),
                assetId: field(record, 'Asset__c')
            };
        });
    }

    get lineCount() {
        return this.lines.length;
    }

    get lineCountLabel() {
        return `${this.lineCount} ${this.lineCount === 1 ? 'line' : 'lines'}`;
    }

    get hasLines() {
        return this.lineCount > 0;
    }

    get pageCount() {
        return Math.max(1, Math.ceil(this.lineCount / PAGE_SIZE));
    }

    get visibleLines() {
        const start = (this.pageNumber - 1) * PAGE_SIZE;
        return this.lines.slice(start, start + PAGE_SIZE);
    }

    get rangeStart() {
        return this.lineCount ? (this.pageNumber - 1) * PAGE_SIZE + 1 : 0;
    }

    get rangeEnd() {
        return Math.min(this.pageNumber * PAGE_SIZE, this.lineCount);
    }

    get isFirstPage() {
        return this.pageNumber <= 1;
    }

    get isLastPage() {
        return this.pageNumber >= this.pageCount;
    }

    get assetRequests() {
        const ids = [...new Set(this.lines.map((line) => line.assetId).filter(Boolean))];
        const key = ids.join('|');
        if (key !== this._assetKey) {
            this._assetKey = key;
            this._assetRequests = ids.map((recordId) => ({ recordId, fields: ASSET_FIELDS }));
        }
        return this._assetRequests;
    }

    get equipment() {
        return this.lines.filter((line) => line.assetId).map((line) => {
            const asset = this.assetsById.get(line.assetId);
            const status = displayText(ldsField(asset, 'Asset.Status'));
            return {
                id: line.assetId,
                name: displayText(ldsField(asset, 'Asset.Name')) || line.name,
                serial: displayText(ldsField(asset, 'Asset.SerialNumber')) || '—',
                linkedLine: line.name,
                status,
                statusLabel: statusLabel(status),
                chipClass: 'chip ' + statusClass(status)
            };
        });
    }

    get hasEquipment() {
        return this.equipment.length > 0;
    }

    nextPage() {
        if (!this.isLastPage) {
            this.pageNumber += 1;
        }
    }

    previousPage() {
        if (!this.isFirstPage) {
            this.pageNumber -= 1;
        }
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

function ldsField(record, apiName) {
    if (!record) {
        return null;
    }
    const shortName = apiName.split('.').pop();
    if (record.fields) {
        const wrapped = record.fields[shortName] || record.fields[apiName];
        if (wrapped) {
            return wrapped.value !== undefined ? wrapped.value : wrapped.displayValue !== undefined ? wrapped.displayValue : null;
        }
    }
    return record[shortName] !== undefined ? record[shortName] : null;
}

function displayText(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return typeof value === 'object' && value.value !== undefined ? String(value.value) : String(value);
}

function maskLine(value) {
    const text = displayText(value).replace(/\s+/g, '');
    if (!text) {
        return '—';
    }
    if (text.length <= 4) {
        return text;
    }
    return `${text.slice(0, 2)}•• •• ••${text.slice(-2)}`;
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
    if (status === 'Active' || status === 'Installed' || status === 'Completed' || status === 'Approved') {
        return 'ok';
    }
    if (status === 'Cancelled' || status === 'Rejected' || status === 'Superseded' || status === 'Draft') {
        return 'mut';
    }
    return 'wa';
}
