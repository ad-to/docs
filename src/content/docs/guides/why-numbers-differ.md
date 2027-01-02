---
title: Why numbers differ
description: Why AdTo's installs do not match App Store Connect, Play Console, Meta or another attribution tool, what to compare, and what to check.
sidebar:
  order: 4
---

A store counts downloads. An ad network counts what it credits to its own ads. AdTo counts an **install** when the app, with the AdTo SDK in it, is first opened on a phone and reports it. So the numbers rarely match, and a steady gap is normal. Look for a fault when the gap is large or changes suddenly.

## First, compare the same thing

1. **The same app and platform.** The Overview adds up all your apps. In [Breakdown](/dashboard/overview/#breakdown), choose **By** platform to split iOS and Android. For one app of several, [export the installs](/api/export/) and count the rows with its `package_name` and `counted_as` `install`.
2. **Only days when the SDK was live.** Start after the version with AdTo reached the store. People on older versions are not counted.
3. **The matching number.** Use the table below.
4. **The same finished days, in the same time zone.** Leave out today. Play Console can also [mark recent days as preliminary](https://support.google.com/googleplay/android-developer/answer/139628).
5. **The same country**, if you filter by one. Each side [finds it its own way](#adto-and-the-app-stores).

| Compare | With this in AdTo | Its days are in |
|---|---|---|
| App Store Connect: [First Time Downloads](https://developer.apple.com/help/app-store-connect-analytics/reference/metrics-definitions/) | **Installs**, iOS | [UTC in Analytics; UTC or Pacific Time in Sales and Trends](https://developer.apple.com/help/app-store-connect/measure-app-performance/differences-in-reporting-tools/) |
| Play Console: [First opens](https://support.google.com/googleplay/android-developer/answer/139628), the closest match. It includes returning devices | **Installs** plus **Reinstalls**, Android | Pacific Time |
| Play Console: [Device acquisitions](https://play.google.com/console/metrics/acquisitions/), new devices | **Installs**, Android | [Pacific Time](https://support.google.com/googleplay/android-developer/answer/139628) |
| Meta Ads Manager | Installs of the links in your Meta ads | [Your ad account's time zone](https://developers.facebook.com/documentation/ads-commerce/marketing-api/reference/ad-campaign-group/insights) |

In AdTo, the Overview's tiles and summary chart use UTC, Breakdown uses your browser's time zone, and a report uses the one shown on it. For any other, use the [analytics query](/api/admin-api/#the-analytics-query) with its `tz`, such as `America/Los_Angeles` for Pacific Time.

Do not compare AdTo with **Installations** or **Sessions** in App Store Connect. They cover only [users who agreed to share their data](https://developer.apple.com/help/app-store-connect-analytics/reference/metrics-definitions/).

## AdTo and the app stores

| What happens | App Store and Google Play | AdTo |
|---|---|---|
| Downloaded, not opened | Counted as a download | Not counted. If it is opened later, it counts on the day the report arrives |
| A second or new phone on the same store account | Apple's [app units](https://developer.apple.com/help/app-store-connect/reference/reporting/sales-and-trends-metrics-and-dimensions/) do not count it. Play Console counts it in device acquisitions, not in [user acquisitions](https://play.google.com/console/metrics/acquisitions/) | A new install |
| Deleted and installed again | Apple: a [redownload](https://developer.apple.com/help/app-store-connect-analytics/reference/metrics-definitions/). Play Console: a [returning device](https://play.google.com/console/metrics/acquisitions/) | A reinstall, shown apart from new installs. It is a new install [after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install), or if the phone last had the app before you added AdTo |
| An existing user updates to your first version with AdTo | An update | An app update, not a new install. Someone who first installed the app shortly before can count as new |
| A phone unused for more than 30 days is used again | Play Console counts it as [an acquisition](https://play.google.com/console/metrics/acquisitions/) (a reactivation) | Not counted |
| Another Android store, or an APK file | Play Console counts [Google Play only](https://play.google.com/console/metrics/acquisitions/) | Counted when opened |
| The app waits for consent | Counted | Not counted until the user agrees and the app [turns collection on](/sdk/device-data-and-privacy/#waiting-for-consent) |
| No connection at the first start | Counted | Counted when the report arrives. The SDK keeps trying for 14 days after the first start, whenever the app is open |
| Country | Apple: [the billing address](https://developer.apple.com/help/app-store-connect/reference/reporting/sales-and-trends-metrics-and-dimensions/). Play Console: [where the user is based](https://play.google.com/console/metrics/acquisitions/) | The network the phone used. A VPN changes it |

## AdTo and Meta or another ad network

- **Views.** Meta can credit an ad that was seen but not clicked. AdTo does not receive those views.
- **Windows.** Meta follows the [attribution setting of the ad set](https://www.facebook.com/business/help/460276478298895), such as 7 days after a click and 1 day after a view. AdTo's are [below](#how-far-back-adto-looks).
- **The day.** Meta can put a result on the [day of the ad view or click](https://developers.facebook.com/documentation/ads-commerce/marketing-api/app-event-api). AdTo uses the day the install was reported.
- **Several networks.** Two networks can each count the same install. AdTo credits it to one link at most.
- **Ads that do not go through your link.** The install is organic in AdTo, unless [Apple Ads](/sdk/deterministic-attribution/#apple-search-ads) (iOS) or [Meta's referrer](/dashboard/apps/#meta-ads) (Android) names the network. Meta needs a key.
- **Missing Apple Ads campaigns.** Since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2, [Apple Ads](/dashboard/apps/#apple-ads) is on by default for new installs. Check the app’s switch and SDK version. Older SDKs and builds with an explicit `collect` list require `appleSearchAdsToken` in it. Compare campaign IDs, since Apple omits names. A pending result can take up to 24 hours.
- **Clicks.** Meta counts [link clicks on the ad](https://www.facebook.com/business/help/458681590974355). AdTo counts taps that reach your link, without bots, link previews and [Meta's ad review](/links/how-a-tap-is-routed/#when-the-click-is-recorded).
- **iPhone.** iOS has no install referrer. AdTo needs a [copied link](/sdk/deterministic-attribution/), or a tap and a first start from the same network address. A switch between Wi-Fi and mobile data, a VPN or iCloud Private Relay can break that.
- **Apple's frameworks.** AdTo's installs do not come from SKAdNetwork or AdAttributionKit. Do not add them to numbers that do, or expect the two to match. That includes [Apple ad reports](/guides/apple-ad-reports/): the installs in them are already in your install numbers.

**If AdTo [sends installs to Meta](/guides/send-installs-to-meta/)**, look in Ads Manager for the event name you chose (`Lead` unless you changed it), not for app installs. AdTo sends only new installs credited to a tap with Meta's click id, and [holds some back](/guides/send-installs-to-meta/#what-is-held-back). Ads Manager then shows only the events Meta [attributes to its ads](https://www.facebook.com/business/help/337196340694086); Events Manager shows the others too.

### How far back AdTo looks

| What connects the install to the tap | How old the tap may be |
|---|---|
| Store install referrer (Android) | No limit. Past 30 days the install is flagged [`stale_referrer`](/start/fraud-rules/) |
| Copied link, or Meta's referrer | 7 days, unless you changed it for the app |
| Fingerprint (the network and the phone's traits) | 24 hours if the phone's model or screen can be compared and it is not on mobile data. Otherwise 2 hours, unless you changed it for the app |

## AdTo and another attribution tool in the same app

- **Start.** When existing users update to the version with AdTo, they count as app updates. Another tool may count them as installs, as [Adjust does](https://help.adjust.com/en/article/data-discrepancies).
- **Links.** Each tool sees only taps on its own links, unless you [run both on one tap](/guides/migrate-from-branch-adjust-appsflyer/#running-both-for-a-while).
- **Ad networks and advertising ID.** Another tool may [ask networks about an install by its device ID](https://support.appsflyer.com/marketers/docs/appsflyer-attribution-model). AdTo asks only Apple Ads and never matches on the advertising ID.
- **Windows.** After a click, the defaults are 7 days with a device ID and 6 hours without at [Adjust](https://help.adjust.com/en/article/attribution-windows), and 7 days with a referrer or device ID and up to 24 hours without at [AppsFlyer](https://support.appsflyer.com/marketers/docs/set-up-lookback-windows). Yours may be set differently.
- **Reinstalls.** By default AdTo counts one as new after 90 days since the last counted install and 14 days without opening the app. [Adjust's defaults](https://help.adjust.com/en/article/redownloads) are the same.
- **Consent and days.** Check that both SDKs wait for consent in the same way, and that both reports use one time zone. Adjust [uses UTC](https://help.adjust.com/en/article/data-discrepancies).

## If the gap still looks wrong

**AdTo shows more than the store:**

- **Test builds use the live key.** Give them the key of the [test environment](/dashboard/settings/#test-environment). Phones on the [test devices](/dashboard/settings/#test-devices) list still count.
- **TestFlight installs count.** Leave them out with a filter on **install store** in Breakdown.
- **Google opens your uploads on its own test devices.** With the live key in the build, [those runs](https://support.google.com/googleplay/android-developer/answer/9842757) can count.
- **The Android app sends no device ID.** Without `deviceTier` in [`collect`](/sdk/device-data-and-privacy/#choosing-what-to-collect), every reinstall counts as new.
- **Fake installs.** Flagged installs still count. Look for [fraud flags](/start/fraud-rules/) on the Overview's **Quality** tab.

**AdTo shows fewer than the store:**

- **The release build does not report.** It has the test key or none, or never starts the SDK. Run [Check setup](/dashboard/apps/#check-setup).
- **AdTo refuses the installs** because the account stayed [over its limit](/dashboard/settings/#plan).
- **New users are taken for updates.** This can happen when the app is updated more than a day after the download and only then opened, or only then allowed to report. AdTo [counts them as new installs](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) when it can tell. The **Installs** tile says how many app updates it left out.

**The installs are there, but fewer are credited to a link:** see [An install is not attributed](/guides/troubleshooting/#an-install-is-not-attributed).

**Two screens of AdTo differ:** see [Numbers that do not add up to each other](/dashboard/overview/#numbers-that-do-not-add-up-to-each-other).
