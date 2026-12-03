import { LightningElement, api } from 'lwc';
import createNewServiceRequest from '@salesforce/apex/PublicServiceRequestService.createNewServiceRequest';
import getPublicPlans from '@salesforce/apex/PublicServiceRequestService.getPublicPlans';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

const FALLBACK_PLAN_NAMES = [
    'Mobile 5 GB',
    'Mobile 20 GB',
    'Mobile 50 GB',
    'Mobile 100 GB',
    'Fiber 20 Mb + Landline',
    'Fiber 100 Mb + Landline'
];

export default class PortalStartService extends LightningElement {
    @api homeUrl = '/';
    @api loginUrl = '/login';
    @api signupUrl = '/SelfRegister';

    fullName = '';
    mobile = '';
    email = '';
    cityRegion = '';
    desiredPlan = '';
    preferredStartDate = '';
    notes = '';

    plans = [];
    plansByValue = {};
    plansLoading = true;
    pricingUnavailable = false;
    selectedPlan = null;

    isSubmitting = false;
    success = false;
    errorMessage = '';

    logoFailedOver = false;
    logoBroken = false;

    connectedCallback() {
        this.loadPlans();
    }

    get planOptions() {
        return this.plans.map((plan) => ({ label: plan.label, value: plan.value }));
    }

    get selectedPlanPriceLabel() {
        if (!this.selectedPlan
            || !this.selectedPlan.priceAvailable
            || this.selectedPlan.monthlyPrice === null
            || this.selectedPlan.monthlyPrice === undefined) {
            return '';
        }
        return `Indicative price: ${this.formatPrice(
            this.selectedPlan.monthlyPrice,
            this.selectedPlan.currencyCode
        )} / month`;
    }

    get selectedPlanName() {
        return this.selectedPlan ? this.selectedPlan.name : '';
    }

    get showPricingUnavailable() {
        return !this.plansLoading && this.pricingUnavailable;
    }

    async loadPlans() {
        try {
            const plans = await getPublicPlans();
            const mapped = (plans || []).map((plan) => this.toPlanOption(plan));
            if (mapped.length === 0) {
                throw new Error('No public plans returned.');
            }
            this.setPlans(mapped);
            this.pricingUnavailable = !mapped.some((plan) => plan.priceAvailable);
        } catch (err) {
            this.setPlans(this.fallbackPlans());
            this.pricingUnavailable = true;
        } finally {
            this.plansLoading = false;
        }
    }

    toPlanOption(plan) {
        const value = plan.productCode || plan.name;
        const price = plan.priceAvailable
            ? this.formatPrice(plan.monthlyPrice, plan.currencyCode)
            : '';
        return {
            value,
            name: plan.name,
            productCode: plan.productCode || null,
            priceAvailable: plan.priceAvailable === true,
            monthlyPrice: plan.monthlyPrice,
            currencyCode: plan.currencyCode,
            label: price ? `${plan.name} — from ${price}/month` : plan.name
        };
    }

    fallbackPlans() {
        return FALLBACK_PLAN_NAMES.map((name) => ({
            value: name,
            name,
            productCode: null,
            priceAvailable: false,
            monthlyPrice: null,
            currencyCode: null,
            label: name
        }));
    }

    setPlans(plans) {
        this.plans = plans;
        this.plansByValue = {};
        this.plans.forEach((plan) => {
            this.plansByValue[plan.value] = plan;
        });
        if (this.desiredPlan && !this.plansByValue[this.desiredPlan]) {
            this.desiredPlan = '';
            this.selectedPlan = null;
        }
    }

    formatPrice(value, currency) {
        if (value === null || value === undefined || value === '') {
            return '';
        }
        const amount = Number(value);
        if (!Number.isFinite(amount)) {
            return '';
        }
        const code = currency || 'USD';
        try {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: code,
                currencyDisplay: 'code',
                maximumFractionDigits: 2
            }).format(amount);
        } catch (err) {
            return `${amount.toFixed(2)} ${code}`;
        }
    }

    get showLogo() {
        return !this.logoBroken;
    }
    get logoSrc() {
        if (this.logoFailedOver) return LOGO_FALLBACK;
        return CMS_LOGO_URL || LOGO_FALLBACK;
    }
    handleLogoError() {
        if (this.logoFailedOver) this.logoBroken = true;
        else this.logoFailedOver = true;
    }

    handleFullName(e) {
        this.fullName = e.target.value;
    }
    handleMobile(e) {
        this.mobile = e.target.value;
    }
    handleEmail(e) {
        this.email = e.target.value;
    }
    handleCityRegion(e) {
        this.cityRegion = e.target.value;
    }
    handleDesiredPlan(e) {
        this.desiredPlan = e.detail.value;
        this.selectedPlan = this.plansByValue[this.desiredPlan] || null;
    }
    handlePreferredStartDate(e) {
        this.preferredStartDate = e.target.value;
    }
    handleNotes(e) {
        this.notes = e.target.value;
    }

    async handleSubmit() {
        this.errorMessage = '';
        const invalidField = Array.from(this.template.querySelectorAll('lightning-input, lightning-combobox'))
            .find((input) => {
                try {
                    return typeof input.reportValidity === 'function' && !input.reportValidity();
                } catch (error) {
                    return false;
                }
            });
        if (!this.fullName || !this.mobile || !this.email || !this.cityRegion || !this.desiredPlan || invalidField) {
            this.errorMessage = 'Please complete all required fields.';
            if (invalidField && typeof invalidField.focus === 'function') {
                invalidField.focus();
            }
            return;
        }
        this.isSubmitting = true;
        try {
            await createNewServiceRequest({
                input: {
                    fullName: this.fullName,
                    mobile: this.mobile,
                    email: this.email,
                    cityRegion: this.cityRegion,
                    desiredPlan: this.selectedPlan ? this.selectedPlan.name : this.desiredPlan,
                    planCode: this.selectedPlan ? this.selectedPlan.productCode : null,
                    preferredStartDate: this.preferredStartDate || null,
                    notes: this.notes || null
                }
            });
            this.success = true;
        } catch (err) {
            const msg =
                err && err.body && err.body.message
                    ? err.body.message
                    : 'Unable to submit your request. Please try again.';
            this.errorMessage = msg;
        } finally {
            this.isSubmitting = false;
        }
    }
}
