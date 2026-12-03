import { LightningElement, api } from 'lwc';
import CMS_LOGO_URL from '@salesforce/label/c.Allo_Portal_LogoUrl';
import LOGO_FALLBACK from '@salesforce/resourceUrl/alloLogo';

export default class PortalLoginShell extends LightningElement {
    @api homeUrl = 'home';
    @api signupUrl = '/SelfRegister';
    @api startServiceUrl = '/start-service';
    @api logoUrl = CMS_LOGO_URL;

    language = 'EN';
    logoFailedOver = false;
    logoBroken = false;

    get languageLabel() {
        return this.language === 'FR' ? 'FR | EN' : 'EN | FR';
    }

    toggleLanguage() {
        this.language = this.language === 'FR' ? 'EN' : 'FR';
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
}
