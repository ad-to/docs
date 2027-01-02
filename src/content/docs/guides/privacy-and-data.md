---
title: Privacy and data
description: What AdTo stores about visitors, devices and customers, for how long, what the SDK sends, what you can delete, and what to put in a privacy policy.
sidebar:
  order: 7
---

This page lists the personal data AdTo handles for your account, table by table, with the retention each column gets from the daily sweep (400 days, or the shorter window your account sets in Settings → **Data retention**). The sweep itself is specified on [Scheduled jobs and retention](/guides/scheduled-jobs-and-retention/). "Retention" means the value is set to `NULL` once the row is older than the cutoff; "forever" means the sweep never blanks it, so it lasts as long as its row. Rows of `clicks`, `app_installs`, `events` and `app_opens` older than the cutoff are deleted outright once the daily rollups hold their day, which leaves only the per-link daily counts; the one exception is an event with a store transaction id (a purchase, renewal or refund), kept with its personal columns nulled so its transaction is still known.

## IP addresses

Every request's address is read from `CF-Connecting-IP` (else the first `X-Forwarded-For` entry, else `0.0.0.0`).

- **Hashed:** `sha256("<IP_SALT>:<address>")`. IPv6 addresses are cut to their /64 prefix before hashing, because privacy extensions rotate the interface id between the browser tap and the app's first launch; IPv4-mapped addresses are hashed as the plain IPv4, and addresses whose /64 prefix is all zeros (loopback) are hashed in full. The hash is the join key for fingerprint matching, the beacon, the `install_velocity_ip` and `click_storm_ip` rules, the per-IP rate limits and the Overview's "unique visitors". It is only as private as `IP_SALT`.
- **Raw:** stored by default. The plain address is kept in `clicks.ip_raw`, `app_installs.ip_raw` and `events.ip_raw` until retention, where the Customers detail page and the admin API show it; a request with no address (the `0.0.0.0` fallback) stores none. Matching, fraud rules and rate limits never use it.

| Table | Hashed | Raw | Until |
|---|---|---|---|
| `clicks` | `ip_hash` | `ip_raw` | the row is deleted at retention (nulled while the daily rollups catch up) |
| `app_installs` | `ip_hash` | `ip_raw` | the same |
| `events` | none | `ip_raw` (events from the web pixel or a store notification keep none) | the same |
| `app_opens` | `ip_hash` | none | the same |
| `rate_limits` | in the key | none | rows deleted after the window passes; only the sign-in and password-reset limits use it |

Bots (recognized by their User-Agent) never produce a click row. Link taps set no cookies; the only cookies are the dashboard session and the two Google sign-in cookies.

## Clicks

| Data | Column | Source | Until |
|---|---|---|---|
| Device family, OS label, browser | `device_type`, `os`, `browser`, `os_major`, `os_minor` | User-Agent; `Sec-CH-UA-Platform-Version` for the Android version, Safari's `Version/` token for the iOS version | forever |
| Device model | `device_model` | `Sec-CH-UA-Model` client hint or the WebView `Build/` token, lower-cased; from the SDK on in-app clicks | retention |
| Raw User-Agent | `ua_raw` | header, cut to 512 characters | retention |
| Language | `accept_language` (128 characters), `lang` (primary tag) | `Accept-Language` | `accept_language` at retention; `lang` forever |
| Geo and network | `country`; `region`, `city`, `asn`, `as_org` (128 characters) | Cloudflare's location data for the request's address, from its proxy in front of AdTo. Cloudflare passes on the network's number; its name (`as_org`) is looked up from that number on AdTo's servers, in DB-IP's free list of networks | `country` forever; the rest at retention |
| Screen profile | `screen_width`, `screen_height`, `pixel_ratio`, `max_touch_points`, `connection_type` | the beacon of the pages a phone gets instead of a plain redirect: the mobile interstitial, the iOS tap-to-store page, and the Facebook and Instagram page on Android | screen fields after 30 days; `connection_type` forever |
| Device settings | `text_size` (iOS and iPadOS only), `dark_mode`, `high_contrast` (Increase Contrast), `reduce_motion` (Reduce Motion), `utc_offset_min` | the same beacon, from the browser's media queries, the system body font and the page's clock | with the screen fields, after 30 days |
| Traffic source | `referrer` | `Referer` header reduced to its origin, or to `android-app://<package>` when an Android app opened the link; null for AdTo's own hosts | forever |
| Campaign and the link's own parameters | `utm_*`, `link_params` (`adto_*` values, and the URL's other keys in `query`, so links should not carry personal data) | the link URL's query string | forever |
| Ad click ids | `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`: the id an ad network put on the URL of a tap from its ad | the link URL's query string | forever |
| Page button | `cta`, `cta_at` | the link page's beacon: which store, app or website button was tapped first | forever |
| SDK-reported opens | `device_id`, `session_id`, `client_click_time`, `launch_referrer` | the SDK's `POST /api/v1/clicks` | `device_id` and `launch_referrer` at retention; the rest forever |

