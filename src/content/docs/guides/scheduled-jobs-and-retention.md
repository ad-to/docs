---
title: Scheduled jobs and retention
description: AdTo's three scheduled jobs, what each one runs, how the daily rollups are built, and exactly which rows and columns the daily retention sweep deletes, nulls or keeps.
sidebar:
  order: 4
---

AdTo runs three scheduled jobs, on UTC time:

| Expression | Fires | Runs |
|---|---|---|
| `* * * * *` | Every minute | Webhook retries, the installs waiting to go to Meta, the website actions waiting to go to TikTok, the check of Facebook and TikTok logins that are due, the delete of unfinished ones, the tokens still to end at Meta and TikTok and the names of Meta campaigns, ad sets and ads, nothing else |
| `7 * * * *` | Every hour at :07 | Apple Search Ads retry, the daily rollups, webhook retries, the installs waiting to go to Meta, the actions waiting to go to TikTok, the check of Facebook and TikTok logins, the delete of unfinished ones, the tokens still to end at Meta and TikTok, unfinished large CSV exports, custom-domain checks, apps' store icons, unfinished Meta referrer backfills and, where there is a demo account, its data |
| `17 3 * * *` | Daily at 03:17 UTC | The hourly list without the demo data, then the expired temporary links' delete, the deleted-link anonymization, the webhook, Meta and TikTok delivery-log purges, the renewal of Meta tokens that expire, the purge of old export files, device names, the quiet-source emails, the monthly active users count, the exchange rates and, once the rollups are done, the retention sweep |

The code branches on the expression: `* * * * *` runs the webhook retries, the Meta and TikTok retries, the check of Facebook and TikTok logins and the delete of unfinished ones, and returns; `7 * * * *` returns after the rest of its row; any other expression also runs the daily tasks. The jobs run inside `waitUntil`, so a failure in one does not stop the others, except that the retention sweep waits for the rollup build. There is no job-level logging beyond console warnings.

## Apple Search Ads retry (both triggers)

`retryPendingAsaTokens` in `apps/worker/src/asa.ts`:

1. Expires all pending tokens older than 24 hours without calling Apple. The partial index `idx_installs_asa_pending` covers pending installs.
2. Takes up to 400 remaining tokens, least recently updated first. This gives newer installs a turn even if Apple keeps returning 404 for the same tokens. It leaves out a token that arrived in the last minute and has no attempt yet, because the install's own attempts may still be running.
3. Processes up to five installs at once. If the app has turned Apple Ads off, the job clears the token and pending status without calling Apple. Otherwise it allows five seconds for one `POST https://api-adservices.apple.com/api/v1/` with the token as a `text/plain` body and increments `asa_attempts`:
   - `200` with `attribution: true`: status `resolved`, Apple's record stored in `asa_attribution` (snake_case: `campaign_id`, `ad_group_id`, `keyword_id`, `ad_id`, `conversion_type`, `claim_type`, `click_date`, `impression_date`, `country_or_region`, `supply_placement`), and `app.install_updated` goes to the webhooks that take the install's app.
   - `200` with `attribution: false`: status `no_attribution`.
   - `400`: status `invalid`.
   - `404` (minted too recently): stays `pending`.
   - `5xx`, a network error or a malformed body: stays `pending`.
4. Whenever a status is settled, `asa_resolved_at` is set and `asa_token` is nulled: the token is a one-time credential and is never kept.

