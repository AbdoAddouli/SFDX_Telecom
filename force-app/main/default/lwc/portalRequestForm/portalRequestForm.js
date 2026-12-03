import { LightningElement, api } from 'lwc';
import { FlowAttributeChangeEvent, FlowNavigationNextEvent } from 'lightning/flowSupport';
import getPortalCatalog from '@salesforce/apex/PortalCatalogPricingService.load';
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
    @api selectedProduct = '';
    @api selectedDevice = '';
    @api commitmentCode = 'NOCOMMIT';
    @api homeUrl = '/';
    @api subscriptionsUrl = '/subscription';
    @api requestsUrl = '/requests';
    @api submitUrl = '/submit-a-request';
    @api logoutUrl = '/secur/logout.jsp?retUrl=%2Flogin';
    @api logoUrl = CMS_LOGO_URL;
    @api contactName = '';

    logoFailedOver = false;
    logoBroken = false;
    showValidation = false;
    isSubmitting = false;

    plans = [];
    devices = [];
    commitments = [];
    price = null;
    currencyCode = 'USD';
    catalogLoading = false;
    catalogError = '';
    customerMessage = '';

    connectedCallback() {
        this.isSubmitting = false;
        if (this.requestType === 'NewSubscription') {
            this.loadCatalog();
        }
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
        if (!value) {
            return;
        }
        this.emit('requestType', value);
        if (value === 'Info' || value === 'NewSubscription') {
            this.clearSubscription();
        }
        if (value !== 'NewSubscription') {
            this.clearDevice();
        }
        if (value === 'NewSubscription') {
            this.loadCatalog();
        }
    }

    handleTypeKey(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.handleTypeTile(event);
            return;
        }
        this.moveRadioFocus(event, '.option[role="radio"]');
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

    get initials() {
        const name = (this.contactName || '').trim();
        if (!name) return 'U';
        const parts = name.split(/\s+/);
        const a = parts[0] && parts[0][0] ? parts[0][0] : '';
        const b = parts[1] && parts[1][0] ? parts[1][0] : '';
        return (a + b).toUpperCase() || 'U';
    }

    get showPlanPicker() {
        return this.requestType === 'NewSubscription';
    }

    get showNewSubNote() {
        return this.showPlanPicker;
    }

    get subscriptionOptions() {
        const options = asArray(this.subscriptions).map((record) => ({
            label: `${displayText(field(record, 'Display_Name__c')) || 'Service line'} · ${maskLine(field(record, 'MSISDN__c') || field(record, 'Line_Number__c'))}`,
            value: displayText(field(record, 'Id'))
        }));
        return [{ label: 'Select a line', value: '' }, ...options];
    }

    get planCards() {
        return this.plans.map((plan) => ({
            value: plan.productId,
            name: plan.name,
            detail: planDetail(plan),
            price: plan.previewPrice === null || plan.previewPrice === undefined
                ? 'Price on request'
                : formatCurrency(plan.previewPrice, this.currencyCode),
            blocked: Boolean(plan.activationBlocked),
            selected: plan.productId === this.selectedProduct,
            cssClass: plan.productId === this.selectedProduct
                ? 'plan-card selected'
                : 'plan-card'
        }));
    }

    get commitmentOptions() {
        return this.commitments.map((item) => ({
            label: item.label,
            value: item.code
        }));
    }

    get commitmentLabel() {
        const match = this.commitments.find((item) => item.code === this.commitmentCode);
        return match ? match.label : commitmentLabel(this.commitmentCode);
    }

    get effectiveDateLabel() {
        return this.requestType === 'Cancellation'
            ? 'Requested cancellation date'
            : 'Preferred effective date (optional)';
    }

    get effectiveDateHelp() {
        return this.requestType === 'Cancellation'
            ? 'Cancellations require at least 30 days’ notice. Any fee will be confirmed before processing.'
            : 'We’ll confirm the date with you.';
    }

    get deviceOptions() {
        const options = this.devices.map((device) => ({
            label: device.name,
            value: device.productId
        }));
        return [{ label: 'No device', value: '' }, ...options];
    }

    get showPrice() {
        return Boolean(this.price);
    }

    get monthlyTotalText() {
        return formatCurrency(this.price ? this.price.monthlyTotal : 0, this.currencyCode);
    }

    get listPriceText() {
        return formatCurrency(this.price ? this.price.listPrice : 0, this.currencyCode);
    }

    get adjustmentText() {
        return formatCurrency(this.price ? this.price.adjustmentTotal : 0, this.currencyCode);
    }

    get priceWarnings() {
        return this.price && Array.isArray(this.price.warningReasons)
            ? this.price.warningReasons
            : [];
    }

    get priceWarningsText() {
        return this.priceWarnings.join(' ');
    }

    get hasPriceWarnings() {
        return this.priceWarnings.length > 0;
    }

    get priceBlocking() {
        return this.price && Array.isArray(this.price.blockingReasons)
            ? this.price.blockingReasons
            : [];
    }

    get priceBlockingText() {
        return this.priceBlocking.join(' ');
    }

    get hasPriceBlocking() {
        return this.priceBlocking.length > 0;
    }

    get selectedPlanName() {
        const match = this.plans.find((plan) => plan.productId === this.selectedProduct);
        return match ? match.name : '';
    }

    async loadCatalog() {
        if (this.requestType !== 'NewSubscription') {
            this.plans = [];
            this.devices = [];
            this.commitments = [];
            this.price = null;
            return;
        }

        this.catalogLoading = true;
        this.catalogError = '';
        try {
            const result = await getPortalCatalog({
                commitmentCode: this.commitmentCode || 'NOCOMMIT',
                productId: this.selectedProduct || null,
                deviceId: this.selectedDevice || null
            });
            this.plans = asArray(result.plans);
            this.devices = asArray(result.devices);
            this.commitments = asArray(result.commitments);
            this.price = result.price || null;
            this.currencyCode = result.currencyCode || 'USD';
            this.customerMessage = result.message || '';

            if (this.selectedDevice
                && !this.devices.some((device) => device.productId === this.selectedDevice)) {
                this.selectedDevice = '';
                this.emit('selectedDevice', '');
            }
            if (!this.selectedProduct && this.plans.length) {
                this.selectedProduct = this.plans[0].productId;
                this.emit('selectedProduct', this.selectedProduct);
                await this.loadCatalog();
                return;
            }
            if (this.selectedProduct
                && !this.plans.some((plan) => plan.productId === this.selectedProduct)) {
                this.selectedProduct = this.plans.length ? this.plans[0].productId : '';
                this.emit('selectedProduct', this.selectedProduct);
                if (this.selectedProduct) {
                    await this.loadCatalog();
                }
            }
        } catch (error) {
            this.catalogError = reduceError(error);
            this.price = null;
        } finally {
            this.catalogLoading = false;
        }
    }

    handleCommitmentChange(event) {
        this.emit('commitmentCode', event.detail.value || 'NOCOMMIT');
        this.loadCatalog();
    }

    handlePlanTile(event) {
        const productId = event.currentTarget.dataset.id;
        if (!productId) {
            return;
        }
        this.emit('selectedProduct', productId);
        this.loadCatalog();
    }

    handlePlanKey(event) {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            this.handlePlanTile(event);
            return;
        }
        this.moveRadioFocus(event, '.plan-card[role="radio"]');
    }

    moveRadioFocus(event, selector) {
        const key = event.key;
        if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(key)) {
            return;
        }
        const tiles = Array.from(this.template.querySelectorAll(selector));
        const currentIndex = tiles.indexOf(event.currentTarget);
        if (currentIndex < 0 || tiles.length === 0) {
            return;
        }
        event.preventDefault();
        let nextIndex;
        if (key === 'Home') {
            nextIndex = 0;
        } else if (key === 'End') {
            nextIndex = tiles.length - 1;
        } else {
            const step = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
            nextIndex = (currentIndex + step + tiles.length) % tiles.length;
        }
        const nextTile = tiles[nextIndex];
        const attribute = nextTile.dataset.id ? 'data-id' : 'data-value';
        const value = attribute === 'data-id' ? nextTile.dataset.id : nextTile.dataset.value;
        nextTile.focus();
        nextTile.click();
        setTimeout(() => {
            const refreshed = value
                ? this.template.querySelector(`${selector}[${attribute}="${value}"]`)
                : null;
            if (refreshed) {
                refreshed.focus();
            }
        }, 0);
    }

    handleDeviceChange(event) {
        this.emit('selectedDevice', event.detail.value || '');
        this.loadCatalog();
    }

    handleTypeChange(event) {
        this.emit('requestType', event.detail.value);
        if (event.detail.value === 'Info' || event.detail.value === 'NewSubscription') {
            this.clearSubscription();
        }
        if (event.detail.value !== 'NewSubscription') {
            this.clearDevice();
        }
        if (event.detail.value === 'NewSubscription') {
            this.loadCatalog();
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
            errors.push('Select the service line.');
        }
        if (this.showPlanPicker) {
            if (!this.selectedProduct) {
                errors.push('Choose a plan.');
            }
            if (!this.commitmentCode) {
                errors.push('Choose a commitment option.');
            }
            if (this.priceBlocking.length) {
                errors.push('The selected plan and commitment combination is not available.');
            }
            if (this.catalogError) {
                errors.push('Pricing could not be loaded. Try again.');
            }
        }
        if (!this.confirmation) {
            errors.push('Confirm the details are correct.');
        }
        return errors;
    }

    handleSubmit() {
        if (this.formErrors.length) {
            this.showValidation = true;
            this.focusValidation();
            return;
        }
        // Info and NewSubscription do not use a line. Send null rather than an
        // empty string so the Flow Apex action receives a null Id.
        if (this.requestType === 'Info' || this.requestType === 'NewSubscription') {
            this.clearSubscription();
        }
        if (this.requestType !== 'NewSubscription') {
            this.clearDevice();
        }
        this.showValidation = false;
        this.isSubmitting = true;
        this.dispatchEvent(new FlowNavigationNextEvent());
    }

    focusValidation() {
        setTimeout(() => {
            const summary = this.template.querySelector('.validation-summary');
            if (summary) {
                summary.focus();
            }
        }, 0);
    }

    clearSubscription() {
        if (this.subscriptionId !== null) {
            this.emit('subscriptionId', null);
        }
    }

    clearDevice() {
        if (this.selectedDevice) {
            this.emit('selectedDevice', '');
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

function planDetail(plan) {
    if (plan.planType === 'Fiber') {
        return `${displayText(plan.speedMbps)} Mbps fibre`;
    }
    if (plan.planType === 'Mobile') {
        return `${displayText(plan.dataGb)} GB mobile`;
    }
    return displayText(plan.planType) || 'Fixed line';
}

function formatCurrency(value, currencyCode) {
    const amount = typeof value === 'number' ? value : Number(value || 0);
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

function commitmentLabel(code) {
    if (code === 'COMMIT12') {
        return '12-month commitment';
    }
    if (code === 'COMMIT24') {
        return '24-month commitment';
    }
    if (code === 'NOCOMMIT') {
        return 'No commitment';
    }
    return 'Commitment to be confirmed';
}

function reduceError(error) {
    const body = error && error.body ? error.body : {};
    if (body.message) {
        return body.message;
    }
    if (Array.isArray(body.fieldErrors)) {
        const messages = [];
        body.fieldErrors.forEach((item) => {
            (item.fieldErrors || []).forEach((detail) => messages.push(detail.message));
        });
        if (messages.length) {
            return messages.join(' ');
        }
    }
    return error && error.message ? error.message : 'Pricing is unavailable.';
}
