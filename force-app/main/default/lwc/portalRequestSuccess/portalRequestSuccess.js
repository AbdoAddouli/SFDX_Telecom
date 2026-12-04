import { LightningElement, api } from 'lwc';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

const REQUEST_TYPE_LABELS = {
    PlanChange: 'Plan change',
    Cancellation: 'Cancellation',
    Suspension: 'Suspension',
    NewSubscription: 'New subscription',
    Info: 'Information'
};

const STATUS_LABELS = {
    Awaiting_Approval: 'Awaiting approval',
    Approved: 'Approved',
    In_Fulfilment: 'In fulfilment',
    Submitted: 'Submitted'
};

export default class PortalRequestSuccess extends LightningElement {
    @api requestType = '';
    @api requestId = '';
    @api requestNumber = '';
    @api status = '';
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

    get greeting() {
        const first = (this.contactName || '').trim().split(/\s+/)[0];
        return first
            ? `Thanks, ${first} — your request is in.`
            : 'Your request is in.';
    }

    get accountLabel() {
        return this.contactName || '';
    }

    get initials() {
        const name = (this.contactName || '').trim();
        if (!name) {
            return 'U';
        }
        const parts = name.split(/\s+/);
        const a = parts[0] && parts[0][0] ? parts[0][0] : '';
        const b = parts[1] && parts[1][0] ? parts[1][0] : '';
        return (a + b).toUpperCase() || 'U';
    }

    get requestTypeLabel() {
        return REQUEST_TYPE_LABELS[this.requestType] || '';
    }

    get statusLabel() {
        const value = (this.status || '').trim();
        if (!value) {
            return '';
        }
        return STATUS_LABELS[value] || value.replace(/_/g, ' ');
    }

    get hasReference() {
        return Boolean((this.requestNumber || '').trim());
    }

    get referenceLabel() {
        const value = (this.requestNumber || '').trim();
        return value ? `Reference ${value}` : '';
    }

    get trackUrl() {
        const base = this.requestsUrl || '/requests';
        const id = (this.requestId || '').trim();
        if (!id) {
            return base;
        }
        const separator = base.includes('?') ? '&' : '?';
        return `${base}${separator}requestId=${encodeURIComponent(id)}`;
    }
}