## Installs

| Data | Columns | Source | Until |
|---|---|---|---|
| Device id | `device_id` | the SDK's device tier: IDFV on iOS (persisted in the Keychain by default) or `ANDROID_ID` | retention |
| Hardware | `device_model`, `device_manufacturer`, `device_kind`, `cpu_type`, `os_build`, `is_physical_device` | device tier | retention; `cpu_family` (derived) and `is_physical_device` forever |
| Screen | `screen_width`, `screen_height`, `screen_density` | device tier | retention |
| Device settings | `text_size` (iOS only), `dark_mode`, `high_contrast` (iOS only), `reduce_motion` | device tier | retention |
| Network | `connectivity_type`, `carrier_mcc`, `carrier_mnc` | device tier | retention |
| Country, ASN | `country`, `asn` | Cloudflare's location data for the install request's address | forever |
| OS, locale | `os`, `os_version`, `os_major`, `os_minor`, `language`, `lang`, `timezone` | always sent | forever |
| UTC offset | `utc_offset_min` | always sent, like the time zone | retention, with the device tier |
| App | `app_platform`, `app_version`, `app_build_number`, `package_name`, `installer_package`, `install_time`, `update_time`, `first_install_ts`, `install_state` | always sent | forever |
| WebView User-Agent | `web_user_agent` (512 characters) | SDK | retention |
| Store referrer | `install_referrer` (8,192 characters), `referrer_store`, `referrer_status`, the click and install-begin timestamps | Play, Huawei, Samsung, Xiaomi or vivo referrer | forever. The string carries `adto_click=<id>` and `adto_l=<username>/<slug>`, plus [saved fields and optional Play campaign tags](/links/play-console-campaigns/) and any other fields the store supplies. |
| Meta referrer | `meta_referrer` (512 characters), `meta_referrer_ts`, `meta_referrer_is_ct` | Meta's on-device provider, only when the app has a Facebook App ID | `meta_referrer` at retention; the rest forever |
| Copied link | `clipboard_slug` | the pasteboard; only the slug and click id are extracted, the clipboard text itself is never stored | forever |
| Apple Search Ads | `asa_token`; `asa_attribution` (campaign, ad group, keyword and ad ids, dates, country) | AdServices on iOS, subject to the [Apple Ads switch](/dashboard/apps/#apple-ads) | the token is nulled as soon as the status settles, or at retention; the record forever |
| Verdict and fraud | `matched*`, `match_*`, `referrer_source`, `candidate_count`, `routing_click_id`, `fp_shadow_*`, `fraud_flags`, `blocked_by` | the server | forever |
| Signing certificate | `signing_cert_sha256`: the SHA-256 of the certificate the app is signed with (Android). It identifies your build, not the person | `metadata.build_signature` from the SDK | forever |
| Free-form | `metadata` | whatever the app put in the request's `metadata` | forever |

### Advertising identifiers

`POST /api/v1/app-installs` accepts `ad_id` and `ad_tracking_limited` and stores a supplied advertising ID apart, in `ad_identifiers`, by install id; the table holds no `device_id`. The row is written once, and deleted by the retention sweep or an erasure of its device. Only the device's [data export](#a-request-from-one-person) reads it, and includes it. The core SDKs read neither the GAID nor the IDFA; these fields are sent when the app supplies them through `advertisingIdProvider`. In Flutter, the optional `flutter_adto_adid` package is the standard way, and it gives no id when the user did not allow tracking (`ad_tracking_limited` is then `true`). See [Device data and privacy](/sdk/device-data-and-privacy/).

### What the SDK sends per tier

The device tier (`AdtoCollection.deviceTier`) is on by default and `persistDeviceId` is `true` by default. With the device tier on, every install registration carries the device id, hardware, screen, settings and network fields above, and every in-app click the device id and model. With it off, those fields are absent: the server then cannot detect reinstalls by device, the fingerprint has no model or screen signal, and `GET /api/v1/attribution` works by `install_id` only. The OS, locale (the UTC offset included), app and referrer fields are sent regardless. The pasteboard read (`AdtoCollection.pasteboard`) is on by default on iOS while one of the account's pages copies the link (tap-to-store or the interstitial), off on Android, unless the dashboard or `collect` says otherwise; on iOS 16 and later it triggers the system paste notice. Since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2, the Apple Ads token follows the app’s switch by default. The switch starts on.

## Customers and events

- `customers.name` (200 characters), `email` (254) and `phone` (32) are stored **in plain text**, exactly as your app sends them in `identify` events (`apps/worker/src/api_events.ts`). A later identify that sends a field overwrites it; a field it omits keeps its old value. Only `first_install_id` is first-seen. They are nulled once the customer's `updated_at` is older than the retention cutoff. `customer_id`, the identifier your app chose, is kept forever.
- Event rows are deleted at retention once the rollups hold their day. Until then a row past the cutoff keeps `type`, `event_name`, `revenue`, `currency`, `install_id` and `matched_slug`, and has `device_id`, `customer_id`, `metadata` (free JSON from your app) and `ip_raw` nulled. An event with a `transaction_id` is never deleted by the sweep: it stays in that nulled form, so a purchase restored after the window counts once and a refund finds its purchase. It goes with an erasure of its device or customer, or a permanent delete of its link.
- `device_days` keeps one row per device and [active UTC day](/api/events-and-attribution/#post-apiv1device-ping). It holds the device id, day, time and, when available, app version and OS. Rows are deleted at retention or after `DEVICE_DAY_RETENTION_DAYS` when that is shorter (180 days on the hosted service).
- `app_sessions` rows (one per app session with screen views: the device, install, customer and link open the session is first known by, its first screen's time, the screen count and the first 50 screens with their times) are deleted at retention by the session's start, or after `SESSION_RETENTION_DAYS` when the deployment sets a shorter window for them (90 days on the hosted service).
- `app_opens` rows go the same way: deleted at retention once the rollups hold their day; until then they keep the slug and time and have `device_id`, `install_id`, `click_id` and `ip_hash` nulled.
- `customer_installs` rows (a customer id, an install id, whether the identify created the customer and when it was made) record which installs each customer was identified on, so `customer.identified` goes out once per customer and install. They are deleted at retention by when they were written, and with an erasure of the customer or of the install's device.

The dashboard masks the email in the Customers list (`e****@domain`) but shows it in full on the detail page, together with the attributed click's geo and network, and its raw IP. See [Customers](/dashboard/customers/).

## Rejected requests

When a `/api/v1` call is refused as malformed, the server stores the account, the route, the error code and message, the SDK build, and the SHA-256 and size of the body, never the body. The rows are deleted after 30 days.

## Store notifications

`store_notifications` keeps the source, notification ID, type, subtype, environment, transaction ID, outcome, why an App Store one forwarded by RevenueCat was ignored, and receipt time for App Store, Google Play and RevenueCat deliveries. It also keeps the store named by RevenueCat, including for ignored events. To handle late cancellations, a restore includes a hashed subscription identifier and the time the provider reported. AdTo deletes these logs after 90 days. The revenue events follow normal event retention. `app_store_endpoints` keeps each app's URL token and the Pub/Sub service account email until the app or its endpoint is deleted.

## Apple ad reports

`apple_postbacks` keeps [Apple's reports of installs from ads](/guides/apple-ad-reports/): the ad network, the app's App Store ID, the app or website that showed the ad, the kind of conversion, the conversion value, what Apple signed with its signature, and when it arrived. A report names no person and no device, and AdTo keeps no IP address with it. They are deleted at retention, and when you delete the app, unless another app of yours has the same App Store ID. Reports that arrived before Apple's first notification showed that the app is yours go at retention only.

`apple_app_proofs` keeps what shows that an app is yours, taken from [Apple's App Store notifications](/guides/apple-ad-reports/#send-apples-app-store-notifications-to-adto): the account, the app, its App Store ID and bundle ID, and when Apple signed the first and the latest one. A row goes with its app, or after `RETENTION_DAYS` without a new notification.

## Data that leaves the server

- **Webhooks:** the `app.installed`, `app.install_updated` and `app.uninstalled` deliveries include `device_id`, `device_model`, `device_manufacturer`, OS, connectivity, carrier codes, the install's `country`, `ip_hash`, the matched link and click params, the matched tap's ad click ids and the Google Ads click ids of the Play install referrer, fraud flags and the Apple Search Ads record; `customer.identified` deliveries include the customer id and that whole install payload, never the name, email or phone; `event.*` deliveries include the customer id and the event's metadata; `click.recorded` the click's `ip_hash`, country, language, ad click ids and stored parameters (`link_params`, the tapped URL's own parameters included). Every delivery is kept in `webhook_deliveries` with that data and the start of your endpoint's response for 30 days, then deleted by the daily job; neither the retention sweep nor a permanent link delete removes it sooner. Webhook secrets are stored encrypted under `JWT_SECRET` and never returned after they are shown once. See [Webhooks](/api/webhooks/).
- **Exports:** the [raw export](/api/export/) and the dashboard's CSV hand the tenant its own clicks, installs, opens and events, without the IP (raw or hashed) and the user agent. its job row (the query, not the data) goes a week later.
- **Apple:** the AdServices token is posted to `api-adservices.apple.com`.
- **Meta:** For apps you connect, AdTo reports eligible installs and the sign-ups and purchases you choose to share to your own Meta dataset so Meta can credit the right ad. See the [privacy policy](https://adto.app/privacy). Setup is on [Send installs to Meta](/guides/send-installs-to-meta/). An app is connected with Connect to Meta only; the server takes no token from you. `meta_capi_connections` keeps the dataset ID and the encrypted token Meta gave the server for your business until you disconnect or delete the app. Meta also gives the server, and the same row keeps: the business's ID and name, the dataset's name, the ID of the business's system user the token belongs to, the token's expiry if it has one, and the latest list of ad sets that use the event (name, ID, objective, spend), read from `graph.facebook.com` every 30 minutes; no Facebook profile, name or email of a person. Disconnecting deletes all of it and asks Meta to end the token. If Meta does not answer, the server keeps that token alone, encrypted, in `token_revoke_queue` (with no account or app beside it) and asks again for up to 24 hours, then deletes it. If Meta refuses to end the token, the server deletes its copy at once and does not ask again; the token may then still work until AdTo is removed under Connected apps in Meta Business Settings, which ends AdTo's access for every app connected with that business. Both hold wherever a token is let go of below. When Meta no longer accepts the token (AdTo was removed under Connected apps; Meta's deauthorize callback, the 30-minute check or a refused send finds it), the connection pauses and the token is deleted from the row. Meta's data deletion callback deletes the token and the system user's ID from the row, asks Meta to end the token, and pauses the connection. In both cases the business's and dataset's names, the ad sets and the delivery log stay until you disconnect. A login that was not finished waits in `meta_oauth_pending`, token encrypted, for 15 minutes; the next scheduled run then deletes it and asks Meta to end its token, and so does pressing Cancel, logging in again, or removing the app or its connection meanwhile; `meta_capi_deliveries` keeps one row per event, sent or held back (install, sign-up, trial, subscription, purchase or test: install id, event ID, name and time, result, Meta's trace id; no click id, no user agent) for 30 days or your retention window when shorter; a device's erasure deletes its rows, and so does deleting a link with its data. `meta_capi_firsts` records that an install's sign-up, first trial and first subscription have been handled, so none is sent twice, until the install's row is deleted.
- **TikTok:** When you enable reporting, AdTo reports eligible website actions to your own TikTok pixel so TikTok can credit the right ad. Your website is responsible for collecting any required consent. See the [privacy policy](https://adto.app/privacy). Setup is on [Send website actions to TikTok](/guides/send-website-actions-to-tiktok/), which covers [consent in Europe](/guides/send-website-actions-to-tiktok/#consent-in-europe). An app is connected with Connect with TikTok only; the server takes no token from you. `tiktok_connections` keeps the ad account's and the pixel's ID and name, the permissions granted and the encrypted token TikTok gave, until you disconnect or delete the app; Disconnecting deletes all of it and asks TikTok to end the token. If TikTok does not answer, the server keeps that token alone, encrypted, in `token_revoke_queue` (with no account or app beside it) and asks again for up to 24 hours, then deletes it; the same holds wherever a token is let go of below. When TikTok no longer accepts the token (AdTo was removed at TikTok; the 30-minute check, a refused send, a test event or a read for the card finds it), the connection pauses and the token is taken from the row, and TikTok is asked once more to end it; the ad account's and the pixel's names and the delivery log stay until you disconnect. A login that was not finished waits in `tiktok_oauth_pending`, token encrypted, for 15 minutes; the next scheduled run then deletes it and asks TikTok to end its token, and so does pressing Cancel, logging in again, or removing the app or its connection meanwhile. The audit log records that an ad account and a pixel were set or changed, never which ones. `tiktok_deliveries` keeps what was sent or held back, with AdTo's event ID and click ID (never TikTok's `ttclid`, which stays on the tap and is read again for each attempt), for 30 days at most.
- **App icons:** about once a week per app, the server asks `itunes.apple.com` for the app's listing by its bundle ID, or `play.google.com` by its package, and downloads its icon from `is1-ssl.mzstatic.com` or `play-lh.googleusercontent.com`; when neither store gives one, it asks `unavatar.io` for the Google Play icon by package. The requests carry only your app's identifiers, no data about your users.
- **Google Play's device list:** at most daily, the server downloads `https://storage.googleapis.com/play_public/supported_devices.csv` to name device models. The request carries no data about you or your users.
- **European Central Bank:** once a day, and when an owner picks a revenue currency the server has no rate for yet, the server downloads `https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml` (the euro reference rates) to convert revenue. The request carries no data about you or your users.
- **exchange-api:** at the same times the server downloads `https://latest.currency-api.pages.dev/v1/currencies/eur.min.json`, or `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/eur.min.json` when that fails (the [exchange-api](https://github.com/fawazahmed0/exchange-api) feed's euro rates, for the currencies the ECB does not publish) to convert revenue. The request carries no data about you or your users.
- **Cloudflare Email Sending:** account emails (password resets, team invites and webhook failure alerts): the recipient address and the email's link.
- **Google:** the OAuth code exchange when you sign in with Google, and, when an app receives Play notifications, a download of Google's public signing keys (`https://www.googleapis.com/oauth2/v3/certs`) to verify the push tokens. That request carries no data.
- **Render:** the service and its Postgres database run on Render in Frankfurt, Germany, in the EU.
- **Cloudflare's proxy:** every request to links, the API and the dashboard (`*.adto.app`) passes through Cloudflare, which sees the request and the visitor's IP address and adds its location data (country, region, city and ASN) before handing it to AdTo.
- **Ask AdTo, the chat on this documentation site:** a question, and the question and answer before it, go to `ai-search.adto.app`, which runs on Cloudflare AI Search: Cloudflare finds the matching pages, writes the answer with a language model and may log both. AdTo adds no account, cookie or visitor id to the request. The conversation is kept in the browser tab's session storage until the tab is closed or **New chat** is pressed. Nothing is sent until a question is.
- **Visitors' browsers contact only AdTo's hosts.** Link pages and the dashboard load their fonts (Outfit, Inter, Fira Code, all SIL OFL) and country flags from AdTo itself; no page asks Google Fonts, a CDN or any other host for anything.

## Accounts

`users` keeps the email, a PBKDF2-SHA256 password hash (100,000 iterations), the username, the SHA-256 of the account key with its 9-character prefix (never the key itself), the role and the Google `sub`. It also keeps the revenue currency. AdTo uses the country of the sign-up request once to choose the currency and does not store the country. Nothing in `users` is ever anonymized. `password_resets` stores token hashes with expiry and use time, never pruned. `contact_messages` stores name, email, subject and message from the public form until an owner deletes them.

AdTo records when you [confirm your email](/dashboard/account-and-sign-in/#confirm-your-email). It keeps a hash of the confirmation token and its expiry. A new link replaces the previous one once the email goes out. Confirmation or a password reset removes the link.

## Teams

`invites` keeps the invited email address and role, with the SHA-256 of the link's token, after it is accepted or expires; `memberships` keeps who belongs to which account. Neither is anonymized or pruned.

## Audit log

`audit_events` records every change to an account's configuration, every sign-in, wrong password, sign-out and password reset, and every CSV export ([Settings: Audit log](/dashboard/settings/#audit-log)). Each entry holds the email of the person who acted (or the key's prefix and name), the salted IP hash, the user agent and the request id. It holds no secret: fields that look like one are stored as `[redacted]`, and webhook URLs only as their origin. For an app's Meta connection an entry says that the app was connected, changed, paused or disconnected and which settings changed; it never holds the business's or the dataset's ID or name, so disconnecting leaves none of them behind. Entries are never anonymized or pruned: the retention window does not apply to them, and they are kept as long as the account.

## What a tenant can delete

| Action | Effect |
|---|---|
| Delete a link (dashboard **Delete**, `DELETE /api/v1/links/:slug`) | Nothing at once: the link is marked deleted and stops answering. Thirty days later the daily job sets the personal columns of its clicks and app opens to `NULL` (see [Scheduled jobs](/guides/scheduled-jobs-and-retention/#deleted-links-daily)); the counts stay. |
| Delete a link permanently (dashboard **Delete permanently**, `?permanent=true`) | In one batch: events whose `matched_slug` is the link or whose install was attributed through its clicks; the link's app opens and referrals; `customers.first_install_id` cleared where it pointed at those installs; the attributed installs; every click on the link; the link row. The data disappears from Overview and per-link analytics. |
| Delete a temporary link | The same two paths. |
| "Delete expired" temporary links | Only the `temp_links` rows; clicks and installs stay. |
| Delete an app | Its links fall back to the oldest remaining app; installs and clicks are untouched; its store notification URLs stop working; its [Apple ad reports](/guides/apple-ad-reports/#deleting) are deleted. |
| Regenerate the API key | The old key stops working immediately. |
| Erase a device or a customer | See [A request from one person](#a-request-from-one-person). |
| Shorten the retention window (Settings → **Data retention**) | From the next daily run, the account's raw rows older than its window are anonymized or deleted, as the 400-day window does for every account. |

There is no way through the dashboard or the API to delete an account. An owner can [change the account's link address in Settings](/dashboard/settings/#link-address), and an address an account has used never goes to another one.

## A request from one person

Owners and members can download personal data. Owners can erase any device or customer. On Live, members can erase only devices on the account’s [test device list](/dashboard/settings/#test-devices). Only owners can change that list. In the test environment, members can change the list and erase any device or customer. Viewers and support sessions cannot export or erase personal data.

When someone asks what you hold about them, or asks you to delete it, find their device or customer id (the Customers screen, or the install detail on Overview and Links) and use **Download everything stored (JSON)** or **Erase this device** / **Erase this customer** there. From a server, with the account key and the `adto` helper from [Signing with curl](/api/overview/#signing-with-curl):

```bash
adto GET    /api/v1/devices/<device_id>/export > device.json
adto DELETE /api/v1/devices/<device_id>
```

`/api/v1/customers/<customer_id>/export` and `DELETE /api/v1/customers/<customer_id>` do the same for a customer (URL-encode an id with `/`, spaces or other reserved characters). An SDK key gets `403 account_key_required`.

**The export** is a JSON file: the device's installs (device, OS, app version, screen, device settings, network, language, country, raw IP, the attribution verdict and fraud flags), its taps (link, time, country, region, city, browser, user agent, device settings, referrer, UTM, ad click ids), events, app opens, active days, its app sessions with their screens, advertising ids and the referral that brought it.

When someone installs through a banner on a shared landing page, the export includes their own banner tap in full. If their device did not report the original tap, the export marks it `credit_only: true` and lists only its credit details, including the link, time, referrer, UTM values and ad click ids. The first visitor's website actions and page URLs stay out of the installer's export.

A customer's export holds the customer record, its events, the referrals it made and received (without the other customers' ids), its app sessions, its referral link, the installs it was identified on, what was sent to Meta or held back (`sent_to_meta`: the deliveries of devices only they used, plus their own sign-up and purchase deliveries on shared devices), and its devices: each device only they used, exported in full, and each device another customer also used, by id only. For an app connected to TikTok, a device's export and a customer's also list the website actions reported to TikTok or held back, with the reason (`sent_to_tiktok`). Salted IP hashes, matching internals and the Apple Search Ads token are left out.

**Erasing a device** deletes, in one batch, its installs, events (by device id or install id), app opens, active days, app sessions (by device id or install id), advertising ids, the referrals that name it, and the webhook deliveries that mention the device, one of its installs or one of its taps. Its taps (by device id, and the taps its installs were credited to or routed by) keep their link, time, country, platform and UTM, so link counts stay, and lose the device id and model, IP, user agent, language, region, city, network, referrer, screen profile, device settings (text size, dark mode, Increase Contrast, Reduce Motion, UTC offset), session, link parameters and ad click ids. Customers that pointed at its installs or sent events from the device keep their record, with the install link cleared and the time of the erasure, so the Customers screen shows **Device data deleted** in place of their country. On a device more than one customer used, the device's events include the other customers' events from it, and they go too; erase the customer instead to keep theirs. A device on your [test device list](/start/fraud-rules/#test-devices) stays on it: remove it from the list on its own. The device's export shows the entry.

**Erasing a customer** deletes the customer record, its events, the app sessions that named it and the referrals it made or received, and the webhook deliveries that name it, clears it from its referral link (which keeps routing taps, since it may be shared, but credits no one), takes their ID off other people's taps that named them as [`adto_referrer`](/links/url-parameters/#adto_referrer-who-shared-the-link), then erases each device only that customer used, as above. For Meta, it removes their completed personal deliveries (their sign-up and purchases, on shared devices too) and marks affected pending deliveries `customer_erased`. A device another customer also used is kept, with that customer's data; only the erased customer's events on it go.

What stays, and for how long:

- **Counts.** The daily rollups hold totals per link and day, never a device or a person, and keep them.
- **The audit log** records the request: who erased or exported, when, the number of rows per table, and the first 12 hex characters of `sha256("<account>:<device|customer>:<id>")`, never the id itself.
- **A tombstone** with that hash, for 8 days for a device and 61 days for a customer: an SDK keeps unsent events up to 7 days, so an event of the erased device or customer with a client timestamp before the erasure is acknowledged and dropped. A customer's lasts longer so that a tap made before the erasure makes no referral to them when a friend signs up weeks later. A server that looked the app's SDK key up shortly before the erasure still holds the account as it was, for up to 60 seconds, and may store such an event in that minute; the daily sweep deletes it. Events made after the erasure are stored as new data.

Deleting an install row frees its click for a future fingerprint match (the `NOT EXISTS` check in the candidate query), but the erased taps have no IP hash or device model left to match on.

## For your privacy policy

You are the controller of this data and AdTo is your processor; email support@adto.app for a data processing agreement. Items a policy and the store declarations usually need to cover, with where each comes from:

1. **Link taps:** IP address (hashed and, until retention, raw), country, region and city, ASN, User-Agent and client hints, language, referrer origin, UTM parameters and the link's other query parameters; on the interstitial and tap-to-store pages also the screen profile, text size, dark mode, Increase Contrast, Reduce Motion and UTC offset; purpose: routing, install attribution, fraud detection, analytics.
2. **App installs and opens:** the vendor-scoped device identifier (IDFV persisted in the Keychain, or `ANDROID_ID`), hardware model and manufacturer, OS and version, screen metrics, text size, dark mode, Increase Contrast and Reduce Motion, UTC offset, connectivity and carrier codes (Android), app version and install dates, IP address; purpose: install attribution, reinstall detection, analytics. Declare the persisted identifier in the App Store privacy answers and the Play Data safety form.
3. **Store install referrers** (Play, Huawei, Samsung, Xiaomi, vivo) and, if you set a Facebook App ID, Meta's on-device install referrer.
4. **Pasteboard access on iOS** on first launch (system notice on iOS 16 and later), if you leave the pasteboard read at its default while a page of yours can copy the link: iOS tap-to-store or the interstitial, or the tap-to-store page that taps inside in-app browsers get whenever a live link leaves it to an app with an App Store URL.
5. **Apple Search Ads attribution token** on iOS. Since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2, [Apple Ads](/dashboard/apps/#apple-ads) is on by default for new installs. Older SDKs and builds with an explicit `collect` list require `appleSearchAdsToken` in that list. A first launch can send the token before settings arrive. With the switch off, AdTo discards it without storing it or asking Apple. Check [Advertising Data in your App Store answers](/sdk/device-data-and-privacy/#store-declarations).
6. **Advertising identifier** (IDFA after ATT, GAID), only when the app passes one (`advertisingIdProvider`; in Flutter, usually the `flutter_adto_adid` package).
7. **Customer identity**: whatever your app sends in `identify` (name, email, phone, your customer id) and in event metadata, stored in plain text.
8. **Retention:** clicks, installs, events and app opens deleted after your retention window (400 days, or shorter if your account sets one), keeping only daily per-link counts; other personal columns anonymized then; the screen profile and device settings of taps after 30 days, Apple tokens as soon as resolved.
9. **Your website, with [`adto.js`](/sdk/web/):** first-party cookies `adto_click` (the click a visitor landed with, 30 days), `adto_consent` (their answer, a year), `adto_banner`, `adto_src` (the UTM values and the referring site's origin the visitor arrived with, 30 days, which `adto.link()` adds to an AdTo link so the tap's `referrer` is that site rather than yours), `adto_ids` (the ad network's click id the visitor arrived with, 30 days, added to the link the same way and stored on the tap), `adto_browser` (a random browser id for the fraud rules of website referrals, a year) and `adto_since` or `adto_since_d` (when each of these cookies was first written); the leads, purchases and custom events your pages send, with no IP stored. In the EU and EEA, the UK, Switzerland, Jersey, Guernsey and the Isle of Man, only `adto_click` and its start time (`adto_since` or `adto_since_d`) are stored before consent, and a no deletes them. For browsers that send Global Privacy Control, nothing is stored unless the visitor said yes (a saved `adto_consent=1`, or `adto.consent(true)`); `data-consent="granted"` alone does not count. Before a visitor has answered, `adto.link()` and the app banner still copy the UTM values, the ad click id and the AdTo click id from the landing page's own URL onto the link the visitor taps, storing nothing ([Before the visitor has answered](/sdk/web/#before-the-visitor-has-answered)); after a no, or under Global Privacy Control without a saved yes, they do not. With the `deeplink` option, the path of the page the visitor is reading is sent with the tap as its in-app route. The AdTo click id the visitor landed with goes on the link as `adto_via`, so an install that follows is credited to the link that brought them, and the tap keeps it (`via_click_id`; a device erasure blanks it).
10. **Consent in your app:** with `AdtoConfig(enabled: false)` the SDK sends nothing and reads no pasteboard until your app calls `setEnabled(true)`; events tracked meanwhile wait on the device (at most 7 days). `setEnabled(false)` discards what waits and forgets the customer. See [Waiting for consent](/sdk/device-data-and-privacy/#waiting-for-consent) and [Turning collection off](/sdk/device-data-and-privacy/#turning-collection-off).
11. **Processors:** AdTo, which runs on Render in Frankfurt, plus Apple, Cloudflare (the proxy in front of AdTo, and account emails), Google and your own webhook endpoint where used.
12. **Advertising partners:** If you use these integrations, explain in your privacy policy how you share data with Meta or TikTok for ad measurement and optimisation, and how users can exercise their choices.

The device settings in items 1 and 2 need particular care. Text size, dark mode, Increase Contrast, Reduce Motion and the UTC offset are device configuration, and Apple's user-privacy rules for developers prohibit deriving data from a device's configuration to identify it; AdTo compares them one by one for 0 points and combines them into no identifier, but the App Store review risk is yours. Increase Contrast, Reduce Motion and a large text size can suggest a disability, which EU data-protection law may treat as health data. An app that cannot carry this leaves the SDK's device tier out or turns **Probabilistic match** off; the link pages still record the settings on the tap. See [Device data and privacy](/sdk/device-data-and-privacy/#device-settings).

If 400 days is longer than your policy allows, shorten the window in Settings → **Data retention**.
