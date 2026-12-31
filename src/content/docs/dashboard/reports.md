---
title: Reports
description: The Reports screen compares chosen links, whole link groups or campaigns side by side over a period, with filters such as country and platform, a chart with a line per link, a table, a split by any dimension, CSV, and saved reports the team can open again.
sidebar:
  order: 2
---

The Reports screen, at https://dashboard.adto.app/dashboard/reports, compares the links or the campaigns you choose. Its intro reads "Compare links or campaigns side by side: pick them, a period and filters such as country or platform, and save the report to open it again with fresh numbers." A report is saved under a name, and opening it again runs it on fresh numbers. The links list's **Compare** opens a report too (see [Links](/dashboard/links/#compare)).

## The list

The list shows each saved report you may see:

| Column | What it shows |
|---|---|
| **Report** | Its name, which opens it, and **Private** when only its creator sees it |
| **Compares** | What it compares, such as `12 links`, `3 campaigns`, `1 group` or `2 groups + 3 links` |
| **Period** | Its period, such as **Last 30 days** |
| **Made by** | **You**, or the teammate's email |
| **Changed** | When it was last saved |

**New report**, in the top bar, opens an empty one, as does **Report** in the **Create** menu at the top of every dashboard page. On Free and Starter, a count such as `2 of 3 saved` shows how many reports the plan keeps (Free 3, Starter 10; Growth and Scale any number). With the plan's reports all saved, a notice says so. Comparing without saving still works.

## A report

### What it compares

A report compares **Links** or **Campaigns**, chosen under **Comparing**. A saved report keeps one of the two. Switching keeps your other choice while the page is open, and a note says so; saving stores only the kind shown.

