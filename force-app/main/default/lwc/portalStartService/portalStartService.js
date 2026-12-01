import { LightningElement, api } from 'lwc';
import createNewServiceRequest from '@salesforce/apex/PublicServiceRequestService.createNewServiceRequest';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

export default class PortalStartService extends LightningElement {
    @api homeUrl = '/';
    @api logoutUrl = '/secur/logout.jsp?retUrl=%2Flogin';

    fullName = '';
    mobile = '';
    email = '';
    cityRegion = '';
    desiredPlan = '';
    preferredStartDate = '';
    notes = '';

    get planOptions() {
        return [
            { label: 'Mobile 5 GB', value: 'Mobile 5 GB' },
            { label: 'Mobile 20 GB', value: 'Mobile 20 GB' },
            { label: 'Mobile 50 GB', value: 'Mobile 50 GB' },
            { label: 'Mobile 100 GB', value: 'Mobile 100 GB' },
            { label: 'Fiber 20 Mb + Landline', value: 'Fiber 20 Mb + Landline' },
            { label: 'Fiber 100 Mb + Landline', value: 'Fiber 100 Mb + Landline' }
        ];
    }

    isSubmitting = false;
    success = false;
    errorMessage = '';

    logoFailedOver = false;
    logoBroken = false;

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
    }
    handlePreferredStartDate(e) {
        this.preferredStartDate = e.target.value;
    }
    handleNotes(e) {
        this.notes = e.target.value;
    }

    async handleSubmit() {
        this.errorMessage = '';
        if (!this.fullName || !this.mobile || !this.email || !this.cityRegion || !this.desiredPlan) {
            this.errorMessage = 'Please complete all required fields.';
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
                    desiredPlan: this.desiredPlan,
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
