---
title: List customers and installs
description: List the customers who came from a campaign, a link or an ad platform, and the installs where nobody signed in, over the API or through an AI assistant.
sidebar:
  order: 8
---

Reports count. These two routes name: which customers came from a campaign, and which of its installs have no customer yet. The [MCP tools](/guides/automation-and-agents/#mcp-server) `list_customers` and `list_installs` take the same filters and give the same answers.

| Route | One row for each |
|---|---|
| `GET /api/v1/customers` | Customer, under the install the [Customers page](/dashboard/customers/) shows them with |
| `GET /api/v1/installs` | Install where nobody signed in; with `has_customer`, the others too |

Both need the **account key** (`adto_…`), or the sign-in of a member or an owner. An SDK key answers `403` with code `account_key_required`, a viewer `403` with `insufficient_role`. Sign the request like any other v1 call ([Request signing](/api/overview/#request-signing)). Each page you read is in the account's audit log.

```bash title="The customers of one campaign who have bought something"
adto GET "/api/v1/customers?campaign=Summer%20sale&purchased=true"
```

## Filters

A row passes when it fits all the filters you send.

| Parameter | Meaning |
|---|---|
| `campaign` | The campaign as the reports count it, their `ad_campaign`: platform and name (`meta:Summer sale`), or the name or ID alone for every platform. A campaign an ad network reported counts too. |
| `utm_campaign` | Exactly this `utm_campaign` on the tap. |
| `link_campaign` | Exactly this campaign of the link. |
| `link` | The slug of the link credited. |
| `ad_platform` | `meta`, `google`, `tiktok`, `snapchat`, `x`, `linkedin` or `apple_ads`. |
| `country` | The install's country, two letters. |
| `platform` | `ios` or `android`. |
| `start`, `end` | The first and the last day of the install (`YYYY-MM-DD`), together or alone. |
| `tz` | The time zone of those days, such as `Europe/Berlin`. Default `UTC`. |
| `kind` | `all` (default): every install, updates of an app that was there before AdTo included. `counted`: without those updates. `new`: only what the reports count as installs. |
| `purchased` | `true` or `false`: with or without a paid purchase, of the customer or on the install. |
| `contact` | Customers only. `full` (default), `masked` (`a****@example.com`, the last 3 digits of the phone) or `none`. A `customer_id` that is an email address is masked too, unless this is `full`. |
| `has_customer` | Installs only. `false` (default): nobody signed in. `true`: somebody did. `any`: both. |
| `limit` | Rows a page, 1 to 200. Default 50. |
| `cursor` | `next_cursor` of the previous page, with the same filters. |

Listing customers needs at least one of `campaign`, `utm_campaign`, `link_campaign`, `link` and `ad_platform`. A parameter the route does not know answers `400`, and a blank value counts as not given.

## The answer

```json
{
  "data": [
    {
      "customer_id": "1042",
      "name": "Ada Example",
      "email": "ada@example.com",
      "phone": null,
      "first_seen_at": "2026-11-03T09:12:44.000Z",
      "install_id": "8b0f6c1e-2f7a-4c55-9a53-0d9f6f0f7d11",
      "installed_at": "2026-11-03T09:10:02.000Z",
      "counted_as": "install",
      "web_signup_at": null,
      "platform": "ios",
      "country": "DE",
      "link": "summer",
      "match_type": "fingerprint",
      "ad_platform": "meta",
      "ad_campaign": "meta:Summer sale",
      "campaign": "Summer sale",
      "campaign_source": "utm_campaign",
      "utm_campaign": "Summer sale",
      "link_campaign": null,
      "network_campaign": null,
      "leads": 1,
      "purchases": 1,
      "revenue": 9.99,
      "first_purchase_at": "2026-11-05T18:20:31.000Z"
    }
  ],
  "next_cursor": null,
  "currency": "EUR",
  "filters": { "campaign": "Summer sale", "purchased": "true", "kind": "all", "contact": "full" },
  "summary": { "customers": 1, "website_only": 0 }
}
```

- Rows are newest first. `next_cursor` is `null` on the last page.
- `campaign_source` says what named the campaign: the ad `network`, the tap's `utm_campaign`, or the link's own campaign (`link_campaign`).
- A customer known only from your [website](/dashboard/customers/#customers-known-only-from-your-website) has `platform` `web`, no install, and `web_signup_at`. `summary.website_only` counts them.
- `revenue` is net of refunds, in `currency`.
- An install row has `device_id`, `device_model` and `os_version` instead of the contact details, and `customer_ids` when `has_customer` is `true` or `any`. In `customer_ids`, an email address is always masked.
- `summary` comes with the first page and covers everything the filters leave, not this page alone: `customers`, and `installs` with `with_customer`, `without_customer` and `by_kind`. For customers, the counts of installs are left out with `purchased`.

## When nothing comes back

An empty first page has a `hint`. Its `message` says why, and `found` where the text you asked for is stored. The usual reason is another field or other capitals, such as a campaign set on the link while the ad's `utm_campaign` says something else:

```json
{
  "message": "Nothing has utm_campaign Summer sale, but it is stored as the link's campaign: see found. …",
  "found": [
    { "in": "the link's campaign", "value": "Summer sale", "ad_campaign": "meta:Reels", "ad_platform": "meta", "campaign": "Reels", "taps": 120, "installs": 31 }
  ],
  "links": ["summer"]
}
```

Ask again with `campaign` set to the `ad_campaign` value, or with the filter of that field.

## When two campaigns have the same name

A name that two campaigns have or had lists only what is tagged with the name itself, as in the reports: it could be either campaign's. What is tagged with a campaign's ID is under that ID. The first page then has a `hint` whose `ad_campaigns` are the values to ask for, one request each:

```json
{
  "message": "2 campaigns have or had the name Summer sale, and only what is tagged with the name itself counts under it. …",
  "ad_campaigns": ["meta:120211", "meta:120212"]
}
```