**Links.** A report compares up to 100 links you choose one by one, and up to 20 whole [link groups](/dashboard/links/#groups) of any size. **Choose links** opens a list of the account's links with a search by slug, name, label, campaign or group, and these shortcuts:
- **Top 10 by installs** and **Top 10 by clicks**, over the last year, temporary links included;
- **Every link of a campaign…**: past 100 links, the 100 with the most installs over the last year;
- **Add a whole group…**: the group joins as one chip with its number of links, however many it holds. Its links show ticked, marked **in group**. Links you chose one by one stay chosen, so one that leaves the group later stays in the report. A group whose links are all deleted is offered too, marked **all deleted**.

A group is read each time the report runs: a link added to the group later is in the report, and one taken out leaves it. Its deleted links keep their numbers. To compare more than 100 links, put them in a group. A report compares at most 10,000 links in all; past that it says how many its groups hold and shows no numbers until you remove a group.

Temporary links are listed too. **Show deleted links** adds deleted ones, which keep their numbers. A link chosen one by one shows as a chip with its colour on the chart; a group shows as a dark chip. × removes either.

**Campaigns.** A report compares up to 100 campaigns. A campaign is a platform and a name, so one name on Meta and on TikTok is two campaigns, each shown with its platform's mark. It includes the campaigns an ad network reports for installs that no AdTo link brought. **Choose campaigns** lists the campaigns of the last year with their installs, with:
- **Top 10 by installs**;
- a button for each platform you have, to list only those;
- a search by name or platform.

[How AdTo reads a campaign](#how-adto-reads-a-campaign) says where the platform and the name come from.

**Period:**
- **Today** or **Yesterday**, charted by the hour;
- **Last 7**, **30**, **90** or **365 days**, **This month** or **Last month**;
- **Custom dates…**, with a start and an end day (at most 366 days).

A preset is counted from the day the report runs, so a saved **Last 30 days** always shows the latest 30 days. The days follow the report's time zone, which is the zone of the person who made it (shown under its name), so everyone on the team sees the same numbers.

**Metrics:** **Clicks**, **Installs** (new installs: first installs and [reinstalls after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install)), **Reinstalls**, **App opens**, **Leads** (each person once, for the [app's lead event](/dashboard/apps/#lead-event), named beside the word), **Purchases** (purchases with positive revenue, including those later refunded), **Trials** ([free trials](/sdk/revenue/#free-trials) started), **Trial conversions** (trials that turned into a paid purchase, counted on the day of that payment), **Revenue** and **LTV** (net revenue to date per new install of the period). Click one to show or hide it; at least one stays on. A new report starts with **Clicks**, **Installs**, **App opens**, **Leads**, **Purchases**, **Trials** and **Revenue**. A saved report keeps the metrics it was saved with.

**Trial conversion**, shown with **Trials**, is the percent of trials that ended in the period and turned into a paid purchase. By day, a trial counts on the day it ended. Trials still running are shown beside the rate, not in it. A campaign whose trials all still run shows **—**. Some end dates can be [estimates](/sdk/revenue/#free-trials).

**Add event**, after the metrics, adds any event your app, website or server sends, up to 10 in a report. The list shows the app's events with their counts, and you can choose several. Type to search, or type the exact name of an event that has not arrived yet. The events are added when the list closes; × removes one.

Each event has two numbers:
- **Times:** how often it happened in the period. If one person does it three times, it counts three times. It counts for a link the same way leads and purchases do.
- **People:** how many different people did it. A person is the customer; without a customer ID, the install; without an install, the website visitor's tap. An event with none of these adds to the times only.

People do not add up. Someone who did an event through two links is one person in each link's row and one person in the total, so the total can be smaller than the sum of the rows.

You can also add the event that counts as a lead. The numbers differ: **Leads** counts each person once, the first time only, and the event counts every time.

**Filters:** **Add filter** opens two pickers.
- **The first picks what to filter:** campaign, ad platform, placement, platform, country, a UTM, city, OS version, channel, install store, or any other of [the analytics dimensions](/api/admin-api/#the-analytics-query). Type to search.
- **The second picks its values,** several at once. It lists the values seen in the last year, most taps first:
  - countries by name with their codes;
  - platforms as iOS, Android, Desktop and Other;
  - **Not set** for links that carried no value.

  For a value not seen yet, such as a `utm_campaign` about to start, type it in. A Meta placement can be typed by its name, such as **Facebook Stories**, or by its value. A **Campaign** or **Ad platform** is picked from the list. **Done** closes the list; **Add** applies the filter.

A filter keeps only the values chosen. Click its chip to change it; × removes it. A filter made through the API can leave values out instead; its chip then reads "not".

**Split by**, a picker of the same dimensions, adds a table of each link or campaign split by one dimension, such as platform or country. A campaign report cannot be split by campaign. **Sign-up method** splits what a customer did, such as leads, purchases and revenue, by how that customer first signed up, with **Unknown** for the rest; clicks, installs, opens and LTV show **—**.

### What it shows

A report of campaigns shows the same, with a line and a row per campaign where this says link. A campaign with no AdTo link has no clicks, so it has no **Conv.** either; a line under the table says so. A new campaign report charts installs first. In **CSV** a campaign is two columns, `platform` and `campaign`, and `campaign_name` when a name is known for an ID. See also [Spend](#spend).

- **Totals** show each metric over all the report's links. When you choose both clicks and installs, **Conversion** shows attributed new installs divided by clicks. With **Trials** shown, **Trial conversion** is there too; against a previous period it changes in points. An event shows its times, with its people below.
- **The chart:** one line per link for one metric; the tabs above it switch the metric. It draws the 10 links with the most of that metric; the others are grey on the chips and the table, and a note gives their sum. For an event it draws the times.
- **The table:** one row per link with each metric, **Conv.**, **Trial conv.** (with Trials shown) and **Share** (the link's part of the first metric that adds up across links; LTV, an average per install, has none, so a report of LTV alone has no Share).
  - Click a metric header to sort by it. The calculated rate and share columns do not sort.
  - An event's column shows its times, with its people below, and sorts by times.
  - Shading marks the larger numbers in each column.
  - The last row totals every link.
  - A link with nothing in the period shows zeros.
- **By {dimension}:** the split, each link's rows together. It draws the first 1,000 rows; **Show all** draws the rest, and its own **CSV** downloads every row.

**CSV** downloads the table. An event has two columns, its times and its people.

### The previous period

The totals, chart and table compare your dates with the same number of days immediately before them, in the report's time zone.

- **Running periods** stop the comparison at the same local time. At 14:05, **Today** compares with yesterday up to 14:05. On the 14th, **This month** compares with the 14 days before the start of the month, up to 14:05 on the last day. **Yesterday**, **Last month** and other finished periods compare whole days.
- **Totals** show the change and the earlier value, such as "+43.2% from 6,985". **Conversion** uses [percentage points](/dashboard/overview/#how-deltas-work). **LTV** compares two groups of new installs. The earlier group has had longer to earn revenue.
- **The chart** draws a lighter dashed line for each of the current period's top links. The lines pair matching days or hours. Select **Previous period** to hide or show them. The caption gives the dates. Hover over the chart to see both numbers.
- **The table** shows changes under each metric and in the totals row. Hover over a change for the previous value. A metric that went from zero to a nonzero value reads **new**. Two zeros show no change label. **Conv.** and **Share** show percentage points when both rates are available. A missing denominator gives no rate. The split by dimension has no comparison.

If the previous period starts before the data your account keeps, a note above the totals warns that the comparison may be incomplete.

### How AdTo reads a campaign

The **name** is the first of these:
1. the campaign of the [ad network](/api/clicks-and-installs/#ad-networks) that has the install (its name, else its id);
2. the tap's `utm_campaign`, unless it is blank or a placeholder the ad platform never filled in, such as `{{campaign.name}}`, `{campaignid}` or `__CAMPAIGN_NAME__`;
3. the link's **Campaign**, or the tap's `adto_campaign`.

The **platform** is the first of these:
1. the ad network that has the install (Apple Ads or Meta);
2. a click id only ads set on the tap: `gclid`, `gbraid` and `wbraid` mean Google, `ttclid` TikTok, `sccid` Snapchat, `twclid` X, `li_fat_id` LinkedIn;
3. a known `utm_source`, in any case, such as `fb`, `ig`, `an` or `meta` for Meta, `google` or `youtube` for Google, `tiktok`, `snapchat`, `twitter`, `linkedin` or `apple_search_ads`;
4. Meta, when the tap has an `fbclid` and no `utm_source`;
5. else the `utm_source` itself, such as `newsletter`, or **Other** when there is none.

`utm_medium` plays no part, so one campaign tagged `fb`, `ig` and `an` is one campaign on Meta.

A campaign that some ads tag by its ID and others by its name is one campaign, `<platform>:<ID>`, once AdTo has the ID and the name: from your ad account for Meta, or from an [imported spend file](#import-spend). A name that two campaigns share stays apart from both. A Meta ID shows the campaign's name once AdTo knows it.

### How AdTo reads a placement

**Placement** is where the ad was shown. It is the first of these:
1. the placement the [ad network](/api/clicks-and-installs/#ad-networks) that has the install names. Meta can name it; Apple Ads installs have none;
2. the tapped URL's [`placement`](/links/url-parameters/#placement).

A row with neither reads **Not set**, and an install that no link or ad network brought is organic.

- Meta's placements show in words, such as **Instagram Stories** or **Facebook Feed**. Any other value shows in lower case, however it was sent. The CSV and the API have the value itself, `instagram_stories`.
- Upper and lower case are the same placement.
- Taps from before AdTo kept placements read **Not set**, and so does a tap the SDK reports when a link opens the app directly.

### Saving and sharing

- **Save** stores the report. A new one needs a name, typed in the **Name** field above the settings; the top bar shows it.
- **Team** or **Only me** sets who sees it. A team report is everyone's in the account. Only its creator sees a private one, and the owner sees it listed and may delete it.
- **Save as copy** saves the settings as a new report of your own.
- **Delete** is there for the report's creator and for the owner.

**Who can do what:**
- **Viewers** and **support sessions** open and change a report's settings to look, but do not save.
- **Members** save, and edit their own and team reports.
- **Only the creator** changes who sees one.

The numbers come from the same queries as the Overview's [Breakdown](/dashboard/overview/), so they agree with it for the same period and filters. A period that starts before the data your account keeps says so above the totals.

## Every link by one dimension

**See all in Reports**, under [Where clicks come from](/dashboard/overview/#where-clicks-come-from) on the Overview, opens a report of all your links, split by the site or app each click came from. It covers the Overview's range in the same UTC days, so its names and numbers are the card's, and it lists up to 1,000 sites, each with its clicks, installs, reinstalls, conversion, app opens, leads, revenue and LTV.

**By** changes the dimension, filter chips keep values or leave them out, and **Export CSV** downloads the table, as in the Overview's [Breakdown](/dashboard/overview/#breakdown). This report is not saved. To keep one, start a **New report**, choose its links and pick **Site or app** under **Split by**. **Site or app** is also a filter of any report. **Referrer**, beside it, is the address as it arrived.

## Spend

A report of campaigns shows what they cost. There is nothing to switch on: **Spend** appears when a compared campaign is Meta's and AdTo reads its spend from an ad account you selected when you [connected Meta](/guides/send-installs-to-meta/), or when you have [imported spend](#import-spend) and a compared campaign has a name. A report of links has none, because one campaign can use many links.

Spend is the first column, and the table starts with the most spent. These columns come with it:

| Column | Shown with | What it is |
|---|---|---|
| **Cost / install** | Installs | Spend ÷ new installs. AdTo counts only the installs it can credit to the campaign, so this can be higher than the cost the ad network shows |
| **Cost / lead** | Leads | Spend ÷ leads, for the [lead event](/dashboard/apps/#lead-event) |
| **Cost / trial** | Trials | Spend ÷ free trials, in an account that has had a trial |
| **ROAS** | Revenue | Revenue from new installs ÷ spend |
| **Predicted ROAS** | Revenue | What ROAS is likely to be once running free trials have ended. See [Predicted ROAS](#predicted-roas) |
| **Cost / paying customer** | Revenue | Spend ÷ people who installed in the period and have paid so far |
| **Revenue from new installs** | Revenue | Revenue so far from people who installed in the period, also when they paid after it |

Revenue here has refunds taken off, but not store fees. Amounts are in your account's currency.

- A number that is not known shows **—**, with the reason on hover, never 0. When only some campaigns have a known spend, a line under the table says how many, and costs and ROAS use only those.
- A campaign's cost counts from the first day AdTo saw something from it, such as a tap or an install.
- Spend is by day and by campaign. The chart has no spend by the hour, the split by another dimension has none, and a filter by anything but campaign or ad platform leaves it unknown.
- A campaign's results are what AdTo credits to it, so they can differ from what the ad network shows.

### Predicted ROAS

ROAS counts a free trial as nothing until it is paid, so a campaign that started a few days ago looks worse than it will be. When people from your campaigns still have a trial running, the ROAS card also shows **Predicted**, and the table has a **Predicted ROAS** column. ROAS itself doesn't change.

AdTo looks at your own free trials that ended in the last 90 days. For each running trial it takes the past ones from the same store and country, for the same product, that had run as long and were also still set to renew. The share of those that paid is the chance, and their average first payment is the amount. Where you have few such trials, all your trials in that store, or in your account, count for more. A trial whose renewal is switched off is compared with all your past trials that were switched off by the same age. The expected payments are added to the revenue from new installs, and the sum is divided by spend.

It is an estimate, and it leaves out:

- Renewals: only the first payment after a trial counts.
- Store fees, as in ROAS.
- Refunds that come later.

What you see depends on how much there is to go on:

| You see | When |
|---|---|
| One number, such as `0.37×` | 30 or more trials are running. Hover it for the range that about 8 in 10 results are in |
| A range, such as `0.2–0.55×` | Fewer than 30 are running, so one number would say too much |
| **Not enough ended trials yet** | Fewer than 100 of your trials ended in the last 90 days, or fewer than 10 of them were paid |
| **The prediction could not be worked out** | AdTo could not read your trials this time. ROAS is not affected. Load the report again |
| Nothing | No trial from these campaigns is running, or ROAS isn't known |

Beside it is how many trials are still running, and how many of those have their renewal switched off. A prediction covers the whole period, so days and the previous period have none.

### Import spend

For networks AdTo doesn't read spend from, such as TikTok, Snapchat, Google Ads, Apple Ads or X, upload what your campaigns cost. Open a report, choose **Campaigns** under **Comparing**, and choose **Import spend**. Or open the network in [Integrations](/dashboard/integrations/#costs) and choose **Import costs**. Members and owners can import.

The file is a CSV (UTF-8) with these columns, in any order:

| Column | Value |
|---|---|
| `day` | `YYYY-MM-DD` |
| `network` | For example `TikTok` or `Google Ads` |
| `campaign_id`, `campaign_name` | At least one. Use IDs where you can, because names can change |
| `spend` | A number with a dot, such as `1234.56` |
| `currency` | ISO code, such as `USD` |

If a spreadsheet turned your IDs into numbers like `1.2E17`, or replaced their last digits with zeros, export the file from the ad network again and open the ID column as text. If an ID really ends in 00, leave `campaign_id` empty and give the name.

A file can be up to 1 MB and 10,000 lines. If any line is wrong, nothing is imported. AdTo keeps up to 100 imports, so import longer periods in one file.

For each network, the days from the first to the last one in the file count as imported. A campaign with no line on one of those days spent nothing, unless an earlier import has it. Put all your ad accounts of a network in one file. Before you import, the preview lists campaigns from earlier files that this one leaves out.

A day counts once it is imported after it ended, by the date where you choose the file. Export the file after its last day ended in your ad account's time zone. A line for today shows as spend so far, only for today, so import that day again once it is over. A line imported before its day ended stays unknown until you import it again.

A campaign's cost counts from the first day AdTo saw a tap or an install of it. A campaign with none yet is not counted. If a report covers a day that no file covers, its spend shows as unknown. Today is the exception: a longer period shows spend up to yesterday but counts today's installs, so its costs read a little low.

Importing a day again replaces the older value. Deleting an import brings the older value back. Campaigns match by ID, or by a name that only one campaign on that network has. If AdTo reads your Meta spend, leave Meta out of the file: those lines are refused.