An install or claim can also make [up to three attempts](/api/clicks-and-installs/#apple-search-ads) in the background, five seconds apart.

## Daily rollups (both triggers)

`buildRollups` (`apps/worker/src/rollups.ts`) fills `link_daily`: per account, link, UTC day and platform (`ios`, `android`, `desktop`, `other`), the clicks, new installs (first installs and reinstalls after a long absence) and the credited ones, app opens, leads, net revenue in the account's currency, and the events credited to a link because it re-opened the app. Installs and events no link earned sit under the slug `''`. The rows are rebuilt from the raw rows, a whole day at a time and never on the request path, so a tap costs no extra write.

Each account has a `rollup_state` row: `through_day`, the last built day, and `frozen_through` (below). A run takes the accounts furthest behind and builds up to 40 steps of 31 days across them, so an account with years of data backfills itself over the next runs; nothing needs to be run by hand. Reads take every day after `through_day` from the raw rows, so the dashboard is exact while the rollups catch up.

A change to a raw row of a built day moves `through_day` back to the day before it, and the next run rebuilds from there: a late claim that credits an older install, a store notification that changes an amount or reverses a refund, an exchange rate that arrives late, a new re-engagement window on an app (every unfrozen day), a deleted app, a new account currency, and a permanent link delete, which also removes the link's rollup rows.

After `link_daily`, `buildBreakdowns` (`apps/worker/src/breakdowns.ts`) fills `breakdown_daily` with the Overview's breakdowns per account, UTC day and value: clicks by country, referrer, campaign and source; installs by the campaign and source of their tap, device model, carrier, connectivity and match source; flagged installs by fraud rule. Without it, every Overview load read every raw click and install of its window for these lists. Its progress is its own, `breakdowns_through` on the same `rollup_state` row, so a deployment whose `link_daily` was built before it existed builds it over the next runs, and the Overview reads the raw rows until then. The same changes move it back. A value keeps its first 256 characters, built or read raw: a campaign or a source comes from the tapped URL. Its rows go at the retention cutoff with the raw rows, below. Unique visitors are not in it: a visitor on two days is one visitor, so that count still reads the raw taps.

What reads the rollups: the Overview's clicks, installs, reinstalls, opens, leads and revenue, its clicks per day and per device, for windows over 7 days (which are whole UTC days, today included), and the lifetime installs, reinstalls, opens, leads and revenue of every link on the Links screen.

## Webhook retries (every trigger)

`retryDueDeliveries` (`apps/worker/src/webhooks.ts`) sends again the pending deliveries whose `next_attempt_at` has passed and whose webhook is on. It runs every minute, and on the hourly and daily triggers too, so a deployment that runs only those still retries, at the next :07.

How a run works:
- **Order and caps:** oldest first, up to 20 per webhook and 300 in all. A receiver with a backlog cannot hold the others back.
- **Claiming:** each delivery is claimed before it is sent, by moving its `next_attempt_at` 2 minutes out. Two runs that overlap never send it twice.
- **Sending:** ten at a time, with a 10-second timeout each. New sends start only in the first 45 seconds of a run. A claimed delivery left unsent is due again 2 minutes later, and a larger backlog waits for the next run.
- **Schedule:** a failure schedules the next attempt 1 minute, 5 minutes, 30 minutes, 2 hours, 5 hours, 10 hours and 12 hours after the previous one, then daily, 13 attempts in all. Then the delivery is marked failed.

The Node server logs a run of the minute trigger only when it fails. See [Webhooks](/api/webhooks/#delivery-and-retries).

## Device names (daily)

`refreshDeviceModels` (`apps/worker/src/devicemodels.ts`) downloads Google Play's supported-devices list (`storage.googleapis.com/play_public/supported_devices.csv`, about 5 MB) and stores the marketing names of the device models your installs reported in the last 400 days, never the whole list, in `device_models`. It runs when the last refresh is a week old, or a day old while installs report models the table lacks. A download that fails, is not the list or has fewer than 10,000 rows changes nothing. The Overview's Top devices joins the names at read time.

## Webhook delivery log (daily)

```sql
DELETE FROM webhook_deliveries WHERE created_at < <now minus 30 days>
```

## Installs sent to Meta (every trigger, and a daily purge)

`retryDueMetaDeliveries` (`apps/worker/src/metacapi.ts`) takes up to 100 rows of `meta_capi_deliveries` that are `pending`, due and not held by another sender, for connections that are on and not paused, checks each against the hold-back rules again, and sends it to Meta once. A failure Meta may recover from is tried again 1, 5, 30 and 120 minutes, then 12 and 24 hours later, then daily, until the event is 167 hours old. A refused token or dataset pauses the app's connection. See [Send installs to Meta](/guides/send-installs-to-meta/).

Daily:

```sql
DELETE FROM meta_capi_deliveries WHERE created_at < <now minus 30 days, or RETENTION_DAYS when shorter>
UPDATE meta_capi_deliveries SET status = 'failed' WHERE status = 'pending' AND event_time < <now minus 167 hours>
```

## Facebook logins (every trigger, and a daily renewal)

Only on a server with a Meta app (`META_APP_ID` and `META_APP_SECRET`; `META_LOGIN_CONFIG_ID` is needed for new logins only), and only for connections made with [Connect to Meta](/guides/send-installs-to-meta/#connect-to-meta).

`checkDueMetaConnections` (`apps/worker/src/metaconnect.ts`) takes up to 20 such connections that still hold a token and were last checked 30 minutes ago or never: switched on or off, running or paused for their dataset. For each it makes up to three calls to Meta: `debug_token`, with the server's own app token, asks whether Meta still accepts the connection's token, and, for a connection that is not paused, the Dataset Quality API gives the ad sets that use the events and then Meta's match score for each event, both stored on the row for the card's **Results** tab. An answer of "not valid" pauses the connection, as a refused send does, and deletes the token from the row: it is dead, and only a new login resumes. The same happens when the Dataset Quality read itself is refused for the token (Meta's error 190). So a customer who removes AdTo in Meta Business Settings is noticed within about half an hour without an install having to fail. The 30 minutes are chosen with Meta's rule for Marketing API access in mind, which counts an app's calls.

When Meta cannot be reached (no response, a 5xx, or its error 1 or 2), nothing is paused and the connection is not counted as checked, so the next run asks again. The panel keeps what Meta last said, with its own time, and the failure is stored beside it (`in_meta_failed_at`, `in_meta_error`) until the next answer.

Also on every trigger, `purgeMetaPending` takes the logins nobody picked a dataset for once their 15 minutes are over (within a minute where the minute trigger runs, within the hour otherwise), 20 a run. The rows are deleted first, and in the same step each token goes to the queue below; then Meta is asked to end each one, unless a connection or another waiting login holds the same token, so no working token is left behind:

```sql
SELECT * FROM meta_oauth_pending WHERE expires_at < <now> ORDER BY expires_at LIMIT 20
-- per app, in one step (on Postgres it starts with that app's lock, see below):
INSERT INTO token_revoke_queue (network, token_hash, token_enc, …) SELECT 'meta', token_hash, token_enc, … FROM meta_oauth_pending WHERE app_id = ? AND id IN (<that app's rows>)
DELETE FROM meta_oauth_pending WHERE app_id = ? AND id IN (<that app's rows>) RETURNING token_hash
-- then GET /oauth/revoke for each token deleted that nobody else holds; an answer deletes its queue row
```

The check, the daily renewal below and the ending of tokens need only `META_APP_ID` and `META_APP_SECRET`: a server that unset `META_LOGIN_CONFIG_ID` to stop offering the login still looks after the apps that are connected, and logs nothing about it. On a server where apps are connected and `META_APP_ID` or `META_APP_SECRET` is no longer set, the check does nothing and logs an error that names the missing setting and what has stopped, once an hour (each running server keeps its own time): logins are not checked or renewed, and a token AdTo lets go of waits in the queue below. Without `META_APP_ID` alone installs are still sent. Without `META_APP_SECRET` they wait: each attempt Meta refuses is retried on the usual schedule until the secret is back or the event is 167 hours old.

### Tokens still to end at Meta (every trigger)

Whenever AdTo lets go of a token (Disconnect, a deleted app, a login given up, replaced or left unfinished, a new login on a connected app, Meta's data deletion callback, a renewal that found its connection changed), the row that held it is deleted or emptied first, and in that same database step the token is put in `token_revoke_queue`: the network (`meta`), the token's keyed hash and the token encrypted with the account-key vault. A row names no account and no app. Meta is asked straight after. Three answers delete the row: Meta ended the token (`success`); Meta no longer accepts it (code 190 or 102 at HTTP 400), so access has already ended; or Meta refuses to end it. A refusal is a permission error (code 10 or 200–299, at any HTTP status, even 500) or another error code of Meta's that is none of the unanswered cases below. It is not retried, and the server logs `TOKEN NOT ENDED`: the token may still work until AdTo is removed under Connected apps in Meta Business Settings, which ends AdTo's access for every app connected with that business. So the table is empty unless a question went unanswered: Meta was not reached, timed out, answered with a server error (or its error 1 or 2) or a rate limit, refused the server's own app ID, secret or `appsecret_proof`, said 190 or 102 with a status other than 400, sent back something that is not its own answer (an error without a Meta error code, such as an error page or a redirect, or a 200 that does not say `success`), or the server has lost `META_APP_ID` or `META_APP_SECRET` and cannot ask. The server logs why each time.

Every step that changes which rows hold an app's tokens (the dataset pick, a settings save, Disconnect, deleting the app, Cancel, this purge, a new login, a pause that ends a login, the renewal's swap) takes that app's turn first, so two of them never cross. On D1 a batch runs alone already. On Postgres a batch is a READ COMMITTED transaction, and its first statement is a transaction lock named for the app:

```sql
SELECT pg_advisory_xact_lock(hashtextextended('token-holders:meta:<app id>', 0))
```

The lock writes no row and is released by the commit. A second step for the same app waits there, and then reads what the first one committed; each step picks the rows it queues and deletes with its own statements, not from an earlier read. A step Postgres stops for a deadlock or a serialization failure runs once more; if that fails too, the request answers `409 connection_busy` with nothing changed, and a job leaves the rows for its next run.

`retryQueuedRevokes` (`apps/worker/src/tokenrevoke.ts`) asks again about up to 10 such rows a run: 1, 2, 4, 8, 16 and 32 minutes after the try before, then every hour. No try is set later than 24 hours after the token was let go of: a longer wait is cut short, so the last one is due at that mark. Before each try it checks whether a connection, or a login still inside its 15 minutes, holds a token of the same hash; then the token is in use again, the row is deleted and Meta is not asked. After 24 hours without an answer the row is deleted and the server logs `TOKEN NOT ENDED`, without the token: it may still work at Meta until AdTo is removed under Connected apps in Meta Business Settings (for every app connected with that business). With no rows the job is one empty read.

A token can be let go of again while its row still waits: Meta gave the same token to a later login, or two apps held one token. The row then stays one row and keeps `created_at`, so its 24 hours do not start over; `attempts` goes back to 0 and `next_at` is set anew, always to a time the row did not have. Each try deletes or updates the row only as it read it (`AND next_at = <as read>`). So a try that found the token still held, a moment before its holder let go, does not delete the row that holder has just queued again: the request that let go asks Meta at once.

```sql
SELECT * FROM token_revoke_queue WHERE next_at <= <now> ORDER BY next_at LIMIT 10
-- for each: GET /oauth/revoke unless the token is held again; then
DELETE FROM token_revoke_queue WHERE network = ? AND token_hash = ? AND next_at = <as read>            -- answered, held again, or 24 hours old
UPDATE token_revoke_queue SET attempts = attempts + 1, next_at = <later> … AND next_at = <as read>     -- still no answer
```

Daily, `renewExpiringMetaTokens` exchanges a token that expires within 30 days for a new 60-day one, and records `app.meta_conversions_token_renewed` in the audit log. A paused connection's token is renewed too while the row still holds one, so a long pause for the dataset does not let it run out. A token that never expires, Meta's default, is never touched. Renewal saves the new token only if the connection still holds the token that was renewed, so a dataset pause can keep the renewal. If the connection was removed, or its token changed or was cleared, AdTo asks Meta to end the unused replacement, through the same queue.

## Names of Meta campaigns, ad sets and ads (every trigger)

`lookUpMetaNames` (`apps/worker/src/metanames.ts`) gives up to five connected apps a run their turn, and stops when it takes too long: no new app after 20 seconds, and no new question to Meta after 15 seconds of one app's turn. An app's turn comes every 30 minutes, every 10 while more is waiting, and at the next run after a new login. A turn looks through up to 10,000 of the account's new taps and, once those are done, up to 10,000 earlier ones, for IDs in `utm_campaign`, `utm_term` and `utm_content`, and asks Meta for at most 22 of them. An ID Meta does not know is asked about again after 1, 3, 7 and then every 30 days, and a name is read again after a week while its taps come in. Meta is asked for the login's ad accounts once a day, and every hour while it gives no list. A login that lists none and read no name yet has one small try a day, until it can read one. When Meta limits all of AdTo's calls (code 4), no app has a turn for an hour. Nothing Meta answers here pauses the connection or holds up an event.

## Website actions sent to TikTok (every trigger, and a daily purge)

`retryDueTikTokDeliveries` (`apps/worker/src/tiktokevents.ts`) takes up to 100 rows of `tiktok_deliveries` that are `pending`, due and not held by another sender, for connections that are on and not paused, checks each against the hold-back rules again, and sends it to TikTok once. A failure TikTok may recover from is tried again 5, 30 and 120 minutes, then 12 hours later, then daily, while the action is under 47 hours old. A refused token, ad account or pixel pauses the app's connection. See [Send website actions to TikTok](/guides/send-website-actions-to-tiktok/).

Daily:

```sql
DELETE FROM tiktok_deliveries WHERE created_at < <now minus 30 days, or RETENTION_DAYS when shorter>
UPDATE tiktok_deliveries SET status = 'failed' WHERE status = 'pending' AND event_time < <now minus 47 hours>
```

## TikTok logins (every trigger)

Only on a server with a TikTok developer app (`TIKTOK_APP_ID` and `TIKTOK_APP_SECRET`; `TIKTOK_AUTH_URL` is for new logins only).

TikTok's token does not expire, so nothing is renewed, and TikTok has no callback that tells AdTo an advertiser removed the app. Instead `checkDueTikTokConnections` (`apps/worker/src/tiktokconnect.ts`) takes up to 20 connections that still hold a token and were last checked 30 minutes ago or never, switched on or off. For each it makes up to two calls to TikTok: the ad accounts the token acts for, and the connection's pixel by its code. A token TikTok no longer accepts pauses the connection and is taken from the row; an ad account that is no longer listed, or a pixel that is gone, pauses it with the token kept. So a customer who removes AdTo at TikTok is noticed within about half an hour without an action having to fail.

When TikTok cannot be reached, limits the rate, refuses the server's own developer app or refuses the server's own settings (a wrong `TIKTOK_APP_SECRET`), nothing is paused: that says nothing about the customer's login. A TikTok that gave no answer leaves the connection its turn at the next run.

Also on every trigger, `purgeTikTokPending` takes the logins nobody picked an ad account for once their 15 minutes are over (within a minute where the minute trigger runs, within the hour otherwise), 20 a run. The rows are deleted first, and in that same step their tokens go to the queue of tokens to end; then TikTok is asked to end each, unless a connection or another waiting login holds the same token:

```sql
SELECT * FROM tiktok_oauth_pending WHERE expires_at < <now> ORDER BY expires_at LIMIT 20
-- per app, in one step (on Postgres it starts with that app's lock, see below):
INSERT INTO token_revoke_queue (network, token_hash, token_enc, …) SELECT 'tiktok', token_hash, token_enc, … FROM tiktok_oauth_pending WHERE app_id = ? AND id IN (<that app's rows>)
DELETE FROM tiktok_oauth_pending WHERE app_id = ? AND id IN (<that app's rows>) RETURNING token_hash
-- then POST /oauth2/revoke_token/ for each token deleted that nobody else holds; an answer deletes its queue row
```

The check and the ending of tokens need only `TIKTOK_APP_ID` and `TIKTOK_APP_SECRET`: a server that unset `TIKTOK_AUTH_URL` or `TIKTOK_LOGIN_ACCOUNTS` to stop offering the login still looks after the apps that are connected, and logs nothing about it. On a server where apps are connected and `TIKTOK_APP_ID` or `TIKTOK_APP_SECRET` is no longer set, the check does nothing and logs an error that names the missing setting and what has stopped, once an hour (each running server keeps its own time): logins are not checked, and a token AdTo lets go of waits in the queue below. Website actions are not held up by it: sending needs only the token stored with the connection.

### Tokens still to end at TikTok (every trigger)

TikTok's tokens use the queue Meta's do ([Tokens still to end at Meta](#tokens-still-to-end-at-meta-every-trigger)), with `tiktok` as the network. Whenever AdTo lets go of a token (Disconnect, a deleted app, a login given up, replaced or left unfinished, a new login on a connected app, a token TikTok refused), the row that held it is deleted or emptied first, and in that same database step the token is put in `token_revoke_queue`. TikTok is asked straight after. Its answer, that it ended the token or that it will not (the token is dead already), deletes the row, so nothing waits unless a question went unanswered: TikTok was not reached, timed out, answered with a server error or a rate limit, refused the server's own app ID or secret, sent back something that is not its own answer (an error without a TikTok code, such as an error page or a redirect, or a 200 with no return code; the server logs each with its HTTP status), or the server has lost `TIKTOK_APP_ID` or `TIKTOK_APP_SECRET` and cannot ask. `retryQueuedRevokes` asks again on the same schedule, checks before each try whether a connection or a waiting login holds the token again, and after 24 hours deletes the row and logs `TOKEN NOT ENDED`: the token may then still work at TikTok until AdTo is removed on TikTok's authorizations page.

A token let go of again while its row still waits (TikTok gave the same token to a later login, or two apps held one token) is queued anew exactly as Meta's is: one row, the same `created_at`, `attempts` back to 0 and a `next_at` the row did not have, so a try that began earlier leaves the row alone and the request that let go asks TikTok at once.

Every step that changes which rows hold an app's TikTok tokens (the pick, a settings save, Disconnect, deleting the app, Cancel, the purge above, a new login, a pause that takes a refused token out of its connection) takes that app's turn first, as Meta's do, so two of them never cross. On Postgres its first statement is:

```sql
SELECT pg_advisory_xact_lock(hashtextextended('token-holders:tiktok:<app id>', 0))
```

Deleting an app is one step for both networks: it takes the Meta turn first and the TikTok turn before its first TikTok statement. A step Postgres stops for a deadlock or a serialization failure runs once more; if that fails too, the request answers `409 connection_busy` with nothing changed, and a job leaves the rows for its next run.


## Expired temporary links (daily)

```sql
UPDATE temp_links SET deleted_at = <now>
WHERE expires_at < <now minus 24 hours> AND expired_url IS NULL AND deleted_at IS NULL
```

A temporary link therefore keeps answering for up to a day after it expires: the redirect shows the 410 page, `GET /api/v1/resolve/:user/:slug` answers `410 link_expired`, and `GET /api/v1/temp-links/:slug` still works. A link with an expired URL is never deleted this way: it keeps sending taps there until its owner deletes it. After the delete both answer 404 and the link leaves the lists (`?include_deleted=1` lists it). It is a soft delete, like the dashboard's **Delete**: the link's clicks, installs and events stay, and its slug stays reserved (`409` with `deleted: true`) until the link is restored or deleted permanently, which takes its history too, so a new link never inherits it. Its taps lose their device data 30 days later, as for every [deleted link](#deleted-links-daily). The dashboard's **Delete expired** button and `DELETE /api/admin/temp-links/expired` do the same at once for every expired link. See [Temporary links](/links/temporary-links/).

## Exchange rates (daily)

Downloads the day's euro rates into `fx_rates` (`date`, `currency`, `rate`, plus `EUR` = 1), each under its source's date: the ECB's reference rates, and the [exchange-api](https://github.com/fawazahmed0/exchange-api) feed's for the currencies the ECB does not publish, from the feed's `currency-api.pages.dev` address or, when that fails, from jsDelivr, whose copy can be a day behind. The feed never replaces an ECB rate. Then it fills `events.revenue_base` for up to 2,000 amounts that have none and a rate can convert: the amount in the account's revenue currency, converted with the rate of the event's day (the last rate published on or before it, else the first after it). A failed download is logged and retried the next day, and the other source's rates are stored regardless; amounts keep waiting with `revenue_base` null and count as 0 in totals. An amount in a currency neither source publishes waits the same way, without holding up the others. The same download also runs when an owner picks a revenue currency no rate is stored for yet, so the totals do not read 0 until the next run.

## Anonymization sweep (daily)

The cutoff is now minus 400 days. An account with a shorter window of its own (Settings → **Data retention**, 1 to 400 days; `PUT /api/admin/settings/retention`) is then swept again with its own cutoff, in the same order; a longer one has no effect.

Two tables can keep less than that, because they are most of what a busy deployment stores and nothing reads them back as far: `app_sessions` (the screen views) for `SESSION_RETENTION_DAYS` and `device_days` (one row per device per [active UTC day](/api/events-and-attribution/#post-apiv1device-ping)) for `DEVICE_DAY_RETENTION_DAYS`, never under 30 days, the window monthly active users are counted over. Each applies when it is shorter than the window being swept; unset, the table follows the window. The hosted service keeps sessions 90 days and active days 180. The screens a link led to and the retention read-out cover at most what their table keeps, and say which window they used.

First, for every account whose rollups are built through the cutoff's day, the clicks, installs, events and app opens older than the cutoff are deleted, except events with a `transaction_id` (purchases, renewals, refunds), which stay and are nulled as below, so a restored purchase still counts once and a refund finds its purchase. `frozen_through` becomes the cutoff's day: those days' totals now live only in `link_daily` and are never rebuilt (a later change of account currency converts them with each day's exchange rates instead). This is what keeps storage at about the retention window's worth of rows.

Then `anonymiseExpiredDeviceData` runs one `db.batch`, so every statement commits or none does. Each account's pass is on its own: one that fails is logged (`[adto] retention: sweep failed`) and runs again the next day, and the others, and the purges in the table, still run. The sweep also runs when the day's rollup build failed, since it deletes only the days the rollups hold. Rows of accounts whose rollups are not that far yet are kept for aggregate analytics with their personal columns set to `NULL`, as below.

### What is deleted, nulled and kept

| Table | Action | Condition | Columns affected |
|---|---|---|---|
| `ad_identifiers` | DELETE rows | `created_at < cutoff` | whole row |
| `customer_installs` | DELETE rows | `created_at < cutoff` | whole row |
| `breakdown_daily` | DELETE rows | `day` before the cutoff's day, for every account | whole row |
| `device_days` | DELETE rows | `day` before the cutoff's day, or `DEVICE_DAY_RETENTION_DAYS` ago when shorter | whole row |
| `app_sessions` | DELETE rows | `started_at < cutoff`, or `SESSION_RETENTION_DAYS` ago when shorter | whole row |
| `apple_postbacks` ([Apple ad reports](/guides/apple-ad-reports/)) | DELETE rows | `received_at < cutoff`; a report that no account is shown, or that arrived before Apple's first notification, goes at `RETENTION_DAYS` | whole row |
| `apple_app_proofs` (which App Store notifications showed that [an app is yours](/guides/apple-ad-reports/#send-apples-app-store-notifications-to-adto)) | DELETE rows | `last_at` older than `RETENTION_DAYS`, whatever the account's own window | whole row |
| `rejected_requests` | DELETE rows | `created_at` older than 30 days, whatever the retention setting | whole row |
| `events` | SET NULL | `created_at < cutoff` | `device_id`, `customer_id`, `metadata`, `ip_raw` |
| `customers` | SET NULL | `updated_at < cutoff` (last identify, not creation) | `name`, `email`, `phone`, `first_install_id` |
| `app_installs` | SET NULL | `created_at < cutoff` | `device_id`, `device_model`, `device_manufacturer`, `device_kind`, `cpu_type`, `os_build`, `screen_width`, `screen_height`, `screen_density`, `text_size`, `dark_mode`, `high_contrast`, `reduce_motion`, `utc_offset_min`, `connectivity_type`, `carrier_mcc`, `carrier_mnc`, `ip_raw`, `ip_hash`, `web_user_agent`, `meta_referrer`, `asa_token` |
| `app_opens` | SET NULL | `created_at < cutoff` | `device_id`, `install_id`, `click_id`, `ip_hash` |
| `clicks` | SET NULL | `clicked_at < cutoff` | `device_id`, `device_model`, `ip_raw`, `ip_hash`, `ua_raw`, `accept_language`, `region`, `city`, `asn`, `as_org`, `launch_referrer` |
| `clicks` (screen profile and device settings) | SET NULL | `clicked_at` older than 30 days, only rows that still carry a value | `screen_width`, `screen_height`, `pixel_ratio`, `max_touch_points`, `text_size`, `dark_mode`, `high_contrast`, `reduce_motion`, `utc_offset_min` |
| `rate_limits` | DELETE rows | `window_start` older than the current 60 s window minus 2 | whole row |
| `erasures` | DELETE rows | `expires_at` passed: 8 days after a device was erased, 61 days after a customer | whole row |
| `webhook_deliveries` | DELETE rows | an account whose own window is under 30 days: older than its cutoff (otherwise the 30-day job below) | whole row |
| `meta_capi_deliveries` | DELETE rows | an account whose own window is under 30 days: older than its cutoff (otherwise the 30-day job above) | whole row |
| `tiktok_deliveries` | DELETE rows | an account whose own window is under 30 days: older than its cutoff (otherwise the 30-day job above) | whole row |

The sweep also deletes what an erasure missed: for every tombstone of the last 8 days, an event of the erased device or customer stored in the minute after the erasure (the life of an edge location's copy of the account, `SDK_AUTH_CACHE_SECONDS`) with a client time from before it; see [Privacy and data](/guides/privacy-and-data/#a-request-from-one-person).

The screen profile and the device settings are dropped early because the fingerprint reads them only inside its window, which never exceeds 30 days (720 hours). `enriched_at` is kept on purpose: it is the "first beacon wins" gate, and a null would let a late beacon rewrite the row.

### Deleted links (daily)

`anonymiseDeletedLinks` gives the clicks and app opens of a link deleted more than 30 days ago (`links.deleted_at` or `temp_links.deleted_at`) the same treatment as above, whatever their age: the `clicks` personal columns, screen profile and device settings, and the `app_opens` columns, are set to `NULL`, only on rows that still carry a value. Thirty days is the cap of the attribution window, so an install from a tap made before the delete can still match its click until then. The link's installs and events belong to your app's users rather than to the link, and keep the retention schedule. A deleted link's counts stay; a permanent delete removes the rows instead.

### What stays after the cutoff

- **Clicks:** `id`, `user_id`, `username`, `link_slug`, `link_kind`, `source`, `device_type`, `os`, `os_major`, `browser`, `country`, `session_id`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `metadata`, `clicked_at`, `referrer` (origin only), `enriched_at`, `lang`, `os_minor`, `connection_type`, `bot_score`, `link_params`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `sccid`, `twclid`, `li_fat_id`, `client_click_time`, `origin`.
- **Installs:** everything not listed above, including `install_referrer` (which contains `adto_click=<id>` and `adto_l=<username>/<slug>`), `metadata`, `asn`, `country`, `timezone`, `language`, `lang`, `os`, `os_version`, `os_major`, `os_minor`, `cpu_family`, `clipboard_slug`, `package_name`, `installer_package`, `is_physical_device`, the install and referrer timestamps, `fraud_flags`, the whole attribution verdict (`matched`, `matched_slug`, `matched_click_id`, `match_source`, `referrer_source`, `match_confidence`, `match_score`, `candidate_count`, `routing_click_id`, `fp_shadow_*`), `install_attempt_id`, `created_at_client`, `sent_at_client` and `asa_attribution`.
- **Events:** `type`, `event_name`, `revenue`, `currency`, `install_id`, `matched_slug`, `client_timestamp`, `created_at`.
- **Customers:** `customer_id` (the id your app chose), `created_at`, `updated_at`.
- **App opens:** `username`, `slug`, `app_version`, `os`, `created_at`.

### Tables the sweep never touches

`users`, `apps`, `links`, `temp_links` (the expiry delete only sets `deleted_at`), `audit_events` (kept as long as the account), `blog_categories`, `blog_posts`, `contact_messages` and `password_resets`. Contact-form messages and used or expired reset tokens (hashes only) therefore accumulate until someone deletes them: owners can delete messages in the dashboard.

### Limits

- An account can shorten its window, never lengthen it past 400 days.
- Past the cutoff, raw rows are deleted once their day is in the rollups, and only anonymized until then. Within the retention window, a tenant can delete a link permanently, or erase one device or customer (see [Privacy and data](/guides/privacy-and-data/#a-request-from-one-person)); a plain delete keeps the rows.
- The sweep runs once a day at 03:17 UTC. Data older than the cutoff can exist for up to 24 hours before it is anonymized.
