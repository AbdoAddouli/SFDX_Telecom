import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent, FlowNavigationNextEvent } from 'lightning/flowSupport';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

const TYPE_OPTIONS = [
    { label: 'Plan change', value: 'PlanChange', desc: 'Move to a different plan' },
    { label: 'Cancellation', value: 'Cancellation', desc: 'End a service (30 days’ notice)' },
    { label: 'Suspension', value: 'Suspension', desc: 'Temporarily freeze a line' },
    { label: 'New subscription', value: 'NewSubscription', desc: 'Start a new service' },
    { label: 'Information', value: 'Info', desc: 'Ask a question' }
];

export default class PortalRequestForm extends LightningElement {
    @api subscriptions = [];
    @api requestType = '';
    @api subscriptionId = '';
    @api cancellationReason = '';
    @api cancellationEffectiveDate = '';
    @api customerComment = '';
    @api confirmation = false;
    @api homeUrl = '/';
    @api subscriptionsUrl = '/subscription';
    @api requestsUrl = '/requests';
    @api submitUrl = '/submit-a-request';
    @api logoutUrl = '/secur/logout.jsp?retUrl=%2Flogin';
    @api logoUrl = CMS_LOGO_URL;

    logoFailedOver = false;
    logoBroken = false;
    showValidation = false;

    get typeOptions() {
        return TYPE_OPTIONS.map((item) => ({ label: item.label, value: item.value }));
    }

    get typeTiles() {
        return TYPE_OPTIONS.map((item) => ({
            ...item,
            selected: item.value === this.requestType,
            cssClass: item.value === this.requestType ? 'option selected' : 'option'
        }));
    }

    handleTypeTile(event) {
        const value = event.currentTarget.dataset.value;
        if (value) {
            this.emit('requestType', value);
            if (value === 'Info' || value === 'NewSubscription') {
                this.clearSubscription();
            }
        }
    }

    handleTypeKey(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.handleTypeTile(event);
        }
    }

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

    get showNewSubNote() {
        return this.requestType === 'NewSubscription';
    }

    get subscriptionOptions() {
        const options = asArray(this.subscriptions).map((record) => ({
            label: `${displayText(field(record, 'Display_Name__c')) || 'Service line'} · ${maskLine(field(record, 'MSISDN__c') || field(record, 'Line_Number__c'))}`,
            value: displayText(field(record, 'Id'))
        }));
        return [{ label: 'Select a line', value: '' }, ...options];
    }

    handleTypeChange(event) {
        this.emit('requestType', event.detail.value);
        if (event.detail.value === 'Info' || event.detail.value === 'NewSubscription') {
            this.clearSubscription();
        }
    }

    handleSubscriptionChange(event) {
        this.emit('subscriptionId', event.detail.value);
    }

    handleDateChange(event) {
        this.emit('cancellationEffectiveDate', event.detail.value);
    }

    handleCommentChange(event) {
        this.emit('customerComment', event.detail.value);
        this.emit('cancellationReason', event.detail.value);
    }

    handleConfirmationChange(event) {
        this.emit('confirmation', Boolean(event.detail.checked));
    }

    get formErrors() {
        const errors = [];
        if (!this.requestType) {
            errors.push('Select a request type.');
        }
        if (this.requestType !== 'Info' && this.requestType !== 'NewSubscription' && !this.subscriptionId) {
            errors.push('Select the affected line.');
        }
        if (!this.confirmation) {
            errors.push('Confirm the details are correct.');
        }
        return errors;
    }

    handleSubmit() {
        if (this.formErrors.length) {
            this.showValidation = true;
            return;
        }
        // Info and NewSubscription do not use a line. Send null rather than an
        // empty string so the Flow Apex action receives a null Id.
        if (this.requestType === 'Info' || this.requestType === 'NewSubscription') {
            this.clearSubscription();
        }
        this.showValidation = false;
        this.dispatchEvent(new FlowNavigationNextEvent());
    }

    clearSubscription() {
        if (this.subscriptionId !== null) {
            this.emit('subscriptionId', null);
        }
    }

    emit(name, value) {
        this[name] = value;
        this.dispatchEvent(new FlowAttributeChangeEvent(name, value));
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
