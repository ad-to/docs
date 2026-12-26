---
title: Reports
description: The Reports screen compares chosen links, or whole link groups of any size, side by side over a period, with filters such as country and platform, a chart with a line per link, a table, a split by any dimension, CSV, and saved reports the team can open again.
sidebar:
  order: 2
---

The Reports screen, at https://dashboard.adto.app/dashboard/reports, compares the links you choose. Its intro reads "Compare links side by side: pick the links, a period and filters such as country or platform, and save the report to open it again with fresh numbers." A report is saved under a name, and opening it again runs it on fresh numbers. The links list's **Compare** opens a report too (see [Links](/dashboard/links/#compare)).

## The list

The list shows each saved report you may see:

| Column | What it shows |
|---|---|
| **Report** | Its name, which opens it, and **Private** when only its creator sees it |
| **Links** | How many links it compares, or its groups, such as `1 group` or `2 groups + 3` |
| **Period** | Its period, such as **Last 30 days** |
| **Made by** | **You**, or the teammate's email |
| **Changed** | When it was last saved |

**New report**, in the top bar, opens an empty one, as does **Report** in the **Create** menu at the top of every dashboard page. On Free and Starter, a count such as `2 of 3 saved` shows how many reports the plan keeps (Free 3, Starter 10; Growth and Scale any number). With the plan's reports all saved, a notice says so. Comparing links without saving still works.

## A report

### What it compares

**Links.** A report compares up to 100 links you choose one by one, and up to 20 whole [link groups](/dashboard/links/#groups) of any size. **Choose links** opens a list of the account's links with a search by slug, name, label, campaign or group, and these shortcuts:
- **Top 10 by installs** and **Top 10 by clicks**, over the last year, temporary links included;
- **Every link of a campaign…**: past 100 links, the 100 with the most installs over the last year;
- **Add a whole group…**: the group joins as one chip with its number of links, however many it holds. Its links show ticked, marked **in group**. Links you chose one by one stay chosen, so one that leaves the group later stays in the report. A group whose links are all deleted is offered too, marked **all deleted**.

A group is read each time the report runs: a link added to the group later is in the report, and one taken out leaves it. Its deleted links keep their numbers. To compare more than 100 links, put them in a group. A report compares at most 10,000 links in all; past that it says how many its groups hold and shows no numbers until you remove a group.

Temporary links are listed too. **Show deleted links** adds deleted ones, which keep their numbers. A link chosen one by one shows as a chip with its colour on the chart; a group shows as a dark chip. × removes either.

**Period:**
- **Today** or **Yesterday**, charted by the hour;
- **Last 7**, **30**, **90** or **365 days**, **This month** or **Last month**;
- **Custom dates…**, with a start and an end day (at most 366 days).

A preset is counted from the day the report runs, so a saved **Last 30 days** always shows the latest 30 days. The days follow the report's time zone, which is the zone of the person who made it (shown under its name), so everyone on the team sees the same numbers.

**Metrics:** **Clicks**, **Installs** (new installs: first installs and [reinstalls after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install)), **Reinstalls**, **App opens**, **Leads** (each person once, for the [app's lead event](/dashboard/apps/#lead-event), named beside the word), **Purchases** (purchases with positive revenue, including those later refunded), **Trials** ([free trials](/sdk/revenue/#free-trials) started), **Trial conversions** (trials that turned into a paid purchase, counted on the day of that payment), **Revenue** and **LTV** (net revenue to date per new install of the period). Click one to show or hide it; at least one stays on. A new report starts with **Clicks**, **Installs**, **App opens**, **Leads**, **Purchases**, **Trials** and **Revenue**. A saved report keeps the metrics it was saved with.

**Add event**, after the metrics, adds any event your app, website or server sends, up to 10 in a report. The list shows the app's events with their counts, and you can choose several. Type to search, or type the exact name of an event that has not arrived yet. The events are added when the list closes; × removes one.

Each event has two numbers:
- **Times:** how often it happened in the period. If one person does it three times, it counts three times. It counts for a link the same way leads and purchases do.
- **People:** how many different people did it. A person is the customer; without a customer ID, the install; without an install, the website visitor's tap. An event with none of these adds to the times only.

People do not add up. Someone who did an event through two links is one person in each link's row and one person in the total, so the total can be smaller than the sum of the rows.

You can also add the event that counts as a lead. The numbers differ: **Leads** counts each person once, the first time only, and the event counts every time.

**Filters:** **Add filter** opens two pickers.
- **The first picks what to filter:** platform, country, campaign, a UTM, city, OS version, channel, install store, or any other of [the analytics dimensions](/api/admin-api/#the-analytics-query). Type to search.
- **The second picks its values,** several at once. It lists the values seen in the last year, most taps first:
  - countries by name with their codes;
  - platforms as iOS, Android, Desktop and Other;
  - **Not set** for links that carried no value.

  For a value not seen yet, such as a campaign about to start, type it in. **Done** closes the list; **Add** applies the filter.

A filter keeps only the values chosen. Click its chip to change it; × removes it. A filter made through the API can leave values out instead; its chip then reads "not".

**Split the links by**, a picker of the same dimensions, adds a table of each link split by one dimension, such as platform or country. **Sign-up method** splits what a customer did, such as leads, purchases and revenue, by how that customer first signed up, with **Unknown** for the rest; clicks, installs, opens and LTV show **—**.

### What it shows

- **Totals** show each metric over all the report's links. When you choose both clicks and installs, **Conversion** shows attributed new installs divided by clicks. With **Trials** shown, **Trial conversion** is the percent of the period's trials that have converted by now; against a previous period it changes in points. An event shows its times, with its people below.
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
