---
title: API overview
description: Base URLs, Bearer keys, request signing, rate limits, CORS, the error shape and conventions of the AdTo REST API, with a complete signed curl example.
sidebar:
  order: 1
---

The REST API under `/api/v1` is what the Flutter SDK talks to, and what you use from scripts and backends to manage links or read attribution. An account has two kinds of key: the account key for servers and scripts, and SDK keys for the apps you ship. This page covers what every route has in common; the routes themselves are on the following pages.

## Base URLs

| Deployment | API base | Link URLs |
|---|---|---|
| Hosted | `https://api.adto.app` | `https://<username>.adto.app/<slug>` |


## Routes at a glance

| Route | Auth | Page |
|---|---|---|
| `POST`, `GET`, `PUT`, `DELETE /api/v1/links[/:slug]` | key + signature | [Links](/api/links/) |
| `POST`, `GET`, `PUT`, `DELETE /api/v1/temp-links[/:slug]` | key + signature | [Links](/api/links/) |
| `GET /api/v1/resolve/:username/:slug` | none | [Links](/api/links/) |
| `POST /api/v1/clicks` | key + signature | [Clicks and installs](/api/clicks-and-installs/) |
| `POST /api/v1/app-installs`, `POST /api/v1/app-installs/:id/claim` | key + signature | [Clicks and installs](/api/clicks-and-installs/) |
| `POST /api/v1/app-installs/:id/uninstall` | key + signature, from your server | [Uninstall tracking](/guides/uninstall-tracking/) |
| `POST /api/v1/events`, `GET /api/v1/attribution`, `POST /api/v1/device-ping`, `POST /api/v1/app-opens`, `POST /api/v1/app-transaction` | key + signature | [Events and attribution](/api/events-and-attribution/) |
| `GET /api/v1/clicks`, `GET /api/v1/app-installs`, `GET /api/v1/app-opens`, `GET /api/v1/events` | account key + signature | [Export raw data](/api/export/) |
| `GET /api/v1/web-config`, `POST /api/v1/web-events`, `POST /api/v1/web-identify` | no key: the account's username, from one of its listed websites; `web-identify` also needs a [signature your server made](/sdk/web/#the-signature) | [Web pixel](/sdk/web/#the-endpoints) |
| `GET /api/v1/devices/:id/export`, `DELETE /api/v1/devices/:id`, the same for `/api/v1/customers/:id` | account key + signature | [A request from one person](/guides/privacy-and-data/#a-request-from-one-person) |
| Webhooks (outbound) | HMAC signature | [Webhooks](/api/webhooks/) |
| `/api/admin/*`, `/api/auth/*` | session cookie, and a team role | [Admin API](/api/admin-api/) |
| `/.well-known/*`, `/robots.txt`, `/sitemap.xml`, `/healthz`, `/readyz` | none | [Well-known files, SEO and routing](/api/well-known-seo-and-routing/) |

## Authentication

Every `/api/v1` route except `resolve` and the three [web pixel](/sdk/web/#the-endpoints) routes requires a key as a Bearer token:

```http
Authorization: Bearer adto_pub_0123456789abcdef0123456789abcdef
```

There are two kinds of key, both managed in [Dashboard: Settings](/dashboard/settings/). Settings shows SDK keys again; the account key is shown only once, when it is created or regenerated:

| Key | Looks like | Use it in | Scopes |
|---|---|---|---|
| **SDK key** | `adto_pub_` and 32 hex characters | The apps you ship. Anyone can extract it from a build. | `sdk` (installs, claims, clicks, events, opens, the attribution pull), `temp_links`, `links:read`; plus `links:write` only for a key created with that option |
| **Account key** | `adto_` and 32 hex characters | Your servers and scripts. Never in an app. | Everything, including creating, changing and deleting links, and the only key that can [export raw rows](/api/export/) |

| Scope | Routes |
|---|---|
| `sdk` | `POST /api/v1/app-installs`, its claim and its uninstall report, `POST /api/v1/clicks`, `POST /api/v1/events`, `GET /api/v1/attribution`, `POST /api/v1/device-ping`, `POST /api/v1/app-opens`, `POST /api/v1/app-transaction` |
| `temp_links` | every `/api/v1/temp-links` route |
| `links:read` | `GET /api/v1/links` and `GET /api/v1/links/:slug` |
| `links:write` | `POST`, `PUT` and `DELETE` on `/api/v1/links` |

- A new account gets one SDK key, "App key", right away. With password sign-up, [confirm your email](/dashboard/account-and-sign-in/#confirm-your-email) to get the account key or create an SDK key with `links:write`. Google sign-up gives you both keys at once. Create more SDK keys (one per app or per build channel) and revoke them in Settings; an account holds up to 20 active SDK keys.
- The server looks up the account by the key's SHA-256. It also keeps an encrypted copy of each SDK key, so [Settings](/dashboard/settings/#how-the-keys-are-stored) can show it again. A missing or malformed key answers `401` with code `missing_api_key`, an unknown key `invalid_api_key`, a revoked SDK key `revoked_api_key`, before anything else is checked. A key without the route's scope answers `403` with code `insufficient_scope` and the `required_scope`. The server keeps an SDK key and its account for a minute after looking them up, so a key revoked a moment ago can still be accepted until the minute is up.
- Revoking an SDK key stops every build that ships it within a minute; release a build with a new key first. Regenerating the account key affects only servers and scripts.
- Keep the account and SDK keys out of source control where you can, and only ever send them to your AdTo base URL.

## Request signing

Every authenticated `/api/v1` request must also carry a signature that binds the API key, a timestamp and the exact request body. The Flutter SDK does this for you; any other client has to do it by hand.

| Header | Value |
|---|---|
| `x-adto-timestamp` | The current Unix time in **whole seconds**, as a decimal string. Fractions or non-numeric values are rejected. |
| `x-adto-signature` | `v1=` followed by the lowercase hex HMAC described below. The comparison is exact: uppercase hex, whitespace or a missing `v1=` prefix fail. |

What is signed:

```text
signature = HMAC-SHA256( key = the API key, message = "<timestamp>.<sha256hex(raw body)>" )
```

- The body is hashed exactly as the bytes you send. For `GET` and `HEAD` the body is always the empty string, whatever the request carries. For `DELETE` without a body it is also the empty string.
- The timestamp must be within 1,800 seconds (30 minutes) of the server clock, in either direction. The signature binds the timestamp to the body, so inside that window a captured request can only be repeated as it was, never altered. Creates answer 409 on a repeat and installs replay their stored verdict; clicks and events are recorded again, so do not retry those blindly.
- With a public SDK key (`adto_pub_…`), the calls a repeat cannot change are served however far off the clock is, as long as the signature matches: `GET /api/v1/sdk-config`, `GET /api/v1/attribution`, `POST /api/v1/events`, `POST /api/v1/device-ping`, `POST /api/v1/app-transaction`, `POST /api/v1/app-installs` and `POST /api/v1/app-installs/:id/claim`. A phone's clock can be hours or weeks off (a wrong time zone, a daylight-saving mix-up, a date set by hand), and that key ships inside the app, so the window only kept real phones out. Such a call moves its events' own times (`client_timestamp`, `open_at`) back by the gap, and every event in it needs a `client_event_id` (one without it comes back in `rejected`). Clicks, app opens and every call with the account key keep the window, and a timestamp before 1970 or after 2100 (milliseconds sent as seconds) is refused on every route.
- Every response carries the server's time in its `Date` header, next to `x-request-id`. A client whose clock may be off can sign on that time instead of its own. The SDKs do this when the phone's clock is a minute or more off: they move each queued event's times to the server's clock by the gap they knew when the event was recorded, and send a call refused with `stale_timestamp` once more on the learned time, within that call's own timeout. An event batch is not sent again on the spot; it waits for the queue's next send.
- The checks run in this order and stop at the first failure: Bearer key, then signature, then the [rate limits](#rate-limits) (IP, device, then the key's own), then the route handler. A call one limit refuses is not counted by the next.

| Status | `code` | `message` | When |
|---|---|---|---|
| 401 | `missing_api_key` | `Missing API key` | No Bearer key, or not in the `Bearer <key>` form. |
| 401 | `invalid_api_key` | `Invalid API key` | The key is not one the server knows. |
| 401 | `revoked_api_key` | `This API key was revoked` | An SDK key revoked in Settings. |
| 403 | `insufficient_scope` | `This key does not have the <scope> scope` | An SDK key used on a route outside its scopes; the error carries `required_scope`. |
| 401 | `signature_required` | `SDK request signature required (upgrade flutter_adto)` | Either signature header is missing. |
| 401 | `stale_timestamp` | `SDK request timestamp is stale or invalid` | The timestamp is not an integer, or is more than 1,800 s from server time on a call that keeps the window (see above). |
| 401 | `invalid_signature` | `Invalid SDK request signature` | The HMAC does not match (wrong key, wrong message, re-encoded body, uppercase hex). |

### Worked example

With the key `adto_0123456789abcdef0123456789abcdef`, the timestamp `1760263200` and this exact body (no trailing newline):

```text
{"slug":"spring-sale","target":"https://shop.example.com/sale"}
```

| Step | Value |
|---|---|
| `sha256hex(body)` | `7468e8047a020694d8d57a0624e98ff1d867571f7b4c343053d9f4a99d193478` |
| message | `1760263200.7468e8047a020694d8d57a0624e98ff1d867571f7b4c343053d9f4a99d193478` |
| `x-adto-signature` | `v1=a3d6b8723a69d7101b01d2842d9a9bb38ec752b011c4865015890433c9f449c7` |

For a `GET` with the same key and timestamp the body hash is the SHA-256 of the empty string, `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`, and the header is `v1=6fbbe17e676c07b8f74aa49c22de054da6f0aa5997501f453399428508e6d328`. Use these values to check a port of the signing code.

### Signing with curl

The helper below computes the signature with `openssl` and works in bash and zsh. It is the `adto` command used in the examples on the other API pages.

```bash title="A signed curl helper"
export ADTO_API_KEY=adto_0123456789abcdef0123456789abcdef
export ADTO_API=https://api.adto.app

# adto <METHOD> <path> [JSON body]
adto() {
  local method=$1 route=$2 body=${3:-}
  local ts body_hash sig
  local -a data=()
  ts=$(date +%s)
  body_hash=$(printf '%s' "$body" | openssl dgst -sha256 | sed 's/^.* //')
  sig=$(printf '%s' "$ts.$body_hash" | openssl dgst -sha256 -hmac "$ADTO_API_KEY" | sed 's/^.* //')
  [ -n "$body" ] && data=(--data-binary "$body")
  curl -sS --fail-with-body -X "$method" "$ADTO_API$route" \
    -H "Authorization: Bearer $ADTO_API_KEY" \
    -H 'Content-Type: application/json' \
    -H "x-adto-timestamp: $ts" \
    -H "x-adto-signature: v1=$sig" \
    "${data[@]}"
}
```

```bash title="Create, list and delete a link"
adto POST /api/v1/links '{"slug":"spring-sale","target":"https://shop.example.com/sale","metadata":{"screen":"sale"}}'
# {"id":"6f1c2a0e-…","slug":"spring-sale","target":"https://shop.example.com/sale","url":"https://acme.adto.app/spring-sale",…}

adto GET /api/v1/links | jq -r '.data[] | "\(.slug)\t\(.click_count)\t\(.url)"'

adto DELETE /api/v1/links/spring-sale
# {"success":true}
```

`--data-binary` sends the body byte for byte, which is what the hash covers. `-d @file` would strip newlines and break the signature; so does any proxy or library that re-serializes JSON.

The same computation in Node:

```js
import { createHash, createHmac } from "node:crypto";

export function adtoHeaders(apiKey, rawBody = "") {
  const ts = Math.floor(Date.now() / 1000).toString();
  const bodyHash = createHash("sha256").update(rawBody).digest("hex");
  const sig = createHmac("sha256", apiKey).update(`${ts}.${bodyHash}`).digest("hex");
  return {
    authorization: `Bearer ${apiKey}`,
    "content-type": "application/json",
    "x-adto-timestamp": ts,
    "x-adto-signature": `v1=${sig}`,
  };
}
```

## OpenAPI

`GET /openapi.json` serves an OpenAPI 3.1 description of every route customers can call, generated from the same table the server's tests check against the routes it answers. The site operator's own routes are left out. Routes marked `x-internal` serve the dashboard and may change without notice. It is served only on the API and dashboard hosts, not on the site or an account's link domain. Point a client generator or an agent at it: `https://api.adto.app/openapi.json` on the hosted service.

## MCP

`POST /mcp` is a Model Context Protocol server for AI agents, authenticated with the same Bearer keys and without request signing. It is described in [Automation and agents](/guides/automation-and-agents/#mcp-server), not in the OpenAPI document.

## SDK identity

SDKs also send `x-adto-sdk: <name>/<version>`: `flutter_adto/1.0.0`, `react-native-adto/1.0.0`, `adto-ios/1.0.0-beta.1`, `adto-android/1.0.0-beta.1`. The server stores it as `sdk_name` and `sdk_version` on the install, on each event and on in-app clicks, and the Overview lists the versions in use. Without the header it reads the `AdtoSDK/<version>` token of the User-Agent. Scripts and servers need not send either.

## Rate limits

The account key and the SDK keys have separate allowances, so traffic from your apps never uses up your server's. Every authenticated `/api/v1` response reports the limit of the key that called in `x-ratelimit-limit` (3000). The device and IP counters below can refuse a request first.

AdTo counts the account, device, IP, beacon and tap limits in fixed one-minute windows aligned to the clock, kept by each server process; the response carries only `x-ratelimit-limit`. Several counters apply to one request.

| Limit | Window | Counter key | Applies to |
|---|---|---|---|
| 3,000 requests | 60 s | the account id | requests with the account key, and MCP clients signed in to the account |
| 3,000 requests | 60 s | `sdk:<account id>` | requests with an SDK key, all of the account's SDK keys together |
| 60 requests | 60 s | `dev:<account id>:<device_id>` (first 128 characters) | requests that name a device: `device_id` in the JSON body, or `?device_id=` on `GET` and `HEAD` |
| 600 requests | 60 s | `ip:<account id>:<hashed IP>` | requests with an SDK key, whether or not they name a device. The account key has no limit per IP |
| 120 requests | 60 s | `webcollect:<hashed IP>` | `POST /_/collect`, the interstitial beacon |
| 120 taps | 60 s | `tap:<hashed IP>` | [taps written down](/links/how-a-tap-is-routed/#when-the-click-is-recorded); a tap over it is still routed, never answered with 429 |
| 5 requests | 1 hour | `contact:<hashed IP>` | `POST /api/contact` (its 429 carries no `Retry-After`) |

The hashed IP is `sha256(IP_SALT + ":" + ip)` with IPv6 addresses cut to their /64 prefix, so a whole IPv6 network shares one counter.

Over a limit, `/api/v1` answers `429` with code `rate_limited` and a `Retry-After` header holding the number of seconds until the current minute ends (1 to 60). Wait at least that long before retrying. The IP counter is per account and IP, so one account's traffic never consumes another account's allowance.

:::note[Fail-open and fail-closed]
If the rate-limit counter cannot be written (a database or binding failure), the account, device and IP limiters **let the request through** and log the failure: the limiter never takes the API down with it. The beacon limiter does the opposite and answers 429 when its D1 counter write fails.
:::

`GET /api/v1/resolve/:username/:slug` is not rate limited.

## Request size

A request body may be up to 1 MB. These routes differ:

| Route | Largest body |
|---|---|
| `POST /api/v1/events`, `POST /api/v1/links/bulk`, `POST /api/admin/links/bulk`, `POST /api/admin/spend-imports` and its preview, `POST /mcp` | 4 MB |
| `POST /api/v1/web-events` | 128 KB |
| `POST /api/v1/web-identify` | 16 KB |
| `POST /api/v1/app-transaction` | 16 KB |
| `PUT /api/admin/settings/qr-style` and its preview | 365,000 bytes |

A larger body answers `413` with code `payload_too_large` and, on most routes, the limit in the message:

```json
{ "error": { "code": "payload_too_large", "message": "The request body is too large: at most 1 MB (1048576 bytes)" } }
```

The size is checked before the key and the signature, except that a body past 1 MB is read only for a caller with a working key or session; any other gets the usual `401`. A JSON body of more than 100,000 objects and lists also answers `413`, whatever its size. Send less per call: the same call again gets the same answer. The SDKs' own batches always fit.

When too many large bodies arrive at the same time, the API answers `503` with code `server_busy` and a `Retry-After` header. Nothing was done: send the same call again after that many seconds. A body of up to 16 KB is never refused for this, and the SDKs keep their events and send them again by themselves.

A request has 60 seconds to arrive whole. A later one is cut off with `408`.

## CORS

| Prefix | `access-control-allow-origin` | Other headers |
|---|---|---|
| `/api/v1/*` (including `resolve`) | `*` | `access-control-allow-headers: authorization, content-type, x-adto-timestamp, x-adto-signature, x-adto-sdk, x-request-id`; `access-control-allow-methods: GET, POST, PUT, DELETE, OPTIONS`; `access-control-expose-headers: x-request-id` |
| `/api/admin/*` | `WEB_URL` (`https://dashboard.adto.app`) | `access-control-allow-credentials: true`; `vary: Origin`; `access-control-allow-headers: authorization, content-type, x-request-id`; same methods; `access-control-expose-headers: x-request-id` |

`OPTIONS` on any `/api/*` path answers `204`. The v1 API never uses cookies, so browser clients only need the headers above.

## Errors

Every error, on every route, is one JSON shape:

```json
{
  "error": {
    "code": "conflict",
    "message": "Slug already exists",
    "request_id": "8d2f4c1b9a7e6f30-AMS",
    "slug": "spring-sale"
  }
}
```

- `code` is a stable, machine-readable reason. Branch on it, not on `message`.
- `message` is for people and may be reworded. It names the field that failed validation.
- `request_id` identifies the request. The same value is in the `x-request-id` response header, which every response carries, errors or not. Quote it when you report a problem: it finds the request in the server's logs. Send your own `x-request-id` (8 to 128 characters from `A-Z a-z 0-9 . _ : -`) and the server uses it instead of generating one.
- Some errors carry extra keys next to `message`, such as `slug` on a 409.

| Status | `code` | Meaning |
|---|---|---|
| 400 | `invalid_request` | Validation failed, or the body is not valid JSON (`Invalid JSON body`). The message names the field. |
| 400 | `sdk_too_old` | The calling SDK build is older than the deployment's `MIN_SDK_VERSION`; the error carries `min_version`. |
| 401 | `missing_api_key`, `invalid_api_key`, `signature_required`, `stale_timestamp`, `invalid_signature` | Authentication or signature failed; see above. |
| 401 | `not_authenticated`, `invalid_session` | Admin API only: no session cookie, or a bad or expired one. |
| 402 | `plan_limit` | Hosted AdTo only: the account has been over its plan's limit for 14 days, so installs, uninstall reports, in-app clicks, events, opens and the attribution pull are refused until a plan that fits is chosen; see [Settings](/dashboard/settings/#plan). |
| 403 | `email_unconfirmed` | Admin API only. [Confirm your email](/dashboard/account-and-sign-in/#confirm-your-email) and try again. |
| 403 | `forbidden` | Admin API only: the route needs the owner role, or bootstrap is not permitted. |
| 404 | `not_found` | The resource is not in your account (`Link not found`, `Temporary link not found`, `Install not found`, `No install found for this device`), or no route matches. |
| 409 | `conflict` | The slug is taken (`Slug already exists`, with the `slug`), or the instance is already bootstrapped. |
| 413 | `payload_too_large` | The body is over the [route's limit](#request-size), or an events batch has more than 100 items. |
| 429 | `rate_limited` | Rate limited; see above. |
| 500 | `internal_error` | A server fault. The response never carries a stack trace; the `request_id` finds it in the logs. |
| 503 | `server_busy` | Too many [large bodies](#request-size) at once. Send the same call again after `Retry-After` seconds. |

The route pages quote errors as `{"error": {"code", "message"}}` and leave out `request_id`, which every error carries. Messages are quoted exactly as the server sends them.

## Conventions

- Request and response bodies are JSON. Send `Content-Type: application/json`. Responses are `application/json; charset=utf-8`.
- Creates (`POST /api/v1/links`, `POST /api/v1/temp-links`) answer `201`. Everything else that succeeds answers `200`, including `DELETE`, which returns `{"success": true}` rather than `204`.
- Timestamps are ISO 8601 in UTC with milliseconds, `2026-10-12T09:00:00.000Z`. Epoch fields in install payloads are milliseconds.
- Ids are UUIDs, except click ids, which are 16 hexadecimal characters.
- Nullable fields are always present in responses and come back as `null`, never omitted. Fields that exist only in some situations (for example the attribution fields of a matched install) are omitted when they do not apply; the route pages say which.
- `GET /api/v1/links` and the [raw export routes](/api/export/) return one page at a time, `{data, next_cursor}`: pass `next_cursor` back as `cursor` until it is `null`. The export routes also filter by time with `since` and `until`, and the links list takes `include_deleted`.
- Routes do not use trailing slashes.

## Health check

`GET /healthz` needs no authentication, is not rate limited, and answers on every host:

```json
{ "ok": true, "service": "adto", "version": "v1", "host": "api.adto.app" }
```

`host` echoes the request's Host header. Use it for uptime checks instead of a link URL. A tap check on a real link should send `x-adto-no-track: 1` so it is not counted.

`GET /readyz` is the readiness check. It runs `SELECT 1` against the database and compares the migrations it has applied with the ones bundled into this build:

```json
{ "ok": true, "database": true, "migrations": { "expected": 2, "applied": 2, "missing": [] }, "web_sealing": { "status": "on", "keys": ["k1"] } }
```

It answers `503` with `ok: false` when the database does not answer or a migration is missing, and lists the missing file names. `web_sealing` says whether [`adto.js`](/sdk/web/#encrypted-requests) can encrypt what it sends: `on`, `off` (no key is set, so requests are plain) or `broken` (`problems` names the wrong entries). It never changes the status. It sends `cache-control: no-store`. Use it in deploy smoke tests: `/healthz` passes even when the database is down.
