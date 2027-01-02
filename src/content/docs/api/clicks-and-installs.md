---
title: Clicks and installs
description: The SDK-facing routes that record in-app clicks, report first launches and late attribution claims, and the install verdict they return.
sidebar:
  order: 3
---

These are the routes behind install attribution. The Flutter SDK calls them for you (see [Install attribution](/sdk/install-attribution/)); this page is the contract for anyone porting the SDK or reading the responses. All three need the Bearer key and request signature from [API overview](/api/overview/).

The user-level explanation of the matching ladder is in [How attribution works](/start/how-attribution-works/); the scoring internals are in [Attribution internals](/start/attribution-internals/).

## POST /api/v1/clicks

Records a click that happened inside the app: the app was already installed and a link opened it. Only `slug` is required.

| Field | Type | Required | Meaning |
|---|---|---|---|
| `slug` | string | yes | One of your permanent or temporary slugs. Unknown slugs answer `404 {"error": {"code": "not_found", "message": "Link not found"}}`. |
| `click_id` | string | no | The `adto_click` id the app received through an Android intent bounce. See the flip rules below. |
| `platform` | string | no | `ios` or `android` (any case). Sets the click's device type and the OS label (`iOS 17.5`, `Android 14`). |
| `os_version` | string | no | Up to 32 characters; combined with `platform` into the OS label and the OS major. |
| `device_type` | string | no | Used only when `platform` is not `ios` or `android`; otherwise the server classifies the request's User-Agent. |
| `is_mobile_app` | boolean | no | Truthy stores `source: "mobile_app"`; anything else stores `source: "web"`. |
| `session_id` | string | no | Stored as sent. |
| `language` | string | no | Up to 128 characters, stored as the click's accept-language; its primary tag (`de` from `de-DE`) becomes `lang`. |
| `device_id` | string | no | Stored as sent; also keys the per-device rate limit. |
| `device_model` | string | no | Trimmed, unquoted and lowercased. |
| `metadata` | JSON | no | Stored when truthy. |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `utm_id` | string | no | Stored as strings. `utm_id` is the campaign's ID at the ad network. A placeholder the network left unfilled is not stored in `utm_id`, `utm_source`, `utm_term` or `utm_content`. |
| `link_params` | object | no | String-to-string map of the opened URL's `adto_*` parameters, and its [`placement`](/links/url-parameters/#placement). Parsed like the redirect engine does: `adto_deeplink` is checked against the link's app schemes, tracking values are capped at 255 characters, and the link's own `label`, `campaign`, `adgroup` and `creative` fill whatever the URL did not set. See [URL parameters](/links/url-parameters/). |
| `client_click_time` | string | no | ISO 8601, device clock, when the link reached the device. Dropped silently when unparseable; stored up to 64 characters. |
| `launch_referrer` | string | no | The launching app's referrer (`Activity.getReferrer()` or `referrerURL`), up to 512 characters. |

The body's `username` is ignored; the slug is always looked up in the caller's own account. The request's hashed IP and raw IP (the raw one unless the deployment sets `STORE_RAW_IP=0`), country, region, city, ASN and User-Agent (first 512 characters) are stored on the row, which is marked `origin: "sdk"`.

Response: always `200 {"success": true, "click_id": "<id>"}`.

### What `click_id` does

The intent bounce on Android delivers the web click's id to the app, and the SDK reports it here so one tap does not count twice:

1. `click_id` names a `source: "web"` click of your account that is less than 24 hours old: that row is converted to `source: "mobile_app"`, empty fields (`session_id`, `device_id`, `device_model`, `link_params`, `client_click_time`, `launch_referrer`) are filled from the body, no new row is written and `click_count` is not bumped. The response returns that id.
2. `click_id` names a click that exists but is older than 24 hours or already converted: nothing is written. The response returns the id you sent.
3. `click_id` names no click, or is absent: a new row with a new server-generated 16-character id is inserted and the permanent link's `click_count` goes up by one. The id you sent is not reused.

SDK clicks are never fingerprint candidates: only `source: "web"` clicks from the redirect engine are.

## POST /api/v1/app-installs

The first-launch report. Every field is optional; a malformed optional field is stored as `null`, never rejected. The only client error is `400 {"error": {"code": "invalid_request", "message": "Invalid JSON body"}}`. The response is the verdict described below.

From the request itself, the install also stores its hashed IP and raw IP, ASN and country: the two-letter code for the request's network address (`XX` unknown), for organic and credited installs alike. That country is the customer's in the dashboard; a click keeps its own.

### Request body

Strings are trimmed and truncated to the stated length; empty strings become `null`.

**App and OS**

