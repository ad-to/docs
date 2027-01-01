---
title: Migrate from Firebase Dynamic Links
description: Firebase Dynamic Links shut down on January 11, 2027. Move to AdTo by importing your Firebase export or creating your links again, replacing the old URLs, and mapping FDL concepts onto AdTo.
sidebar:
  order: 1
---

Firebase Dynamic Links shut down on January 11, 2027; [Google's deprecation FAQ](https://firebase.google.com/support/dynamic-links-faq) has the details. Links return a 404 from that day, gradually at first, until every request fails. This guide maps what you have in Firebase Dynamic Links (FDL) onto AdTo and ends with a migration checklist. It assumes the hosted service: the API at `https://api.adto.app` and links at `https://{username}.adto.app/{slug}`.

Still deciding whether AdTo fits? The [Firebase Dynamic Links alternative](https://adto.app/firebase-dynamic-links-alternative) page compares the two job by job and says when another tool fits better.

## Migration action plan

Do these five steps in order.

1. **Find your Firebase export.** If you exported your links before the shutdown, use that file. If you did not, try [Google Takeout](https://firebase.google.com/support/guides/export-dynamic-links) now. Google's FAQ says link metadata is marked for deletion on January 11, 2027, and does not say whether the export still works after the shutdown. The export is one CSV per domain and can take up to a day. Links your app or server created with the SDK or REST API are included only if you select them under **Advanced**. Do not wait for it: you can also create your links again without a file.
2. **Sign up and register the app.** [Create an AdTo account](https://dashboard.adto.app/login?tab=signup&utm_source=docs&utm_medium=page), register the app, and add the AdTo link host to Associated Domains and the Android intent filter. See the [Quickstart](/start/quickstart/).
3. **Import the FDL export, or create the links again.** With a file: on the Links page, **Import CSV**, choose **Firebase Dynamic Links export**. Read [Importing an FDL export](#importing-an-fdl-export) and the warnings under it before you move any DNS. Without a file, create the links in the dashboard or through the [Links API](/api/links/), with the same slugs where you know them.
4. **Ship a build with the AdTo SDK.** It replaces the FDL SDK. If your mobile app handles Firebase Auth email links through FDL, migrate those links to a Firebase Hosting domain in the same release. AdTo links cannot replace Firebase Auth email links. See [Switch your app and domain](#switch-your-app-and-domain).
5. **Replace published URLs and test.** Switch every `page.link` URL you control. We recommend turning on **iOS tap-to-store** under Advanced on the Apps page. For App Store links, iPhone visitors without the app then see a page with a button that copies the link and opens the App Store. If they decline the paste on first launch, AdTo falls back to the fingerprint. Test a tap, install and first open on a physical device. See [Deterministic attribution](/sdk/deterministic-attribution/).

## Importing an FDL export

**Import CSV** on the Links page reads a CSV in the browser, shows the first rows with notes, and creates the links 100 at a time through `POST /api/admin/links/bulk`; a row that fails (most often a slug that exists already) is listed with its line number and the others are still created. The **Firebase Dynamic Links export** preset reads these columns, matched case-insensitively with spaces or hyphens as underscores:

| Column | Becomes |
|---|---|
| `short link` (also `shortlink`, `short dynamic link`) | the slug: the URL's last path segment, `abc` for `https://acme.page.link/abc` |
| `link` (also `deep link`) | `target`, and its path and query (without the leading `/`) as the iOS and Android deep-link path |
| `ofl` | `fallback_url`, the desktop destination |
| `ifl` | `ios_redirect_url`, the link's custom URL for iOS visitors without the app. A saved iOS URL on the link or a rule, or `adto_redirect_ios` on the tapped URL, also triggers the Safari touch check for iPads in desktop mode. |
| `afl` | `android_redirect_url`, where an Android phone without the app goes |
| `st`, `sd`, `si` | `og_title`, `og_description` (150 characters each), `og_image_url` |
| `name` (also `link name`) | `label` |
| `utm_source` … `utm_content` | the link's UTM values |
| `apn`, `ibi` | not imported: the link uses your app from the Apps page |

The **AdTo columns** preset takes headers named like the [create fields](/api/links/#create-a-link) instead (`slug`, `target`, `campaign`, `external_id` and so on). If your app reads the whole FDL `link` URL rather than a path, set the deep-link paths yourself after the import, or keep the URL in `metadata`. From a script, send up to 100 links per call to `POST /api/v1/links/bulk`. Either way the old suffixes become the slugs, the former `link` destination the `target`, and its path the in-app route.

**Warnings before you import or move DNS:**

- **`page.link` domains cannot be transferred.** Those domains belong to Google. They cannot be kept, transferred or pointed at AdTo. Recreate the links on `{username}.adto.app` or on a custom domain of your own, and replace every published `page.link` URL.
- **Custom domains require Growth or Scale.** A subdomain of your own that serves FDL links, such as `links.yourbrand.com`, can move to AdTo as a [custom domain](/links/custom-domains/) on Growth, Scale and custom plans. Free and Starter links live on `{username}.adto.app`.
- **Multi-segment paths shorten to a single segment.** Import uses the last path segment as the slug. `links.yourbrand.com/spring` keeps its path. `links.yourbrand.com/promo/spring` imports as `links.yourbrand.com/spring`. A few slugs are reserved (`healthz`, `readyz`, `bulk`, `upsert`, and any starting with `ext_` or `r-`). Check every path in your export, and any rows the import refuses, before you move DNS: the preview shows only the first rows.

## Switch your app and domain

FDL links return a 404 from January 11, 2027, gradually at first, until every request fails. If an old link still opens, it will stop too: do not rely on it.

- In the app, handle AdTo links with the AdTo SDK. Remove the FDL SDK (`firebase_dynamic_links` or `@react-native-firebase/dynamic-links`) once your Firebase Auth email links no longer use it. [Google's FAQ](https://firebase.google.com/support/dynamic-links-faq) lists what each FDL call returns after the shutdown. It says the SDKs themselves do not crash your app, but your code must handle the changed responses.
- Point new campaigns at AdTo links, and replace the FDL URLs you already shared wherever you control them.
- A custom hostname can point to only one service at a time. Once its DNS points at AdTo, Firebase serves nothing on it, Auth email links included. Import or create your links first and check them on `{username}.adto.app`. Then move the domain: follow [Custom domains](/links/custom-domains/) and switch the DNS last: remove the domain's Firebase A or AAAA records and add the CNAME. AdTo supports one custom domain per account, so do not add a new subdomain if you plan to move the old one. If you add a new subdomain and later replace it with the old one, the links you shared on the new one stop working.
- Firebase Auth still supports email-link sign-in, password reset and email verification. Web apps are unaffected. For mobile apps that use FDL for these actions, upgrade to the latest Firebase Authentication SDKs and follow Google's guides for [iOS](https://firebase.google.com/docs/auth/ios/email-link-migration) (11.8.0 or newer) and [Android](https://firebase.google.com/docs/auth/android/email-link-migration) (23.2.0 or newer) to use a Firebase Hosting domain. If Auth email links use the domain you want to move to AdTo, switch them to another Firebase Hosting domain before you change its DNS, or they stop working. Google's iOS and Android guides still show an older shutdown date; the [FAQ](https://firebase.google.com/support/dynamic-links-faq) has the current one. Ship this update soon: after the shutdown, these actions stop working in older app versions that still rely on FDL.

## Concepts

| Firebase Dynamic Links | AdTo | Notes |
|---|---|---|
| Firebase project | Account: one username, an account key for servers and SDK keys for apps | The username is the link subdomain. See [Concepts](/start/concepts/). |
| Dynamic link domain (`*.page.link` or your own) | `https://{username}.adto.app`, or a subdomain of your own as a [custom domain](/links/custom-domains/), on Growth, Scale and custom plans | One subdomain per account, and at most one custom domain. |
| Short dynamic link | Link: `slug` plus stored routing | You choose the slug (`[A-Za-z0-9_-]`, up to 128 characters), or leave it out for a generated one of 5 random letters and digits, like the `SHORT` suffix. Slugs are unique across permanent and temporary links. |
| `suffix.option: UNGUESSABLE` | A long random `slug` of your own, such as 17 random letters and digits | A generated slug is 5 characters: short, not unguessable. A [temporary link](/links/temporary-links/) also stops working after `ttlSeconds` (60 seconds to 30 days). |
| Long dynamic link (every parameter in the URL) | No equivalent. Every link is stored. Per-tap overrides go in `adto_*` query parameters. | See [URL parameters](/links/url-parameters/). |
| App registered in Firebase | App on the Apps page | Package, SHA-256 fingerprints, bundle ID, Team ID, store URLs, custom schemes. See [Apps](/dashboard/apps/). |
| Automatic `assetlinks.json` and AASA | Generated from the registered apps and served on `https://{username}.adto.app/.well-known/` | See [Platform setup](/sdk/platform-setup/). |
| Link analytics (`getLinkStats`) | Overview and Links in the dashboard; `click_count` on `GET /api/v1/links`; installs, opens, leads and revenue per link from the MCP `analytics` tool or the raw export | See [Overview](/dashboard/overview/) and [Export raw data](/api/export/). |
| Deferred deep link on first open | Install verdict: `onAppInstalled` with `matched`, `routing`, `deepLink`, `link` and `customParameters` | See [Install attribution](/sdk/install-attribution/). |

## URL parameters

FDL encoded routing in the URL. AdTo stores routing on the link and on the app and reads a small set of `adto_*` overrides at tap time.

| FDL parameter | AdTo | Where it lives |
|---|---|---|
| `link` (the deep link and the web fallback) | Two things. In the app the SDK hands you the `slug`, the link's `metadata` and the `deep_link` route, not a URL. On the web the link's `target` is the last mobile fallback and the "Continue to" destination on the desktop QR page. | Link `target`, `metadata`, `ios_deep_link_path`, `android_deep_link_path` |
| `apn` | `android_package`, plus the SHA-256 fingerprints for App Links | App |
| `afl` (Android fallback) | `adto_redirect_android` on the shared URL, or the link's `android_redirect_url` | URL, link |
| `amv` (minimum Android version) | No equivalent | |
| `ibi` | `ios_bundle_id` and `ios_team_id` (both are needed for Universal Links) | App |
| `ifl` (iOS fallback) | `adto_redirect_ios` on the shared URL, or the link's `ios_redirect_url` | URL, link |
| `ius` (iOS custom scheme) | `ios_app_scheme` | App |
| `ipfl`, `ipbi` (iPad fallback and bundle) | No equivalent. An iPad with a mobile user agent is routed as iOS. iPadOS Safari in desktop mode uses a touch check when the app is set up for iOS or an iOS URL is set on the link, on any rule, or via `adto_redirect_ios` on the tapped URL. After the check identifies an iPad, normal iOS routing and rule matching apply. | |
| `isi` (App Store ID) | `ios_store_url`, for example `https://apps.apple.com/app/id<isi>` | App |
| `imv` (minimum iOS version) | No equivalent | |
| `efr` (skip the app preview page) | AdTo has no URL parameter for skipping the preview page. Its [mobile delivery rules](/links/how-a-tap-is-routed/#mobile-delivering-it) determine when a tap gets a redirect, the interstitial or the iOS tap-to-store page. | App, Advanced |
| `ofl` (other platforms fallback) | The link's `fallback_url`, or `adto_fallback` on the shared URL. Without either, desktop visitors get the branded QR page. | Link, URL |
| `st`, `sd`, `si` (social meta tags) | `og_title`, `og_description`, `og_image_url` on the link; the app's values are the defaults. Titles and descriptions are limited to 150 characters. | Link, app |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content` | Same names. Stored on every click as given. `utm_campaign` and `utm_source` feed the Overview campaign and source charts. | URL |
| `at`, `ct`, `mt`, `pt` (App Store analytics) | Put them on the App Store URL itself (`ios_store_url`, or the link's `ios_redirect_url`). AdTo keeps an existing `ct`. To name campaigns automatically, save the [App Store provider token](/dashboard/apps/#app-store-campaign-counts) and omit `ct`. | App, link |
| `d=1` (debug view) | `GET /api/v1/resolve/{username}/{slug}`, public, no key | API |

Two routing differences to plan for:

- On a phone without the app, the app's `fallback_url` outranks the link's `target`. The order is custom redirect, store URL, app fallback, link target. See [How a tap is routed](/links/how-a-tap-is-routed/).
- Desktop visitors are never redirected to the target automatically. Without a `fallback_url` or `adto_fallback` they get the QR page, which offers "Continue to <host>" as a button.

## The REST API

| FDL REST API | AdTo |
|---|---|
| `POST https://firebasedynamiclinks.googleapis.com/v1/shortLinks` | `POST /api/v1/links` (permanent), `POST /api/v1/links/bulk` (up to 100 at once) or `POST /api/v1/temp-links` (temporary) |
| `dynamicLinkInfo.domainUriPrefix` | Implicit: `https://{username}.adto.app` |
| `dynamicLinkInfo.link` | `target` (web fallback) plus `ios_deep_link_path` and `android_deep_link_path` (in-app route) |
| `androidInfo.androidPackageName`, `iosInfo.iosBundleId`, `iosInfo.iosAppStoreId` | Set once on the app, not per link |
| `androidInfo.androidFallbackLink`, `iosInfo.iosFallbackLink` | `android_redirect_url` and `ios_redirect_url` on the link, or `adto_redirect_android` and `adto_redirect_ios` per tap |
| `socialMetaTagInfo` | `og_title`, `og_description`, `og_image_url` |
| `analyticsInfo.googlePlayAnalytics` | The link's own `utm_*` fields (added to its web destinations), or `utm_*` on the URL you share |
| `suffix.option` | Your own `slug`, or none for a generated one of 5 random letters and digits (`SHORT`); a long random slug of your own for `UNGUESSABLE` |
| API key in the query string | `Authorization: Bearer adto_…` plus the request signature |
| `GET …/v1/{shortLink}/linkStats` | `GET /api/v1/links` returns `click_count` per link; installs and opens per link come from the MCP [`analytics` tool](/guides/automation-and-agents/#mcp-server) or the [raw export](/api/export/), with the account key |

Every `/api/v1` call except `resolve` is signed with an HMAC of the key it sends. The [Automation and agents](/guides/automation-and-agents/) guide has a verified shell helper; the [API overview](/api/overview/) has the scheme. Field names and validation are on [Links API](/api/links/).

## Swift and Kotlin apps

The iOS and Android SDKs are in beta. See how to handle links and read the install on [iOS](/ios/#handle-links) and [Android](/android/#handle-links).

## The Flutter plugin

| `firebase_dynamic_links` | `flutter_adto` |
|---|---|
| `FirebaseDynamicLinks.instance.getInitialLink()` | `adto.getInitialLink()` |
| `FirebaseDynamicLinks.instance.onLink.listen(...)` | `adto.onLinkClick.listen(...)` |
| `PendingDynamicLinkData.link` (a `Uri`) | `AdtoLinkClick`: `slug`, `username`, `linkResolution?.target`, `linkResolution?.deepLinkPath`, `clickParams` |
| `PendingDynamicLinkData.utmParameters` | `click.queryParameters` and `click.queryParameter('utm_source')` on the tapped URL |
| `getDynamicLink(uri)` | `adto.resolveLink(username, slug)` |
| `buildShortLink(DynamicLinkParameters(...))` | `adto.createLink(slug: ..., target: ..., ...)` and `adto.createTempLink(...)` |
| `buildLink(...)` (long link) | No equivalent |
| First open after an install from a link | `adto.onAppInstalled`; `adto.currentAppInstall` and `adto.getAttributionData()` for later reads |

```dart title="Before: firebase_dynamic_links"
final data = await FirebaseDynamicLinks.instance.getInitialLink();
if (data != null) _open(data.link);
FirebaseDynamicLinks.instance.onLink.listen((data) => _open(data.link));
```

```dart title="After: flutter_adto"
import 'package:flutter_adto/flutter_adto.dart';

final adto = FlutterAdto();

Future<void> start() async {
  // Subscribe first: the stream also delivers the link that opened the app.
  adto.onLinkClick.listen(_open);
  adto.onAppInstalled.listen((install) {
    final route = install.routing?.deepLink ?? install.deepLink;
    if (route != null) _openRoute(route);         // medium confidence or better
    if (install.matched) _creditInstall(install); // guaranteed or high only
  });

  await adto.initialize(AdtoConfig(
    apiKey: const String.fromEnvironment('ADTO_API_KEY'),
  ));
}

void _open(AdtoLinkClick click) {
  if (click.error != null) return;
  // Route on adto_deeplink when the URL carries one, else on the link's own path.
  final route = click.clickParams?.deepLink ??
      click.linkResolution?.deepLinkPath ??
      click.slug;
  _openRoute(route);
}
```

The SDK resolves the link, logs the in-app click and the app open itself. Route on `onLinkClick` or on `getInitialLink()`, not both: the stream already delivers the link that launched the app, once per process, so you do not need the duplicate handling FDL integrations often carried. See [Initialize and handle links](/sdk/initialize-and-handle-links/).

## The React Native module

| `@react-native-firebase/dynamic-links` | `react-native-adto` |
|---|---|
| `dynamicLinks().getInitialLink()` | `Adto.getInitialLink()` |
| `dynamicLinks().onLink(listener)`, which returns an unsubscribe function | `Adto.onLinkClick(listener)`, which returns a subscription; call its `remove()` |
| `DynamicLink.url` (a `string`) | `AdtoLinkClick`: `slug`, `username`, `linkResolution?.target`, `linkResolution?.iosDeepLinkPath` / `androidDeepLinkPath`, `clickParams` |
| `DynamicLink.utmParameters` | `click.queryParameters.utm_source` on the opened URL; `click.clickParams?.campaign` for the link's `adto_campaign` |
| `resolveLink(url)` | `Adto.resolveLink(username, slug)` |
| `buildShortLink(DynamicLinkParameters(...), ShortLinkType)` | `Adto.createLink({ slug, target, ... })` and `Adto.createTempLink(...)` |
| `buildLink(DynamicLinkParameters(...))` (long link) | No equivalent |
| First open after an install from a link | `Adto.onAppInstalled`; `Adto.currentAppInstall` and `Adto.getAttributionData()` for later reads |

```tsx title="Before: @react-native-firebase/dynamic-links"
import dynamicLinks from '@react-native-firebase/dynamic-links';

const data = await dynamicLinks().getInitialLink();
if (data) open(data.url);
const unsubscribe = dynamicLinks().onLink((data) => open(data.url));
```

```tsx title="After: react-native-adto"
import { Platform } from 'react-native';
import Adto from 'react-native-adto';

// Subscribe first: the link that opened the app arrives during initialize.
Adto.onLinkClick((click) => {
  if (click.error) return;
  const link = click.linkResolution;
  const path =
    Platform.OS === 'ios'
      ? (link?.iosDeepLinkPath ?? link?.androidDeepLinkPath)
      : (link?.androidDeepLinkPath ?? link?.iosDeepLinkPath);
  const route = click.clickParams?.deepLink ?? path ?? click.slug;
  openRoute(route);
});
Adto.onAppInstalled((install) => {
  const route = install.routing?.deepLink ?? install.deepLink;
  if (route) openRoute(route);                  // medium confidence or better
  if (install.matched) creditInstall(install);  // guaranteed or high only
});

await Adto.initialize({ apiKey: 'adto_pub_…' });
```

The SDK resolves the link, logs the click and the open itself, and the first launch's verdict arrives on `onAppInstalled`. Route on `onLinkClick` or on `getInitialLink()`, not both: the stream already delivers the link that launched the app, once per process, so you do not need the duplicate handling FDL integrations often carried. Setup is on [React Native and Expo](/react-native/); for an Expo app, the [Expo setup guide](/react-native/expo/) goes from an empty app to the first attributed install.

## Deferred deep links

FDL matched a first open to a link with the Play Install Referrer on Android and, on iOS, with a link copied to the pasteboard by its app preview page.

AdTo's order is similar but broader:

1. Android: the store redirect carries `referrer=adto_click=<id>&adto_l=<username>/<slug>`. The SDK reads the Play Install Referrer (and the Huawei, Samsung, Xiaomi and vivo store referrers) on first launch, retries transient errors, and sends a referrer that arrives later as a late claim.
2. iOS: the SDK reads the pasteboard on first launch by default. The iOS tap-to-store page (Apps, Advanced) copies the link before opening the App Store. `AdtoPasteButton` covers users who declined the iOS 16 paste alert.
3. Otherwise a server-side fingerprint over recent mobile web clicks assigns a confidence. `high` is credited (`matched: true`), `medium` only returns a `routing` candidate, `low` returns nothing.

The link's `metadata` comes back as `customParameters`, the `adto_deeplink` of the tapped URL as `deepLink`. See [How attribution works](/start/how-attribution-works/) and [Deterministic attribution](/sdk/deterministic-attribution/).

## Analytics

| FDL event | AdTo |
|---|---|
| `CLICK` | Clicks on the Overview and per link. Bots and link unfurlers never count. A desktop visitor who lands on the QR page counts. |
| `REDIRECT` | Not counted separately |
| `APP_INSTALL` | Not observable; AdTo counts the SDK's first launch as the install |
| `APP_FIRST_OPEN` | Installs, split into attributed and organic. Reinstalls are counted apart, except a [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install), which counts as a new install. |
| `APP_RE_OPEN` | Opens: an AdTo link opened the installed app |

Per-link numbers on the Links page are lifetime totals. See [Links](/dashboard/links/).

## What has no equivalent

- Minimum app version gating (`amv`, `imv`).
- iPad-specific fallback and bundle (`ipfl`, `ipbi`).
- Long dynamic links built in the app (`buildLink`).
- More than one link domain of your own per account, and any on a plan without [custom domains](/links/custom-domains/) (Free and Starter).
- Firebase Analytics integration and the Firebase console link list.

## Migration checklist

1. Find your Firebase export. If you have none, try Google Takeout now; Google's FAQ does not say whether it still works. SDK or REST-created links are included only if you select them under **Advanced**. See [Migration action plan](#migration-action-plan).
2. Sign up at `https://dashboard.adto.app/login?tab=signup`. Your link address is the first part of every link you create (`{username}.adto.app`); use your app or company name, not your own name, since people see it in every link (an owner can [change it later in Settings](/dashboard/settings/#link-address)). You get the SDK key right away. With a password, [confirm your email](/dashboard/account-and-sign-in/#confirm-your-email) to get the account key. With Google, you get both keys at once. Copy the account key when you see it. Settings can only replace it. See [Quickstart](/start/quickstart/).
3. Register the app on the Apps page: package and SHA-256 fingerprints (include the Play App Signing key), bundle ID and Team ID, both store URLs, your custom scheme. Use the Verify buttons.
4. If you choose **iOS tap-to-store**, turn it on under Advanced on the Apps page and save. To match the install to the exact tap, the SDK needs to read the copied link on first launch. If the user declines the paste, AdTo falls back to the fingerprint. See [Deterministic attribution](/sdk/deterministic-attribution/).
5. Add `applinks:{username}.adto.app` to Associated Domains and an `autoVerify` intent filter for `{username}.adto.app`. Reinstall the app. See [Platform setup](/sdk/platform-setup/).
6. In a Flutter app, replace `firebase_dynamic_links` with `flutter_adto` using the table above, and inject the SDK key (`adto_pub_…`) at build time with `--dart-define`. For other apps, follow the [React Native](#the-react-native-module) section or the [iOS](/ios/) and [Android](/android/) pages. Remove the FDL SDK once Firebase Auth email links no longer use it. See [Switch your app and domain](#switch-your-app-and-domain).
7. If your mobile app handles Firebase Auth email links through FDL, upgrade the Firebase Authentication SDK and [migrate the links to a Firebase Hosting domain](#switch-your-app-and-domain) in the same build. Do not use the domain you are moving to AdTo.
8. Recreate your links. If you have the Takeout CSV, import it: on the Links page, **Import CSV**, choose **Firebase Dynamic Links export** and pick it (see [Importing an FDL export](#importing-an-fdl-export)). From a script, send up to 100 links per call to `POST /api/v1/links/bulk`. Either way the old suffixes become the slugs, the former `link` destination the `target`, and its path the in-app route. Without the file, create the links again with the same slugs where you know them.
9. Replace the `page.link` URLs wherever they are published: those domains belong to Google and cannot be kept, transferred or pointed at AdTo. A subdomain of your own that serves FDL links, such as `links.yourbrand.com`, can move to AdTo as a [custom domain](/links/custom-domains/) on Growth, Scale and custom plans. Only links with a single path segment keep their exact URLs: `links.yourbrand.com/spring` does, but `links.yourbrand.com/promo/spring` imports as `links.yourbrand.com/spring`, and a few slugs are reserved (`healthz`, `readyz`, `bulk`, `upsert`, and any starting with `ext_` or `r-`). Check every path in your export, and any rows the import refuses, before you move the DNS: the preview shows only the first rows.
10. Test on a physical device: tap a link, install from the store, open the app, and check Overview and `onAppInstalled`. See [Testing](/sdk/testing/).
11. Update your privacy declarations for the device data the SDK collects by default. See [Device data and privacy](/sdk/device-data-and-privacy/).
