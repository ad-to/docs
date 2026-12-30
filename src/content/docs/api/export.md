---
title: Export raw data
description: Page through your clicks, installs, app opens and events with the account key, download them as CSV from the dashboard, and how exports past 50,000 rows become a file in an R2 bucket.
sidebar:
  order: 7
---

Your clicks, installs, app opens and events are yours to take elsewhere: a warehouse, a spreadsheet, another attribution tool. There are two ways out.

- **The v1 export routes**, for scripts and pipelines: every row of the account, oldest first, a page at a time, with the account key.
- **CSV from the dashboard**, for a person: the Overview's Breakdown table, or the raw rows behind it with the same window and filters. See [Dashboard: Overview](/dashboard/overview/#breakdown).

Both leave out the raw network identifiers: the IP (raw or hashed) and the user agent. They are what attribution matched on, not data about your users you need to reconcile.

## Page through the rows

| Route | Rows |
|---|---|
| `GET /api/v1/clicks` | Every tap on a link, and every click the SDK logged |
| `GET /api/v1/app-installs` | Every install report: first installs, reinstalls (`is_reinstall`) and installs that were app updates into an SDK build (`counted_as` `update`). `counted_as` says what each row counts as in the reports: `install`, `reinstall` or `update`. The Overview's Installs count the rows that say `install`: first installs (a [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update), whose `install_state` is `update`, included) and [reinstalls after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install). |
| `GET /api/v1/app-opens` | Every time a link opened the installed app |
| `GET /api/v1/events` | Every event, with the link it counts for (`credited_slug`) |

