---
title: Automation and agents
description: Connect an AI agent to AdTo's MCP server, script the API with your account key (signed requests, bulk links, exports, temporary links in CI, QR codes), and point agents at SKILL.md and llms.txt.
sidebar:
  order: 3
---

Everything the Flutter SDK does with links, a script or an AI agent can do too. This page covers the MCP server that agents connect to, working shell examples against the hosted API at `https://api.adto.app`, and the files that AI agents read.

## What you need

- For scripts, use your [account key](/dashboard/settings/#account-key) (`adto_` and 32 hex characters). You get it when you [confirm your email](/dashboard/account-and-sign-in/#confirm-your-email) or sign up with Google. It has every scope. Regenerating it in Settings stops the old key immediately. Your app uses an SDK key (`adto_pub_…`).
- Every `/api/v1` call except `GET /api/v1/resolve/{username}/{slug}` needs `Authorization: Bearer <key>` and a request signature.
- `curl` 7.76 or newer (for `--fail-with-body`), `openssl` and `jq`.

Keep the key in an environment variable such as `ADTO_API_KEY`. Send it only to `https://api.adto.app`.


## MCP server

AdTo runs a [Model Context Protocol](https://modelcontextprotocol.io) server at `https://api.adto.app/mcp`. Agents such as Claude Code, Claude Desktop, Cursor and VS Code connect to it and call AdTo tools directly, with no request signing.

- **Transport:** Streamable HTTP. Every answer is plain JSON. There is no session and no event stream, so `GET /mcp` answers 405.
- **Sign-in:** add the server with no key and your browser opens to sign in to AdTo and approve it (OAuth with PKCE). Or send `Authorization: Bearer <account key>`. An SDK key also works, but only within its scopes and without the account tools marked below.
- **Limits:** each MCP message counts once against the 3000 requests a minute of the key you use; a browser sign-in shares the account key's. Each link or attribution tool then makes one API call, which counts again, exactly as the same call from a script would.

Connect Claude Code:

```bash
claude mcp add --transport http adto https://api.adto.app/mcp
```

The first time Claude Code uses the server, it opens AdTo in your browser. If it does not, run `/mcp`, pick `adto` and choose **Authenticate**. Sign in, pick the account, and choose **Allow**. If AdTo asks you to confirm your email, open the link in the email and select **Confirm this email**, then connect again from your agent. No email? Send one from the dashboard banner.

Other clients take the same URL and sign in the same way the first time they use it:

- **Codex:** `codex mcp add adto --url https://api.adto.app/mcp`, then `codex mcp login adto`.
- **Cursor:** in `~/.cursor/mcp.json`, or `.cursor/mcp.json` in a project: `{"mcpServers": {"adto": {"url": "https://api.adto.app/mcp"}}}`.
- **VS Code:** in `.vscode/mcp.json`: `{"servers": {"adto": {"type": "http", "url": "https://api.adto.app/mcp"}}}`.
- **Claude (desktop and web):** **Settings → Connectors → Add custom connector**, with the URL.
- **Any other MCP client:** add `https://api.adto.app/mcp` as a remote Streamable HTTP server with no headers.

**Settings → Connected apps** also has a prompt to copy into any agent; the agent adds the server itself.

The connection works with your role in that account. A viewer can only read. Members can change links and apps. Only owners can delete a link permanently. MCP has no tool to erase data or change the test device list. A sign-in token used with the [signed API](/guides/privacy-and-data/#a-request-from-one-person) follows the dashboard rules. On Live, members can erase listed test devices. In Test, they can erase any device or customer.

The connection keeps working until one of these happens:

- someone disconnects it in **Settings → Connected apps** (the owner can disconnect anyone's, everyone else only their own)
- you leave the account
- you sign out everywhere

### Live or test environment

When the account has a [test environment](/dashboard/settings/#test-environment), the Allow page lists it beside the live account: `acme, live` and `acme, test environment`. Live is selected first. A test connection works only in the test environment and cannot change live links or numbers. It has your role in the live account and ends the same way as a live connection. `initialize` and `list_apps` tell the assistant which one it has. One connection works in one environment, so to use both, add the server twice under two names:

```bash
claude mcp add --transport http adto-test https://api.adto.app/mcp
```

When its Allow page opens, pick `acme, test environment`. An existing connection stays where it is; to move it to the other environment, connect again.

On a server or in CI, where no browser can open, send the account key instead:

```bash
claude mcp add --transport http adto https://api.adto.app/mcp \
  --header "Authorization: Bearer $ADTO_ACCOUNT_KEY"
```

Other clients take the same two values, the URL and the `Authorization` header, in their MCP settings. The test environment's account key, shown once when the environment is created, works the same way, in the test environment only.

| Tool | What it does |
|---|---|
| `list_links` | One page of links, newest first, with click counts. Takes `limit` (1 to 200) and the `cursor` from the previous page. |
| `list_link_groups` | List the account's link groups with ids and link counts; put ids in a link's `group_ids`, or pass one to `list_links` as `group`. Requires a sign-in or the account key; an SDK key is refused. |
| `create_link_group` | Create a link group. Requires member or owner sign-in or the account key; an SDK key is refused. |
| `rename_link_group` | Give a link group another name. Requires member or owner sign-in or the account key; an SDK key is refused. |
| `delete_link_group` | Delete a link group. Its links stay. Requires member or owner sign-in or the account key; an SDK key is refused. |
| `get_link` | One link by slug. |
| `create_link` | One link. Takes the fields of [`POST /api/v1/links`](/api/links/); without a slug it gets a generated one. |
| `create_links` | Up to 100 links in one call; those without a slug get generated ones. Each succeeds or fails on its own; the result lists `created` and `errors`, with the index, slug and error code of each failure. |
| `update_link` | Changes the given fields of a link. A missing field keeps its value; `null` or `""` clears it. |
| `upsert_link` | Updates the link with this `external_id` (else this `slug`), or creates it; one of the two is required, and a link created by `external_id` alone gets a generated slug. For syncing links from your own system. |
| `delete_link` | Deletes a link: it answers 404 and its history stays. With `permanent: true` its clicks, attributed installs, events and opens go too; that needs an owner sign-in or the account key. |
| `restore_link` | Brings back a link deleted without `permanent`. |
| `clone_link` | Makes a new link from one by slug: its target, app, preview, routing, rules, tracking and switches, under `new_slug` or a generated one. See [Clone](/api/links/#clone). |
| `get_link_qr` | The QR code of a permanent link, as a PNG picture in your QR style. SVG text only in the plain style. |
| `create_temp_link` | A link that expires after `ttlSeconds`, 60 to 2,592,000, default 900. Without a slug it gets a generated one. |
| `list_temp_links` | Your temporary links, newest first, expired ones included. Needs a sign-in or the account key. |
| `get_temp_link` | One temporary link by slug. |
| `update_temp_link` | Change the destination or preview of a temporary link, pause it or archive it. Its expiry cannot change. |
| `delete_temp_link` | Delete a temporary link. `restore_temp_link` brings it back, unless you delete it permanently, which needs an owner or the account key. |
| `restore_temp_link` | Bring back a deleted temporary link. It keeps its expiry. |
| `resolve_link` | What a link points to, as the public resolve route answers it. |
| `get_attribution` | The verdict of one install, by `device_id` or `install_id`. |
| `overview` | The Overview page numbers for the last N days: clicks, visitors, new installs (first installs and reinstalls after a long absence), the other reinstalls, conversion, revenue, leads, opens, referrals and free trials, each with the previous value and relative change up to the same UTC time, plus campaigns, sources, countries, devices and fraud flags. Trials come with their conversion rate and the number still running. Needs a sign-in or the account key. |
| `attribution_quality` | Match sources and confidence per platform, referrer health, click-to-install latency, SDK versions, and how each fingerprint signal compared on installs a deterministic signal decided (`signal_check`). Needs a sign-in or the account key. |
| `retention` | Day 1, 7 and 30 retention and weekly cohorts, optionally of one link, campaign or platform. `campaign` is a campaign as the reports count it; `utm_campaign` and `link_campaign` read only that field of the tap. Needs a sign-in or the account key. |
| `analytics` | Clicks, new installs, reinstalls, opens, leads and revenue over a window, by day (by hour for `24h`), by one or two dimensions, or as totals, with filters that keep or drop values. Name `trials` in `event` for free trials and their conversion rate. The [analytics query](/api/admin-api/#analytics) as a tool; for a campaign use `ad_campaign`, such as `meta:Summer`. Leads count each person once, for the app's lead event; answers name it in `lead_definition`. It counts people and names none: for who they are, use the next two. Needs a sign-in or the account key. |
| `list_customers` | The customers who came from a campaign, a link or an ad platform, one row each, with their install, leads, purchases and revenue. `contact` is `full`, `masked` or `none`. Takes the filters of [`GET /api/v1/customers`](/api/customers/). Requires member or owner sign-in or the account key. |
| `list_installs` | The installs of a campaign, a link or a platform where nobody signed in, or the others too with `has_customer`. Takes the filters of [`GET /api/v1/installs`](/api/customers/). Requires member or owner sign-in or the account key. |
| `list_saved_reports` | The saved reports of the dashboard: id, name, what each compares, metrics, filters and period. A sign-in sees what you see in the dashboard; the account key sees only the reports shared with the team. Needs a sign-in or the account key. |
| `run_saved_report` | The numbers of one saved report, as the dashboard shows them: totals, table, chart or breakdown. You can ask for another period for one run; the saved report does not change. Needs a sign-in or the account key; the account key runs only reports shared with the team. |
| `list_apps` | The username and `environment` (`live` or `test`) of the account connected, and its apps with their store and platform identifiers and the [Play campaign switch](/links/play-console-campaigns/) as a boolean, without secrets. Needs a sign-in or the account key. |
| `create_app`, `update_app` | Register an app, or change some of its fields (bundle ids, store links, signing fingerprints, social preview), through [`/api/v1/apps`](/api/apps/); its well-known files are served at once. Requires member or owner sign-in or the account key. |
| `doctor` | [Check setup after each step](#set-up-in-one-sitting), including the latest test install and its credit. Read-only. Requires member or owner sign-in or the account key. |
| `setup_status` | The [setup checklist](/dashboard/apps/) of one app, including the Apple and Google rules for the well-known files. Needs a sign-in or the account key. |
| `link_health` | One link's [health score](/links/how-a-tap-is-routed/#link-health), 0 to 100: the app's identifiers and association files on the link's host, where a phone without the app goes, and the shared preview, each failing check with what to fix. Check `status` too. Play referrer warnings have zero weight. Counts no tap. Needs a sign-in or the account key. |
| `get_flutter_snippet` | The `pubspec.yaml` line and the `initialize()` call, filled with one of your SDK keys and your base URL. Requires member or owner sign-in or the account key. |
| `get_react_native_snippet` | For a React Native or Expo app: the install command, the Expo plugin or the bare setup, and the start code with your SDK key. Requires member or owner sign-in or the account key. |
| `get_native_snippet` | The same for a Swift or Kotlin app: the install lines and the `initialize` call of the [iOS](/ios/) or [Android](/android/) SDK (`platform`: `ios` or `android`). Requires member or owner sign-in or the account key. |

The `attribution_quality` numbers can be up to a minute old. The `retention` tool always reads the current numbers. The dashboard can keep its retention numbers, and the customers in its Audience tab, for up to ten minutes, so the two can differ for a few minutes.

To compare clicks with the previous week, call `analytics` with `{"event":"clicks","interval":"7d","compare":"previous"}`. Each row includes `previous.clicks`. The [analytics query](/api/admin-api/#the-analytics-query) returns the earlier dates and retention flag in `window.previous`.

To see who came from a campaign, ask for it by name:

```text
Which users came from our "Summer sale" campaign last month, and which of them bought something?
```

The assistant calls `list_customers`, then `list_installs` for the installs where nobody signed in. When nothing comes back, the answer says where the campaign's name is stored, so the assistant can ask again. Results with contact details go to the assistant you use.

The link, attribution, customer and install tools call the matching `/api/v1` route with your key, so validation, scopes and rate limits are the same as for curl. A failed call comes back as a tool error whose text starts with the API's error code, for example `conflict: Slug already exists`, and carries the full API error body.

## Set up in one sitting

Open your mobile repository in a coding agent connected to AdTo. Sign in as a member or owner, or use the account key in the client's secret store. The app itself takes only its SDK key. For an isolated run, use the [Test environment](/dashboard/settings/#test-environment) account key for MCP and its SDK key and link host for the build. Switching the dashboard leaves an existing MCP connection on its original account.

Give the agent this prompt.

> Read https://adto.app/SKILL.md and follow “Set up in one sitting”. Detect my framework, check the native configuration and run doctor after each step. Tell me which app and environment you're using. Offer to create a test link if needed. Wait for me to test on a physical phone before reporting success.

1. Run `doctor` with `{}`. If the account is empty, register the app with `create_app`. If it has several apps, use `list_apps` and pass the chosen `app_id`. App IDs differ between Live and Test.
2. Follow the [Flutter](/sdk/installation/), [React Native](/react-native/), [Expo](/react-native/expo/), [iOS](/ios/) or [Android](/android/) instructions. Match the saved identifiers, signing certificates and store URLs to the build. Have the agent inspect the entitlements, `Info.plist` and `AndroidManifest.xml` locally. The server can check its own association files but cannot read those project files.
3. Reuse `test_link` when present. If `doctor` returns a `create_link` object, pass that object unchanged to the separate `create_link` tool to make one permanent setup link. The dashboard's **Create test link** makes the same link. Run `doctor` again to get the URL.
4. Follow the [physical phone test](/sdk/testing/#end-to-end-install-attribution). Tap the link before installing, launch the store build, then background it and tap again to test the open. Recheck after each action.

For example, to check a registered phone, pass these arguments to `doctor` with your own values.

```json
{ "app_id": "your-app-id", "device_id": "registered-sdk-device-id", "minutes": 30 }
```

The time window is 1–1440 minutes and defaults to 30. On Live, register the phone in [Test devices](/dashboard/settings/#test-devices) and supply the exact SDK device ID. Without it, Live returns `scope: "none"`, and the tap, install, open and credit steps pass from customers' devices over the last 7 days ([what counts](/dashboard/apps/#on-a-live-app-with-no-test-device)). That shows your links work, not that a new build does. In Test, omitting it checks **all testers**. Their most recent tap, install and open may come from different phones.

Read `steps` in order. Each has a `status` (`pass`, `fail`, `not_yet`, or `skipped` for the platform an iOS-only or Android-only app does not ship), a `reason`, a `next` action and a `docs` link. The [Check setup panel](/dashboard/apps/#check-setup) explains what counts. An install reaching the server and an install getting credit are separate results. Use `setup_status` for lifetime milestones.


## Signing requests

The signature scheme is the one the SDK uses:

- `x-adto-timestamp`: whole Unix seconds, within 1800 seconds of the server clock.
- `x-adto-signature`: `v1=<hex>` where `hex = HMAC-SHA256(key = your key, message = "<timestamp>.<sha256hex(raw body)>")`.
- `GET` and `HEAD` sign the empty string. For other methods the body you send must be byte-for-byte the string you hashed.

This helper does it in bash. It was checked against the server's verification code.

```bash title="adto.sh"
# Usage: source adto.sh; adto_call METHOD PATH [JSON_BODY]
# Prints the response body. Exits non-zero on HTTP 4xx/5xx (the body is still printed).
: "${ADTO_API_KEY:?set ADTO_API_KEY to your adto_ key}"
ADTO_API="${ADTO_API:-https://api.adto.app}"

adto_call() {
  local method=$1 path=$2 body=${3:-}
  local ts body_hash sig
  ts=$(date +%s)
  body_hash=$(printf '%s' "$body" | openssl dgst -sha256 | sed 's/^.* //')
  sig=$(printf '%s' "$ts.$body_hash" | openssl dgst -sha256 -hmac "$ADTO_API_KEY" | sed 's/^.* //')
  curl -sS --fail-with-body -X "$method" "$ADTO_API$path" \
    -H "Authorization: Bearer $ADTO_API_KEY" \
    -H "x-adto-timestamp: $ts" \
    -H "x-adto-signature: v1=$sig" \
    -H 'Content-Type: application/json' \
    ${body:+--data-binary "$body"}
}
```

A failed key or signature check returns 401 with one of these `error.code` values:

| `code` | Cause |
|---|---|
| `missing_api_key` | No Bearer key |
| `invalid_api_key` | Unknown Bearer key |
| `signature_required` | One of the two headers is missing |
| `stale_timestamp` | The timestamp is not an integer or is more than 1800 seconds off |
| `invalid_signature` | The HMAC does not match the body that arrived |

Every error body is `{"error": {"code", "message", "request_id"}}`; branch on `code`, and quote `request_id` (also in the `x-request-id` header) when asking for help.

The full scheme and the rate limits are on [API overview](/api/overview/).

## Create, read, update, delete

```bash
source ./adto.sh

# Create a permanent link. 201 with every field of the link.
adto_call POST /api/v1/links \
  '{"slug":"spring-sale","target":"https://shop.example.com/sale","metadata":{"screen":"sale"}}'

# Read one link, or the whole list (newest first).
adto_call GET /api/v1/links/spring-sale | jq .url
adto_call GET /api/v1/links | jq length

# Update. An absent key keeps its value; "" or null clears it.
adto_call PUT /api/v1/links/spring-sale \
  '{"ios_deep_link_path":"sale/2","android_deep_link_path":"sale/2","campaign":"spring"}'

# Pause it (taps get a 410, nothing recorded), resume it, or expire it at a time.
adto_call PUT /api/v1/links/spring-sale '{"disabled":true,"disabled_reason":"sale over"}'
adto_call PUT /api/v1/links/spring-sale '{"expires_at":"2026-12-31T23:59:00Z","expired_url":"https://shop.example.com/over"}'

# Delete. 200 {"success":true}; the link answers 404 but its history stays (restorable).
adto_call DELETE /api/v1/links/spring-sale
# Delete for good: the link's clicks, attributed installs, events and opens go with it.
adto_call DELETE "/api/v1/links/spring-sale?permanent=true"
```

What to expect:

- A taken slug returns 409 `{"error":{"code":"conflict","message":"Slug already exists","slug":"spring-sale"}}`. Slugs are shared between permanent and temporary links.
- `DELETE` on an unknown slug returns 404 `{"error":{"code":"not_found","message":"Link not found"}}`.
- `metadata` comes back to the app as `custom_params` on attributed installs.
- Leave `target` out for app-only links; they inherit the app's `fallback_url`.

Field rules are on [Links API](/api/links/).

## Bulk links from a CSV

```bash title="bulk-links.sh"
#!/usr/bin/env bash
# links.csv: slug,target,screen (no header)
set -uo pipefail
source "$(dirname "$0")/adto.sh"

while IFS=, read -r slug target screen; do
  body=$(jq -nc --arg s "$slug" --arg t "$target" --arg sc "$screen" \
    '{slug:$s, target:$t, metadata:{screen:$sc, campaign:"spring"}}')
  for attempt in 1 2 3; do
    if out=$(adto_call POST /api/v1/links "$body" 2>/dev/null); then
      echo "created  $slug -> $(jq -r .url <<<"$out")"; break
    fi
    case "$(jq -r .error.code <<<"$out" 2>/dev/null)" in
      conflict)     echo "exists   $slug (PUT /api/v1/links/$slug to change it)"; break;;
      rate_limited) echo "rate limited, waiting for the next window"; sleep 60;;
      *)            echo "error    $slug: $out" >&2; exit 1;;
    esac
  done
done < links.csv
```

The limiter uses fixed one-minute windows, so a 60-second sleep always lands in the next window. `Retry-After` on the 429 response carries the exact number of seconds.

## Export links and click counts

`click_count` is the lifetime total for the link, the same number the Links page shows.

```bash
echo 'slug,clicks,url,target,created' > links.csv
cursor=""
while :; do
  page=$(adto_call GET "/api/v1/links?limit=200${cursor:+&cursor=$cursor}")
  jq -r '.data[] | [.slug, .click_count, .url, .target, .created_at] | @csv' <<<"$page" >> links.csv
  cursor=$(jq -r '.next_cursor // empty' <<<"$page")
  [ -n "$cursor" ] || break
done
```

A temporary link changed, deleted or restored by a person or the account key through the API or MCP is recorded in the audit log. The same changes made with an SDK key are not. Creating one through the `/api/v1` route used by MCP is not recorded; dashboard creation is recorded.

There is no list endpoint for temporary links on `/api/v1`; read them one at a time with `GET /api/v1/temp-links/{slug}`, or list them with the MCP server's `list_temp_links` tool. Installs, opens, leads and revenue per link come from the MCP server's [`analytics` tool](#mcp-server) with `group_by: link`, or row by row from the [raw export](/api/export/); both need the account key. The dashboard's own API uses a cookie session and is not meant for scripts; see [Admin API](/api/admin-api/).

## A temporary link for every CI build

Temporary links expire on their own and are deleted a day after expiry, so a pipeline needs no cleanup; with a fixed slug, give each run a new one, since a deleted link keeps its slug. `ttlSeconds` is clamped to 60 seconds to 30 days; 0 becomes 900.

```yaml title=".github/workflows/build.yml (excerpt)"
- name: Publish a link to this build
  env:
    ADTO_API_KEY: ${{ secrets.ADTO_API_KEY }}
  run: |
    source ./scripts/adto.sh
    url=$(adto_call POST /api/v1/temp-links \
      "$(jq -nc --arg t "$ARTIFACT_URL" '{target:$t, ttlSeconds:86400}')" | jq -r .url)
    echo "Build ${GITHUB_SHA::7}: $url" >> "$GITHUB_STEP_SUMMARY"
```

Temporary links use the default app's routing and fallback, have no click counter and no deep-link paths. After expiry the link serves a 410 page and `resolve` answers 410 `link_expired`, until the daily delete. See [Temporary links](/links/temporary-links/).

## QR codes

AdTo draws a QR code on the branded page that desktop visitors see when neither the link nor its app has a fallback URL. The code encodes the canonical link URL without any query string. Opening that page from a script records a click unless the user agent matches the bot list, so do not use it to generate images.

For files, encode the link's `url` with any QR library; the server does nothing more than that:

```bash
url=$(adto_call GET /api/v1/links/spring-sale | jq -r .url)
qrencode -o spring-sale.png "$url"
```

Append `utm_*` or `adto_*` parameters to the encoded URL if you want them on the scan. See [Social previews and QR](/links/social-previews-and-qr/).

## Public resolve

Anyone can read what a link points at. No key, no signature, no rate limit:

```bash
curl -sS https://api.adto.app/api/v1/resolve/acme/spring-sale | jq
```

Every key is always present. Temporary links return `click_count`, `metadata` and the deep-link paths as `null`; permanent links return `expires_at` and `ttl_seconds` as `null`.

## Rate limits for scripts

| Limit | Scope | Notes |
|---|---|---|
| 3000 per minute | The account key | Shared by your scripts, servers and MCP clients, not by your apps |
| 3000 per minute | The account's SDK keys together | Your apps' own allowance |
| 600 per minute | The account plus the IP | Calls with an SDK key only |
| 60 per minute | A `device_id` | Calls that name a device |

A 429 returns `{"error":{"code":"rate_limited","message":"Rate limit exceeded"}}` with `Retry-After` set to the seconds left in the current minute window, at least 1. If the limiter's database is unavailable the request goes through. See [API overview](/api/overview/).

## Resources for AI agents

| File | What it is |
|---|---|
| `https://adto.app/SKILL.md` | The agent guide: concepts, API, SDKs and webhooks in one file, with a `version` in its frontmatter. Also served at `https://api.adto.app/SKILL.md`. |
| `https://adto.app/llms.txt` | A short index of agent-readable references. Also at `https://dashboard.adto.app/llms.txt`. |
| `https://adto.app/.well-known/ard.json` | The agent catalog, for registries and agents that discover resources by domain ([Agentic Resource Discovery](https://agenticresourcediscovery.org/)). It lists the MCP server, with its URL, protocol versions and `Authorization` header inline as an MCP Server Card, and `SKILL.md`. The same document answers at `/.well-known/ai-catalog.json`, the name MCP server-card discovery reads, and on `https://api.adto.app`. |
| `https://docs.adto.app/llms.txt` | An index of every page on this site with its description, generated at build time |
| `https://docs.adto.app/llms-full.txt` | Every page of this site in one Markdown file |

Agents that keep a local copy can fetch them directly:

```bash
mkdir -p ~/.adto/skills
curl -sS https://adto.app/SKILL.md > ~/.adto/skills/SKILL.md
curl -sS https://docs.adto.app/llms-full.txt > ~/.adto/skills/docs.md
```

### The "Set up with your agent" button

The Overview page of the dashboard has a "Set up with your agent" button. It copies this prompt to the clipboard:

```text
Read https://adto.app/SKILL.md and help me get started with AdTo
```

The label changes to "Prompt copied — paste it into your agent" for two seconds. If the browser blocks clipboard access, a `window.prompt` dialog titled "Copy this prompt into your agent:" shows the text instead. The button's tooltip shows the prompt as well. Paste it into Claude Code, Cursor or any other coding agent.

### "Copy for AI" on the Apps page

The Universal Links file and App Links file tooltips on the Apps page have a "⧉ Copy for AI" button. Each copies a setup prompt already filled with your link domain, your username, the app's bundle ID and Team ID (iOS) or package and SHA-256 fingerprints (Android), the URL of the served well-known file, and the exact steps: the Associated Domains entry, the `autoVerify` intent filter without wildcards, and the reinstall that both platforms need. The iOS prompt also states that a 302 to a custom scheme can never open an iOS app. See [Apps](/dashboard/apps/).

One correction to make before you paste the iOS prompt: it suggests the wildcard entry `applinks:*.adto.app`. Use the explicit host `applinks:{username}.adto.app` instead. For a wildcard entry iOS fetches the AASA from the parent domain, and `https://adto.app/.well-known/apple-app-site-association` answers 400. See [Troubleshooting](/guides/troubleshooting/).

## Rules worth giving an agent

- Ask for the username first. It is the link subdomain and appears in every entitlement, manifest and URL.
- List before you guess: `GET /api/v1/links`. Slugs are case-sensitive and shared with temporary links.
- Treat 409 as "pick another slug or update the existing link". Do not retry the same slug.
- Create returns 201 and delete returns 200 with a body. Scripts that expect 204 misreport.
- Ask before deleting a link or regenerating the key. Both break things already in the wild: shared URLs and shipped app builds.
- Use the MCP server when the agent's client supports MCP, otherwise `/api/v1` with the key. The dashboard's `/api/admin` routes need a browser session.