| Field | Type | Meaning |
|---|---|---|
| `app_platform` | string, 64 | For example `flutter`. |
| `app_version`, `app_build_number` | string, 64 | Your app's version and build. |
| `os` | string, 32 | `android` or `ios`. This decides the device family for fingerprinting; other values disable the family filter. |
| `os_version` | string, 64 | `17.5.1`, `14`. Its major is stored as `os_major`, its minor as `os_minor`. |
| `language` | string, 64 | `en_US`; the primary tag is stored as `lang`. With a region, language and region are compared, for 0 points, with the tap's `Accept-Language`. |
| `timezone` | string, 64 | IANA name. |
| `utc_offset_min` | integer −840 to 840 | The device's current offset from UTC in minutes, east positive (UTC+3 is `180`). Sent outside the device tier, like `timezone`. Compared with the tap's offset for 0 points; only an exact match agrees. |
| `metadata` | JSON | Stored as sent. The SDKs put the Android signing certificate's SHA-256 in `metadata.build_signature` (hex, with or without colons); the server stores it normalized as `signing_cert_sha256` for the `signing_cert_mismatch` rule. |

**Device tier** (sent only when the app opted in to device data; see [Device data and privacy](/sdk/device-data-and-privacy/))

| Field | Type | Meaning |
|---|---|---|
| `device_id` | string | Trimmed. Drives reinstall detection, verdict replay for the same device and the per-device rate limit. |
| `device_model` | string | Lowercased. A model present on both the click and the install and different excludes that click. |
| `device_manufacturer` | string, 64 | |
| `device_kind` | string, 16 | `phone`, `tablet`, … |
| `cpu_type` | string, 64 | `arm64-v8a`, `x86_64`; its family (`arm`, `x86`) is stored as `cpu_family`. An x86 family on an Android install of kind `phone` (or of unknown kind) raises the `emulator` flag. Never compared with a click. |
| `os_build` | string, 64 | |
| `screen_width`, `screen_height`, `screen_density` | string, 16 | Physical pixels and density, as strings. |
| `text_size` | integer | iOS only: the body text size in points for the user's text-size setting: 14, 15, 16, 17 (the default), 19, 21, 23, 28, 33, 40, 47 or 53. |
| `dark_mode` | boolean | The system appearance is dark. |
| `high_contrast` | boolean | iOS only: Increase Contrast. |
| `reduce_motion` | boolean | iOS Reduce Motion; on Android, Remove animations. |
| `connectivity_type` | string, 16 | `wifi`, `cellular`, … `cellular` shortens the fingerprint window and raises the install-velocity threshold. |
| `carrier_mcc`, `carrier_mnc` | string, 8 | |
| `web_user_agent` | string, 512 | The device's WebView User-Agent. Its `Build/` id and full `Chrome/` version are compared, for 0 points, with those of a tap from an Android in-app browser. |
| `package_name` | string, 256 | |
| `is_physical_device` | boolean | `false` raises the `emulator` flag. |
| `installer_package` | string, 256 | Who installed the app. Read by `installer_mismatch`; an unknown installer is never flagged. Also read to tell whether an `update` is a [new user](/start/how-attribution-works/#a-new-user-reported-after-an-app-update), with `device_id`, `package_name`, `is_physical_device`, `first_install_ts` and `install_version`. |
| `install_time`, `update_time`, `first_install_ts` | epoch ms | Provenance timestamps from the OS. Never used for matching. `install_time` and `first_install_ts` tell `impossible_speed` whether the app was on the phone before the tap. |

`text_size`, `dark_mode`, `high_contrast` and `reduce_motion` are compared with the values the link page recorded at the tap, for 0 points; only an exact match agrees. An Android install sends `dark_mode` and `reduce_motion` only. The SDK leaves out a value it cannot read rather than guess one; a value of the wrong type or out of range is stored as `null`.

**Deterministic signals**

| Field | Type | Meaning |
|---|---|---|
| `install_referrer` | string, 8,192 | The raw Play or OEM store referrer. Attribution reads `adto_click=<id>` and `adto_l=<username>/<slug>` from it. |
| `referrer_store` | string | `google_play`, `huawei`, `samsung`, `xiaomi` or `vivo`. Defaults to `google_play` when `install_referrer` is present; other values are dropped. |
| `referrer_status` | string | `ok`, `organic`, `feature_not_supported`, `service_unavailable`, `developer_error`, `permission_error`, `timeout`, `error`, `not_available` or `not_android`. |
| `referrer_attempts` | integer 0 to 1000 | |
| `referrer_wait_ms` | integer 0 to 3,600,000 | |
| `referrer_click_ts`, `install_begin_ts` | epoch ms | The device-clock pair from the referrer API. Stored for review, never used for timing. |
| `referrer_click_server_ts`, `install_begin_server_ts` | epoch ms | Google's server-side pair. `referrer_click_server_ts` dates synthesized clicks; `install_begin_server_ts` is when the download began, for `click_injection` and `impossible_speed`. |
| `install_version` | string, 64 | The version first installed, from Google Play's referrer. Read for a [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update). |
| `google_play_instant` | boolean | Must be a JSON boolean; any other type stores `null`. |
| `meta_referrer`, `meta_referrer_ts` | string 512, epoch ms | Meta's on-device install referrer. The SDK reads it when the app has a Facebook App ID: `AdtoConfig.fbAppId`, else the `fb_app_id` saved in the dashboard under Integrations → Meta, which the SDK gets from `GET /api/v1/sdk-config`. |
| `meta_referrer_is_ct` | boolean | Click-through (`true`) or view-through (`false`). Stored only together with `meta_referrer`. |
| `clipboard_url` | string, up to 2048 | An AdTo link found on the pasteboard. Only links of this account on this deployment are read: `https://<username>.<root>/<slug>`, `/r/<username>/<slug>` on the root domain or the public base host, a custom-scheme URL carrying `adto_l=<username>/<slug>`, or the development form `adto://<username>/<slug>`. A link of another account, `/r/` on any other host, or an untagged scheme URL is ignored. The slug is stored as `clipboard_slug`; the raw clipboard content is never stored. |
| `asa_token` | string, 4096 | The Apple Search Ads attribution token from AdServices. |

Epoch values must fall between 1970 and 2100, otherwise they become `null`.

**Reliability fields**

| Field | Type | Meaning |
|---|---|---|
| `install_attempt_id` | string matching `[A-Za-z0-9_-]{8,64}` | Idempotency key per tenant. A value that does not match the pattern is treated as absent. |
| `attempt` | integer 1 to 1000 | Which launch attempt produced this POST. |
| `previous_error` | string matching `[a-z0-9_:.-]{1,64}` | Why the attempt before this one failed, sent only on a retry (`attempt` above 1). SDK releases that do not report it send nothing, and the install's value stays `null`. `timeout`: no answer within the SDK's deadline. `dns`: the host name lookup failed, usually for lack of a connection. `tls`: the secure connection (TLS handshake or certificate) failed. `connection`: any other connection error (refused, reset, unreachable). `http_<status>` or `http_<status>:<code>`: the server answered with an error status, plus the error envelope's `error.code` when there was one (`http_503`, `http_401:stale_timestamp`). `interrupted`: the app was closed before an answer came. `other`: anything else. Stored when it matches the pattern, otherwise ignored; it never rejects the install. Only the request that creates the install stores it: a replay leaves the row as it is. The dashboard's install detail shows it as **Previous attempt**. |
| `created_at_client`, `sent_at_client` | ISO 8601, 64 | Device clock. |
| `install_state` | string | `install`, `reinstall` or `update`. See below. |
| `recovered_from` | string, 64 | The install id the server answered `install_not_found` for (see [Events and attribution](/api/events-and-attribution/)). A registration carrying it is stored with that id and is never fingerprint-matched. |

**Ad identifiers**

| Field | Type | Meaning |
|---|---|---|
| `ad_id` | string | The advertising id, on iOS and Android. Stored in a separate table keyed by install id, and deleted by the retention job. Not used to match installs and not sent to ad networks; a device's data export and erasure include it when the install has a `device_id`. |
| `ad_tracking_limited` | boolean | Stored with the `ad_id` only. Truthy stores `1`; absent or `null` stores `0`. |

### What the server does, in order

1. **Replay.** When `install_attempt_id` matches a row of your account, the stored verdict comes back with `"replayed": true`. Nothing is written and nothing is re-matched.
2. **Reinstall flag.** `is_reinstall` is `true` when `install_state` is `reinstall`, or when the same `device_id` already has a non-reinstall install in your account. The flag does not stop matching; the dashboard counts reinstalls apart from new installs. A [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) keeps the flag and counts as a new install: `counted_as` says which.
3. **Deterministic ladder.** Signals are tried in order: store referrer, clipboard URL, Meta referrer. Each signal that carries `adto_click=<id>` is resolved:
   - The click was recorded and no install holds it: match. `match_source` is `referrer` (store or Meta) or `clipboard`, `referrer_source` is the store name, `meta`, or `null` for clipboard, and `match_confidence` is `guaranteed`.
   - The click is held by an install with the same `device_id`: that install's verdict is replayed (`"replayed": true`), nothing is written. An install [reported removed](#post-apiv1app-installsiduninstall) is not replayed: the click is passed over, and the registration is a new install.
   - The click is held by another device's install: the ladder **moves on to the next signal** and remembers the reuse.
   - The click id is unknown: when the signal also carries `adto_l=<your username>/<slug>` for an existing link (a clipboard URL names its slug by construction), a web click with that id is synthesized (`origin: "synthesized_referrer"`, `clicked_at` from the server-side referrer time, else now) and the install matches it with `match_confidence` `high` instead of `guaranteed` and the fraud flag `unrecorded_tap`. A click synthesized earlier and named again is treated the same way. Otherwise the ladder moves on.
   - When no signal matched and at least one was a reuse, the install gets the `click_reuse` flag and the fingerprint does not run. `click_reuse` is therefore only ever the final outcome, never a reason to skip a later signal.
4. **Fingerprint.** Runs unless `install_state` is `update`, step 3 ended in reuse, the registration carries `recovered_from`, or the install's app turned **Probabilistic match** off. Candidates: your `source: "web"` clicks from iOS and Android, wherever the tap was sent, from the same hashed IP and the same device family (`os`), not yet credited to any install, from the last 24 hours, newest 50. A click keeps the 24 hour window only when it and the install share a device model or a screen profile to compare (present on both sides) and the install is not on `cellular`; every other click must be inside the low-entropy window (2 hours by default, overridable per app up to 720 hours and never longer than the wide window). Scoring per click: model match +40 (a mismatch excludes the click), OS major +15 or −30, language +10 or −15, screen short side within 6 px or 0.5 % (whichever is larger) +15 or −40, same ASN +10; missing signals score 0. The iOS minor version, `text_size`, `dark_mode`, `high_contrast`, `reduce_motion` and `utc_offset_min` are compared too and recorded in the install's explanation for 0 points (see [Attribution internals](/start/attribution-internals/)). Confidence from the ranked list: `low` when the top two are within 10 points or the top score is negative; `high` when the top is unique and has a model match, a screen agreement plus OS major, or a score of at least 15; `medium` for a unique top scoring 0 to 14. Only `high` credits the click (`match_source: "fingerprint"`); `medium` fills `routing` without credit; `low` does nothing. When step 3 already matched, the fingerprint still runs as a shadow and records whether it agrees.
5. **Link check.** A matched click whose link no longer exists makes the install organic.
6. **Fraud rules.** The flags below are evaluated and stored, with what each rule compared. When the app the verdict concerns (the credited or routed link's app, else the install's own app, else the oldest) blocks a rule that hit (`fraud_block_rules`), a credited install's `matched` becomes `0`; `matched_click_id`, `matched_slug`, `match_source`, `referrer_source` and `match_confidence` stay as evidence, the click stays consumed, and the rule is recorded in `blocked_by`. A blocked `stale_clipboard` or `stale_meta` drops the stale routing instead.
7. **Insert.** The row is written together with any synthesized click and the ad identifier. If two retries with the same `install_attempt_id` race, the unique index lets one in and the other receives the winner's verdict with `"replayed": true`.
8. **Apple Search Ads.** An accepted token starts its round-trip with Apple after the response is sent, so the verdict's `network` reads `pending` until Apple answers (see [Ad networks](#ad-networks)).
9. **Webhook.** `app.installed` goes to the webhooks that take the app the verdict concerns, after the response. See [Webhooks](/api/webhooks/).

### A withheld install on the wire

When a blocked rule withholds the credit, the response has `"matched": false`, `"type": "organic"`, `"match_source": null` and no `username`, `slug`, `link`, `custom_params`, `click_params`, `deep_link` or `clicked_at`, while `fraud_flags`, `referrer_source` and `match_confidence` (for example `"guaranteed"`) still show what was found. The slug and match source are kept on the row as evidence but are never sent: the webhook payload has `match_source`, `slug`, `link`, `clicked_at`, `click_params` and `deep_link` set to `null` whenever `matched` is false, and lists the rules that acted in `blocked_by`. The blocked rules, like the low-entropy window, the deterministic window and the webhook, are a per-app setting; see [Dashboard: Apps](/dashboard/apps/) for which app applies.

### The verdict

```json title="A deterministic match"
{
  "matched": true,
  "type": "non-organic",
  "match_source": "referrer",
  "referrer_source": "google_play",
  "match_confidence": "guaranteed",
  "fraud_flags": [],
  "is_reinstall": false,
  "counted_as": "install",
  "install_state": "install",
  "routing": {
    "username": "acme",
    "slug": "spring-sale",
    "deep_link": "sale/42",
    "click_params": { "deep_link": "sale/42", "label": null, "campaign": "spring", "adgroup": null, "creative": null, "tracker": null, "query": null },
    "confidence": "guaranteed",
    "clicked_at": "2026-10-12T08:59:12.000Z"
  },
  "apple_search_ads": null,
  "network": null,
  "username": "acme",
  "slug": "spring-sale",
  "link": {
    "slug": "spring-sale",
    "target": "https://shop.example.com/sale",
    "url": "https://acme.adto.app/spring-sale",
    "created_at": "2026-10-01T09:00:00.000Z",
    "metadata": { "screen": "sale" }
  },
  "custom_params": { "screen": "sale" },
  "click_params": { "deep_link": "sale/42", "label": null, "campaign": "spring", "adgroup": null, "creative": null, "tracker": null, "query": null },
  "deep_link": "sale/42",
  "clicked_at": "2026-10-12T08:59:12.000Z",
  "install_id": "3d2b6c1e-8f0a-4b7c-9d2e-5a6b7c8d9e0f"
}
```

| Field | Type | Present | Meaning |
|---|---|---|---|
| `matched` | boolean | always | The install is credited to a click. |
| `type` | string | always | `non-organic` when matched, else `organic`. |
| `match_source` | string or null | always | `referrer`, `clipboard`, `fingerprint`, or `null`. |
| `referrer_source` | string or null | always | `google_play`, `huawei`, `samsung`, `xiaomi`, `vivo`, `meta`, or `null`. |
| `match_confidence` | string or null | always | `guaranteed` (a store referrer, pasted link or Meta referrer named a recorded tap), `high` (a corroborated fingerprint, or such a signal naming a tap AdTo has no record of; `match_source` says which), `medium`, `low`, or `null` when nothing was found. |
| `fraud_flags` | string array | always | Empty when clean. |
| `is_reinstall` | boolean | always | The device had the app before. |
| `counted_as` | string | always | What the install counts as in the reports: `install` (a device new to the app, or a [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install), where `is_reinstall` stays `true`), `reinstall` or `update` (an existing user's first launch of a build with the SDK). A [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) is `install`. |
| `install_state` | string or null | always | What the SDK reported. |
| `routing` | object or null | always | Where to route the user. Present when matched (mirrors the attribution, `confidence` equals `match_confidence`) and when the fingerprint ended at `medium` (`confidence: "medium"`, `matched` stays `false`: route the user, credit nobody). `null` otherwise. Fields: `username`, `slug`, `deep_link`, `click_params`, `confidence`, `clicked_at`. |
| `apple_search_ads` | object or null | always | `null` when AdTo accepted no token. See below. |
| `network` | object or null | always | Which ad network has the install; `null` while no network was asked. See [Ad networks](#ad-networks). |
| `install_id` | string | always | The install row's id. Keep it: claims, events and the attribution pull use it. |
| `replayed` | `true` | on replays | The verdict was stored earlier; this request wrote nothing. |
| `claim`, `claim_reason` | string | on claim responses | See the claim route. |
| `last_open` | object or null | on `GET /api/v1/attribution` only | See [Events and attribution](/api/events-and-attribution/). |
| `username`, `slug` | string | when matched | The matched link. |
| `link` | object | when matched **and** the link is permanent | `slug`, `target`, `url`, `created_at`, `metadata`. A temporary-link match has `username` and `slug` but no `link`. |
| `custom_params` | JSON or null | when matched | The permanent link's `metadata`; `null` for temporary links or when none is set. |
| `click_params` | object or null | when matched | The matched click's `adto_*` values (`deep_link`, `label`, `campaign`, `adgroup`, `creative`, `tracker`) and `query`, the tapped URL's own parameters as `{key: value}` or `null` (see [URL parameters](/links/url-parameters/#your-own-parameters)). The whole object is `null` when the click stored none of them. |
| `deep_link` | string or null | when matched | Mirrors `click_params.deep_link`. |
| `clicked_at` | string or null | when matched | The matched click's time. |

`apple_search_ads` has `status`, `attribution` (`true`, `false` or `null`) and `resolved_at`. Once Apple has answered it also carries `org_id`, `campaign_id`, `ad_group_id`, `keyword_id`, `ad_id`, `conversion_type` (`Download`, `Redownload`, `PreOrder`), `claim_type` (`Click` or `Impression`), `click_date`, `impression_date`, `country_or_region` and `supply_placement`; all of them are `null` when Apple answered `attribution: false`. Right after the install request the object is `{"status": "pending", "attribution": null, "resolved_at": null}` because Apple is asked after the response is sent.

### Fraud flags

`fraud_flags` lists the rules the install tripped, in this order: `emulator`, `impossible_speed`, `click_injection`, `installer_mismatch`, `signing_cert_mismatch`, `install_velocity_ip`, `click_storm_ip`, `unrecorded_tap`, `stale_referrer`, `stale_clipboard`, `stale_meta`, `click_reuse`. [Fraud rules](/start/fraud-rules/) says when each one fires and what blocking it does.

The timing rules time the matched tap by AdTo's own record of it and measure everything to the first launch, so a claim judges the install as the first launch would have. `install_velocity_ip` counts the other installs from the same hashed IP in the 24 hours before the first launch: the flag appears on the 6th install (26th on `cellular`), on a first launch and on a claim alike.

Unless the app blocks a rule, the flags are annotations only; attribution stands.

### `install_state`

| Value | Effect |
|---|---|
| `install` | Normal first launch. |
| `reinstall` | `is_reinstall` is `true`. Matching still runs. It counts as a reinstall, or as a new install [after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install). |
| `update` | The app was updated before the SDK first reported: an existing user who updated into a build that includes the SDK (an app update), or a [new user](/start/how-attribution-works/#a-new-user-reported-after-an-app-update), counted as a new install. The fingerprint never runs for either, so the install cannot take a click from the pool. Deterministic signals still apply. |

## POST /api/v1/app-installs/:id/claim

Hands in a deterministic signal that arrived after the first launch: a store referrer the service delivered on a later launch, a pasted link, a late Meta read, or an Apple Search Ads token. `:id` is the `install_id` from the verdict; an id that is not yours answers `404 {"error": {"code": "not_found", "message": "Install not found"}}`.

The body accepts the **Deterministic signals** fields above, plus `attempt` and `claim_source`. Device, app and reliability fields are ignored here.

| Field | Type | Meaning |
|---|---|---|
| `claim_source` | string | `late_referrer`, `paste_control` or `clipboard`. Any other string answers `400 {"error": {"code": "invalid_request", "message": "claim_source must be one of late_referrer, paste_control, clipboard"}}`. Stored as `claim_source` on the install when the claim upgrades it. |
| `attempt` | integer 1 to 1000 | Stored as the larger of the sent and stored values. |

Every call refreshes telemetry first: non-null signal fields overwrite the stored ones, `clipboard_slug` is set when it was empty, and `updated_at` is stamped. The verdict changes at most once. The response is the verdict plus `claim` and, except on `upgraded`, `claim_reason`:

| `claim` | `claim_reason` | When | What you get back |
|---|---|---|---|
| `unchanged` | `already_deterministic` | A store referrer or pasted link already decided the install (`match_source` `referrer` or `clipboard`), including one whose credit a blocked rule withheld. | The stored verdict. |
| `unchanged` plus `"replayed": true` | `already_deterministic` | The named click is held by another install of the same `device_id` that was not reported removed. | That install's verdict; the SDK adopts its `install_id`. |
| `upgraded` | none | The signal names a usable click. The deterministic click replaces a fingerprint guess, credited or withheld (the guessed click is released), or organic. `claimed_at` is set, the install is judged again against the new tap (flags about the released tap go; `stale_*` and `click_reuse` stay), a blocked rule that hits again withholds the credit (`matched: false`), and the webhook fires `app.install_updated`. | The new verdict with `"match_confidence": "guaranteed"`, or `"high"` and the flag `unrecorded_tap` when AdTo has no record of the tap. |
| `rejected` | `click_reuse` | The click is held by another device's install. `click_reuse` is added to `fraud_flags`. | The stored verdict. |
| `rejected` | `click_not_found` | The click id is unknown and no `adto_l` of yours could synthesize it. | The stored verdict. |
| `rejected` | `no_signal` | No signal in the body carries `adto_click`. | The stored verdict. |
| `rejected` | `stale_click` | The pasted link's or Meta referrer's click is older than the app's deterministic window (default 7 days). `stale_clipboard` or `stale_meta` is added to `fraud_flags`. | The stored verdict. |

Claims never run the fingerprint: a claim with no deterministic signal is `rejected / no_signal` even when a fingerprint candidate exists.

With Apple Ads enabled, an `asa_token` on a claim is accepted unless the row's status is already `resolved` or `no_attribution`; it sets the status back to `pending` with zero attempts and starts the round-trip, including on `unchanged` and `rejected` claims.

```bash title="A referrer that arrived on the third launch"
adto POST /api/v1/app-installs/3d2b6c1e-8f0a-4b7c-9d2e-5a6b7c8d9e0f/claim '{
  "install_referrer": "adto_click=4f1e9c2b7a3d5e6f&adto_l=acme/spring-sale",
  "referrer_store": "google_play",
  "referrer_status": "ok",
  "referrer_click_server_ts": 1760259552000,
  "install_begin_server_ts": 1760259601000,
  "claim_source": "late_referrer",
  "attempt": 3
}'
```

## POST /api/v1/app-installs/:id/uninstall

Reports that the app of an install was removed from its device. No SDK calls this route: nothing runs in a removed app, so the report comes from your server. On Android the signal is Firebase's `app_remove` event, and [Uninstall tracking](/guides/uninstall-tracking/) has the setup and a ready Cloud Function. iOS has no such signal.

`:id` is the install's `install_id`, as the app read it. The key is an SDK key or the account key, and the call is signed like any other.

| Field | Type | Meaning |
|---|---|---|
| `uninstalled_at` | string, optional | When the app was removed: a full ISO 8601 time with its zone (`Z` or an offset), on the phone's own clock. The Firebase event's `logTime` is one. |
| `package_name` | string, optional | The package of the app that was removed, at most 255 characters. The Firebase event's `appInfo.appId` is one. |

The body may be empty. AdTo keeps the reported time when it can be true: not before the install was recorded, and not ahead of the server's clock (a time up to 5 minutes ahead is cut to now). A time that is left out or cannot be true is replaced by the moment the report arrived. Anything else answers `400 {"error": {"code": "invalid_request", "message": "uninstalled_at must be an ISO 8601 time with its zone, like 2026-03-02T09:14:07Z"}}`: a bare date, a number, or a time without a zone is not read as a guess.

**Send the time.** It also tells AdTo which install was removed. The id an app reads is not always that of the install on the phone: a phone that installs the app again keeps its device id, and `getAttributionData()` reads by device and answers the install a link has, which can be an earlier one. So AdTo stores the removal on the phone's latest install of the same app recorded by the reported time, and names it in the answer's `install_id`. Without a time it can keep, AdTo takes the install you named: that one is gone for certain, while a later install may have come after the removal.

**Send the package.** The read by device does not look at the app either: on a phone with two of your apps (apps signed with the same key share the device id), an app can read the other app's install. When `package_name` names another app than the install you named, AdTo takes that app's installs on the same phone instead, picks among them by the time as above (the latest one when there is no time it can keep), and answers `404` when the phone has none.

```bash title="A removal Firebase logged at 09:14 UTC"
adto POST /api/v1/app-installs/3d2b6c1e-8f0a-4b7c-9d2e-5a6b7c8d9e0f/uninstall '{
  "uninstalled_at": "2026-03-02T09:14:07.000Z"
}'
# {"install_id":"3d2b6c1e-8f0a-4b7c-9d2e-5a6b7c8d9e0f","uninstalled_at":"2026-03-02T09:14:07.000Z","recorded":true}
```

| Answer | When | Retry? |
|---|---|---|
| `200`, `"recorded": true` | The removal was stored on the install that `install_id` names, and the `app.uninstalled` [webhook](/api/webhooks/) fires. | |
| `200`, `"recorded": false` | That install was already reported removed. Nothing changes, no webhook fires, and `uninstalled_at` is the time stored the first time. | No |
| `404 not_found` | The account holds no such install: the id is not yours, the device was erased, or the install is older than the [retention window](/dashboard/settings/). Or `package_name` names another app, with no install on that phone. | No |
| `402 plan_limit` | The account's SDK traffic is paused; see [Errors](/api/overview/#errors). | No |
| `429`, `5xx` | Over a rate limit, or a server fault. | Yes, after `Retry-After` on a 429 |

The removal is stored once, on the install's own row. A user who installs again gets a new install with a new id, so an install is removed at most once. That holds when the store hands the app the same referrer again: a reinstall is never registered as an install that was reported removed. A phone that installs again before the report arrives is the exception: see [what it does not do](/guides/uninstall-tracking/#what-it-does-not-do).

The removal and its `app.uninstalled` event are stored together. A report that fails has stored nothing, so repeating it is safe and loses nothing.

- **Counted on the day of the removal**, whatever the install counted as (a first install, a reinstall or an app update), for the link or [ad network](#ad-networks) that has the install: the `uninstalls` metric of [the analytics query](/api/admin-api/#the-analytics-query). The dashboard's Overview and Reports do not show it, because the count is Android only and their numbers cover every platform.
- **Shown** as `uninstalled_at` on the install in the dashboard, in the [export](/api/export/) and in a device's data export.
- **Not changed**: the verdict, `is_reinstall`, `counted_as`, and whether a later reinstall [counts as a new install](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install).

A report sent with an SDK key is held to the [rate limit](/api/overview/#rate-limits) per account and IP address, 600 a minute. With the account key only that key's 3,000 a minute applies.

## Apple Search Ads

The [Apple Ads switch](/dashboard/apps/#apple-ads) defaults to on. AdTo checks the install’s app on both routes, using the stored package on a claim. An unknown or missing package uses the account’s oldest app with an iOS bundle ID, or the only app on a one-app account. An Android app with the same ID never decides. When off, both routes return their usual success and ignore `asa_token`. AdTo stores no token, leaves `asa_status` null for a new install and makes no call to Apple. This also applies when `collect` explicitly requests the token or a first launch has no [SDK settings](/api/apps/#sdk-settings) yet.

An accepted `asa_token` is exchanged server-side with Apple's attribution API. The result is provenance only: it never changes `matched`, which is about AdTo links. Whether Apple Ads has the install is in `network` ([Ad networks](#ad-networks)). See [Deterministic attribution](/sdk/deterministic-attribution/) for the SDK side.

| `status` | Meaning |
|---|---|
| `pending` | A token arrived and Apple has not answered yet. |
| `resolved` | Apple answered `attribution: true`. The record fields are filled and the webhook fires `app.install_updated`. |
| `no_attribution` | Apple answered `attribution: false` (no record, or an age or gender targeted ad group). Record fields are `null`. No webhook. |
| `invalid` | Apple answered HTTP 400: the token is malformed. Not retried. |
| `expired` | More than 24 hours passed since the token reached the server. Marked without calling Apple. |

How the round-trip runs:

- The install or claim response answers before Apple does, with `"status": "pending"`.
- Inline, after the response: up to 3 attempts, 5 seconds apart (`ASA_RETRY_DELAY_MS`). Each request times out after 5 seconds. HTTP 200 settles the row as `resolved` or `no_attribution`; 400 settles it as `invalid`; 404 (token minted too recently) is retried on the next attempt; a 5xx, a network error or a malformed body stops the inline attempts at once and leaves the row `pending`.
- Both scheduled jobs (hourly at :07 and daily at 03:17 UTC) take up to 400 pending tokens, least recently updated first, five at a time, and make one attempt each. Tokens older than 24 hours are marked `expired` without a call. See [Scheduled jobs and retention](/guides/scheduled-jobs-and-retention/).
- Settling clears the token from the row; `asa_attempts` keeps the count.
- Only `resolved` and `no_attribution` are final: a later token on a `pending`, `invalid` or `expired` row restarts the process; a later token on a settled row is ignored.

## Ad networks

`network` on the verdict says which ad network has the install, in one shape for every network. Two networks are asked:

- **Apple Ads**, when AdTo accepts `asa_token` (iOS).
- **Meta**, when the app's [Meta key](/dashboard/apps/#meta-ads) opened the ad Meta encrypts into the Google Play install referrer (Android). Meta's answer is there as soon as the referrer is, so it is never `pending`: with the install, or with the late claim that first brings the referrer (the SDK sends one when it reads the referrer after registering), which then sends `app.install_updated`.

| `network` | When |
|---|---|
| `null` | No network was asked about the install: AdTo accepted no Apple Search Ads token, and no Meta ad was opened from the referrer. |
| `{"status": "pending", "touch": null}` | A network was asked and has not answered. The install response reads this whenever AdTo accepted its token, since Apple is asked after the response is sent: [`GET /api/v1/attribution`](/api/events-and-attribution/#get-apiv1attribution) and the `app.install_updated` webhook bring the answer. |
| `{"status": "resolved", "touch": null}` | Every network asked has answered and none has the install: an AdTo link has it, or nobody does. |
| `{"status": "resolved", "touch": {…}}` | A network has the install. `touch` is the ad behind it. |

```json title="An install Apple Ads has"
"network": {
  "status": "resolved",
  "touch": {
    "network": "apple_ads",
    "kind": "click",
    "touched_at": "2026-10-08T17:17:00.000Z",
    "campaign_id": "542370539",
    "campaign_name": null,
    "ad_group_id": "542317095",
    "ad_group_name": null,
    "ad_id": "542317136",
    "ad_name": null,
    "publisher": null,
    "placement": null,
    "claim_id": null
  }
}
```

```json title="An install Meta has"
"network": {
  "status": "resolved",
  "touch": {
    "network": "meta",
    "kind": "click",
    "touched_at": "2026-11-30T09:12:44.000Z",
    "campaign_id": "120231234567890126",
    "campaign_name": "Spring launch – app installs",
    "ad_group_id": "120231234567890125",
    "ad_group_name": "Spring – Android – Brazil",
    "ad_id": "120231234567890124",
    "ad_name": "Creator video 3",
    "publisher": "instagram",
    "placement": "instagram_reels",
    "claim_id": null
  }
}
```

| `touch` field | Meaning |
|---|---|
| `network` | `apple_ads` or `meta`. Read it as an open list: a value your code doesn't know is a network added after it was written. |
| `kind` | `click` (the user tapped the ad) or `view` (the user saw it: a view-through). Meta's is always `click`: the Play referrer carries a tap that led to the store. |
| `touched_at` | When, as the network reports it (ISO 8601), else `null`. Apple sends a time (its `click_date` or `impression_date`) only when the user allowed tracking; Meta always sends one. |
| `campaign_id`, `ad_group_id`, `ad_id` | The network's ids as strings (Apple's numbers as text; Meta's 18-digit ids exactly), matching the network's own reports. On Meta the campaign is the Ads Manager campaign, the ad group the ad set and the ad the ad. |
| `campaign_name`, `ad_group_name`, `ad_name` | The names, when the network reports them: Meta does, Apple sends ids only (`null`). |
| `publisher`, `placement` | Where the ad ran and the place in it, when the network says. Meta's `publisher` is its app: `instagram`, `facebook`, `messenger`, `whatsapp` or `audience_network`; its `placement` is a place such as `instagram_reels`, `instagram_stories` or `status`, or `null` when Meta gives none. Apple sends neither (`null`). |
| `claim_id` | The network's own id for its claim, when it has one. Apple and Meta send none. |

A network has an install only when both hold:

- No AdTo link is credited with it (`matched: false`): an organic install, one routed at `medium` confidence, or one whose credit a blocked fraud rule withheld.
- It is not an app update (`counted_as: "update"`). A [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update), and an `update` on a device AdTo already knew (a reinstall, as everywhere else), are not app updates, and a network can have them.

A credited link keeps the install whatever a network answers later, because the app has already acted on that verdict. A later claim that credits a link takes the install from the network. Fraud rules decide an AdTo link's credit, not a network's own claim: the install's `fraud_flags` still show, and changing which rules an app blocks never changes a past install's `network`.

`matched`, `type` and the link fields keep their meanings. An install Apple Ads or Meta has reads `matched: false` and `type: "organic"`, with the ad in `network`. `network` is worked out from the stored install on every read, so it always agrees with `matched`. When a claim brings a new token after an `invalid` or `expired` answer, `status` goes back to `pending`.

The webhooks' **Only attributed** filter goes by each network's own answer, not by `network`: Apple's (`apple_search_ads.status: "resolved"`), or a Meta ad opened from the referrer, even on an install a link keeps. The Overview's [Apple Search Ads](/dashboard/overview/#apple-search-ads) card goes by Apple's answer. The raw export carries `network` as [columns](/api/export/#columns), and the dashboard's [install detail](/dashboard/installs/#the-install-detail) shows it.