These routes need the **account key** (`adto_…`): an SDK key ships inside your app, so it answers `403` with code `account_key_required`. Sign the request like any other v1 call ([Request signing](/api/overview/#request-signing)); a GET signs the empty body.

| Parameter | Default | Meaning |
|---|---|---|
| `since` | none | Only rows at or after this ISO 8601 time |
| `until` | none | Only rows before this ISO 8601 time |
| `limit` | 100 | Page size, 1 to 1000 |
| `cursor` | none | `next_cursor` of the previous page |

The answer is `{data, next_cursor}`: rows in the order they were recorded (time, then id), and the cursor for the next page, `null` on the last one. A bad `cursor`, `since` or `until`, or a `limit` out of range, answers `400`.

```bash title="Every click since the start of October, as JSON lines"
cursor=""
while :; do
  page=$(adto GET "/api/v1/clicks?since=2026-10-01T00:00:00Z&limit=1000${cursor:+&cursor=$cursor}")
  echo "$page" | jq -c '.data[]'
  cursor=$(echo "$page" | jq -r '.next_cursor // empty')
  [ -z "$cursor" ] && break
done
```

`adto` is the signed curl helper from [Request signing](/api/overview/#request-signing), with `ADTO_API_KEY` set to the account key; the same page has the headers in Node.

To keep a copy current, remember the time of the last row you stored and ask with `since` set to it on the next run. Rows with that exact time come again; skip the ids you already have.

Raw rows live for the retention window (`RETENTION_DAYS`, 400 days by default); older ones are gone. See [Scheduled jobs and retention](/guides/scheduled-jobs-and-retention/).

### Columns

JSON columns (`link_params`, `fraud_flags`, `blocked_by`, `metadata`) arrive parsed; `is_reinstall`, `matched` and `via_open` are booleans. A CSV has the same columns in the same order, JSON columns as JSON text.

An install's `network_*` columns are the verdict's [`network`](/api/clicks-and-installs/#ad-networks), flattened: `network_status`, then the fields of its `touch`, with `network` first and the others prefixed `network_`. They are worked out with the verdict's own rule, so they always match the attribution pull. All of them are null while no network was asked about the install, and the touch's columns are null when no network has it.

| Rows | Columns |
|---|---|
| Clicks | `id`, `clicked_at`, `link_slug`, `link_kind`, `source`, `origin`, `device_type`, `os`, `os_major`, `browser`, `device_model`, `device_id`, `country`, `region`, `city`, `lang`, `referrer`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `utm_content`, `link_params`, `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `routing_rule`, `cta`, `cta_at`, `bot_score`, `sdk_name`, `sdk_version`, `metadata`, `sccid`, `twclid`, `li_fat_id` |
| Installs | `id`, `created_at`, `os`, `os_version`, `app_version`, `app_build_number`, `package_name`, `lang`, `timezone`, `country`, `device_id`, `device_model`, `device_manufacturer`, `is_reinstall`, `matched`, `matched_slug`, `matched_click_id`, `match_source`, `match_confidence`, `install_state`, `counted_as`, `uninstalled_at`, `installer_package`, `referrer_store`, `install_store`, `install_source`, `install_referrer_gclid`, `install_referrer_gbraid`, `install_referrer_wbraid`, `fraud_flags`, `blocked_by`, `asa_status`, `network_status`, `network`, `network_kind`, `network_touched_at`, `network_campaign_id`, `network_campaign_name`, `network_ad_group_id`, `network_ad_group_name`, `network_ad_id`, `network_ad_name`, `network_publisher`, `network_placement`, `network_claim_id`, `claimed_at`, `claim_source`, `sdk_name`, `sdk_version`, `metadata` |
| App opens | `id`, `created_at`, `slug`, `click_id`, `device_id`, `install_id`, `app_version`, `os` |
| Events | `id`, `created_at`, `type`, `event_name`, `revenue`, `currency`, `revenue_base`, `transaction_type`, `purchase_type`, `store`, `product_id`, `transaction_id`, `original_transaction_id`, `quantity`, `install_id`, `device_id`, `customer_id`, `matched_slug`, `source`, `web_click_id`, `credited_slug`, `via_open`, `client_event_id`, `client_timestamp`, `metadata`, `trial` |

`install_store` is the store that installed the app, as the [analytics dimension](/api/admin-api/#the-analytics-query) reads it from `installer_package` (the Android package that installed the app) and `referrer_store` (the store whose install referrer the SDK read). `install_source` is what the store's install referrer names, as the same page describes; `install_referrer_gclid`, `install_referrer_gbraid` and `install_referrer_wbraid` are the Google Ads click ids in that referrer, filled only when `install_source` is `google_ads` and the row is not an app update, which brings the referrer of the install it updates. A click's `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `sccid` (Snapchat's), `twclid` (X's) and `li_fat_id` (LinkedIn's) are the [ad click ids](/links/url-parameters/#ad-click-ids) its URL carried. `sccid`, `twclid` and `li_fat_id` come after `metadata` in the clicks file; the older columns keep their places. For an account whose campaigns AdTo knows, every raw CSV ends with three more columns: `ad_platform`, `ad_campaign` and `ad_campaign_name`. `credited_slug` is the link an event counts for: the link that last opened the app, when the event came within its re-engagement window, else the install's link (`matched_slug`). `revenue_base` is the amount in the account's revenue currency. A refund keeps its amount positive with `transaction_type` `refund`; totals subtract it. `trial` is `start` for a purchase that started a [free trial](/sdk/revenue/#free-trials), `conversion` for the paid purchase that converted one, else empty. For a Stripe subscription, the first purchase (the trial start, if there was one) has the `transaction_id` `si_…`, and later payments have `si_…:<16 hex digits>`. Use `original_transaction_id` to join them; see [Web purchases](/sdk/revenue/#web-purchases).

`uninstalled_at` is when the install's app was removed, `null` until your server reports it ([Uninstall tracking](/guides/uninstall-tracking/)). It is filled in after the install was recorded, and rows come in the order they were recorded, so a row you already paged past does not come again when its app is removed: take removals as they happen from the `app.uninstalled` [webhook](/api/webhooks/).

## CSV

`GET /api/admin/export.csv` takes the parameters of the [analytics query](/api/admin-api/#analytics) (`interval` or `start` and `end`, `tz`, and the filters) plus `data`:

| `data` | The file |
|---|---|
| `analytics` (default) | The analytics answer as a table: a column per `group_by` dimension, then one per metric, then `conversion` when both clicks and installs are in it, the trial conversion rate when there is one, `trials_ended`, `trials_ended_paid`, `trials_running` and `trial_ends_estimated` beside `trials`, and the spend and cost columns when the report has ad spend. The trial conversion rate is the percent of trials that ended in the period and turned into a paid purchase. A group by `ad_campaign` is two columns, `ad_platform` and `ad_campaign`, and a third, `ad_campaign_name`, when a name is stored for an ID |
| `clicks`, `installs`, `opens`, `events` | The raw rows of the window that pass the filters, oldest first. Installs include reinstalls and updates. A filter on a dimension those rows do not have, such as clicks by `match_source`, answers `400`. |

It is a session route: the dashboard's **Export CSV** button and **Raw rows** menu call it. The file starts with a UTF-8 byte order mark so Excel reads accents right, separates rows with CRLF, and quotes a field holding a comma, a quote or a line break. A text that starts with `=`, `+`, `-` or `@` gets a leading `'`, so a spreadsheet shows a campaign called `=HYPERLINK(…)` instead of running it. Numbers are left alone.

Up to 50,000 rows (`EXPORT_STREAM_MAX_ROWS`) stream back at once, with the row count in `x-adto-rows`.

### Larger exports

Past the limit, the export answers `422` with code `export_too_large`, `rows` and `max_rows`, and a message naming the ways out: a shorter window, tighter filters, or the paged route above.
