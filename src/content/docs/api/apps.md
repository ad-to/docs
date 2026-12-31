---
title: Apps
description: Register an app and change it with the account key, from a script, CI or an AI agent, with the same fields and checks as the dashboard's Apps page.
sidebar:
  order: 6
---

An app tells AdTo which iOS and Android app your links open: its bundle id and Team ID, its Android package and signing fingerprints, its store links. Register it in the dashboard ([Apps](/dashboard/apps/)), or with these routes when a script or an agent does the setup.

They take the **account key** only. An SDK key gets `403 account_key_required`, because an app decides where every link of the account sends people. They are signed like every v1 call (see [the API overview](/api/overview/)), and they run the same code as the dashboard: the same fields, the same validation, the same error messages.

| Route | Body | Answer |
|---|---|---|
| `GET /api/v1/apps` | | 200 `{data: App[]}`, oldest first |
| `POST /api/v1/apps` | the fields below; `name` is required | **201** the `App` |
| `PUT /api/v1/apps/:id` | any of the fields below | 200 the `App`; `404` when the app is not this account's |

Deleting an app is not in the API: it unbinds the app's links and drops its webhooks, so it stays in the dashboard.

## Fields

| Field | What it is |
|---|---|
| `name` | Shown on the QR and "Opening the app" pages. |
| `ios_bundle_id`, `ios_team_id` | `com.company.app` and the 10-character Team ID (Apple Developer → Membership). Both are needed for Universal Links. |
| `ios_store_url` | An `apps.apple.com` URL. |
| `ios_provider_token` | Send a string of 1 to 20 digits, a nonnegative safe integer or an HTTP(S) campaign link on `apple.com` or a subdomain with a valid `pt`. Use a string for leading zeros or values above `9007199254740991`. Only the digits are stored as text. On update, omission keeps the token and `""` or `null` clears it. See the [App Store campaign rules](/links/app-stores-and-oem-routing/#which-campaign-app-store-connect-shows). |
| `android_package` | `com.company.app`. |
| `android_sha256_fingerprints` | Signing certificate SHA-256s, `AA:BB:…` (32 pairs): the Play App Signing one, plus your upload and debug keys for testing. On `PUT` the list replaces the old one. |
| `android_store_url` | A `play.google.com` URL. |
| `fallback_url` | Where desktop visitors and links without a target go. |
| `desktop_qr` | `true`: desktop visitors get [the QR page](/links/social-previews-and-qr/#the-qr-page) even with a `fallback_url`, which becomes the page's link on to the website. `false` (default): the `fallback_url` first. |
| `ios_app_scheme`, `android_app_scheme` | A custom URL scheme without `://`. |
| `og_title`, `og_description`, `og_image_url` | The default social preview of the app's links. |
| `lead_event` | The event reports [count as a lead](/api/events-and-attribution/#what-each-type-does): a name of at most 200 characters. `signup` (the default), `null` or `""` for the default. Changing it recounts past leads, as far back as events are kept. |
| `mobile_interstitial`, `ios_tap_to_store`, `fb_app_id`, OEM store links, attribution windows, `mmp_handoff`, `mmp_pid`, `fraud_block_rules` | As in the [Apps editor](/dashboard/apps/). |
| `reinstall_new_after_days` | Days since a device's last counted install before a reinstall counts as a new install: 30 to 365, `0` turns the rule off, `null` the default (90). See [A reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install). |
| `reinstall_new_inactive_days` | Days the device must have gone without opening the app before that reinstall: 1 to 30, `null` the default (14). |
| `apple_ads_token` | [Apple Ads](/dashboard/apps/#apple-ads) for iOS. Send `true` or `false`, or `1` or `0`. App reads return `1` (default) or `0`. Omit it on update to keep the current setting. When off, AdTo ignores `asa_token` on installs and claims. |
| `play_campaigns_enabled` | Send `true` or `false` (default `false`). Other values return 400. Read back `1` or `0`. When enabled, Google Play store redirects add the tap's `utm_source` and `utm_medium` (each falls back to the link's value, then `adto` and `link` respectively, up to 50 characters each) and `utm_campaign=adto-<name>` (30 characters total) unless the saved referrer already has tracking fields or cannot be merged. See [Play Console campaigns](/links/play-console-campaigns/). |

On `PUT`, a field you leave out keeps its value. Use `null` or `""` to clear optional text fields. Send `false` to turn off Play campaign tags.

Saving an app publishes, on your link host, `/.well-known/apple-app-site-association` (with the bundle id and Team ID) and `/.well-known/assetlinks.json` (with the package and fingerprints) at once. Then check them with the MCP tool `setup_status`, or the "Are we live yet?" panel on the Apps page.

Both writes are in the account's [audit log](/dashboard/settings/) under the key, as `app.created` and `app.updated`.

## SDK settings

The SDK signs `GET /api/v1/sdk-config?package=com.example.app` with its SDK key. AdTo looks for the app’s package or bundle ID. If it cannot match one, AdTo uses the account’s oldest app (for `apple_ads_token`, the oldest app with an iOS bundle ID). Without an app it returns `404 no_app`.

Every successful response includes `apple_ads_token` as a boolean. It is `true` unless the app has turned Apple Ads off. Since flutter_adto 1.5.3, react-native-adto 1.3.0 and the iOS SDK 1.0.0-beta.2, the SDKs use this setting when `collect` is unset, falling back to on if the setting is unavailable. An explicit list always wins on the device. Older SDKs require `appleSearchAdsToken` in that list. The server still [checks the switch on every install and claim](/api/clicks-and-installs/#apple-search-ads).

## Example

```bash
adto_call POST /api/v1/apps '{
  "name": "Acme",
  "ios_bundle_id": "com.acme.app",
  "ios_team_id": "ABCDE12345",
  "ios_store_url": "https://apps.apple.com/app/id123456789",
  "android_package": "com.acme.app",
  "android_sha256_fingerprints": ["AB:CD:…"],
  "android_store_url": "https://play.google.com/store/apps/details?id=com.acme.app",
  "fallback_url": "https://acme.com/"
}'
```

`adto_call` signs the request with your key; it is in the agent guide's [curl examples](https://adto.app/SKILL.md#curl-examples). An agent on the [MCP server](/guides/automation-and-agents/#mcp-server) uses `create_app` and `update_app` instead.
