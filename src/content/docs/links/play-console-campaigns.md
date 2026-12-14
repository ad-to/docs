---
title: Play Console campaigns
description: How AdTo keeps the referrer fields of a saved Google Play URL, how the optional campaign tags let Play Console count store visits and install clicks per AdTo campaign, and what Firebase and other tools see when they are on.
sidebar:
  order: 3
---

Every Google Play URL a tap goes to carries a `referrer` with AdTo's click id, so the install matches the tap exactly (see [App stores and OEM routing](/links/app-stores-and-oem-routing/#how-the-store-url-is-tagged)). Play Console reads the same `referrer` for its own campaign report. This page covers what AdTo puts there, how to turn on campaign tags for Play Console, and what changes for other tools when you do.

## Your own referrer fields are kept

AdTo owns only two keys in the referrer: `adto_click` and `adto_l`. When the Play URL you saved already has a `referrer` (your own UTMs, a Google Ads id, a partner tag), AdTo puts its two keys first and keeps your fields after them, in order, exactly as you saved them. The other parameters of the URL (`id`, `hl`, `gl` and so on) are left alone.

This applies to every app, whatever the switch below, and to every saved Play URL: the app's **Play Store URL**, a link's **If the app isn't installed (Android) › Custom URL**, and a routing rule's Android URL.

| You saved | The tap gets (decoded) |
|---|---|
| `…details?id=com.acme.app` | `adto_click=<id>&adto_l=acme/summer` |
| `…details?id=com.acme.app&referrer=utm_source%3Dnewsletter%26utm_campaign%3Dspring` | `adto_click=<id>&adto_l=acme/summer&utm_source=newsletter&utm_campaign=spring` |

Some saved values cannot be kept. Then the tap gets AdTo's two keys alone, as if no referrer were saved, and the link's [health check](/links/how-a-tap-is-routed/#link-health) shows a warning (it does not lower the score):

- the URL has two `referrer` parameters;
- the referrer is not a list of `name=value` fields joined by `&` (for example a bare token);
- your fields and AdTo's together are longer than 8,192 characters, the most AdTo keeps of an install referrer.

A Play URL given on the tapped link itself (`adto_redirect` or `adto_redirect_android`) keeps no referrer of its own, so a visitor cannot put tracking ids into your install referrer.

## Campaign tags for Play Console

**Tag campaigns for Play Console** is a switch under the Play Store URL on the [Apps page](/dashboard/apps/) (`play_campaigns_enabled` in the [API](/api/apps/)). It is off for every app until you turn it on. With it on, AdTo adds three fields after its own keys:

```text
adto_click=<id>&adto_l=acme/summer&utm_source=adto&utm_medium=link&utm_campaign=Leads_KSA
```

- `utm_source=adto` and `utm_medium=link`, always.
- `utm_campaign`: the first value set of the tap's `adto_campaign`, the tap's `utm_campaign` (the campaign name an ad network fills in), the link's **Campaign**, the link's `utm_campaign`, then the link's slug. It is cleaned to letters, digits, `_`, `-` and `.` (other characters become `_`, repeated `_` become one, `_` at either end is dropped) and cut to 30 characters. A name with nothing left after cleaning, such as one written in Arabic, uses the slug. It is the same name iOS gives the tap for App Store Connect, and never a click id, so each campaign adds up to one row.

**Your campaign wins.** When the saved referrer already has any `utm_` field, or an ad click id (`gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `dclid`, `msclkid`, `anid`), AdTo adds none of its three fields: your campaign is kept whole, even a partial one, and never paired with AdTo as the source.

Turning the switch off stops the tags on new taps. Installs from taps made while it was on still carry them, since Play hands each install the referrer of its own tap.

Phone makers' stores (Huawei, Samsung, Xiaomi, vivo) never get the tags: none of them is known to report campaigns from this value. The QR page's Play badge links your saved URL as it is.

## Where to read the numbers

In Play Console, open **Grow users › Store presence › Store listings › Listing conversion analysis**, choose **Ads and referrals**, then **UTM source** (look for `adto`) or **UTM campaign**. Play breaks down only source and campaign; medium is not reported there.

For each campaign Play shows store listing visitors, the unique users who pressed **Install** (or Open, or Pre-register) and the conversion rate. A visitor counts once a day per source or campaign, and only when the app is on none of their devices.

- **Small campaigns roll into Other.** Until a campaign has enough visitors, Play reports it under **Other**. Test with a distinct campaign name and enough taps.
- **Count app visits.** Play does not promise that visits to the web store (`play.google.com` in a browser) appear in this report. Phones without the app open the Play Store app, which is what AdTo's links send them to.
- **Expect a delay.** Play does not say how soon UTM rows appear; check back after a few days.

### Why Play's numbers differ from AdTo's

AdTo counts **taps** on the link; Play counts **listing visitors**. A tap can end before the Play Store opens, and Play leaves out visitors who already have the app, so Play's visitors are usually fewer than AdTo's Android taps.

Play counts **install clicks**: people who pressed Install on the listing. AdTo counts **installs**: apps that opened for the first time with the SDK and reported in. An install click can fail, be cancelled, or never lead to a first open, so Play's install clicks per campaign are usually more than AdTo's installs for the same campaign. AdTo's match of each install to its tap stays as exact as before. AdTo does not import Play's totals; read them in Play Console.

## What other tools see

The tags reach everything that reads the install referrer, not only Play Console. Check these before turning the switch on, especially for paid traffic.

- **Firebase and Google Analytics.** Firebase reads the install referrer at `first_open`. Installs from tagged taps can show a first user source / medium of `adto / link` and the AdTo campaign name, where they might have shown `google-play` or the ad network. Google Analytics groups the `link` medium under Referral. Usable Google Ads auto-tagging (a `gclid` Google can match) takes precedence over UTMs; when Google cannot use the click id, the tags can change who gets the credit. A tag alone creates no Google Ads conversion.
- **Other attribution tools.** Adjust, AppsFlyer and Branch see the raw referrer too. None of them documents how extra UTMs from another tool affect their final credit. If you are comparing AdTo with one of them, keep the switch off until the comparison is done.

Your own referrer fields are kept in either case, so turning the switch off brings back exactly what your saved URLs carried before.
