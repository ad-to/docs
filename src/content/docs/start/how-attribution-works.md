---
title: How attribution works
description: The signals that connect an install to a link tap, in order, what each confidence level means, the matching windows, reinstalls, fraud flags and Apple Search Ads.
sidebar:
  order: 3
---

Install attribution answers one question: which link tap, if any, led to this first launch? AdTo answers it with a ladder of signals. Deterministic signals, which carry the click id itself, come first. A scored fingerprint comes last, and it only credits an install when it is sure. This page describes the behavior in user terms; the scoring details are in [Attribution internals](/start/attribution-internals/).

## What happens at the tap

A tap on `https://acme.adto.app/welcome` records a click with a 16-character id and sends the visitor on. Where the click id goes next depends on the platform:

| Platform | Carrier of the click id |
|---|---|
| Android, to Google Play or an OEM store | The store URL's `referrer` parameter: `adto_click=<id>&adto_l=acme/welcome`. The store hands the string back to the app after the install. |
| iOS, with **iOS tap-to-store** on | For the app's App Store URL or a custom iOS URL on `apple.com` or a subdomain, the "Get the app" tap copies `https://acme.adto.app/welcome?adto_click=<id>` to the pasteboard, then opens that URL. |
| iOS, an in-app browser tap with the app's switch off | Instagram, Facebook, TikTok and the like can still get the page when the link follows the app's setting, the tap uses the app's own App Store URL without an iOS override, pasteboard reading is enabled and an iOS build with the SDK has reported an install. With Universal Links the [in-app browser page](/links/how-a-tap-is-routed/#the-in-app-browser-page-ios) copies the same link when the user taps "Open in app". |
| iOS, an iCloud Private Relay tap with the app's switch off | The hosted service applies the same automatic path and conditions. Safari sends the tap from Apple's relay while the app uses the phone's own address, so the copied link lets AdTo match the install. |
| iOS, any other tap without tap-to-store | Nothing. Apple passes nothing from the URL to the app. [Campaign parameters](/links/app-stores-and-oem-routing/#which-campaign-app-store-connect-shows) give totals in App Store Connect. |
| Any mobile tap, through the interstitial or tap-to-store page | The page also beacons the screen profile onto the click, which sharpens the fingerprint, and a few device settings, which are recorded for no points (see [Signals recorded for no points](#signals-recorded-for-no-points)). |

If the app is already installed and the OS opens it directly, there is no install to attribute; the SDK reports an app open instead.

## What the SDK gathers on first launch

On the first launch the SDK registers the install once (an idempotent `install_attempt_id` makes retries safe) with every deterministic signal it can read:

- the Google Play install referrer, or the Huawei, Samsung, Xiaomi or vivo one, waiting at most 5 seconds (`installReferrerTimeout`);
- the pasteboard, on iOS by default (`AdtoCollection.pasteboard`), only when it holds a URL and only if that URL is an AdTo link for this deployment;
- Meta's on-device install referrer on Android, when the app has a Facebook App ID (`AdtoConfig.fbAppId`, else the one saved on the Apps page);
- the device tier (model, OS, language, screen, text size and Increase Contrast (iOS only), dark mode, Reduce Motion, connectivity, carrier), on by default, which the fingerprint needs;
- the [Apple Search Ads token](/dashboard/apps/#apple-ads) on iOS, on by default from the next version.

A signal that arrives later, in the same process or on a later launch, is sent as a claim. See [Late claims](#late-claims) below.

## The ladder

The server walks the signals in this order and stops at the first one that names a click nobody else has used:

| Step | Signal | `match_source` | `match_confidence` | Result |
|---|---|---|---|---|
| 1 | Install referrer from Google Play or an OEM store (`referrer_source` names the store) | `referrer` | `guaranteed` | Credited |
| 2 | Copied link or paste: the pasteboard URL carries `adto_click` | `clipboard` | `guaranteed` | Credited |
| 3 | Meta on-device referrer | `referrer` (`referrer_source: meta`) | `guaranteed` | Credited |
| 4 | Fingerprint over recent mobile web clicks from the same hashed IP and device family | `fingerprint` | `high` | Credited |
| 4 | Same, with a unique but weak best candidate | `null` | `medium` | Routed, not credited |
| 4 | Same, with a tie between different links or a contradiction | `null` | `low` | Nothing |
| | No signal and no candidate | `null` | `null` | Organic |

Two rules hold throughout:

- **One install per click.** A click credited to another device's install is skipped, and the ladder moves on to the next signal. Only when nothing later matches does the install end up organic with the fraud flag `click_reuse`. A click credited to an earlier install of the *same* device returns that install's verdict instead of creating a new one.
- **A referrer can stand in for the tap.** If the click row never existed (a tap whose click was lost, see [when the click is recorded](/links/how-a-tap-is-routed/)), the server creates it from the `adto_l=username/slug` part of the referrer and still credits the install. The match is then `high` instead of `guaranteed`, with the fraud flag [`unrecorded_tap`](/start/fraud-rules/#unrecorded-taps).

When a deterministic signal decides, the fingerprint still runs in the background and records whether it would have picked the same click. That shadow match is the "Fingerprint accuracy" figure on the Overview.

## Confidence levels

The dashboard's **Match confidence & referrer health** panel explains each level with a tooltip. The meanings are exactly these:

| Level | Tooltip | `matched` | `routing` |
|---|---|---|---|
| Guaranteed | install referrer, copied link or paste naming a recorded tap | `true` | present |
| High | fingerprint, corroborated and unique, or a referrer or paste naming a tap with no record — credited | `true` | present |
| Medium | routed to the link, not credited | `false` | present, with `confidence: medium` |
| Low | ambiguous or contradicted — nothing | `false` | absent |
| No candidate | no click from this network in the window | `false` | absent |

In fingerprint terms: *unique* means the best candidate leads the runner-up by at least 10 points or is the only one; *corroborated* means a device-model match, a screen-profile agreement together with an OS-major agreement, or any score of 15 or more; *medium* is a unique best candidate scoring 0 to 14, for example an OS-major agreement cancelled by a language mismatch; *low* is a tie between candidates on different links (or with different click params), or a negative score. Repeat taps from one phone (identical signals) count as one candidate, and so do tied taps on one link that would give the install the same verdict, so neither ties with itself. A device-model mismatch excludes a candidate outright.

Use `matched` for credit and `routing` for navigation. Routing a new user to the content they tapped is cheap to get wrong; crediting a campaign is not.

## Signals recorded for no points

The fingerprint also compares eight values that score 0 points, so none of them changes a verdict: the iOS minor version (compared only when the OS major versions match), text size, dark mode, Increase Contrast, Reduce Motion, the UTC offset, the language with its region (compared only when both sides carry a region) and, for a tap from an Android in-app browser, the WebView build. The tap's values come from the interstitial and tap-to-store pages, from Safari's user agent for the iOS version, from the `Accept-Language` header for the region and from the in-app browser's user agent for the WebView build; the install's from the SDK. Each candidate in the install's explanation marks them agree (exactly equal), mismatch or missing. On an install a deterministic signal matched, the same comparison against the click that signal named is kept as `signal_check`, and the attribution-quality read-out and the Overview's **Signals on known matches** table count it, to measure how often each value agrees on the right click. A late claim that upgrades the verdict records one too. `signal_check` also says whether that tap came from the install's address at all and, if not, whether one side used IPv4 and the other IPv6: the fingerprint only ever sees taps from the install's address, so this measures how many installs it could not have matched. None is kept when the click was rebuilt from the referrer tag, which has no browser side, or when the app's **Probabilistic match** is off.

Two phones of the same model behind one carrier network score the same today, so when their taps lead to different links nobody is credited; these values are recorded to find out whether they tell such phones apart. They carry privacy costs of their own, described on [Device data and privacy](/sdk/device-data-and-privacy/#device-settings). Why they score nothing yet: [Design decisions](/start/design-decisions/).

## Matching windows

Only mobile web clicks of your account, from the same hashed IP (IPv6 at /64) and the same device family, that no install has claimed yet, are candidates. How far back the server looks depends on how much the click and the install carry:

| Case | Window |
|---|---|
| The device model or the screen profile can be compared between the click and the install, and the install is not on cellular data | 24 hours (`ATTRIBUTION_WINDOW_HOURS`) |
| Everything else: neither can be compared, or the install is on cellular data | 2 hours (`ATTRIBUTION_LOW_ENTROPY_WINDOW_HOURS`), or the app's **Low-entropy attribution window** (1 to 720 hours), never longer than the 24-hour window |

The per-app window is the install's own app's: the app whose package or bundle ID the SDK reports, or the only app of a one-app account. An install is also only matched against clicks on its own app's links, and on links bound to no app. A store referrer has no window: one older than 30 days still matches, with the fraud flag `stale_referrer`. An app can turn the probabilistic match off (Apps, Advanced, **Probabilistic match**); its installs then use the deterministic signals only. A pasted link and Meta's referrer count for 7 days (the app's **Pasted-link, Meta and web sign-up window**, 1 to 720 hours). An older one opens the link's content in the app (routing) but earns no credit and carries `stale_clipboard` or `stale_meta`; an app that blocks those rules does not route it either.

## Reinstalls and app updates

| Case | How it is detected | What happens |
|---|---|---|
| App update | The SDK sees that the app was updated after it was installed, before the SDK first reported (`install_state: update`) | Registered as **app update**, never fingerprint-matched. A deterministic signal still applies. It is not a new install, and the Overview's quality panel counts it as "kept out of matching", unless it is a [new user reported after an app update](#a-new-user-reported-after-an-app-update). |
| Reinstall | The server has seen the device id before, or the SDK classifies it from the iOS Keychain dates (`install_state: reinstall`) | Registered with `is_reinstall: true`. It still runs the ladder, and the dashboard counts it under Reinstalls, next to the installs, on the Overview and per link, unless it comes after a long absence (below). The quality panel includes it. When nothing else matches, it is routed (not credited) to the link its earlier install on the same device came from, if that tap is within the pasted-link window (7 days by default), so the user lands on the same content again. It is not routed back when two taps on its network made since the first install tied, since one of them more likely brought the user back. |

The device id survives a reinstall by default (`ANDROID_ID` on Android, the first IDFV kept in the Keychain on iOS with `persistDeviceId`). Repeated test installs on one device therefore show as reinstalls.

### A new user reported after an app update

The SDK reports `install_state: update` when the app was updated more than a day after it was installed and the SDK had not reported before. Someone who had the app before you added AdTo is an existing user: an app update. Someone who downloaded a build that already had AdTo, but did not open the app, had no connection or had not given consent before the next update, is a new user. AdTo counts that one as a new install.

There is nothing to set up. AdTo learns when your builds with the SDK reached the store from the fresh installs they report: 20 new devices for the app on each platform, and 3 for each Android version. Developer builds, TestFlight, simulators, sideloaded apps and [test devices](/start/fraud-rules/#test-devices) do not count.

An update counts as a new install only when all of these hold:

- the account has no earlier install of the device;
- the report comes from a real phone, with the app from Google Play or the App Store, and carries a device id (the SDK's default `deviceTier` collection);
- the app was installed at least 7 days after your builds with AdTo were seen in the store, and at most 30 days before the report (less if your account keeps its installs for a shorter time);
- on Android, Google Play's referrer names the version first installed, and AdTo has seen that version in the store.

Anything missing leaves it an app update. So an app that has just added AdTo gets none: its existing users installed it before the date. The React Native SDK does not send the store's name on iOS, so its iOS installs stay app updates. If a later build ships with the SDK switched off (or, on iOS, without it), people who already use that build can count as new when the SDK first reports, if they installed within the 30 days before.

A new install of this kind has `counted_as: "install"`, while `install_state` stays `update` and `is_reinstall` is `false`:

- It is in **Installs**, conversion and the retention cohorts, on the day the report arrives.
- It can record a signup lead and a referral, like any new install.
- It is never fingerprint-matched, because the report comes from a network the phone was on long after the install. A store referrer, a copied link or Meta's referrer can still credit it.

The decision is made once, when the install arrives.

### A reinstall after a long absence counts as a new install

A user who deletes the app and installs it again a week later was already won; that install is a reinstall. A device that comes back after months is different: whatever brought it back won it again. Such a reinstall counts as a new install when both of these hold:

- at least **90 days** have passed since the device's last counted install, and
- the device did not open the app for at least **14 days** before this install.

Each app sets the two periods (Apps, Advanced: 30 to 365 days and 1 to 30 days), and an app can turn the rule off. Other attribution services count a returning device as a new install on similar rules (Adjust's defaults are the same two periods), so install counts compare like for like.

| Detail | Rule |
|---|---|
| The last counted install | The device's first install, the install an app update stands for, or an earlier reinstall that counted as new. A reinstall that did not count starts nothing. |
| Its date | The device's own install time when it is earlier than the day the server first heard of the install. An existing user's install is reported with your first build with AdTo, long after it happened, and still counts from its real date. |
| Days without opening the app | Whole UTC days since the device's last app start or earlier install, up to the day of this launch. The launch's own app start is not counted, and an install that reaches the server days late is judged at its launch. |
| A device the server has no install of | When the SDK reports a reinstall the server never saw, the first-install date it sends (from the iOS Keychain) dates the install. The device must still have app starts on file from before: with no earlier install and no app start, nothing shows it was away rather than new under another device id, so it stays a reinstall. |
| Short data retention | An account that keeps its installs for less time than the days since the last install, or its app starts for less than the days without opening the app, cannot tell an absence from rows it deleted. Its reinstalls stay reinstalls. An install the phone sent days late is judged at its launch, so those days count against what the account keeps. |
| Never counted as new | A launch the SDK reports as an update (the app was not deleted), a registration that replaces a lost install id, and an install without a device id. |

What changes for an install that counts as new:

- It is in **Installs**, conversion, the retention cohorts and its link's installs, not in Reinstalls. The link a new tap credits gets an install.
- The verdict keeps `is_reinstall: true` and says `counted_as: "install"`. Every verdict carries `counted_as`: `install`, `reinstall` or `update`.
- The device starts over. An event that names no install, a subscription whose install came from no link, and an attribution read by device id go to the link credited at or after this install, never to a link credited before it.
- Signup leads and referral rewards do not change: the device had the app before, so it earns neither again.

The decision is made once, when the install arrives, and is kept with it. Changing an app's periods changes the installs that arrive afterwards, never the ones already counted. The install's page in the dashboard says which case applied and the days it found.

### Uninstalls

AdTo does not see an app leave a phone: nothing runs in a removed app. On Android your own server can report it, from Firebase's `app_remove` event; see [Uninstall tracking](/guides/uninstall-tracking/). The removal is stored on the install and counted as an uninstall on the day it happened. The reinstall rules above read install and app-start times only, not removals. One thing does change: a reinstall is never registered as the removed install again, so when the store hands a reinstall the referrer of the removed install, the reinstall is a new install row, judged by the rules above, where without the report it would have been answered with the old install.

## Late claims

The verdict can change once, from organic or fingerprint to deterministic:

- The SDK re-reads a non-definitive Play referrer on up to five later launches and sends it as a claim when it arrives.
- A link pasted through `AdtoPasteButton` (iOS 16 and later, no system alert) is sent as a claim.
- A late Meta read is sent as a claim.

Claims never run the fingerprint and never downgrade: a deterministic verdict is final, including one whose credit a blocked fraud rule withheld. A fingerprint match whose credit was withheld can still be upgraded. The response carries `claim: upgraded | unchanged | rejected` with a `claim_reason` (`click_reuse`, `click_not_found`, `no_signal`, `already_deterministic`, `stale_click`), and the SDK re-emits an upgraded verdict on `onAppInstalled`.

## Fraud flags

Every install is checked against explainable fraud rules: an emulator, a tap too close to the first launch, a tap made after Google Play began the download, an app not installed by Play, a build signed with an unknown key, many installs from one network, a flood of taps, a stale or replayed signal. The hits ride on the verdict as `fraud_flags`, on the webhook and in the dashboard, and by default attribution stands. Each app can choose rules that act instead: a blocked rule withholds a flagged install's credit, so it counts as organic while its tap stays used. [Fraud rules](/start/fraud-rules/) lists every rule and what blocking it does.

## Apple Search Ads

Apple Search Ads is a separate signal and never changes `matched`. With the [Apple Ads switch](/dashboard/apps/#apple-ads) on, AdTo can use Apple's AdServices token with the install (or with a later claim). Older SDKs and builds with an explicit `collect` list need `appleSearchAdsToken` in it. AdTo asks Apple in the background and can [retry for up to 24 hours](/api/clicks-and-installs/#apple-search-ads). The verdict's `apple_search_ads` object reports the status:

| Status | Meaning |
|---|---|
| `pending` | Waiting for Apple |
| `resolved` | Apple matched the install to a campaign; the record (campaign, ad group, keyword and ad ids, tap-through or view-through) is included and the webhook fires again |
| `no_attribution` | Apple found no record |
| `invalid` | Apple rejected the token |
| `expired` | 24 hours passed without an answer |
| `failed` | No token was present when the lookup ran |

The field is always present on the verdict and is `null` until AdTo accepts a token. The Overview's Apple Search Ads card appears once the window contains a result.

## Where you see the verdict

- In the app: `onAppInstalled` on first launch and on upgrades; `getAttributionData()` later, re-pulled from the server when the cache is empty.
- On your server: the `app.installed` webhook.
- In the dashboard: the Installs and Conversion cards, the **Attribution quality** card, the **Match confidence & referrer health** panel (confidence per platform, Android store answered, fingerprint accuracy, click-to-install latency) and each customer's attribution block.
