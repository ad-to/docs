---
title: Device data and privacy
description: What the SDK sends in each data tier, how AdtoConfig.collect and persistDeviceId gate it, what each option means for the App Store and Play disclosures, the optional advertising-id package, the bundled iOS privacy manifest, and how the collection switch and local storage work.
sidebar:
  order: 6
---

The SDK sends data in tiers. `AdtoConfig.collect` names what a build collects; the device tier is on by default. The core package never reads an advertising identifier; the separate `flutter_adto_adid` package does, for apps that want it.

## Choosing what to collect

`collect` is a `Set<AdtoCollection>?`. Leave it `null` for the defaults, or pass a set to say exactly what this build collects. A set is exact: a value it leaves out is never collected, whatever the dashboard says.

```dart
// The device tier is on. The dashboard sets Apple Ads and the pasteboard
// on iOS, and OEM referrers on Android. No advertising ID without a provider.
const AdtoConfig(apiKey: 'adto_pub_…');

// Fewer signals: only the store referrers; no device tier, no pasteboard.
// To wait for consent, pass enabled: false instead (see Waiting for consent).
const AdtoConfig(
  apiKey: 'adto_pub_…',
  collect: {AdtoCollection.oemReferrers},
);
```

| Value | Default (`collect: null`) | What it sends | App Store (App Privacy) | Google Play (Data safety) |
|---|---|---|---|---|
| `deviceTier` | on | Device id (IDFV / `ANDROID_ID`), model, manufacturer, CPU, OS build, screen, text size and Increase Contrast (iOS only), dark mode, Reduce Motion, connectivity, carrier; the device ping | Device ID (analytics and app functionality, linked); Product Interaction; Other Data Types | Device or other IDs; App activity |
| `pasteboard` | the dashboard setting, else on for iOS, off for Android | A copied AdTo link that names a click, read once at first launch | Nothing to declare (no required-reason API); iOS 16 and later shows the paste alert | Nothing to declare; Android 12 and later shows the clipboard notice |
| `oemReferrers` | the dashboard setting, else on | The Huawei, Samsung, Xiaomi and vivo store referrers (Android) | Not applicable | Nothing of its own: the store's referrer for this install |
| `appleSearchAdsToken` | the dashboard setting, else on, for new installs (since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2; off before) | The AdServices attribution token (iOS 14.3 and later); no IDFA, no prompt | Advertising Data (analytics and developer advertising, linked, not used for tracking) | Not applicable |
| `adId` | on once `advertisingIdProvider` is set | The IDFA after App Tracking Transparency, or the GAID | Device ID, linked to the user and used for tracking; the ATT prompt | Advertising ID; the `AD_ID` permission |

These rows are a starting point for your answers, not legal advice: declare what your app does with the data, including what you send through events.

## What is sent

### Always, with the install registration

| Field group | Fields | Source |
|---|---|---|
| App | `app_platform` (`flutter`), `app_version`, `app_build_number`, `package_name`, `installer_package`, `install_time`, `update_time`, `first_install_ts`, `install_state` | `package_info_plus`, the package manager (Android), the container and Keychain dates (iOS) |
| OS | `os`, `os_version`, `language`, `timezone`, `utc_offset_min` (the current offset from UTC in minutes) | `dart:io`, `DateTime` and `device_info_plus` |
| Referrer | `install_referrer`, `referrer_store`, `referrer_status`, `referrer_attempts`, `referrer_wait_ms`, the device and server timestamps, `install_version`, `google_play_instant` | The native referrer readers (Android) |
| Reliability | `install_attempt_id`, `attempt`, `created_at_client`, `sent_at_client` | The SDK's sentinel |
| Metadata | plugin version, Dart version, platform, `build_signature` (the Android signing-key hex, when available), every store's raw referrer read status | The SDK |

Optional signals ride along when enabled: `meta_referrer` (with `fbAppId`), `clipboard_url` (the pasteboard read), `asa_token` (Apple Ads on iOS, on by default), `ad_id` and `ad_tracking_limited` (with `advertisingIdProvider`). See [Deterministic attribution](/sdk/deterministic-attribution/).

### The device tier (`deviceTier`, on by default)

