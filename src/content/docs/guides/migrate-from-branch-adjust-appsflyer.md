---
title: Migrate from Branch, Adjust or AppsFlyer
description: Concept-by-concept mapping from Branch, Adjust and AppsFlyer to AdTo links, adto_* parameters, the SDK verdict and the webhooks, with a plain list of what AdTo does not do.
sidebar:
  order: 2
---

This guide is for teams moving deep links and install attribution from Branch, Adjust or AppsFlyer. It maps names and behaviors, nothing else. Vendor terms are written as they appear in those products' documentation. It assumes the hosted service: the API at `https://api.adto.app` and links at `https://{username}.adto.app/{slug}`.


## The verdict in their terms

Every install report returns one `AdtoAppInstallResponse`. This table places the vocabulary of the three products on its fields.

| Concept | AdTo |
|---|---|
| The install came from a link (Branch `+clicked_branch_link`, AppsFlyer `af_status: Non-organic`, Adjust attribution with a tracker) | `matched: true`, `type: 'non-organic'`. `matched` is attribution credit. It is granted only at `matchConfidence` `guaranteed` or `high`. |
| Deterministic match (Branch `+match_guaranteed`) | `matchConfidence: 'guaranteed'`, `matchSource` `referrer` or `clipboard`, and `referrerSource` naming the store: `google_play`, `huawei`, `samsung`, `xiaomi`, `vivo` or `meta`. |
| Probabilistic match (AppsFlyer "probabilistic modeling", Branch "fingerprint") | `matchSource: 'fingerprint'`. `high` is credited. `medium` is not credited but returns a `routing` candidate (`slug`, `deepLink`, `clickParams`, `confidence`). `low` returns nothing. |
| Deferred deep link (Branch `$deeplink_path`, Adjust deferred deep link callback, AppsFlyer `deep_link_value`) | `install.deepLink` (the `adto_deeplink` of the tapped URL) or `install.routing?.deepLink`. For the link's stored path call `adto.resolveLink(username, slug)` and read `deepLinkPath`, the running platform's. |
| First session (Branch `+is_first_session`, AppsFlyer `is_first_launch`) | The `onAppInstalled` emission itself. `installState` is `install`, `reinstall` or `update`. An `update` never runs the fingerprint. It can be a new user [counted as a new install](/start/how-attribution-works/#a-new-user-reported-after-an-app-update). Reinstalls run the full ladder and carry `isReinstall: true`. Use `countedAs` for dashboard and per-link totals (`flutter_adto` 1.4.0+, `react-native-adto` 1.1.0+). |
| Referring link (Branch `~referring_link`) | `install.link?.url` and `install.slug` |
| Who invited the user (AppsFlyer `af_referrer_customer_id` or `deep_link_sub2`, Adjust `clickLabel` from `adj_label`, a Branch custom key such as `referring_user_id`) | `install.link?.referrerCustomerId`, from a link made by `createReferralLink`. The server reads it from the link, so editing the tapped URL cannot change it. See [Referral programs](/guides/referral-programs/). |
| Campaign fields (Branch `~campaign`, `~channel`, `~feature`, `~tags`; Adjust `campaign`, `adgroup`, `creative`, `label`; AppsFlyer `pid`, `c`, `af_adset`, `af_ad`, `af_channel`) | The link's Tracking fields `label`, `campaign`, `adgroup`, `creative`, overridden per tap by `adto_label`, `adto_campaign`, `adto_adgroup`, `adto_creative`, plus `adto_tracker`. Returned as `install.clickParams`. `utm_*` is stored as well and feeds the Overview charts. |
| Custom link data (Branch link data, AppsFlyer `deep_link_sub1` to `deep_link_sub10`) | Link `metadata` (any JSON), returned as `install.customParameters`, or your own parameters on the shared URL, returned as `install.clickParams.query` |
| Identity (Branch `setIdentity`, AppsFlyer `setCustomerUserId`) | `adto.identify(customerId: ..., name: ..., email: ..., phone: ...)`; `adto.logout()` forgets it |
| Events (Branch `BranchEvent`, Adjust event tokens, AppsFlyer `logEvent` with `af_revenue`) | `adto.trackConversion(revenue: ..., currency: ...)` and `adto.trackEvent(name)`. The first `identify` of a new customer on a fresh install records the signup lead. See [Events](/sdk/events/). |
| Attribution read-back (AppsFlyer `onConversionDataSuccess`, Adjust attribution callback) | `onAppInstalled`, `currentAppInstall`, and `getAttributionData()`, which re-pulls `GET /api/v1/attribution` after a restart |
| Server postback (Branch webhooks, Adjust callbacks, AppsFlyer Push API) | [Webhooks](/api/webhooks/): `app.installed`, `app.install_updated`, `app.uninstalled`, `customer.identified`, `event.conversion`, `event.lead`, `app.opened`, `referral.converted`, link changes and, opt-in, `click.recorded`. HMAC-SHA256 signed, logged, retried for about a day. **Only attributed** keeps only what a link earned, as a postback limited to non-organic installs. |
| A sign-up or sign-in postback with the user id and the tracker (an Adjust `sign_up` or `login` callback with `app_user_id` and `tracker`) | [`customer.identified`](/api/webhooks/#the-customer-event): the `identify` customer id and the install with its link, once per user and install. Tag each partner's link with `external_id` and read `install.link.external_id` where you read the tracker. |
| Request signing (AppsFlyer `af_sig`) | Every SDK call carries `x-adto-timestamp` and `x-adto-signature`. Unsigned requests get 401. |

## Branch

| Branch | AdTo |
|---|---|
| Quick Link `https://xyz.app.link/abc` | `https://{username}.adto.app/{slug}`, created on the Links page or with `POST /api/v1/links` |
| `$deeplink_path`, `$ios_deeplink_path`, `$android_deeplink_path` | `ios_deep_link_path` and `android_deep_link_path` on the link; `adto_deeplink` per tap |
| `$fallback_url` | The link's `target` is the last mobile fallback, after the app's `fallback_url` |
| `$desktop_url` | The link's `fallback_url`, or `adto_fallback` per tap. The default is the branded QR page. |
| `$ios_url`, `$android_url` | The link's `ios_redirect_url` and `android_redirect_url`; `adto_redirect_ios` and `adto_redirect_android` per tap |
| `$og_title`, `$og_description`, `$og_image_url` | `og_title`, `og_description`, `og_image_url` on the link, with the app's values as defaults |
| `$web_only`, `$uri_redirect_mode` | No equivalent |
| NativeLink (`checkPasteboardOnInstall`, `willShowPasteboardToast`) | The pasteboard read is on by default on iOS (`AdtoCollection.pasteboard`). `willShowPasteboardPrompt()` works before `initialize()`. The iOS tap-to-store page is the web side that copies the link. `AdtoPasteButton` renders `UIPasteControl` for late pastes. |
| Install referrer readers (Play, Huawei, Samsung, Xiaomi) | Built in, with retries. Play, Huawei and vivo need no extra library. Samsung and Xiaomi activate when the host app adds their libraries. See [Deterministic attribution](/sdk/deterministic-attribution/). |
| Reinstall event | `installState: 'reinstall'` means the SDK detected a reinstall. The server can also detect one from device history. In either case `isReinstall` is `true` and `countedAs` is normally `'reinstall'`. A [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) counts as a new install (`countedAs: 'install'`). Other attribution services have a rule of this kind with their own periods, so before you compare install counts, set the app's two periods (90 days since the last install and 14 days without opening the app by default) to the ones your old dashboard used. |
| Data Export API | The [raw export](/api/export/) of clicks, installs, opens and events, with the account key |
| Journeys, Universal Email, Deepviews, Data Feeds | No equivalent |

## Adjust

Adjust's tracker URL parameters keep their names in AdTo with a `adto_` prefix.

| Adjust | AdTo |
|---|---|
| Tracker `https://app.adjust.com/<token>` | A link. `adto_tracker` records a tracker name per tap; it has no routing effect. |
| `campaign`, `adgroup`, `creative`, `label` | `adto_campaign`, `adto_adgroup`, `adto_creative`, `adto_label`, falling back to the link's Tracking defaults |
| `deep_link` | `adto_deeplink` |
| `redirect`, `redirect_ios`, `redirect_android`, `redirect_macos`, `redirect_windows` | `adto_redirect`, `adto_redirect_ios`, `adto_redirect_android`, `adto_redirect_macos`, `adto_redirect_windows`, plus `adto_redirect_linux` |
| `fallback` | `adto_fallback` |
| `AdjustAttribution` (`trackerToken`, `trackerName`, `campaign`, `adgroup`, `creative`, `clickLabel`) | `install.clickParams` (`tracker`, `campaign`, `adgroup`, `creative`, `label`), `install.slug`, `install.link` |
| Deferred deep link callback | `onAppInstalled` with `deepLink` or `routing` |
| LinkMe | The pasteboard read plus the iOS tap-to-store page |
| Install referrer with retries | Up to three connection attempts, 3 seconds apart, for transient Play errors. The first-launch registration waits up to `installReferrerTimeout` (default 5 seconds); a referrer that arrives later is sent as a late claim and `onAppInstalled` emits again. |
| `retry_in` | The SDK honors `Retry-After`: up to 10 seconds in-process, longer waits defer to the next launch |
| Apple Search Ads through AdServices | [Apple Ads](/dashboard/apps/#apple-ads) is on by default for new installs since flutter_adto 1.5.3. Older SDKs and builds with an explicit `collect` set need `AdtoCollection.appleSearchAdsToken` in it. The dashboard switch must also be on. The result is on `install.appleSearchAds`, on `getAttributionData()`, on the webhook and on the Overview card. |
| Server callbacks | Webhooks; `sign_up` / `login` callbacks with `app_user_id` and `tracker`: `customer.identified` with **Only attributed** |
| Reattribution | No equivalent for installs: a late deterministic signal can upgrade an organic or fingerprint verdict; a credited install never changes link. Events within the re-engagement window after a link opens the installed app (7 days by default, per app) count for that link; see [Events](/sdk/events/#how-events-reach-a-link). |
| SKAdNetwork and AdAttributionKit | [Apple ad reports](/guides/apple-ad-reports/): Apple's copies of winning postbacks, checked and shown by ad network. AdTo sets no conversion values. The SDK you remove is often what registers your app with Apple: read [Register with SKAdNetwork](/guides/apple-ad-reports/#register-with-skadnetwork) before you do. |
| Other ad-network integrations | [Meta](/guides/send-installs-to-meta/) and [TikTok](/guides/send-website-actions-to-tiktok/) |

## AppsFlyer

| AppsFlyer | AdTo |
|---|---|
| OneLink `https://xyz.onelink.me/abc/...` | `https://{username}.adto.app/{slug}` |
| `af_dp`, `deep_link_value` | `adto_deeplink` per tap; `ios_deep_link_path` and `android_deep_link_path` on the link |
| `deep_link_sub1` to `deep_link_sub10` | Link `metadata` (returned as `customParameters`), the `adto_*` tracking fields, or your own parameters on the URL (`clickParams.query`) |
| `af_web_dp` | The link's `fallback_url` or `adto_fallback` |
| `af_ios_url`, `af_android_url` | The link's `ios_redirect_url` and `android_redirect_url`; `adto_redirect_ios` and `adto_redirect_android` per tap |
| `af_r` | `adto_redirect` |
| `pid`, `c`, `af_adset`, `af_ad`, `af_channel` | `utm_source` and `utm_campaign` (the Overview charts group by these) plus `adto_label`, `adto_campaign`, `adto_adgroup`, `adto_creative` |
| Unified Deep Linking (`subscribeForDeepLink`, `DeepLinkResult`) | `onLinkClick` for direct opens; `onAppInstalled.routing` and `deepLink` for deferred opens |
| Conversion data (`onConversionDataSuccess`: `af_status`, `is_first_launch`, `media_source`, `campaign`) | `onAppInstalled`: `type`, `matched`, `matchSource`, `matchConfidence`, `clickParams`; `getAttributionData()` on later launches |
| `setDeepLinkTimeout` | `installReferrerTimeout` (default 5 seconds) plus late claims |
| `setCustomerUserId` | `identify(customerId: ...)`, with `name`, `email` and `phone` when the app has them |
| `logEvent` with `af_revenue` and `af_currency` | `trackConversion(revenue: ..., currency: ...)` |
| `af_sig` | The request signature on every SDK call |
| Push API | Webhooks: installs, conversions, leads, opens and referrals |
| Pull API, Master API | The [raw export](/api/export/) of clicks, installs, opens and events, and the MCP [`analytics` tool](/guides/automation-and-agents/#mcp-server) for totals by link, campaign, country and other dimensions, both with the account key; `GET /api/v1/links` (lifetime `click_count`); the dashboard |
| Protect360 | [Fraud rules](/start/fraud-rules/) on every install (emulator, impossible speed, click injection, a non-Play installer, an unknown signing key, install velocity and tap floods per network, stale and replayed signals) and every referral (the referrer's own device or network). Each app picks the rules that withhold credit or reject a referral; the others only flag. No device attestation yet. |
| Apple Search Ads | `appleSearchAds` on the verdict |
| SKAdNetwork and AdAttributionKit | [Apple ad reports](/guides/apple-ad-reports/): Apple's copies of winning postbacks, checked and shown by ad network. AdTo sets no conversion values. The SDK you remove is often what registers your app with Apple: read [Register with SKAdNetwork](/guides/apple-ad-reports/#register-with-skadnetwork) before you do. |
| Conversion Studio | None |
| Other ad-network integrations | [Meta](/guides/send-installs-to-meta/) and [TikTok](/guides/send-website-actions-to-tiktok/) |

AppsFlyer separates routing (UDL) from attribution data (GCD). AdTo separates them inside one object: `routing` says where to send a new user, `matched` and `clickParams` say who gets credit.

## Importing your links from a CSV

On the Links page, choose **Import CSV** and select your file. The panel looks only at the headers. Changing the values in a row never changes the preset.

- A file with an AdTo column such as `slug` or `target` stays on **AdTo columns**. If you added `slug` to a Branch or OneLink export, the panel names the vendor columns it will ignore, and any AdTo columns that preset would ignore in turn. Choose that vendor's preset to import those columns and keep your edited slugs.
- When the headers identify one vendor's export, the panel selects its preset. For example, **Short link** together with **Long link** identifies OneLink. Two exports share names with AdTo and are still recognized: Branch's complete seven-column bulk file (`campaign`) and a Firebase Dynamic Links export (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`). Adding any other AdTo column switches the file to **AdTo columns**.
- If the headers match more than one export or none at all, the panel starts on **AdTo columns** and asks you to choose a preset.

Check the preview for your slugs and destinations. A preset you choose yourself stays selected until you close the panel, even if you pick another file. If two headers map to the same name, the panel lists them and uses the first non-empty value in each row, reading left to right.

The panel previews the first ten links with notes and lists unused columns under **Ignored, not imported**. When you start the import, it creates up to 100 links per request. If the selected preset finds no fields in a row, the panel skips that row, leaves it out of the import count and reports its line number; the failures are listed in line order. A row's line number is the physical line of the file it starts on, so it still matches your editor when a cell holds line breaks or the file has blank lines. See [Importing links](/dashboard/links/#importing-links) for how the panel works and [Importing an FDL export](/guides/migrate-from-firebase-dynamic-links/#importing-an-fdl-export) for the Firebase preset.

### What moves, and what does not

The import creates links on AdTo, with the slug, destinations, campaign fields and social preview your file holds. It does not move a link's address.

- A link on `app.link`, `onelink.me` or another vendor subdomain cannot move. That address belongs to Branch or AppsFlyer; it answers only while your plan with them does, and AdTo cannot take it over. Before you import, the panel counts the file’s links by the host of their short URL when the file has one, so you can see how many these are.
- A link on a domain you own can keep its address: add the domain under **Settings > Custom domain** and point it at AdTo, and `go.yourbrand.com/spring-sale` is served by AdTo. A [custom domain](/links/custom-domains/) comes with the Growth and Scale plans, not Free or Starter. Until it is set up, the imported links live on `https://{username}.adto.app/{slug}`.
- An AdTo slug is one path segment, letters, digits, `_` and `-`. A OneLink short link has two (`/hjVs/5a56b94a`: the template ID and the link ID): the import keeps the last, `5a56b94a`, so the old two-part path does not carry over as it is. A row whose slug AdTo cannot hold is flagged in the preview and refused by the server. So is a reserved one: `healthz`, `readyz`, `bulk`, `upsert`, or any slug starting with `ext_` or `r-`, in any case.
- Links printed or posted with the old address keep working only while the old address does. To move off a vendor domain, replace those links, or run both tools side by side as described below.

### Branch

The preset reads Branch's bulk link CSV (`campaign`, `channel`, `feature`, `stage`, `tags`, `alias`, `data`, the sample Branch gives in its [Activation Migration Guide](https://help.branch.io/docs/activation-migration-guide)). You can also put link data in separate columns. The preset accepts keys with or without Branch's `$` and `~` prefixes and dashboard labels such as **Link Title**, **Link Alias** and **Social Media Title**.

The preset reads keys in the `data` JSON object the same way it reads column headers. For the same field, a nonempty column takes precedence over JSON. A root path such as `/` clears the path even if the JSON contains an old route. For example, **iOS Default Redirect** in a column overrides `$ios_url` in `data`. A platform-specific path takes precedence over the shared path, even when the platform path is in `data` and the shared path is a column.

The importer limits tracking fields and labels to 255 UTF-16 code units and social preview text to 150. It keeps whole characters (code points). An emoji made of several code points can still be cut short.

| Branch | Becomes |
|---|---|
| `alias` (also **Link Alias**) | the slug, unless the file has a `slug` column of your own (an export you edited). Without either, the last path segment of a `short_url` column when the file has one. |
| `campaign` | `campaign` and `utm_campaign` |
| `channel` | `utm_source` |
| `feature` | `utm_medium` |
| `$marketing_title` (also **Link Title**) | `label` |
| `$ios_url` (**iOS Default Redirect**) | `ios_redirect_url`, else the `$fallback_url` below |
| `$android_url` (**Android Default Redirect**) | `android_redirect_url`, else the `$fallback_url` below |
| `$desktop_url` (**Desktop Default Redirect**) | `fallback_url`, the desktop destination, else the `$fallback_url` below |
| `$fallback_url` (**Original Web URL**) | `target`, and the destination of each platform above that has no URL of its own |
| `$deeplink_path`, `$ios_deeplink_path`, `$android_deeplink_path` | `ios_deep_link_path` and `android_deep_link_path`: the shared path for both, a platform's own path for that platform. A scheme link such as `myapp://item/1` or a web URL is cut to its route (`item/1`). |
| `$og_title`, `$og_description`, `$og_image_url` (**Social Media Title**, **Social Media Description** or **Description**, **Social Media Image URL** or **Image URL**) | `og_title`, `og_description` (150 UTF-16 code units each), `og_image_url` |
| `stage`, `tags`, `$canonical_url`, `$web_only` and any custom key | ignored |

The preset follows [Branch's fallback order](https://help.branch.io/marketer-hub/deep-link-reference.md#fallback-order). On iOS and Android, visitors without the app go to the platform URL if present, otherwise to `$fallback_url`. On desktop, the fallback is `$desktop_url` if present, otherwise `$fallback_url`. Desktop visitors go directly to that URL unless the app has the desktop QR page turned on. In that case, the QR page includes a link to the fallback URL.

The channel, feature and campaign pairs are the ones Branch itself uses when it adds UTM parameters to a web destination (`~channel` to `utm_source`, `~feature` to `utm_medium`, `~campaign` to `utm_campaign`). Branch does not publish the header row of the Links page's **Download**, so a file from there is read by the names above and anything else is listed as ignored.

### AppsFlyer

The preset reads two files. The Export of **OneLink Custom Links** (see [Export OneLink URLs](https://support.appsflyer.com/hc/en-us/articles/4416027813905)) has `Link name`, `Media source`, `Campaign name`, `Short link`, `Long link`, a modified date and `Modified by`. A **Bulk Links** CSV (see [Perform OneLink bulk actions via CSV](https://support.appsflyer.com/marketers/docs/perform-onelink-bulk-actions-via-csv.md)) has `Custom Link ID` and one column per link parameter. The export keeps a link's other parameters in its long link, so the preset reads the parameters of both: a column wins over the same parameter in the long link, whatever the two are called: **Media source** beats `pid` and **Campaign name** beats `c` in a long link's query. Only the link parameters in the table are read from the query; anything else there, including a `custom_link_id`, is listed as ignored, so the slug comes from the **Custom Link ID** column or the short link and never from a long link.

| AppsFlyer | Becomes |
|---|---|
| `Custom Link ID`, else the last path segment of `Short link`; a `slug` column of your own (an export you edited) wins over both | the slug |
| `Link name` | `label` |
| `pid` (`Media source`) | `utm_source` |
| `c` (`Campaign name`) | `campaign` and `utm_campaign` |
| `af_channel` | `utm_medium` |
| `af_adset`, `af_ad` | `adgroup`, `creative` |
| `af_ios_url`, `af_android_url` | `ios_redirect_url`, `android_redirect_url` |
| `af_web_dp` | `fallback_url`, the desktop destination |
| `af_r` | each of the three destinations above that has no value of its own |
| `deep_link_value` | `ios_deep_link_path` and `android_deep_link_path`. A root path such as `https://shop.example/` clears any route from the long link. A path (`/item/1`) loses its leading `/`; a web URL (`https://shop.example/item/1?x=1`) is cut to its path and query (`item/1?x=1`), and a scheme link (`myapp://item/1`) to the part after the scheme (`item/1`). A deep-link path cannot hold a full URL, so the origin is dropped |
| `af_og_title`, `af_og_description`, `af_og_image` | `og_title`, `og_description` (150 UTF-16 code units each), `og_image_url` |
| `af_dp`, `af_sub1` to `af_sub5`, `deep_link_sub1` to `deep_link_sub10`, click lookback, cost and `is_retargeting`, dates and `Modified by` | ignored |

The export does not include links made by the SDK, the OneLink API or a bulk upload, and its long links do not show the template's own destinations (the store pages and web fallback set on the template). A row with no destination or deep link of its own is flagged and imports with none, so set them on the link or on the app afterwards. `deep_link_value` names in-app content for your app to read and AdTo has no field for that: it is imported as a path, so check that your app routes it.

## Running both for a while

A migration is safer when both tools see the same traffic for a few weeks. Keep the MMP's SDK in the app next to flutter_adto, point an AdTo link's **If the app isn't installed (iOS)** and **(Android)** at the MMP's tracking link, and turn on **MMP click handoff** on the Apps page. Choose **Custom URL** (`ios_redirect_url` and `android_redirect_url`). When editing a link with either custom URL already saved, enter the tracking link in both fields yourself. On a link with neither URL saved, entering it once can fill the untouched field. A tap then goes through AdTo, which records the click, and on to the MMP's link with AdTo's click id added:

| Destination host | Added |
|---|---|
| `*.onelink.me`, `app.appsflyer.com` (AppsFlyer) | `clickid=<AdTo click id>`, and `pid=<your media source>` when the app sets one |
| `*.sng.link` (Singular) | the same |
| `app.adjust.com`, `adj.st` (Adjust) | the same |

A `clickid` or `pid` already in the tracking link is kept. Store URLs, scheme links and other hosts are never changed. The click id is the 16-character `adto_click` value that names the click in AdTo, so an install the MMP attributes can be looked up on the AdTo side by it. Whether the MMP keeps the `clickid` parameter in its raw data depends on the link and partner settings in its own dashboard; check one test install there before relying on it. The store redirect then belongs to the MMP's link, so AdTo's own install match for those taps falls back to the store referrer the MMP passes on, or to the fingerprint.

## How attribution differs

- Deterministic signals win in this order: store install referrer, pasteboard, Meta referrer. Then the fingerprint. Then organic. See [How attribution works](/start/how-attribution-works/).
- One install per click. A click another install already consumed moves the ladder on to the next signal; `click_reuse` is flagged only when nothing later matches.
- Fingerprint candidates are web clicks from a phone with the same hashed IP and OS family. The window is 24 hours for clicks that share a device model or a screen profile with the install, the probabilistic window Adjust gives a click, and 2 hours for clicks with neither and for installs on cellular. The 2-hour window can be set per app (1 to 720 hours) in the app's Advanced settings.
- App updates (`install_state: update`) never run the fingerprint. Reinstalls do, and carry `is_reinstall: true`. Late claims never run the fingerprint.
- The blocked fraud rules, the low-entropy window and an install's webhook app are read from the app the install concerns, and an install is only matched against its own app's links.
- A pasted link or a Meta referrer earns credit for 7 days (per app); an older one routes the user without credit. Store referrers keep 30 days.
- Apple Search Ads is resolved server-side and arrives later: `pending`, then `resolved`, `no_attribution`, `invalid` or `expired`. Only `resolved` and `no_attribution` are final.

## What AdTo does not do

AdTo credits no install through SKAdNetwork or AdAttributionKit and sets no conversion values. It can show [Apple's copies of winning postbacks](/guides/apple-ad-reports/); an app's `Info.plist` names one address for them, so your old tool stops getting them when you switch. AdTo has no ad-network integrations beyond reading the Apple Search Ads token and Meta's install referrer and reporting to [Meta](/guides/send-installs-to-meta/) and [TikTok](/guides/send-website-actions-to-tiktok/) once you connect them, no other postbacks and no re-attribution windows. It takes an advertising identifier only when the app supplies one (`advertisingIdProvider`; in Flutter, usually the optional `flutter_adto_adid` package; not in the iOS and Android betas), and its SDKs are for Flutter, React Native, [iOS](/ios/) and [Android](/android/) (both beta), and the web. The full list, with the probabilistic-matching limits and Apple's fingerprinting rules, is on [What AdTo does not do](/start/what-adto-does-not-do/).
