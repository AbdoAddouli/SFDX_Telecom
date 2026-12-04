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

const CANCELLATION_REASON_OPTIONS = [
    { label: 'Price', value: 'Price' },
    { label: 'Coverage', value: 'Coverage' },
    { label: 'Service quality', value: 'Service_Quality' },
    { label: 'Moving home', value: 'Moving' },
    { label: 'Competitor', value: 'Competitor' },
    { label: 'Other', value: 'Other' }
];

const CANCELLATION_NOTICE_DAYS = 30;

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
    touchedFields = {};
    isSubmitting = false;
    showReview = false;
    summaryExpanded = false;
    reviewTrigger = null;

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
        this.showReview = false;
        this.summaryExpanded = false;
        if (!this.commitmentCode) {
            this.emit('commitmentCode', 'NOCOMMIT');
        }
        if (this.showPlanPicker) {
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
        this.resetConfirmation();
        if (value === 'Info' || value === 'NewSubscription') {
            this.clearSubscription();
        }
        if (!this.showPlanPicker) {
            this.clearPlanSelection();
        } else {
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

    handleTypeFocusOut(event) {
        this.markTouchedWhenLeaving(event, 'requestType');
    }

    handlePlanFocusOut(event) {
        this.markTouchedWhenLeaving(event, 'plan');
    }

    handleSubscriptionBlur() {
        this.markTouched('subscription');
    }

    handleDateBlur() {
        this.markTouched('cancellationDate');
    }

    handleReasonBlur() {
        this.markTouched('cancellationReason');
    }

    handleCommitmentBlur() {
        this.markTouched('commitment');
    }

    markTouchedWhenLeaving(event, fieldName) {
        const nextTarget = event.relatedTarget;
        if (nextTarget && event.currentTarget && event.currentTarget.contains(nextTarget)) {
            return;
        }
        this.markTouched(fieldName);
    }

    markTouched(fieldName) {
        if (!fieldName || this.touchedFields[fieldName]) {
            return;
        }
        this.touchedFields = { ...this.touchedFields, [fieldName]: true };
    }

    markAllTouched() {
        this.touchedFields = {
            requestType: true,
            subscription: true,
            cancellationDate: true,
            cancellationReason: true,
            plan: true,
            commitment: true
        };
    }

    shouldShowFieldError(fieldName) {
        return this.showValidation || this.touchedFields[fieldName] === true;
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
        return this.requestType === 'NewSubscription' || this.requestType === 'PlanChange';
    }

    get showNewSubNote() {
        return this.isNewSubscription;
    }

    get planPickerTitle() {
        return this.isNewSubscription ? 'Choose your plan' : 'Choose your new plan';
    }

    get planPickerDesc() {
        return this.isNewSubscription
            ? 'Pick a plan, commitment and optional device. Prices are calculated from your account details and plan choice.'
            : 'Pick the plan you want to move to. The price is recalculated from your account details and chosen commitment.';
    }

    get showCurrentPlanChip() {
        return this.requestType === 'PlanChange' && Boolean(this.currentPlanId);
    }

    get currentPlanSummary() {
        const name = this.currentPlanName || 'Current plan';
        const amount = this.currentPlanMonthlyAmount;
        return amount === null
            ? name
            : `${name} — ${formatCurrency(amount, this.currencyCode)}/month`;
    }

    get newPlanSummary() {
        return `${this.selectedPlanName || 'New plan'} — ${this.monthlyTotalText}/month`;
    }

    get showChangeSummary() {
        return this.requestType === 'PlanChange'
            && Boolean(this.selectedProduct)
            && Boolean(this.price);
    }

    get monthlyDifferenceText() {
        const current = this.currentPlanMonthlyAmount;
        const next = this.price ? Number(this.price.monthlyTotal) : null;
        if (current === null || next === null || Number.isNaN(next)) {
            return 'Confirmed after review';
        }
        const difference = next - current;
        if (Math.abs(difference) < 0.005) {
            return 'No monthly change';
        }
        return `${difference > 0 ? '+' : '-'}${formatCurrency(
            Math.abs(difference),
            this.currencyCode
        )}/month vs current`;
    }

    get selectedEffectiveDateText() {
        return this.cancellationEffectiveDate
            ? formatDisplayDate(this.cancellationEffectiveDate)
            : 'To be confirmed';
    }

    get showPlanSelectionPrompt() {
        return this.showPlanPicker
            && !this.catalogLoading
            && !this.catalogError
            && !this.selectedProduct
            && this.availablePlans.length > 0;
    }

    get showNoPlansAvailable() {
        return this.showPlanPicker
            && !this.catalogLoading
            && !this.catalogError
            && this.availablePlans.length === 0;
    }

    get hasBlockedPlans() {
        return this.availablePlans.some((plan) => plan.activationBlocked);
    }

    get deviceHelp() {
        return this.requestType === 'PlanChange'
            ? 'Leave this blank if you only want to change the plan. Adding a device changes the monthly total.'
            : 'Optional. Adding a device changes the monthly total.';
    }

    get formShellClass() {
        return this.showSummaryBar ? 'form-shell with-dock' : 'form-shell';
    }

    get showSummaryBar() {
        return Boolean(this.requestType);
    }

    get requestTypeLabel() {
        const match = TYPE_OPTIONS.find((item) => item.value === this.requestType);
        return match ? match.label : 'Request';
    }

    get selectedSubscriptionLabel() {
        if (!this.subscriptionId) {
            return '';
        }
        const match = this.subscriptionOptions.find(
            (option) => option.value === this.subscriptionId
        );
        return match && match.value ? match.label : '';
    }

    get selectedDeviceName() {
        if (!this.selectedDevice) {
            return 'No device';
        }
        const match = this.devices.find((device) => device.productId === this.selectedDevice);
        return match ? match.name : 'No device';
    }

    get cancellationReasonLabel() {
        const match = CANCELLATION_REASON_OPTIONS.find(
            (option) => option.value === this.cancellationReason
        );
        return match ? match.label : 'Not selected';
    }

    get summaryLineValue() {
        if (this.isNewSubscription) {
            return 'New subscription';
        }
        if (this.isInfo) {
            return 'Not applicable';
        }
        return this.selectedSubscriptionLabel || 'Not selected';
    }

    get summaryTitle() {
        if (this.requestType === 'PlanChange') {
            if (this.selectedPlanName) {
                return `${this.currentPlanName || 'Current plan'} → ${this.selectedPlanName}`;
            }
            return this.selectedSubscriptionLabel || 'Plan change';
        }
        if (this.isNewSubscription) {
            return this.selectedPlanName || 'New subscription';
        }
        if (this.isCancellation) {
            return this.selectedSubscriptionLabel
                ? `Cancel ${this.selectedSubscriptionLabel}`
                : 'Cancellation';
        }
        if (this.isInfo) {
            return 'General question';
        }
        if (this.requestType === 'Suspension') {
            return this.selectedSubscriptionLabel
                ? `Suspend ${this.selectedSubscriptionLabel}`
                : 'Suspension';
        }
        return this.requestTypeLabel;
    }

    get summarySubtitle() {
        if (this.showPlanPicker) {
            if (!this.selectedPlanName) {
                return this.requestType === 'PlanChange' ? 'Choose a new plan' : 'Choose a plan';
            }
            const parts = [];
            if (this.requestType === 'PlanChange' && this.selectedSubscriptionLabel) {
                parts.push(this.selectedSubscriptionLabel);
            }
            if (this.commitmentLabel) {
                parts.push(this.commitmentLabel);
            }
            if (this.selectedDeviceName !== 'No device') {
                parts.push(this.selectedDeviceName);
            }
            if (this.cancellationEffectiveDate) {
                parts.push(`Effective ${this.selectedEffectiveDateText}`);
            }
            return parts.join(' · ');
        }
        if (this.isCancellation) {
            const parts = [];
            if (this.cancellationReasonLabel !== 'Not selected') {
                parts.push(this.cancellationReasonLabel);
            }
            if (this.cancellationEffectiveDate) {
                parts.push(`Effective ${this.selectedEffectiveDateText}`);
            }
            return parts.join(' · ') || 'Choose a date and reason';
        }
        if (this.cancellationEffectiveDate) {
            return `Preferred effective date ${this.selectedEffectiveDateText}`;
        }
        if (this.isInfo) {
            return 'No service line needed';
        }
        return this.selectedSubscriptionLabel || 'Choose a service line';
    }

    get summaryPriceText() {
        if (this.showPlanPicker) {
            return this.price ? `${this.monthlyTotalText}/month` : 'Price pending';
        }
        return 'No payment today';
    }

    get summaryStatusText() {
        const count = this.coreFormErrors.length;
        return count
            ? `${count} item${count === 1 ? '' : 's'} to complete`
            : 'Ready to review';
    }

    get summaryStatusClass() {
        return this.coreFormErrors.length ? 'summary-status warn' : 'summary-status ready';
    }

    get summaryToggleLabel() {
        return this.summaryExpanded ? 'Hide summary' : 'Show summary';
    }

    get summaryDetails() {
        const details = [
            { label: 'Request', value: this.requestTypeLabel },
            { label: 'Service line', value: this.summaryLineValue }
        ];
        if (this.showPlanPicker) {
            if (this.requestType === 'PlanChange') {
                details.push({ label: 'Current plan', value: this.currentPlanSummary });
            }
            details.push({ label: 'New plan', value: this.selectedPlanName || 'Not selected' });
            details.push({ label: 'Commitment', value: this.commitmentLabel });
            details.push({ label: 'Device', value: this.selectedDeviceName });
            details.push({
                label: 'Monthly total',
                value: this.price ? `${this.monthlyTotalText}/month` : 'Price pending'
            });
            if (this.requestType === 'PlanChange') {
                details.push({ label: 'Monthly change', value: this.monthlyDifferenceText });
            }
            details.push({ label: 'Effective date', value: this.selectedEffectiveDateText });
        } else if (this.isCancellation) {
            details.push({ label: 'Cancellation date', value: this.selectedEffectiveDateText });
            details.push({ label: 'Reason', value: this.cancellationReasonLabel });
        } else if (this.cancellationEffectiveDate) {
            details.push({ label: 'Preferred effective date', value: this.selectedEffectiveDateText });
        }
        details.push({ label: 'Payment due today', value: 'None' });
        return details;
    }

    get reviewDetails() {
        const details = [...this.summaryDetails];
        const comment = (this.customerComment || '').trim();
        if (comment) {
            const paymentIndex = details.findIndex(
                (detail) => detail.label === 'Payment due today'
            );
            const commentDetail = { label: 'Your details', value: comment };
            if (paymentIndex >= 0) {
                details.splice(paymentIndex, 0, commentDetail);
            } else {
                details.push(commentDetail);
            }
        }
        return details;
    }

    get reviewSubmitDisabled() {
        return !this.confirmation || this.isSubmitting;
    }

    get showValidationSummary() {
        return this.showValidation && this.coreFormErrors.length > 0;
    }

    get isCancellation() {
        return this.requestType === 'Cancellation';
    }

    get isInfo() {
        return this.requestType === 'Info';
    }

    get isNewSubscription() {
        return this.requestType === 'NewSubscription';
    }

    get cancellationReasonOptions() {
        return CANCELLATION_REASON_OPTIONS;
    }

    get commentLabel() {
        return this.isCancellation ? 'Additional details (optional)' : 'Details (optional)';
    }

    get minCancellationDate() {
        return this.isCancellation
            ? isoDate(addDays(new Date(), CANCELLATION_NOTICE_DAYS))
            : null;
    }

    get formGridClass() {
        return this.isCancellation ? 'grid grid-three' : 'grid';
    }

    get requiresSubscription() {
        return !this.isInfo && !this.isNewSubscription;
    }

    get subscriptionOptions() {
        const options = asArray(this.subscriptions).map((record) => ({
            label: `${displayText(field(record, 'Display_Name__c')) || 'Service line'} · ${maskLine(field(record, 'MSISDN__c') || field(record, 'Line_Number__c'))}`,
            value: displayText(field(record, 'Id'))
        }));
        return [{ label: 'Select a line', value: '' }, ...options];
    }

    get selectedSubscription() {
        if (!this.subscriptionId) {
            return null;
        }
        return asArray(this.subscriptions).find(
            (record) => displayText(field(record, 'Id')) === this.subscriptionId
        ) || null;
    }

    get currentPlanId() {
        return this.selectedSubscription
            ? displayText(field(this.selectedSubscription, 'Product__c'))
            : '';
    }

    get currentPlanName() {
        const linkedName = field(this.selectedSubscription, 'Product__r.Name');
        if (linkedName) {
            return displayText(linkedName);
        }
        const match = this.plans.find((plan) => plan.productId === this.currentPlanId);
        return match ? match.name : '';
    }

    get currentPlanMonthlyAmount() {
        const raw = field(this.selectedSubscription, 'Monthly_Amount__c');
        if (raw === null || raw === undefined || raw === '') {
            return null;
        }
        const amount = Number(raw);
        return Number.isFinite(amount) ? amount : null;
    }

    get availablePlans() {
        return this.plans.filter(
            (plan) => !this.currentPlanId || plan.productId !== this.currentPlanId
        );
    }

    get planCards() {
        return this.availablePlans.map((plan) => {
            const classNames = ['plan-card'];
            if (plan.productId === this.selectedProduct) {
                classNames.push('selected');
            }
            if (plan.activationBlocked) {
                classNames.push('blocked');
            }
            return {
                value: plan.productId,
                name: plan.name,
                detail: planDetail(plan),
                price: plan.previewPrice === null || plan.previewPrice === undefined
                    ? 'Price on request'
                    : formatCurrency(plan.previewPrice, this.currencyCode),
                blocked: Boolean(plan.activationBlocked),
                blockedText: 'Availability to be confirmed for your address.',
                selected: plan.productId === this.selectedProduct,
                cssClass: classNames.join(' ')
            };
        });
    }

    get commitmentOptions() {
        return this.commitments.map((item) => ({
            label: item.monthlyTotal === null || item.monthlyTotal === undefined
                ? item.label
                : `${item.label} — ${formatCurrency(item.monthlyTotal, this.currencyCode)}/month`,
            value: item.code
        }));
    }

    get commitmentComparison() {
        return this.commitments.map((item) => ({
            code: item.code,
            label: item.label,
            priceText: item.monthlyTotal === null || item.monthlyTotal === undefined
                ? 'Not available'
                : `${formatCurrency(item.monthlyTotal, this.currencyCode)}/month`,
            cssClass: item.code === this.commitmentCode
                ? 'commitment-option selected'
                : 'commitment-option'
        }));
    }

    get commitmentLabel() {
        const match = this.commitments.find((item) => item.code === this.commitmentCode);
        return match ? match.label : commitmentLabel(this.commitmentCode);
    }

    get effectiveDateLabel() {
        return this.isCancellation
            ? 'Requested cancellation date'
            : 'Preferred effective date (optional)';
    }

    get effectiveDateHelp() {
        return this.isCancellation
            ? `Cancellations require at least ${CANCELLATION_NOTICE_DAYS} days’ notice. The earliest date is ${formatDate(addDays(new Date(), CANCELLATION_NOTICE_DAYS))}.`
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
        if (!this.showPlanPicker) {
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
            if (this.selectedProduct
                && !this.availablePlans.some((plan) => plan.productId === this.selectedProduct)) {
                this.selectedProduct = '';
                this.emit('selectedProduct', '');
                this.price = null;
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
        this.markTouched('commitment');
        this.resetConfirmation();
        this.loadCatalog();
    }

    handlePlanTile(event) {
        const productId = event.currentTarget.dataset.id;
        if (!productId) {
            return;
        }
        this.emit('selectedProduct', productId);
        this.markTouched('plan');
        this.resetConfirmation();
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
        this.resetConfirmation();
        this.loadCatalog();
    }

    handleTypeChange(event) {
        this.emit('requestType', event.detail.value);
        this.resetConfirmation();
        if (event.detail.value === 'Info' || event.detail.value === 'NewSubscription') {
            this.clearSubscription();
        }
        if (!this.showPlanPicker) {
            this.clearPlanSelection();
        } else {
            this.loadCatalog();
        }
    }

    handleSubscriptionChange(event) {
        const value = fieldValue(event);
        this.emit('subscriptionId', value || null);
        this.markTouched('subscription');
        this.resetConfirmation();
        if (this.showPlanPicker) {
            this.loadCatalog();
        }
    }

    handleDateChange(event) {
        this.emit('cancellationEffectiveDate', fieldValue(event));
        this.markTouched('cancellationDate');
        this.resetConfirmation();
    }

    handleCancellationReasonChange(event) {
        const selected = fieldValue(event);
        const value = CANCELLATION_REASON_OPTIONS.some((option) => option.value === selected)
            ? selected
            : '';
        this.emit('cancellationReason', value);
        this.markTouched('cancellationReason');
        this.resetConfirmation();
    }

    handleCommentChange(event) {
        this.emit('customerComment', event.detail.value);
        this.resetConfirmation();
    }

    handleConfirmationChange(event) {
        this.emit('confirmation', Boolean(event.detail.checked));
    }

    handleToggleSummary() {
        this.summaryExpanded = !this.summaryExpanded;
    }

    handleOpenReview(event) {
        const trigger = event && event.currentTarget ? event.currentTarget : null;
        if (this.coreFormErrors.length) {
            this.markAllTouched();
            this.showValidation = true;
            this.focusValidation();
            return;
        }
        this.reviewTrigger = trigger;
        this.showValidation = false;
        this.summaryExpanded = false;
        this.showReview = true;
        setTimeout(() => {
            const modal = this.template.querySelector('.review-modal');
            if (modal) {
                modal.focus();
            }
        }, 0);
    }

    handleCloseReview() {
        if (this.isSubmitting) {
            return;
        }
        const trigger = this.reviewTrigger;
        this.showReview = false;
        this.reviewTrigger = null;
        setTimeout(() => {
            if (trigger && trigger.isConnected) {
                trigger.focus();
                return;
            }
            const fallback = this.template.querySelector('.review-trigger');
            if (fallback) {
                fallback.focus();
            }
        }, 0);
    }

    handleReviewBackdrop(event) {
        if (event.target === event.currentTarget) {
            this.handleCloseReview();
        }
    }

    handleModalClick(event) {
        event.stopPropagation();
    }

    handleReviewKeydown(event) {
        if (event.key === 'Escape') {
            event.preventDefault();
            this.handleCloseReview();
        }
    }

    get validationState() {
        const errors = {
            requestType: '',
            subscription: '',
            cancellationReason: '',
            cancellationDate: '',
            plan: '',
            commitment: ''
        };
        if (!this.requestType) {
            errors.requestType = 'Select a request type.';
        }
        if (this.requestType
            && this.requestType !== 'Info'
            && this.requestType !== 'NewSubscription'
            && !this.subscriptionId) {
            errors.subscription = 'Select the service line.';
        }
        if (this.isCancellation) {
            if (!this.cancellationReason) {
                errors.cancellationReason = 'Select a cancellation reason.';
            }
            if (!this.cancellationEffectiveDate) {
                errors.cancellationDate = 'Choose a cancellation date.';
            } else if (this.cancellationEffectiveDate < this.minCancellationDate) {
                errors.cancellationDate = `Choose a date on or after ${formatDate(
                    addDays(new Date(), CANCELLATION_NOTICE_DAYS)
                )}.`;
            }
        }
        if (this.showPlanPicker) {
            if (this.catalogLoading) {
                errors.plan = 'Wait for pricing to finish loading.';
            } else if (this.catalogError) {
                errors.plan = 'Pricing could not be loaded. Try again.';
            } else if (!this.selectedProduct) {
                errors.plan = this.requestType === 'PlanChange'
                    ? 'Choose the plan you want to move to.'
                    : 'Choose a plan.';
            } else if (!this.price) {
                errors.plan = 'Wait for the price to finish loading.';
            } else if (this.priceBlocking.length) {
                errors.plan = 'The selected plan and commitment combination is not available.';
            }
            if (!this.commitmentCode) {
                errors.commitment = 'Choose a commitment option.';
            }
        }
        return errors;
    }

    get requestTypeError() {
        return this.shouldShowFieldError('requestType') ? this.validationState.requestType : '';
    }

    get subscriptionError() {
        return this.shouldShowFieldError('subscription') ? this.validationState.subscription : '';
    }

    get cancellationReasonError() {
        return this.shouldShowFieldError('cancellationReason')
            ? this.validationState.cancellationReason
            : '';
    }

    get cancellationDateError() {
        return this.shouldShowFieldError('cancellationDate')
            ? this.validationState.cancellationDate
            : '';
    }

    get planError() {
        if (!this.shouldShowFieldError('plan') || this.catalogError) {
            return '';
        }
        return this.validationState.plan;
    }

    get commitmentError() {
        return this.shouldShowFieldError('commitment') ? this.validationState.commitment : '';
    }

    get hasRequestTypeError() {
        return Boolean(this.requestTypeError);
    }

    get hasSubscriptionError() {
        return Boolean(this.subscriptionError);
    }

    get hasCancellationReasonError() {
        return Boolean(this.cancellationReasonError);
    }

    get hasCancellationDateError() {
        return Boolean(this.cancellationDateError);
    }

    get hasPlanError() {
        return Boolean(this.planError);
    }

    get hasCommitmentError() {
        return Boolean(this.commitmentError);
    }

    get requestTypeGroupClass() {
        return this.hasRequestTypeError ? 'options-grid invalid' : 'options-grid';
    }

    get lineFieldClass() {
        return this.hasSubscriptionError ? 'native-field invalid' : 'native-field';
    }

    get dateFieldClass() {
        return this.hasCancellationDateError ? 'native-field invalid' : 'native-field';
    }

    get reasonFieldClass() {
        return this.hasCancellationReasonError ? 'native-field invalid' : 'native-field';
    }

    get planGridClass() {
        return this.hasPlanError ? 'plan-grid invalid' : 'plan-grid';
    }

    get commitmentFieldClass() {
        return this.hasCommitmentError ? 'combobox-field invalid' : 'combobox-field';
    }

    get coreFormErrors() {
        const errors = this.validationState;
        return [
            errors.requestType,
            errors.subscription,
            errors.cancellationReason,
            errors.cancellationDate,
            errors.plan,
            errors.commitment
        ].filter(Boolean);
    }

    get formErrors() {
        const errors = [...this.coreFormErrors];
        if (!this.confirmation) {
            errors.push('Confirm the details are correct.');
        }
        return errors;
    }

    handleSubmit() {
        if (this.formErrors.length) {
            this.showReview = false;
            this.markAllTouched();
            this.showValidation = true;
            this.focusValidation();
            return;
        }
        // Info and NewSubscription do not use a line. Send null rather than an
        // empty string so the Flow Apex action receives a null Id.
        if (this.requestType === 'Info' || this.requestType === 'NewSubscription') {
            this.clearSubscription();
        }
        if (!this.showPlanPicker) {
            this.clearPlanSelection();
        }
        this.showValidation = false;
        this.isSubmitting = true;
        this.dispatchEvent(new FlowNavigationNextEvent());
    }

    focusValidation() {
        setTimeout(() => {
            const target = this.firstInvalidTarget();
            if (target && typeof target.focus === 'function') {
                target.focus();
                if (typeof target.scrollIntoView === 'function') {
                    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                return;
            }
            const summary = this.template.querySelector('.validation-summary');
            if (summary) {
                summary.focus();
            }
        }, 0);
    }

    firstInvalidTarget() {
        const error = this.template.querySelector('.field-error[data-field]');
        if (!error) {
            return null;
        }
        const fieldName = error.dataset.field;
        if (fieldName === 'requestType') {
            return this.template.querySelector('.option[role="radio"]');
        }
        if (fieldName === 'subscription') {
            return this.template.querySelector('#service-line');
        }
        if (fieldName === 'cancellationDate') {
            return this.template.querySelector('#effective-date');
        }
        if (fieldName === 'cancellationReason') {
            return this.template.querySelector('#cancellation-reason');
        }
        if (fieldName === 'plan') {
            return this.template.querySelector('.plan-card[role="radio"]')
                || this.template.querySelector('.plan-picker');
        }
        if (fieldName === 'commitment') {
            return this.template.querySelector('lightning-combobox');
        }
        return null;
    }

    resetConfirmation() {
        if (this.confirmation) {
            this.emit('confirmation', false);
        }
    }

    clearSubscription() {
        if (this.subscriptionId !== null) {
            this.emit('subscriptionId', null);
        }
    }

    clearPlanSelection() {
        if (this.selectedProduct) {
            this.emit('selectedProduct', '');
        }
        if (this.selectedDevice) {
            this.emit('selectedDevice', '');
        }
        if (this.commitmentCode && this.commitmentCode !== 'NOCOMMIT') {
            this.emit('commitmentCode', 'NOCOMMIT');
        }
        this.plans = [];
        this.devices = [];
        this.commitments = [];
        this.price = null;
    }

    emit(name, value) {
        this[name] = value;
        this.dispatchEvent(new FlowAttributeChangeEvent(name, value));
    }
}

function asArray(value) {
    return Array.isArray(value) ? value : [];
}

function fieldValue(event) {
    if (event && event.target && event.target.value !== undefined) {
        return event.target.value;
    }
    if (event && event.detail && event.detail.value !== undefined) {
        return event.detail.value;
    }
    return '';
}

function field(record, apiName) {
    if (!record || !apiName) {
        return null;
    }
    let current = record;
    for (const part of String(apiName).split('.')) {
        if (current === null || current === undefined) {
            return null;
        }
        if (current.fields && current.fields[part]) {
            const wrapped = current.fields[part];
            current = wrapped.value !== undefined
                ? wrapped.value
                : wrapped.displayValue !== undefined
                    ? wrapped.displayValue
                    : null;
        } else {
            current = current[part];
        }
    }
    return current === undefined ? null : current;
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

function addDays(date, days) {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    result.setDate(result.getDate() + days);
    return result;
}

function isoDate(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function formatDate(date) {
    try {
        return new Intl.DateTimeFormat('en-US', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        }).format(date);
    } catch (error) {
        return isoDate(date);
    }
}

function formatDisplayDate(value) {
    const text = displayText(value);
    if (!text) {
        return '';
    }
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) {
        return text;
    }
    return formatDate(new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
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
