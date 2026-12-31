---
title: One link for all your campaigns
description: Use one AdTo link for every campaign at an ad network, with the text to paste into Meta, TikTok, Snapchat, Google Ads, LinkedIn and X, and see each campaign's installs apart.
sidebar:
  order: 5
---

You don't need a new link for each campaign. Make one link per ad network and paste it into every ad. The network tells AdTo which campaign a tap came from, and your reports show the campaigns apart.

This is for ads that open a web address.

## Set it up

1. In the dashboard, open [**Integrations**](/dashboard/integrations/), and then the network.
2. If you have several apps, choose the app at the top.
3. Under **Ad link**, press **Create the link**. To keep a link you already use, press **Use one of my links**.

   **Create the link** gives the link a short generated address. For one you can read, such as `/meta-ads`, create it in [Links](/dashboard/links/) first and choose it with **Use one of my links**.
4. Copy each field and paste it into the ad. Leave the words in brackets as they are: the network fills them in.
5. Use the same text in every campaign.

## What to paste

The dashboard has these ready with your own link. Here it is `https://acme.adto.app/meta-ads` and so on.

### Meta

**Website URL**

```text wrap
https://acme.adto.app/meta-ads
```

**URL parameters**

```text wrap
utm_source={{site_source_name}}&utm_medium=paid&utm_campaign={{campaign.name}}&utm_id={{campaign.id}}&utm_term={{adset.id}}&utm_content={{ad.id}}&placement={{placement}}
```

Meta sends the name a campaign had when it was first published. To always see today's name, [connect Meta](/guides/send-installs-to-meta/#connect-to-meta) and choose an ad account. The dashboard then gives you a text with IDs only, `utm_campaign={{campaign.id}}`, and shows the names it reads from Meta. Ads that already run keep their old text.

`placement` is where the ad was shown, such as Instagram Stories or Facebook Feed. If your ads run with an older text that doesn't have it, add `&placement={{placement}}` to its end.

### TikTok

**Destination URL**

```text wrap
https://acme.adto.app/tiktok-ads?utm_source=tiktok&utm_medium=paid&utm_campaign=__CAMPAIGN_NAME__&utm_id=__CAMPAIGN_ID__&utm_term=__AID__&utm_content=__CID__
```

### Snapchat

**Website URL**

```text wrap
https://acme.adto.app/snapchat-ads?utm_source=snapchat&utm_medium=paid&utm_campaign={{campaign.name}}&utm_id={{campaign.id}}&utm_term={{adSet.id}}&utm_content={{ad.id}}
```

`adSet` has a capital S.

### Google Ads

**Final URL**

```text wrap
https://acme.adto.app/google-ads
```

**Final URL suffix**

```text wrap
utm_source=google&utm_medium=paid&utm_campaign={campaignid}&utm_term={adgroupid}&utm_content={creative}
```

Google gives the campaign's ID, not its name. [Import your costs](/dashboard/reports/#import-spend) with the ID and the name, and reports show the name.

:::caution
Google can refuse an ad whose Final URL sends people on to another website ([its policy](https://support.google.com/adspolicy/answer/6368661)). Check that Google has approved the ad before you spend on it.
:::

### LinkedIn

**Destination URL**

```text wrap
https://acme.adto.app/linkedin-ads
```

**URL tracking parameters**

```text wrap
utm_source=linkedin&utm_medium=paid&utm_campaign={{CAMPAIGN_NAME}}&utm_id={{CAMPAIGN_ID}}
```

LinkedIn sets the parameters for the account or a campaign, not for one ad.

### X

X doesn't fill in the campaign. Type its name in the dashboard for each campaign, and copy the address again:

```text wrap
https://acme.adto.app/x-ads?utm_source=x&utm_medium=paid&utm_campaign=Summer%20sale
```

The link stays the same. Only the text after it changes.

## Open another screen in the app

Add `adto_deeplink` to the address in the ad:

```text wrap
https://acme.adto.app/meta-ads?adto_deeplink=products/42
```

If the address already has a `?`, add it with `&` instead. See [`adto_deeplink`](/links/url-parameters/#adto_deeplink-the-in-app-route).

## See the results

- **One link:** press **See its campaigns** on the network's page, or open the link in [Links](/dashboard/links/) and choose **Campaigns**. It shows the taps and installs of each campaign in the last 30 days.
- **All campaigns:** open a [report](/dashboard/reports/) and compare **Campaigns**. With your costs in AdTo it also shows what an install cost.
- **Where Meta showed the ads:** in a report, set **Split by** to **Placement**. See [How AdTo reads a placement](/dashboard/reports/#how-adto-reads-a-placement).

If a campaign is missing, look at the ad's text at the network first. A tap whose text the network didn't fill in counts as a tap without a campaign.

## Keep the link safe

All your ads at the network depend on this one link. The Links screen marks it, and asks before you pause, archive or delete it, or let it expire. It can't be deleted permanently until you choose another link for the network.
