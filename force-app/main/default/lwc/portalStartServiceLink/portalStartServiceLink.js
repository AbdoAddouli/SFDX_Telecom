import { LightningElement, api } from 'lwc';

/**
 * Small cross-link prompting a visitor who is not a customer yet to request
 * service. Used on the login page and on the standard self-registration page.
 */
export default class PortalStartServiceLink extends LightningElement {
    @api startServiceUrl = '/start-service';
    @api message = 'Not a customer yet?';
    @api label = 'Request to start service';
}