| Tier | Fields | Source | Server use |
|---|---|---|---|
| Device ID | `device_id`: `ANDROID_ID` on Android, the IDFV on iOS (Keychain-persisted by default, see below) | the plugin's platform channel | install dedupe, reinstall detection, the device ping, event batches, attribution re-pulls |
| Hardware | `device_model`, `device_manufacturer`, `device_kind` (`phone` or `tablet`), `cpu_type`, `os_build`, `is_physical_device` | `device_info_plus` | device breakdowns, fingerprint inputs, the emulator fraud rule |
| Screen | `screen_width`, `screen_height` (physical pixels of the Flutter view), `screen_density` (device pixel ratio) | `PlatformDispatcher`, no WebView | the fingerprint's screen-profile comparison |
| Settings | `text_size` (iOS only: the body text size in points for the text-size setting, 17 by default), `dark_mode`, `high_contrast` (iOS only: Increase Contrast), `reduce_motion` (Reduce Motion on iOS, Remove animations on Android) | `PlatformDispatcher` (`textScaleFactor`, `platformBrightness`, `accessibilityFeatures`), no WebView | compared with the tap's settings for 0 points; see [Device settings](#device-settings) |
| Network | `connectivity_type` (`wifi`, `cellular`, `ethernet`, `vpn`, `bluetooth`, `none`), `carrier_mcc` and `carrier_mnc` (Android only; iOS hides carrier identity) | `connectivity_plus`, `TelephonyManager` | connectivity and carrier breakdowns, the fingerprint windows |
| Web UA | `web_user_agent` (Android only) | `WebSettings.getDefaultUserAgent` | compared, for 0 points, with the OS build and WebView version of a tap from an Android in-app browser |

Without `deviceTier`:

