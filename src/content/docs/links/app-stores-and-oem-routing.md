---
title: App stores and OEM routing
description: Which store a visitor without the app is sent to, how Android store URLs are tagged with the click id, how Huawei, Samsung, Xiaomi and vivo devices are detected, and how the SDK reads the referrer back.
sidebar:
  order: 3
---

When a mobile visitor does not have the app, AdTo sends them to a store. On Android it attaches the click id, and the store hands it back to the app through the install referrer, which makes the install deterministic. This page covers the store URLs, the tagging and the device detection. The order in which the store competes with custom redirects and fallbacks is in [How a tap is routed](/links/how-a-tap-is-routed/).

## Store URLs per app

Each app on the **Apps** page can hold six store URLs. The server checks the host when you save:

| Field | Accepted hosts | Used for |
|---|---|---|
| **App Store URL** | Exactly `apps.apple.com` | Every iOS tap |
| **Play Store URL** | Exactly `play.google.com` | Android taps not sent to an OEM store |
| **Huawei AppGallery URL** | `appgallery.huawei.com`, `appgallery.cloud.huawei.com`, `url.cloud.huawei.com`, or a subdomain of one | Huawei and Honor devices |
| **Samsung Galaxy Store URL** | `galaxystore.samsung.com`, `apps.samsung.com`, `galaxy.store`, or a subdomain | Samsung devices |
| **Xiaomi GetApps URL** | `global.app.mi.com`, `app.mi.com`, or a subdomain | Xiaomi, Redmi and POCO devices |
| **vivo store URL** | Any http(s) URL | vivo devices |

The four OEM fields sit under **Other Android stores**. They are optional; leave them empty to send every Android visitor to Google Play. The **Store routing** chip on an app card turns green once an App Store or Play Store URL is set.

## Which store a visitor gets

- **iOS**: the App Store URL. Without one, there is no store destination.
- **Android**: the device's brand is detected from the user agent and, on modern Chrome whose user agent is frozen, from the `Sec-CH-UA-Model` client hint. If the brand has a configured store URL, that store is used; otherwise the Play Store URL. An OEM URL works even when no Play Store URL is set. With neither, there is no store destination.

Brand detection takes the first match in this order:

| Brand | User-agent tokens | Model-hint patterns | Store field |
|---|---|---|---|
| apple | `iPhone`, `iPad`, `iPod` | | App Store |
| huawei | `HUAWEI`, `HONOR`, `HarmonyOS`, `HuaweiBrowser`, `HMSCore` | starts with `HUAWEI` or `HONOR` | Huawei AppGallery URL |
| samsung | `SamsungBrowser`, `SM-` plus a letter and three digits, `GT-I`/`GT-N` plus four digits, `SAMSUNG` | starts with `SM-` plus a letter and three digits | Samsung Galaxy Store URL |
| xiaomi | `Xiaomi`, `MIUI`, `HyperOS`, `Redmi`, `POCO`, `MiuiBrowser` | starts with `Xiaomi`, `Redmi`, `POCO`, `Mi`, `M` plus four digits, or `2` plus six or more digits | Xiaomi GetApps URL |
| vivo | the word `vivo`, `VivoBrowser` | `V` plus four digits and an optional letter | vivo store URL |
| oppo | `OPPO`, `ColorOS`, `HeyTapBrowser`, `CPH` plus four digits | starts with `CPH` plus four digits | None: Play Store (detected for analytics only) |
| google | `Pixel` | starts with `Pixel` | None: Play Store |

Matching is case-insensitive. A device with no recognizable brand goes to Google Play.

## How the store URL is tagged

