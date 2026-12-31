---
title: What AdTo does not do
description: The limits of AdTo's attribution and analytics, stated plainly, so you can decide whether it fits before you integrate.
sidebar:
  order: 4
---

AdTo does deep linking and install attribution for your own links. This page lists what it does not do, so nobody finds out after integrating.

## Ad networks and Apple's frameworks

- **No SKAdNetwork or AdAttributionKit attribution.** AdTo's installs and credit never come from them, and the SDKs set no conversion values. AdTo can show Apple's own reports beside your numbers, by ad network: see [Apple ad reports](/guides/apple-ad-reports/).
- **No ad-network clicks, and postbacks to two networks only.** AdTo accepts no server-to-server click or impression feed from ad networks. AdTo sends no postbacks to Google Ads or any other network except [Meta](/guides/send-installs-to-meta/) (installs and, if you turn them on, sign-ups, purchases and your app's own events) and [TikTok](/guides/send-website-actions-to-tiktok/) (website actions, never installs), each only once you connect it. It attributes installs through AdTo links, Apple Ads' AdServices token or Meta's Android install referrer. Why, and when this would change: [Design decisions](/start/design-decisions/) (27).
- **Two ad-platform signals only.** The Apple Search Ads token (AdServices, resolved with Apple) and Meta's on-device install referrer from the Facebook and Instagram apps, which the SDK reads on Android when the app has a Facebook App ID (`AdtoConfig.fbAppId`, else the one saved in the dashboard under Integrations → Meta). The referrer credits the AdTo link it names. With the app's [Meta key](/dashboard/apps/#meta-ads), an install from a Meta ad that no link is credited for is [reported as Meta's](/api/clicks-and-installs/#ad-networks).
- **Advertising identifiers only on request, and never matched on.** The core SDKs never read the GAID or the IDFA and never show the App Tracking Transparency prompt; an app that wants them passes a provider (`advertisingIdProvider`; in Flutter, usually the separate `flutter_adto_adid` package) and asks for tracking itself. The server stores the id apart, per install; attribution never uses it. Only the device's data export reads it. There is no identity graph and no cross-app or cross-account identity: device ids are vendor-scoped and stay inside one account.

## Probabilistic matching

AdTo tries deterministic signals first: the store install referrer on Android, the pasteboard and the paste button on iOS, Meta's referrer, and Apple Search Ads. Only when none of them names a click does it fall back to a **probabilistic match**: a scored comparison of the install with recent mobile web clicks from the same hashed IP address and device family. See [How attribution works](/start/how-attribution-works/).

- **It can be wrong.** Two phones of the same model on one Wi-Fi network look alike. AdTo credits a probabilistic match only at high confidence and credits nobody when taps on different links tie, but a confident match is still a guess, not proof.
- **It is time-bound.** Candidates are clicks from the last 24 hours when the device model or the screen profile can be compared and the install is not on a cellular network, and from the last 2 hours otherwise. Both windows are deployment settings, and the short one can be set per app.
- **Apple's rules.** Apple's user-privacy rules for developers prohibit fingerprinting, meaning deriving data from a device, its configuration included, to identify it, whatever the user consented to. AdTo's match compares a salted IP hash, the device model, OS version, language, screen size and network inside one account. By default it also records the device's text size, dark mode, Increase Contrast and Reduce Motion settings and its UTC offset, on the tap and on the install, and compares them for no points, together with the language's region and, on Android, the WebView build in the user agent. Those are device configuration, read to tell phones apart, which is what Apple's rule names. Nothing is combined into an identifier and nothing is matched across accounts, but whether this is acceptable for your app is your call, and the App Store review risk is yours. On iOS the pasteboard read, the paste button and Apple Search Ads are the deterministic paths; prefer them.
- **Accessibility settings can be health data.** Increase Contrast, Reduce Motion and a large text size can suggest a disability, which EU data-protection law may treat as health data. An app that cannot carry that leaves the SDK's device tier out (the app then sends none of the four settings, but still sends its UTC offset, like its time zone) or turns **Probabilistic match** off (the fingerprint never runs, nothing is compared, and the app's interstitial and tap-to-store pages stop reading the settings). Leaving out the device tier alone does not change the link pages: they still record the settings on the tap. See [Device data and privacy](/sdk/device-data-and-privacy/#device-settings).
- **The probabilistic match can be turned off per app.** On the Apps page, Advanced, **Probabilistic match** off means the app's installs are matched by deterministic signals only (store referrer, copied link, Meta referrer) and the comparison never runs, not even as a shadow. The [fraud rules](/start/fraud-rules/) an app blocks are a different setting: they refuse credit to installs that trip them.

## Attribution model

- **No multi-touch.** Each install is credited to at most one click, and each event to one link: the link that last re-opened the app, inside its app's re-engagement window (7 days by default), else the install's link. A user who reinstalls is matched again like any install, carries `is_reinstall: true` and is left out of the Installs count, unless it comes [after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install).
- **Uninstalls on Android only, and only through your own Firebase project.** AdTo cannot see an app leave a phone. On Android, a Cloud Function in your Firebase project reports Firebase's `app_remove` event to AdTo ([Uninstall tracking](/guides/uninstall-tracking/)). iOS has no such signal, so an iOS uninstall is never counted. AdTo sends no silent push to test whether an app is still installed, and gives a count through its analytics query, not an uninstall rate.
- **A link's own parameters survive an install only within limits.** A deferred install gets the tapped URL's own parameters back as `click_params.query` (on `routing` at medium confidence), without its `utm_*` keys and only up to a size limit; a key or value that is too long is dropped. An app opened through its URL scheme gets the route's URL, without them. Carry an in-app route in `adto_deeplink`. See [URL parameters](/links/url-parameters/#your-own-parameters).

## Analytics and data

- **Detail is kept for the retention window only.** Per-link totals survive it in the daily rollups, but raw taps, installs, opens and events older than `RETENTION_DAYS` (400 by default) are deleted once the rollups hold their day, so breakdowns by country, referrer, campaign or device model cover that window. See [Scheduled jobs and retention](/guides/scheduled-jobs-and-retention/).
- **Revenue is the app's word unless a store confirms it.** A purchase the app reports is stored as sent, unless it carries a StoreKit 2 transaction (`appStoreJws`) or arrives through the App Store's or Google Play's notifications. Google Play renewals are not recorded from Play's notifications, which carry no price. Amounts are converted to the account's base currency with daily rates: the ECB's, and the exchange-api feed's for the currencies the ECB does not publish.
- **Breakdowns take at most two dimensions at a time,** and the raw export leaves out IP addresses and user agents. See [Export](/api/export/).

## Platform and hosting

- **The native iOS and Android SDKs are betas.** [iOS](/ios/) (Swift) and [Android](/android/) (Kotlin and Java) are at `1.0.0-beta.1`: their APIs can still change, and they were not tried on real phones or with installs from a store. The other SDKs are for [Flutter](/sdk/installation/), on [pub.dev](https://pub.dev/packages/flutter_adto), and [React Native and Expo](/react-native/), on [npm](https://www.npmjs.com/package/react-native-adto), plus `adto.js` for your own web pages ([Web pixel](/sdk/web/)).
- **Three roles, no single sign-on.** A team has owners, members and viewers; everyone signs in with their own email and password or Google. There is no SAML, SCIM or per-app permission.

The design choices behind several of these limits, and the alternatives that were rejected, are in [Design decisions](/start/design-decisions/).
