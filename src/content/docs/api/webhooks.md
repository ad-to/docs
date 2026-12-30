---
title: Webhooks
description: The signed POSTs AdTo sends to your backend for installs, signed-in users in the app and on your website, conversions, leads, opens, referrals, clicks and link changes, how to keep only what a link earned, how deliveries are logged and retried, and how to verify them in Node, Python and PHP.
sidebar:
  order: 5
---

AdTo POSTs events to your own backend: every install verdict, your users signing in on an install or on your website, conversions and leads, app opens, referrals, link changes and, if you ask, every tap. Add webhooks in [Dashboard: Apps](/dashboard/apps/), under an app's **Webhooks**. A webhook receives either that app's events or every app's, and the events you tick. Deleting an app deletes the webhooks limited to it. Every delivery is logged for 30 days and retried for about 6 days when your endpoint does not answer 2xx (see [Delivery and retries](#delivery-and-retries)).

## Adding a webhook

**Add webhook** asks for the URL (http or https), whether it takes this app's events or every app's, whether it takes **only attributed** events, whether it takes **web sign-ups and referrals**, and the events (all but `click.recorded` are ticked at first). **Edit** changes all of these later and keeps the secret. The response to an add shows the signing secret, `whsec_` and 64 hex characters, **once**: copy it then. **Rotate secret** replaces it and shows the new one once; the old one stops working at once. The server keeps the secret encrypted and never returns it again.

**Only attributed** skips what no link earned: an organic install (`app.installed`, `app.install_updated`, `app.uninstalled`), a `customer.identified` on an organic install, and an `event.conversion` or `event.lead` without a `slug`. An install Apple Search Ads attributed (`apple_search_ads.status: "resolved"`) passes, by Apple's own answer rather than by `network`, and so does one whose Meta ad was opened from its Play referrer. `app.opened`, `referral.converted` and `click.recorded` always come from a link and always pass; link changes and the test event are never filtered.