- none of the fields above is sent, with the install or with in-app clicks (`utc_offset_min` is not in the tier and is still sent, like `timezone`);
- the daily ping is not sent, and installs and events carry no device id, so the device is not counted in [monthly active users](/dashboard/settings/#plan) or retention;
- event batches and app-open reports carry the `install_id` only, and `getAttributionData()` re-pulls by `install_id` instead of `device_id`;
- reinstalls cannot be detected by device id, and the fingerprint has fewer signals to corroborate a candidate, so more installs come back as `routing` only or organic.

:::caution[Decide before initialize]
`AdtoConfig` is read once. The SDK cannot be initialized twice in one process, so `collect` holds for the life of the process. For an opt-in consent flow, initialize with `enabled: false` and call `setEnabled(true)` once the user agrees; see [Waiting for consent](#waiting-for-consent). A fingerprint match only works inside the server's attribution windows (24 hours, or 2 hours for low-entropy clicks and cellular installs), so a long wait for consent costs fingerprint matches.
:::

### Device settings

The device tier includes four settings: text size and Increase Contrast on iOS only, dark mode and Reduce Motion (Remove animations on Android) on both platforms. The interstitial and tap-to-store link pages read the same settings from the browser, with the UTC offset, and the server compares each with the install's value; only an exact match counts as agreement. The page reads Increase Contrast in any browser, but an Android install sends none, so on Android it is always missing. Today they score 0 points, so they change no verdict; the server records whether they agree, to measure whether they tell two otherwise identical phones apart. A value the SDK cannot read is left out, and reading them never stops the install from being registered.

What they cost:

- **Apple's rules.** Apple's user-privacy rules for developers prohibit deriving data from a device's configuration to identify it, whatever the user consented to. These settings are device configuration, read to tell one phone from another. Nothing is combined into an identifier and nothing is matched across accounts, but whether this is acceptable for your app is your call, and the App Store review risk is yours.
- **Health data.** Increase Contrast, Reduce Motion and a large text size can suggest a disability, which EU data-protection law may treat as health data.

An app that cannot carry this has two switches:

- Leave `deviceTier` out of `collect`. The app then sends none of the four settings, and also no device id, model, screen or network fields, so the fingerprint matches fewer installs. It still sends `utc_offset_min`, which is outside the tier like `timezone`.
- Turn **Probabilistic match** off for the app on the dashboard's Apps page (Advanced). The fingerprint never runs, nothing is compared, only deterministic signals attribute its installs, and the app's interstitial and tap-to-store pages no longer read the settings.

With the probabilistic match on, a tap through the interstitial or tap-to-store page records the settings and the UTC offset on the click whether or not the app sends its device tier. They are cleared from the click after 30 days at most, and from the install with the rest of the device tier at the retention cutoff.

### Post-install events

`identify`, `trackConversion`, `trackEvent` and `trackScreenView` send what you pass: `customer_id`, `name`, `email`, `phone`, revenue, currency, event names and metadata. The server stores the customer's name, email and phone **in plain text** on the customer record until the retention cutoff. The dashboard shows a customer's and an install's screen views in order, per app session, so keep personal data out of screen names. See [Events](/sdk/events/).

### In-app clicks and opens

Every recognized link open sends the slug, the opened URL's `utm_*` and `adto_*` values, platform, OS version, language, the device id and model (device tier only) and, on Android, the launching package. The rest of the URL (other query parameters, the fragment) stays on the device. See [Initialize and handle links](/sdk/initialize-and-handle-links/).

## The device identifier

The device id is vendor-scoped: `Settings.Secure.ANDROID_ID` on Android, `identifierForVendor` (IDFV) on iOS. Neither is an advertising identifier.

`persistDeviceId` (default `true`) keeps the first IDFV the SDK reads in the iOS Keychain (service `app.adto.sdk`, account `device_id`, accessibility `AfterFirstUnlockThisDeviceOnly`, so it never migrates to another device through a backup). Later reads return the stored value, which is how a reinstall keeps its device id and is reported as a reinstall. When the Keychain is locked (before the first unlock after a reboot) the plain IDFV is returned and nothing is written. With `persistDeviceId: false` the plain IDFV is sent and changes on reinstall; a reinstall then looks like a new device unless a deterministic signal attributes it. The setting has no effect on Android, where `ANDROID_ID` already survives reinstall for the same signing key, and no effect at all without the device tier.

The iOS plugin also keeps two install dates in the Keychain (`first_install_time`, `latest_install_time`) to classify reinstalls and updates. They are timestamps, not identifiers.

## The advertising identifier

The core SDK does not read or send the Google Advertising ID or the IDFA. It depends on no Play services artifact and declares no `AD_ID` permission on Android; on iOS it links neither `AdSupport` nor `AppTrackingTransparency`, and its privacy manifest sets `NSPrivacyTracking` to `false`.

Apps that want the advertising id add the companion package `flutter_adto_adid`. It is the only AdTo package that links `AdSupport` and `AppTrackingTransparency` (iOS) and Play services ads-identifier with the `AD_ID` permission (Android):

```dart
import 'package:flutter_adto_adid/flutter_adto_adid.dart';

await AdtoAdId.requestTracking(); // iOS: the ATT prompt, once
await FlutterAdto().initialize(const AdtoConfig(
  apiKey: 'adto_pub_…',
  advertisingIdProvider: AdtoAdId.provider,
));
```

- `AdtoAdId.provider` only reads; it never prompts. Ask with `requestTracking()` before `initialize()` so the install registration can carry the IDFA. iOS shows the prompt only while the app is active and only when `Info.plist` has `NSUserTrackingUsageDescription`.
- When the user did not allow tracking (ATT not authorized, an Android opt-out, the all-zero id), the install carries `ad_tracking_limited: true` and no id.
- The server stores `ad_id` in its own table, by install id, on iOS and Android, and deletes it at the retention cutoff. It is not used to match installs and not sent to ad networks. A device's [data export and erasure](/guides/privacy-and-data/#a-request-from-one-person) include it. Both find installs by device id, so the ID of an install sent without the device tier stays until the retention cutoff.
- On Android, Google Play's [rules on using the advertising ID](https://support.google.com/googleplay/android-developer/answer/9857753) together with persistent identifiers such as `ANDROID_ID` apply to your app; leaving `AdtoCollection.deviceTier` out of `collect` stops the SDK from sending `ANDROID_ID`.
- The package's privacy manifest declares the IDFA as a Device ID, linked to the user and used for tracking (1.1.0 said not linked; `NSPrivacyTracking` `true`, no tracking domains: the package itself contacts no server). On Android the package's `AD_ID` permission merges into your manifest whether or not you set the provider there: declare the Advertising ID in the Play Console (Policy, App content, Advertising ID) and in Data safety, or, if nothing in your app reads the ID on Android, remove the permission with `tools:node="remove"`.
- A `collect` set without `AdtoCollection.adId` turns the read off even with a provider.

Since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2, [Apple Ads](/dashboard/apps/#apple-ads) is on by default on iOS, for new installs. The AdServices token does not need the IDFA or show a prompt. Older SDKs only request it when `collect` includes `appleSearchAdsToken`.

To prevent a build from ever requesting the token, supply an explicit `collect` set without `appleSearchAdsToken`. With `collect` unset, the SDK may send a token before it has the dashboard setting. When the switch is off, the server discards any token without storing it or asking Apple.

## The iOS privacy manifest

`PrivacyInfo.xcprivacy` ships with the plugin (as a package resource with Swift Package Manager, as the `flutter_adto_privacy` resource bundle with CocoaPods). It declares:

| Key | Value |
|---|---|
| `NSPrivacyTracking` | `false` |
| `NSPrivacyTrackingDomains` | empty |
| Collected data types | Since 1.5.3: Device ID, Coarse Location, Product Interaction, Advertising Data, Other Usage Data, Other Diagnostic Data, Other Data Types, User ID, Purchase History, Name, Email Address and Phone Number. All are linked to the user, and the SDK itself uses none for tracking. If you connect an ad network in the dashboard, check your App Store answers for that too. |
| Accessed API types | `NSPrivacyAccessedAPICategoryFileTimestamp`, reason `C617.1`: the install and update dates are read from the creation timestamps of the app's own executable, Library and Documents directories. No user defaults, disk space or boot time APIs. |

The purposes are:

- **Analytics:** every type except Other Diagnostic Data.
- **App Functionality:** Device ID, Product Interaction, Other Diagnostic Data, Other Data Types and User ID.
- **Developer’s Advertising or Marketing:** Advertising Data.

The React Native SDK since 1.3.0 and the iOS SDK since 1.0.0-beta.2 have the same manifest. Earlier versions listed fewer types and did not mark Other Usage Data as linked. Apart from the Apple Ads token, the SDK sends nothing new, but compare your App Store privacy answers with this list.

The User ID, purchase, name, email and phone entries cover the event tier. The name, email and phone your app passes to `identify` are sent and stored **as given, not hashed**; declare them in your App Privacy answers when you pass them. If your app never calls `identify` with contact fields, those types are declared but never sent.

## Store declarations

Declare the collection in your privacy policy and in both store forms (Google Play Data safety, App Store privacy labels) with the purpose "analytics / install attribution":

- Device or other IDs: the vendor-scoped device id, persisted across reinstall on iOS when `persistDeviceId` is on.
- App info and performance / usage data: install and open events, app version, OS, device model, screen, connectivity, carrier (Android), the UTC offset.
- Display and accessibility settings, with the device tier: text size and Increase Contrast (iOS only), dark mode and Reduce Motion. The accessibility settings can suggest a disability, which EU law may treat as health data; see [Device settings](#device-settings).
- User IDs, purchase history, contact info: only if you pass them through `identify` and `trackConversion`.
- **Advertising Data (App Store)**, for the Apple Ads token. It is on by default since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2. Unless you turn it off, answer: linked to the user, not used for tracking, for **Analytics** and **Developer’s Advertising or Marketing**. See [Apple’s App Privacy definitions](https://developer.apple.com/app-store/app-privacy-details/).
- Advertising ID: only when you set `advertisingIdProvider`, usually from `flutter_adto_adid` (see above).
- **Location:** The SDK does not request device location. AdTo derives approximate location from network addresses. The iOS privacy manifest declares this as Coarse Location, linked to the user, for analytics. For Google Play, review whether your use requires a location disclosure.

If your consent regime is opt-in, start with `AdtoConfig(enabled: false)` and call `setEnabled(true)` once the user agrees; see [Waiting for consent](#waiting-for-consent). Leaving `deviceTier` out of `collect` only drops the device tier, the four device settings with it.

**If you connect Meta**, review your App Store privacy answers. Using app data for advertising measurement across companies may count as tracking, even without an advertising ID. Declare tracking where required and obtain Apple's App Tracking Transparency permission before tracking users.

## Waiting for consent

```dart
await adto.initialize(AdtoConfig(
  apiKey: '…',
  enabled: false,
));
// … the user agrees:
await adto.setEnabled(true);
```

`enabled: false` holds collection until the app calls `setEnabled(true)`. The app's choice is stored, so from then on it wins over the config on every launch: a user who agreed once is not asked again, and one who said no stays off.

While collection is off, the SDK makes no request of its own:

- no click, app-open, install, claim, attribution, settings, resolve or device-ping request, and no pasteboard read;
- a link that opens the app still reaches `onLinkClick`, as parsed from the URL: `slug`, `username`, `clickParams` and the query, without `linkResolution`.

Until the app first calls `setEnabled`, the SDK also keeps what a yes would send:

- events you track (`identify` too) wait in the on-disk queue, up to the queue's 7 days;
- the click and open of the last ten links wait in memory for this process.

`setEnabled(true)` then sends the held events, registers the install if it never was, and reports the held links with the time they arrived. The store referrer still attributes the install deterministically; the fingerprint window has usually passed by then. Events held longer than 7 days are dropped, never sent. A first answer of `false` discards what waits.

Calls your app makes itself still go out while collection is off: `createLink`, `getLinks`, `createTempLink`, `createReferralLink`, `resolveLink` and the other link-management methods. They carry no device data.

## Turning collection off

```dart
await adto.setEnabled(false);      // persisted across launches
final on = await adto.isEnabled();
await adto.setEnabled(true);       // resume
```

Since flutter_adto 1.5.2, `setEnabled(false)` is an opt-out, as in [react-native-adto](/react-native/#opting-out). Collection stops at once and the choice is saved. Then the SDK discards the queued events, the held link reports, the customer, the last link open and the previous screen. Until `setEnabled(true)`:

- `identify`, `logout` and the track calls do nothing;
- links still reach `onLinkClick` as parsed from the URL, but are neither reported nor resolved;
- the SDK starts and repeats no request of its own (one already sent can finish).

Turning collection on again sends nothing from before or during the opt-out, so call `identify` again after a yes. Calls your app makes itself, such as `createLink`, are not affected.

Earlier versions held events on `setEnabled(false)` and sent them on a later yes. If your app calls `setEnabled(false)` at start to mean "not asked yet", use `enabled: false` in the config instead. After an update, events still queued under a saved no are deleted at the first start.

### When `setEnabled` fails

`setEnabled` can throw an `AdtoError` of type `configuration`, so handle the error:

```dart
try {
  await adto.setEnabled(false);
} on AdtoError {
  // Collection is off for now. Call setEnabled(false) again.
}
```

`setEnabled(false)` throws when the choice could not be saved or the queued events could not be cleared. Collection stays off, and `setEnabled(true)` throws too until `setEnabled(false)` succeeds. A failed answer holds only while the app runs: if the opt-out was not saved, the next launch reads the previous choice again, and after a saved yes it collects. Since 1.5.3 the queued events are cleared even when the opt-out could not be saved. So call `setEnabled` until it succeeds, and if you use a consent manager, call it at every start-up with the answer it holds.

If the saved choice cannot be read, the SDK sends nothing on its own until it can read it, or until the app calls `setEnabled`. A damaged file that names no choice stays off until `setEnabled` is called, so an app without a consent manager calls `setEnabled(true)` when `isEnabled()` is false and nobody opted out. The [API reference](/sdk/api-reference/#events) has every case.

## Local storage

Everything the SDK persists lives in one private, backup-excluded directory:

| Platform | Directory |
|---|---|
| Android | `Context.getNoBackupFilesDir()/adto/` |
| iOS | Application Support `/adto/`, flagged `NSURLIsExcludedFromBackupKey` |

The SDK uses no other folder. If it cannot find this one, it treats the saved consent choice as unreadable and sends nothing.

| File | Contents |
|---|---|
| `.adto_install.json` | The install sentinel: attempt id, status, attempts, timestamps, server install id, referrer and Apple Search Ads delivery flags |
| `.adto_sdk_state.json` | Customer id, the last identify fingerprint, the `enabled` flag, the install id |
| `.adto_event_queue.jsonl` | Queued events, one JSON object per line |
| `.adto_logout.json` | A `logout` made while the saved choice could not be read, until it is applied |

Uninstalling the app removes them all. A restored backup never contains them, so a restored app registers as a fresh install.

## Transport

Every authenticated call carries the API key as a Bearer token plus an HMAC-SHA256 signature over the timestamp and the body (`x-adto-timestamp`, `x-adto-signature: v1=<hex>`), a `User-Agent` of `AdtoSDK/<version> (<platform>)`, and a 30-second timeout. The server rejects unsigned requests, and timestamps more than 30 minutes off except on the calls a repeat cannot change: the install, events, the device ping, the app settings, attribution and late claims are served from a phone whose clock is wrong, and its events' times are corrected by the gap. Requests are plain HTTPS to `effectiveBaseUrl`; the public resolve call is the only unsigned one.

## Retention on the server

After the retention window (400 days by default on the hosted service, shorter if the account sets its own), the server deletes the raw clicks, installs, events and app opens once its daily per-link counts hold their day, blanking their device fields, IPs and user agents until then, and blanks customers' contact details. What is kept and when it is removed is listed under [Privacy and data](/guides/privacy-and-data/).
