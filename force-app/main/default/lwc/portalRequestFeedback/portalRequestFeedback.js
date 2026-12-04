import { LightningElement, api } from 'lwc';
import { FlowNavigationNextEvent } from 'lightning/flowSupport';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

const VARIANTS = new Set(['validation', 'failed', 'error', 'noCustomer', 'disabled']);

const VARIANT_COPY = {
    validation: {
        eyebrow: 'Check your request',
        icon: '!',
        tone: 'warn'
    },
    failed: {
        eyebrow: 'Request not submitted',
        icon: '!',
        tone: 'error'
    },
    error: {
        eyebrow: 'Something went wrong',
        icon: '!',
        tone: 'error'
    },
    noCustomer: {
        eyebrow: 'Account link needed',
        icon: 'i',
        tone: 'info'
    },
    disabled: {
        eyebrow: 'Requests unavailable',
        icon: '!',
        tone: 'warn'
    }
};

export default class PortalRequestFeedback extends LightningElement {
    @api variant = 'error';
    @api title = '';
    @api message = '';
    @api detail = '';
    @api contactName = '';
    @api homeUrl = '/';
    @api subscriptionsUrl = '/subscription';
    @api requestsUrl = '/requests';
    @api submitUrl = '/submit-a-request';
    @api logoutUrl = '/secur/logout.jsp?retUrl=%2Flogin';
    @api logoUrl = CMS_LOGO_URL;

    logoFailedOver = false;
    logoBroken = false;

    get normalizedVariant() {
        return VARIANTS.has(this.variant) ? this.variant : 'error';
    }

    get copy() {
        return VARIANT_COPY[this.normalizedVariant];
    }

    get cardClass() {
        return `feedback-card tone-${this.copy.tone}`;
    }

    get displayTitle() {
        return (this.title || '').trim() || 'Something went wrong';
    }

    get displayMessage() {
        return (this.message || '').trim() || 'Nothing has been submitted. Please try again.';
    }

    get showDetail() {
        return Boolean((this.detail || '').trim());
    }

    get displayDetail() {
        return (this.detail || '').trim();
    }

    get primaryIsFlowNext() {
        return this.normalizedVariant === 'validation';
    }

    get primaryLabel() {
        if (this.normalizedVariant === 'validation') {
            return 'Back to request';
        }
        if (this.normalizedVariant === 'failed' || this.normalizedVariant === 'error') {
            return 'Try again';
        }
        return 'Back to home';
    }

    get primaryHref() {
        return this.normalizedVariant === 'failed' || this.normalizedVariant === 'error'
            ? this.submitUrl
            : this.homeUrl;
    }

    get secondaryLabel() {
        return this.normalizedVariant === 'noCustomer' || this.normalizedVariant === 'disabled'
            ? 'Log out'
            : 'Back to home';
    }

    get secondaryHref() {
        return this.normalizedVariant === 'noCustomer' || this.normalizedVariant === 'disabled'
            ? this.logoutUrl
            : this.homeUrl;
    }

    get footnote() {
        if (this.normalizedVariant === 'validation') {
            return 'Your details are still in the form. Nothing has been submitted.';
        }
        if (this.normalizedVariant === 'noCustomer') {
            return 'Your portal user must be linked to a customer contact before requests can be submitted.';
        }
        if (this.normalizedVariant === 'disabled') {
            return 'No request or Case was created. Try again when portal requests are available.';
        }
        return 'Nothing has been submitted. If this keeps happening, contact operations with the details above.';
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

    handlePrimary() {
        if (!this.primaryIsFlowNext) {
            return;
        }
        this.dispatchEvent(new FlowNavigationNextEvent());
    }
}