**Web sign-ups and referrals** is off for every webhook until you turn it on. Off, the webhook never gets a `customer.identified` or a `referral.converted` that came [from your website](#from-your-website): those have no install (`install` is `null`), and a receiver written for the app's events may not expect that. Turn it on once your server handles them.

Which app an event concerns: for installs, the credited or routed link's app, else the install's own app (the one whose Android package or iOS bundle ID equals the `package_name` the SDK sends), else the oldest app; for events, opens, referrals, clicks and links, the link's app, else the oldest app; for a sign-up on your website, the link's app, else the [website's](/dashboard/settings/#websites) app, else the oldest app.

## The request

Every delivery is a POST of the same envelope:

```json title="POST to your endpoint"
{
  "event_id": "evt_5c1f0a9b2d7e4c3a8b6f1e20",
  "event": "app.installed",
  "created_at": "2026-10-12T09:15:02.000Z",
  "attempt": 1,
  "data": { … }
}
```

| Header | Value |
|---|---|
| `content-type` | `application/json` |
| `x-adto-event` | The event name, as in the body. |
| `x-adto-event-id` | The `event_id`, as in the body. |
| `x-adto-signature` | `sha256=<hex>` where hex is HMAC-SHA256 of the **raw request body** keyed with your secret, lowercase. |
| `x-adto-timestamp` | Unix seconds when the request was built. |

`event_id` is the same on every attempt and on a manual resend: deduplicate on it. `attempt` counts from 1. The signature covers the body bytes only. Verify against the raw bytes exactly as received, before any JSON parsing or re-serialization.

`username` in every `data` is the account's current link address, for older links and installs too. After an owner [changes it in Settings](/dashboard/settings/#link-address), deliveries carry the new one within about a minute.

## Events

| `event` | Sent when | `data` |
|---|---|---|
| `app.installed` | A first-launch report (`POST /api/v1/app-installs`) produced a verdict. Organic installs fire too. Replays (`"replayed": true`) do not. | the install, [below](#the-install-events) |
| `app.install_updated` | A late claim upgraded the verdict (`"claim": "upgraded"`), or Apple Search Ads resolved with `attribution: true`. | the same |
| `app.uninstalled` | Your server reported that the install's app was removed (`POST /api/v1/app-installs/:id/uninstall`; see [Uninstall tracking](/guides/uninstall-tracking/)). Once per install: a repeated report sends nothing. Android only. | the same, as the install stands now, plus `uninstalled_at`, the ISO 8601 time of the removal |
| `customer.identified` | Your user signed in on an install for the first time: a sign-up, or a sign-in on another phone (the SDK's `identify`). Once per user and install. With **Web sign-ups and referrals** on, also a user who signed up or signed in on your website ([`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins)), once per user and tap. | the user and the install, [below](#the-customer-event); from the website, the user and the tap, [below](#from-your-website) |
| `event.conversion`, `event.lead` | The SDK's event batch, or [`adto.js`](/sdk/web/) on your website, stored a conversion or a lead (the automatic signup lead included); duplicates are not sent again. `source` is `web` for the website's, `store` for a store notification's, `revenuecat` for RevenueCat's, `null` for the app's. | `{username, event: {id, type, event_name, revenue, currency, revenue_base, transaction_type, transaction_id, original_transaction_id, product_id, store, source, customer_id, install_id, slug, open_slug, client_timestamp, metadata, created_at}}`. A conversion also carries `trial_start` and `trial_conversion`: `true` when it started a [free trial](/sdk/revenue/#free-trials) (its revenue is 0) or is the paid purchase that converted one. These flags reflect what AdTo knew when it sent the event. A later correction updates reports without sending the event again. |
| `app.opened` | A link opened the installed app (`POST /api/v1/app-opens`). | `{username, open: {id, slug, click_id, install_id, device_id, app_version, os, created_at}}` |
| `referral.converted` | A referred user signed up, in the app or, with **Web sign-ups and referrals** on, on your website. | `{username, referral: {…}}`, see [Referral programs](/guides/referral-programs/#4-reward-from-the-webhook); from the website it also has `source` and `web`, [below](#a-referral-from-your-website) |
| `click.recorded` | Every tap and every in-app open the SDK reports. Not ticked by default: one delivery per tap. | `{username, click: {id, slug, link_kind, source, device_type, os, browser, country, lang, referrer, ip_hash, utm_source, utm_medium, utm_campaign, utm_term, utm_content, gclid, gbraid, wbraid, fbclid, ttclid, sccid, twclid, li_fat_id, link_params, clicked_at}}`; never the raw IP, the user agent or a device id. `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `sccid` (Snapchat's), `twclid` (X's) and `li_fat_id` (LinkedIn's) are the [ad click ids](/links/url-parameters/#ad-click-ids) the tapped URL carried, `null` each without; a tap the SDK reports has none |
| `link.created` | A permanent link was created: the API, the dashboard, a bulk create or import, an upsert, a referral link. | `{username, link}` with the [Link object](/api/links/#the-link-object) |
| `link.updated` | A permanent link changed, including pause, resume, archive, an expiry and a restore. | the same |
| `link.deleted` | A permanent link was deleted. | the same, plus `permanent` (`true` when its history went too) |

Each payment of a RevenueCat web subscription sends its own `event.conversion`. For Stripe, the first purchase (the trial start, if there was one) has the `transaction_id` `si_…`, and later payments have `si_…:<16 hex digits>`. To join them to Stripe, use `original_transaction_id`. See [Web purchases](/sdk/revenue/#web-purchases).

## The install events

The `data` of `app.installed` and `app.install_updated`:

```json title="data of app.installed"
{
  "install_id": "3d2b6c1e-8f0a-4b7c-9d2e-5a6b7c8d9e0f",
  "matched": true,
  "type": "non-organic",
  "match_source": "referrer",
  "referrer_source": "google_play",
  "install_store": "google_play",
  "install_source": "adto_link",
  "install_referrer_ad_click_ids": null,
  "match_confidence": "guaranteed",
  "install_state": "install",
  "is_reinstall": false,
  "counted_as": "install",
  "fraud_flags": [],
  "blocked_by": [],
  "username": "acme",
  "slug": "spring-sale",
  "link": {
    "slug": "spring-sale",
    "target": "https://shop.example.com/sale",
    "url": "https://acme.adto.app/spring-sale",
    "created_at": "2026-10-01T09:00:00.000Z",
    "external_id": "partner-42",
    "metadata": { "partner_id": 42 }
  },
  "device": {
    "device_id": "4b1d8c3e9f2a",
    "device_model": "pixel 8",
    "device_manufacturer": "Google",
    "os": "android",
    "os_version": "15",
    "connectivity_type": "wifi",
    "carrier_mcc": "262",
    "carrier_mnc": "01"
  },
  "country": "DE",
  "ip_hash": "9c1185a5c5e9fc54612808977ee8f548b2258d31f3f7a2b5a4e2f7c3d1b0a9e8",
  "clicked_at": "2026-10-12T08:59:12.000Z",
  "click_params": { "deep_link": "sale/42", "label": null, "campaign": "spring", "adgroup": null, "creative": null, "tracker": null, "query": null },
  "ad_click_ids": { "gclid": "Cj0KCQiA…", "gbraid": null, "wbraid": null, "fbclid": null, "ttclid": null, "sccid": null, "twclid": null, "li_fat_id": null },
  "deep_link": "sale/42",
  "assist": null,
  "apple_search_ads": null,
  "network": null,
  "processed_at": "2026-10-12T09:03:40.000Z"
}
```

| Field | Type | Meaning |
|---|---|---|
| `install_id` | string | The install row's id. |
| `matched` | boolean | Credited to a click. |
| `type` | string | `non-organic` when matched, else `organic`. |
| `match_source` | string or null | `referrer`, `clipboard`, `fingerprint`, or `null` (organic, or credit withheld by a blocked fraud rule). |
| `referrer_source` | string or null | `google_play`, `huawei`, `samsung`, `xiaomi`, `vivo`, `meta`, or `null`. |
| `install_store` | string or null | The store that installed the app: `app_store`, `testflight`, `simulator`, `google_play`, `huawei`, `samsung`, `xiaomi`, `vivo`, `oppo`, `amazon`, `sideload`, another installer's package name, or `null` when the device named none. |
| `install_source` | string or null | What the store's install referrer names: `adto_link`, `google_ads`, `adjust`, `instagram`, `facebook`, `gemini`, `google_search`, `play_store`, `other`, or `null` without a referrer (every iOS install and most Android ones). |
| `install_referrer_ad_click_ids` | object or null | The Google Ads click ids in the Play install referrer, `gclid`, `gbraid` and `wbraid` (`null` each it lacks), whether or not a link is credited: what an install from a Google ad brings with it, for an offline conversion to Google. `null` unless `install_source` is `google_ads`, and `null` on an app update (`counted_as` `update`): Play hands an update the referrer of the install it updates, so that ad click is not the update's. |
| `match_confidence` | string or null | `guaranteed`, `high`, `medium`, `low`, or `null`. |
| `install_state` | string or null | `install`, `reinstall`, `update`, or `null`. |
| `is_reinstall` | boolean | The device had the app before. |
| `counted_as` | string | What the install counts as in the reports: `install`, `reinstall` or `update`. A [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) says `install` while `is_reinstall` stays `true`. A [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) says `install` while `install_state` stays `update`. |
| `fraud_flags` | string array | [Fraud rule](/start/fraud-rules/) names; empty when clean. |
| `blocked_by` | string array | The flags a rule the app blocks acted on: the credit was withheld (`matched` is false) or a stale link was not routed. Empty when none. |
| `username` | string | The account's current link address; see [The request](#the-request). |
| `slug` | string or null | The matched link's slug; `null` whenever `matched` is false, including an install whose credit a blocked fraud rule withheld (its `fraud_flags`, `blocked_by`, `referrer_source` and `match_confidence` still show what was found). |
| `link` | object or null | `slug`, `target`, `url`, `created_at`, `external_id` and `metadata` of the matched **permanent** link: `external_id` and `metadata` are your own tags on it (see [Links](/api/links/)), `null` when unset. `null` for organic installs, temporary-link matches and installs whose credit was withheld. |
| `device` | object | `device_id`, `device_model`, `device_manufacturer`, `os`, `os_version`, `connectivity_type`, `carrier_mcc`, `carrier_mnc`; each `null` when the SDK did not send it. |
| `country` | string or null | Where the install request came from: a two-letter country code (`XX` unknown), for organic and credited installs alike. |
| `ip_hash` | string or null | The salted SHA-256 of the install request's IP (IPv6 cut to /64). |
| `clicked_at` | string or null | The matched click's time; `null` when `matched` is false. |
| `click_params` | object or null | `deep_link`, `label`, `campaign`, `adgroup`, `creative`, `tracker` and `query` (the tapped URL's own parameters, see [URL parameters](/links/url-parameters/#your-own-parameters)) from the matched click; `null` when `matched` is false or when the click carried none. |
| `ad_click_ids` | object or null | The [ad click ids](/links/url-parameters/#ad-click-ids) on the matched tap's URL: `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `sccid`, `twclid`, `li_fat_id`, `null` each it did not carry (with an `assist`, the assisting tap's, else the credited tap's). `null` when `matched` is false. The SDK's verdict does not have them. |
| `deep_link` | string or null | Mirrors `click_params.deep_link`. |
| `assist` | object or null | `{slug, url, clicked_at}` of the tap that took the visitor to the store when the credit went to the earlier tap it came through: a visitor another AdTo link brought to your website, who then tapped its banner or a button that uses `adto.link()` (see [The link that brought the visitor keeps the install](/sdk/web/#the-link-that-brought-the-visitor-keeps-the-install)). `slug`, `link` and `clicked_at` are then the earlier tap's; `deep_link`, `click_params.deep_link` and `click_params.query` are this tap's when it named a route; `ad_click_ids` are this tap's when it carried any. `null` otherwise. |
| `apple_search_ads` | object or null | Same object as on the verdict: `null` until a token was sent, then `status`, `attribution`, `resolved_at` and, once Apple answered, the campaign record. An `app.install_updated` triggered by Apple has `"status": "resolved"`. |
| `network` | object or null | Same object as on the verdict: which ad network has the install, `null` while none was asked. An `app.install_updated` triggered by Apple carries its answer: the ad in `touch` when Apple Ads has the install. Meta's ad is there from `app.installed` on, or comes in an `app.install_updated` when a late claim first brings the referrer. See [Ad networks](/api/clicks-and-installs/#ad-networks). |
| `processed_at` | string | When the payload was built. |

The payload has no `routing` object and no `install_attempt_id`.

## The customer event

`customer.identified` tells your backend which user is on which install and where that install came from, in one delivery: what an MMP's sign-up and sign-in callbacks carry with their tracker. The app needs nothing beyond the SDK's `identify` after sign-up and sign-in.

```json title="data of customer.identified"
{
  "username": "acme",
  "customer_id": "user-1234",
  "new_customer": true,
  "identified_at": "2026-10-12T09:05:11.000Z",
  "reason": "identify",
  "install": { "install_id": "3d2b6c1e-…", "matched": true, "slug": "spring-sale", "link": { "external_id": "partner-42", "metadata": { "partner_id": 42 }, "…": "…" }, "…": "…" }
}
```

| Field | Type | Meaning |
|---|---|---|
| `customer_id` | string | The id your app passed to `identify`. Name, email and phone are never sent. |
| `new_customer` | boolean | `true` when this was the first time AdTo saw the user: a sign-up. `false` for a known user on another install. |
| `identified_at` | string | When the user was first identified on this install. |
| `reason` | string | `identify`: the identify itself. `install_registered`: the identify came before its install reached AdTo (the phone was offline at first launch), so it is sent when the install arrives, up to 7 days later. `install_updated`: the install's verdict changed after a late claim or Apple Search Ads, and the user is sent again with the new one. |
| `install` | object | The install the user signed in on, the same object as [`app.installed`](#the-install-events). Its `matched`, `slug` and `link.external_id` / `link.metadata` say which link earned it. |

The install is the one the SDK names, else the phone's latest credited install, else its latest. Each user and install is sent once with `identify` or `install_registered`; `install_updated` repeats it only when the verdict changes. With **Only attributed**, a user on an organic install is skipped, and is sent if a late claim credits the install. A user and install are recorded whether or not a webhook takes the event, so subscribe before you rely on it: a webhook added later hears only of the users identified after that. Users identified before this event existed are sent at their next identify on an install (the SDK sends one again after a sign-out, or when the name, email or phone changes), with `new_customer: false`.

To give your own partners credit, tag each partner's link with `external_id` (or `metadata`) when you create it, subscribe a webhook to `customer.identified` with **Only attributed**, and read `install.link.external_id`.

## From your website

A user who signs up or signs in on your website, named by [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins), is sent as the same event, `customer.identified`, to the webhooks with **Web sign-ups and referrals** on. There is no install, so `install` and `install_id` are `null`, and a `web` object says where the user came from instead. `source` is `"web"`; the app's payload has no `source`.

```json title="data of customer.identified from the website"
{
  "username": "acme",
  "customer_id": "user-1234",
  "new_customer": true,
  "identified_at": "2026-12-23T23:59:09.388Z",
  "reason": "identify",
  "source": "web",
  "install_id": null,
  "install": null,
  "web": {
    "website": "https://shop.example.com",
    "country": "DE",
    "click": {
      "id": "34a19cdc0db042c1",
      "clicked_at": "2026-12-23T23:55:09.385Z",
      "click_params": {"deep_link": "sale/42", "label": null, "campaign": "spring", "adgroup": null, "creative": null, "tracker": null, "query": null},
      "ad_click_ids": {"gclid": null, "gbraid": null, "wbraid": null, "fbclid": null, "ttclid": null, "sccid": null, "twclid": null, "li_fat_id": null}
    },
    "link": {
      "slug": "spring-sale",
      "target": "https://shop.example.com/sale",
      "url": "https://acme.adto.app/spring-sale",
      "created_at": "2026-12-23T23:59:09.365Z",
      "external_id": "partner-42",
      "metadata": {"partner_id": 42}
    }
  }
}
```

| Field | Type | Meaning |
|---|---|---|
| `customer_id` | string | The id your page passed as `customerId`. Name, email and phone are never sent. |
| `new_customer` | boolean | `true` when this call made the customer and their account is new: the `account_created_at` in [the signature](/sdk/web/#the-signature) is not before the tap (less 5 minutes), or, with no tap, not older than the app's [web sign-up window](/dashboard/apps/#advanced) (7 days by default). `false` for a user AdTo already knew, from the app or the website, and for an old account AdTo sees for the first time. |
| `identified_at` | string | When the call was stored. |
| `reason` | string | Always `identify`. |
| `source` | string | `web`. |
| `install_id`, `install` | null | Always `null`. |
| `web.website` | string | The website the call came from, as it is listed: `https://shop.example.com`. |
| `web.country` | string or null | Where the call came from: a two-letter country code. |
| `web.click` | object or null | The tap that brought the user: `id`, `clicked_at`, and `click_params` and `ad_click_ids` as on [the install events](#the-install-events). `null` when the page named no tap, or one that does not count: another account's, or older than the window. |
| `web.link` | object or null | The tap's link: `slug`, `target`, `url`, `created_at`, `external_id` and `metadata`, as on the install events; `external_id` and `metadata` are `null` for a temporary link. `null` without a tap. |

What differs from the app's event:

- **Once per user and tap.** A user who signs in again after the same tap, or again with no tap, sends nothing. A sign-in after another tap sends one more, with `new_customer: false`. So this is not every sign-in.
- **No later version.** `reason` is always `identify`: there is no `install_registered` and no `install_updated`.
- **Only attributed** takes a website sign-up only when it has a tap (`web.click` is not `null`).
- **A webhook limited to one app** takes it when that app is the link's, else the website's, else the account's oldest.
- **The app knows the user afterwards.** When that user later signs in on an install, the app's `customer.identified` says `new_customer: false`.

A new customer with a tap also records one `signup` lead for the link, as the app's first `identify` does. It is sent as `event.lead` with `source: "web"` and `metadata` `{"auto": true, "source": "identify"}`, to every webhook that takes `event.lead`: the switch does not cover it. It is one lead with your page's own `adto.track('signup')`, whichever comes first, so a sign-up is never counted twice. It is never sent to Meta or TikTok.

### A referral from your website

When a new customer came through a referral link (or a tap whose URL named a referrer with [`adto_referrer`](/links/url-parameters/#adto_referrer-who-shared-the-link)), AdTo records the referral and sends `referral.converted` to the same webhooks. It always passes **Only attributed**. It is not sent for a referral that a [fraud rule the app blocks](/guides/referral-programs/#fraud-rules-on-a-website-referral) rejected. The whole delivery:

```json title="referral.converted from the website"
{
  "event_id": "evt_88fea4d423bceb1b65efc046",
  "event": "referral.converted",
  "created_at": "2026-12-23T23:59:09.409Z",
  "attempt": 1,
  "data": {
    "username": "acme",
    "referral": {
      "id": "044b6f77-c256-4d1a-9b65-7fc626e613d5",
      "referrer_customer_id": "u_1042",
      "referee_customer_id": "u_2210",
      "install_id": null,
      "match_source": "web_click",
      "match_confidence": "guaranteed",
      "fraud_flags": [],
      "created_at": "2026-12-23T23:59:09.407Z",
      "link": {
        "slug": "r-4131890c7c",
        "url": "https://acme.adto.app/r-4131890c7c"
      }
    },
    "processed_at": "2026-12-23T23:59:09.409Z",
    "source": "web",
    "web": {
      "website": "https://shop.example.com",
      "country": "DE",
      "click": {
        "id": "797137c2cca04eff",
        "clicked_at": "2026-12-23T23:55:09.406Z",
        "click_params": null,
        "ad_click_ids": {"gclid": null, "gbraid": null, "wbraid": null, "fbclid": null, "ttclid": null, "sccid": null, "twclid": null, "li_fat_id": null}
      },
      "link": {
        "slug": "r-4131890c7c",
        "target": null,
        "url": "https://acme.adto.app/r-4131890c7c",
        "created_at": "2026-12-23T23:59:09.405Z",
        "external_id": null,
        "metadata": null
      }
    }
  }
}
```

`referral` has the fields of [the app's](/guides/referral-programs/#4-reward-from-the-webhook), with these values: `install_id` is `null`, `match_source` is `web_click`, `match_confidence` is `guaranteed` (the page named a tap AdTo recorded) and `fraud_flags` lists the [website's fraud rules](/guides/referral-programs/#fraud-rules-on-a-website-referral) that hit (`referral_same_browser`, `referral_shared_browser`, `referral_same_network_device`), `[]` when none did. `source` and `web` are as above. The same sign-up also sends its `customer.identified` and its `event.lead`, three deliveries in all.

## Delivery and retries

- The first attempt is sent right after the work that caused it; it never delays the response to the app or the API call. A request that produces more than 25 deliveries (a large event batch or bulk create) sends the first 25 at once and the rest with the next run of the minute job.
- A delivery succeeds on any 2xx answer. Everything else is a failure: another status, a network error, or no answer within 10 seconds. The log keeps the status and the first 500 characters of the response.
- Redirects are not followed, so any 3xx answer is a failure. The error shows the new address when there is a valid one, without its query string. Change the webhook's URL to the address that answers 2xx. The response body of a 3xx is not kept.
- An attempt whose result AdTo could not record (its server restarted in the middle) counts as a failed one and is retried on the same schedule. The log shows `No result was recorded for this attempt`. Your endpoint may have handled it, so deduplicate on `event_id`.
- Failures are retried by a job that runs every minute: 1 minute, 5 minutes, 30 minutes, 2 hours, 5 hours, 10 hours and 12 hours after the previous attempt, then daily. After the 13th attempt, about 6 days in, the delivery is marked failed. A receiver that is down for days loses nothing.
- Each webhook keeps a failure streak, from its first failed attempt since its last delivery. The streak works by time, not by count, so a busy receiver that is down for a minute stays on:
  - **After an hour** of the streak, the account owner is emailed once.
  - **After 5 days**, the webhook is turned off and stops receiving events. Its status reads **Off: No delivery for 5 days**, and the owner gets a second email.
  - **Any successful delivery** ends the streak.
  - **Turn on** ends it too, and the retries still pending go out with the next minute's run.
  - **A test, or a Resend that fails,** neither starts nor extends a streak. A failed Resend leaves the delivery's next retry where it was, and does not use up one of its 13 attempts.
- Deliveries are not ordered. An `app.install_updated` or a `customer.identified` can arrive before the `app.installed` of the same install when the first delivery was retried.
- Changes to a webhook can take up to 30 seconds to reach every server.

## The delivery log

**Deliveries** on a webhook lists its last 20 deliveries of the past 30 days: the time, the event, **Delivered** with the status, **Retry** with the time of the next attempt and the last error, or **Failed** with the error, plus the attempt number and the start of the response. If a later **Resend** of a delivered event fails, it stays **Delivered** and says "Last Resend failed" with the error. **Resend** sends one again now, with the same `event_id` and the next `attempt` number, whatever its state.

## Test event

**Send test** delivers a `webhook.test` event now and logs it like any other delivery, with `data` `{"username": "acme", "test": true, "message": "A test delivery from the AdTo dashboard"}`. A failed test is neither retried nor counted toward the failure thresholds.

## Dashboard API

The dashboard uses these session routes; see [Admin API](/api/admin-api/#webhooks).

| Route | Purpose |
|---|---|
| `GET /api/admin/webhooks` | `{data: [Webhook], events, default_events}`; a Webhook is `{id, app_id, url, events, only_attributed, web_signups, active, consecutive_failures, failing_since, disabled_at, disabled_reason, created_at, updated_at}` |
| `POST /api/admin/webhooks` | `{url, app_id?, events?, only_attributed?, web_signups?}` → `201` Webhook plus `secret` |
| `PUT /api/admin/webhooks/:id` | any of `url`, `app_id`, `events`, `only_attributed`, `web_signups`, `active` |
| `DELETE /api/admin/webhooks/:id` | deletes the webhook and its log |
| `POST /api/admin/webhooks/:id/rotate-secret` | Webhook plus the new `secret` |
| `POST /api/admin/webhooks/:id/test` | the logged `webhook.test` delivery |
| `GET /api/admin/webhooks/:id/deliveries?limit=` | `{data: [Delivery]}`, newest first, 1 to 200 |
| `POST /api/admin/webhook-deliveries/:id/resend` | the delivery after one more attempt |

## Verifying the signature

All three snippets compute `sha256=` + HMAC-SHA256(secret, raw body) and compare it in constant time with the `x-adto-signature` header. They produce identical values for identical input. Each answers 2xx only after the event is handled (or saved to your own queue): a delivery that got a 2xx is never sent again, so an error after an early 2xx loses the event. Answer within 10 seconds.

```js title="Node (Express)"
import express from "express";
import { createHmac, timingSafeEqual } from "node:crypto";

const SECRET = process.env.ADTO_WEBHOOK_SECRET;

function verifyAdtoSignature(rawBody, signatureHeader) {
  if (typeof signatureHeader !== "string" || !signatureHeader.startsWith("sha256=")) return false;
  const expected = "sha256=" + createHmac("sha256", SECRET).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader);
  return a.length === b.length && timingSafeEqual(a, b);
}

const app = express();

// Keep the raw bytes: express.json() would re-serialize and break the check.
app.post("/adto/events", express.raw({ type: "application/json" }), async (req, res) => {
  if (!verifyAdtoSignature(req.body, req.get("x-adto-signature"))) {
    return res.status(401).end();
  }
  try {
    const delivery = JSON.parse(req.body.toString("utf8"));
    // dedupe on delivery.event_id, then handle delivery.event and delivery.data
    res.status(204).end(); // acknowledge once it is handled
  } catch (err) {
    res.status(500).end(); // AdTo retries it
  }
});
```

```python title="Python (Flask)"
import hashlib
import hmac
import os

from flask import Flask, abort, request

app = Flask(__name__)
SECRET = os.environ["ADTO_WEBHOOK_SECRET"].encode()


def verify_adto_signature(raw_body: bytes, signature_header: str | None) -> bool:
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(SECRET, raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature_header)


@app.post("/adto/events")
def adto_events():
    if not verify_adto_signature(request.get_data(), request.headers.get("x-adto-signature")):
        abort(401)
    delivery = request.get_json(force=True)
    # dedupe on delivery["event_id"], then handle delivery["event"] and delivery["data"]
    return "", 204
```

```php title="PHP"
<?php
$secret = getenv('ADTO_WEBHOOK_SECRET');
$rawBody = file_get_contents('php://input');
$signature = $_SERVER['HTTP_X_ADTO_SIGNATURE'] ?? '';

$expected = 'sha256=' . hash_hmac('sha256', $rawBody, $secret);
if (!hash_equals($expected, $signature)) {
    http_response_code(401);
    exit;
}

$delivery = json_decode($rawBody, true);
// dedupe on $delivery['event_id'], then handle $delivery['event'] and $delivery['data']
http_response_code(204);
```

If a framework parses the body before you can read it, make sure it hands you the original bytes; a re-encoded body (different key order, whitespace or Unicode escaping) will not verify.
