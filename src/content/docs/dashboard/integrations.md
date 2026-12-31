---
title: Integrations
description: Every ad network, purchase source and tool an app is connected to, on one page, with one ready link per ad network, campaign costs and what each state means.
sidebar:
  order: 3
---

The Integrations screen, at https://dashboard.adto.app/dashboard/integrations, shows your ad networks, your purchases and your tools in one place. It is under **Campaigns** in the menu, beside Links.

With several apps, choose one at the top. Every card is about that app, except where it says "for the whole account".

| Group | Cards |
|---|---|
| **Ad networks** | Meta, Apple Ads, Snapchat, X, TikTok, Google Ads, LinkedIn, Apple ad reports (for an app with an iPhone version) |
| **Purchases** | RevenueCat, App Store and Google Play |
| **Your tools** | Webhooks, AI assistants |

**Set up**, **Connect** or **Manage** (**View** for a viewer) opens a card. Its address is `/dashboard/integrations?app=<id>&open=meta`, so you can share it with your team. **Request it**, at the foot of the page, is for a network or tool that isn't there.

## What a network's card says

| Line | States |
|---|---|
| **Ad link** | The link your ads use, such as `/k3TqZ`, or **Not set up**. **Paused**, **Expired** or **Deleted** means taps on it don't open your app. |
| **Costs**, **Costs from a file** | **Automatic** when AdTo reads them from Meta. Else the last day you imported, or **No file yet**. |
| **Send results** | **On**, **Off**, **Paused** or **Not set up** for Meta and TikTok. **Not open to your account yet** and **Not in the test environment** say why you can't connect. **Coming soon** means AdTo can't send results to that network. |

Apple's ads take no link, so its card has **iPhone installs** instead: **On**, **Off**, or **No iPhone app yet**. Its switch saves at once. See [Apple Search Ads](/sdk/deterministic-attribution/#apple-search-ads).

## Ad link

One link for all your campaigns at a network. It is for ads that open a web address. The step-by-step guide is [One link for all your campaigns](/guides/one-link-for-all-your-campaigns/).

| Item | What it does |
|---|---|
| **Create the link** | Makes a link such as **Meta ads** for this app and chooses it. |
| **Use one of my links** | Chooses a link you already have. |
| The fields to copy | What to paste into the network, named as the network names them, with a **Copy** button for each. |
| **Campaign name** | Only for X, which doesn't fill in the campaign. Type it for each campaign. The link stays the same. |
| **See its campaigns** | Opens the link's [Campaigns tab](/dashboard/links/#campaigns). |
| **Use another link** | Chooses a different one. **Choose none**, beside it, only forgets the choice: the link keeps working. |

The [Links](/dashboard/links/) screen marks a link your ads use, and asks before you pause, archive or delete it, or let it expire. It can't be deleted permanently while a network uses it.

## Costs

What your campaigns cost shows in a [report](/dashboard/reports/#spend) that compares campaigns. AdTo reads Meta's costs itself once you [connect Meta](/guides/send-installs-to-meta/) and choose an ad account. For the other networks, **Import costs** opens the [import](/dashboard/reports/#import-spend). A file counts for the whole account, not for one app.

## Meta and TikTok

- [Meta ads](/dashboard/apps/#meta-ads): the Facebook App ID and the key that opens Meta's Google Play installs.
- [Meta Conversions API](/dashboard/apps/#meta-conversions-api): sends results to Meta. The guide is [Send installs to Meta](/guides/send-installs-to-meta/).
- [TikTok Events API](/dashboard/apps/#tiktok-events-api): sends website actions to TikTok. The guide is [Send website actions to TikTok](/guides/send-website-actions-to-tiktok/).

## Apple ad reports

Apple's own anonymous reports of installs from ads. Its card says what is still missing, or when the last report arrived. Opened, it shows the steps with the lines to copy, and then installs by ad network, conversion windows and conversion values. The guide is [Apple ad reports](/guides/apple-ad-reports/).

This was on the Apps page before. Its old address, `/dashboard/apps?app=<id>#app-apple-postbacks`, opens it here.

## Purchases

Use one source per app: [RevenueCat](/sdk/revenue/#revenuecat), or the [stores](/dashboard/apps/#store-notifications) themselves.

## Your tools

- **Webhooks**: this app's webhooks and the account's. See [Webhooks](/dashboard/apps/#webhooks).
- **AI assistants**: for the whole account. The card opens [Settings](/dashboard/settings/#connected-apps).

## Who can do what

- **Owners** and **members** change everything here.
- **Viewers** see the cards and can't change anything. What only members may see says so.
- In a **test environment**, Meta and TikTok can't be connected: results go out from your live environment only. Apple ad reports show in your live environment only too.
