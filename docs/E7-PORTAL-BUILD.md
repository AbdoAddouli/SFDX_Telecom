# E7 portal build — LWC + Flow conversion (2026-11-23)

## Decision on the HTML wireframes

The current workspace HTML files (`docs/wireframes/home.html`, `docs/wireframes/login.html`,
`docs/wireframes/sign-up.html`, `docs/wireframes/index.html`, `docs/wireframes/track-requests.html`,
`docs/wireframes/submit-request.html`) are treated as the authoritative **design
reference**. They were not modified during this slice. `login.html` and `sign-up.html` remain
wireframes only: authentication and registration stay on standard Experience Cloud components.

## What was built

| Wireframe | Flow (data provider / intake) | LWC | Org FlowDefinition |
|---|---|---|---|
| `home.html` | `Portal_Home` | `portalHome` | `300bm00003SlpobAAB` |
| `index.html` | `Portal_My_Subscriptions` | `portalSubscriptions` | `300bm00003SlpocAAB` |
| `track-requests.html` | `Portal_Track_Requests` | `portalRequests` | `300bm00003SlpodAAB` |
| `submit-request.html` | `Portal_Request_Intake` | `portalRequestForm` | `300bm00003Sj113AAB` |

All four flows are active. The latest active versions are `301bm00003Lf675AAB`,
`301bm00003Lf676AAB`, `301bm00003Lf677AAB`, and `301bm00003Lf674AAB` respectively.
Deploy `0Afbm00000pNY5HCAW` completed successfully in `abdo@telecom.com`.

## Security and access model

- Every flow derives the customer context from `$User.ContactId`; no client-supplied
  `AccountId` or `ContactId` is accepted.
- Record collection inputs to the LWCs come from server-side Flow `Get Records` elements.
- `portalSubscriptions` uses the LDS `getRecords` wire adapter only for `Asset` details;
  the asset IDs come from the server-derived subscriptions, never from user input.
- No new Apex controller was added. `Portal_Request_Intake` continues to call the shared
  `LifecycleRequestService` Apex action with `Channel = Portal`.
- `ats_PortalUser` was deployed again with access to all four flows. Required fields are
  intentionally absent from permission-set FLS because the platform rejects FLS metadata on
  required fields; object access and non-required FLS remain as before.
- No portal/community user has been created and `ats_PortalUser` remains unassigned.

## Brand logo — CMS "Allo Logo" (2026-11-23)

The portal brand now uses the customer's CMS image instead of the plain `ALLO` text.

- CMS item: `ManagedContent` `20Ybm00000HbOcfEAF` ("Allo Logo", `sfdc_cms__image`),
  content key `MCH7CMTQ7MKZHA5EKTOCF3YWZCJQ`, variant `9Psbm00000LZ1l7CAD`
  (`IsPublished = true`), in the `Allo` space, published to the `Allo` community channel
  `0apbm0000098CoPAAU`. Backing file: `ContentVersion` `068bm00000ST5SPAA1` (PNG).
- Shared config: custom label `Allo_Portal_LogoUrl` holds the CMS delivery path
  `/sfsites/c/cms/delivery/media/MCH7CMTQ7MKZHA5EKTOCF3YWZCJQ`. Edit this one label to
  repoint every portal page at a different logo.
- Fallback: static resource `alloLogo` (`cacheControl = Public`) contains the same PNG
  pulled from the CMS-backed ContentVersion, so the brand still renders if the CMS delivery
  route is unavailable to the current session.
- `portalHome`, `portalSubscriptions`, and `portalRequests` render the brand as an `<img>`:
  CMS URL first, then the static resource on `onerror`, then the `ALLO` text if both fail.
  `logoUrl` is also a Flow-screen input so a page can override the source. `portalRequestForm`
  has no brand header (it is a form screen), so it is unchanged.
- Deploy `0Afbm00000pNv1qCAC` succeeded (label + static resource + 3 LWC bundles, 0 errors).
- Note: the CMS delivery route and the raw content domain both require a live site session,
  so guest rendering cannot be verified with standalone HTTP calls; it resolves once the
  pages run inside the site. The public static-resource fallback guarantees the logo shows.

## Experience Cloud page assembly still required

The metadata is deploy-ready, but the site pages themselves are not yet assembled. In
Experience Builder for `Allo`:

1. Create pages with URL paths `home`, `subscriptions`, `requests`, and `submit-request`.
2. On each page add a **Flow** component and select the matching flow from the table above.
3. Add navigation items to those four pages; keep the site header/nav consistent with the
   wireframes.
4. Leave the standard **Login** and **Sign Up** components on the auth pages.
5. Publish the site, then create a portal test user, assign `ats_PortalUser`, link the user to
   a Contact, and run the E7 exit gate.

The LWC navigation links default to the relative paths `home`, `subscriptions`, `requests`,
and `submit-request`, so they resolve correctly from those page URLs. Each link path is also
exposed as a Flow-screen input if a different site URL structure is needed.

## Verification already completed

- Tooling API: `portalHome`, `portalRequestForm`, `portalRequests`, and `portalSubscriptions`
  bundles exist.
- `FlowDefinitionView`: all four portal flows are active with `ActiveVersionId` =
  `LatestVersionId`.
- `SetupEntityAccess`: `ats_PortalUser` has four `FlowDefinition` grants.
- No Apex was changed; the Apex baseline remains 257/257.

## Remaining work

- Assemble and publish the Experience Cloud pages.
- Get explicit approval before creating any portal/community user.
- Link the portal user to a Contact and assign `ats_PortalUser`.
- Add IDOR/FLS tests and run the exit gate: customer cancels → advisor sees it in the 360° view.
- Keep all E8 live flags off until real endpoints, auth, and consumers are supplied.