| Store | Parameter added | Value |
|---|---|---|
| App Store | `pt`, `ct`, `mt` | Keep any existing `ct`. Otherwise use the app’s token or the URL’s own `pt`, add the [campaign name](#which-campaign-app-store-connect-shows) and set `mt=8` unless the URL has its own `mt`. With neither token the URL stays as saved. AdTo never adds a click ID. |
| Google Play and every OEM store | `referrer` | `adto_click=<click id>&adto_l={username}/{slug}`, URL-encoded as one value |

A saved Google Play store redirect keeps its own referrer fields after AdTo's two keys, with optional [Play Console campaign tags](/links/play-console-campaigns/). A Play URL supplied through `adto_redirect` or `adto_redirect_android` on the tap loses any incoming referrer. OEM stores get only AdTo's two keys. The `adto_l` part names the link, so AdTo can recover it even when the web click was never recorded.

The same rules apply to custom redirects from the tapped URL, the matching rule or the link. On iOS, AdTo treats `apple.com` and its subdomains as App Store destinations and never adds the click. The campaign rules apply to `apps.apple.com` and `itunes.apple.com` only, including a target, fallback or expired link destination (`expired_url`) on either host. Other Apple pages are used as saved. On Android, AdTo adds the referrer to `play.google.com` and the Huawei, Samsung and Xiaomi store hosts above. A non-store web destination can receive link-level UTM values, query parameters forwarded from the tapped URL, and `adto_click` according to the [web query settings](/links/url-parameters/#your-own-parameters). With [MMP click handoff](/guides/migrate-from-branch-adjust-appsflyer/#running-both-for-a-while) enabled, supported tracking URLs can receive `clickid` and an optional `pid`. The app's **vivo store URL** field is the way to tag vivo URLs because the store has no fixed host list.

### Which campaign App Store Connect shows

In **App Store Connect › Analytics › Campaigns**, AdTo's own links start with `adto-`; an ad partner's campaigns appear under their own names. For example, a link with the slug `invite` and no campaign set appears as `adto-invite`. A share of `/invite?utm_campaign=summer%20sale` uses `adto-summer_sale` instead. [Link health](/links/how-a-tap-is-routed/#the-app-store-campaign-note) shows the exact name for a tap without overrides.

AdTo leaves an existing `ct` alone, even when it is empty. For other URLs, AdTo uses the [App Store provider token](/dashboard/apps/#app-store-campaign-counts) first, then the URL’s own `pt`. Either must be 1 to 20 digits. With a valid token, AdTo picks the first nonblank name in this order. A placeholder the ad network left unfilled, such as `{{campaign.name}}`, counts as blank.

1. the tapped URL's `adto_campaign`, then its `utm_campaign` (an ad network fills these with the ad's campaign name or ID, for example `Leads_ios_ksa_ADTO`; for a Meta ID, App Store Connect shows the campaign's name once AdTo has read it);
2. the link's **campaign**, then its **UTM campaign**;
3. the link's slug.

For a repeated query key, the first value applies. This also holds when a phone scans a QR code and overrides the desktop campaign. A routing rule can change the destination. Neither the rule nor `forward_query` changes the order above.

AdTo keeps ASCII letters, digits, `_`, `-` and `.` and turns other characters into `_`. It merges repeated `_` and removes `_` at both ends. If nothing remains, as with an Arabic name or a name that is only `adto-`, AdTo uses the cleaned slug. For an ad partner, a name with no letter or digit counts as nothing left: a Meta campaign shows under its ID, and a written name gives way to `adto-<slug>`.

An ad partner's tap carries no `adto-`, only up to 30 characters of the name. A Meta ID keeps the first name AdTo read for it, so a rename in Meta does not split the campaign. A campaign that was already running as `adto-<ID>` keeps it, and a second campaign with the same name, or one named with another ID, keeps its ID.

For other taps, AdTo adds `adto-` once. It recognizes the prefix regardless of case, so `ADTO-Summer` becomes `adto-Summer`. The five characters of the prefix count toward the **30-character limit**. AdTo keeps up to 25 characters after the prefix and drops a trailing `_` left by the cut. A slug made entirely of underscores becomes `adto-_`.

App Store Connect keeps earlier counts under their original names. If you previously saw `invite`, look under `adto-invite` for new taps.

:::note[App Store campaign links]
A campaign link from App Store Connect (with `pt`, `ct` and `mt`) can still go in the **App Store URL** field or a link's **Custom URL**. A URL with its own `ct` is never changed. Include a valid `pt` on that URL too, or App Store Connect cannot count the campaign. Those numbers stay in App Store Connect: Apple passes nothing from the URL to the app. iOS installs become deterministic in AdTo through [iOS tap-to-store](/links/how-a-tap-is-routed/) and the SDK's pasteboard read, or through Apple Search Ads; otherwise the fingerprint decides. See [How attribution works](/start/how-attribution-works/).
:::

## How the SDK reads the referrer back

On the first launch the Flutter SDK reads the install referrer natively and sends it with the install registration. Google Play returns the decoded referrer. For example, `adto_click=<id>&adto_l=acme/welcome&utm_source=newsletter` includes a saved source. The SDK forwards the whole string.

| Store | Reader | What the host app adds |
|---|---|---|
| Google Play | Google's Install Referrer library 2.2, bundled. Up to three connection attempts 3 seconds apart on `SERVICE_UNAVAILABLE`, `SERVICE_DISCONNECTED` and `DEVELOPER_ERROR`; `FEATURE_NOT_SUPPORTED`, a missing Play Store and Play's own organic marker are final answers. | Nothing |
| Huawei AppGallery | Built in, no library | Nothing |
| vivo | Built in, no library | Nothing |
| Samsung Galaxy Store | Reached by reflection | `store.galaxy.samsung.installreferrer:samsung_galaxystore_install_referrer:4.0.0` in the app's Gradle dependencies |
| Xiaomi GetApps | Reached by reflection | `com.miui.referrer:homereferrer:1.0.0.7` in the app's Gradle dependencies |

The Samsung and Xiaomi referrers need flutter_adto 1.5.2 or react-native-adto 1.3.0, or later. Earlier versions never read Samsung's, and lost Xiaomi's in release builds with code shrinking (R8, on by default in Flutter and in Expo SDK 58).

The OEM readers are on by default (`AdtoCollection.oemReferrers`). When more than one store returns a referrer, one that names an AdTo click (`adto_click`) wins; otherwise the one whose install began last. If the store that installed the app has not answered and no referrer names a click, later launches ask again, at most five times. The first-launch registration waits at most `installReferrerTimeout` (default 5 seconds); a referrer that arrives later is sent as a claim and upgrades the verdict. The verdict's `referrer_source` names the store: `google_play`, `huawei`, `samsung`, `xiaomi` or `vivo` (`meta` is the Meta on-device referrer, read on Android when the app has a Facebook App ID, in `AdtoConfig(fbAppId:)` or on the Apps page). The Overview's **Install referrer reads** chips show how often each outcome occurred. SDK details are in [Deterministic attribution](/sdk/deterministic-attribution/).

:::caution[Confirm each OEM store with a real install]
Only Google Play documents its `referrer` parameter. The OEM stores are tagged the same way, and the SDK reads each store's referrer API, but whether a given store passes the value through end to end has to be confirmed with a real install from that store before you rely on it.
:::

## What is not tagged

- The store buttons on the desktop QR page carry no click. The Play Store button links to the plain URL. The App Store button follows the same [campaign rules](#which-campaign-app-store-connect-shows) as a phone tap. A scan of the QR code is a new tap on the link, so an Android scan gets its own tag; a click on those buttons does not.
- The "Open in app" buttons on the QR page carry no `adto_click`; the interstitial, tap-to-store and intent-bounce URLs do.
- A verified Universal Link or App Link never reaches the server, so nothing is tagged; the SDK reports the open directly.
