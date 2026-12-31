---
title: Overview
description: Every KPI, chart and panel on the dashboard's Overview screen, with the exact definition the server uses for each number.
sidebar:
  order: 1
---

The Overview is the first screen after you sign in, at https://dashboard.adto.app/dashboard. It shows clicks, installs, conversion, revenue and attribution quality for your whole account, over one of three time ranges, and refreshes itself every minute while it is on screen.

Every number on this page is defined below exactly as the server computes it. Several of them do not reconcile with each other by design; the last section lists those cases.

## Tabs

The top bar reads **Overview**, with five tabs under it. The open tab is part of the address (`?tab=sources`), so a tab can be linked to; **Summary** is the default.

| Tab | What it holds |
|---|---|
| **Summary** | Four [KPI tiles](#kpi-tiles) and the [chart](#the-summary-chart) |
| **Sources** | [Installs by campaign](#installs-by-campaign), [Installs by source](#installs-by-source), [Where clicks come from](#where-clicks-come-from) and [Breakdown](#breakdown) |
| **Audience** | [Platforms](#platforms), [Top countries](#top-countries), [Retention](#retention), [Top devices](#top-devices), [Carriers](#carriers) and [Connectivity at install](#connectivity-at-install) |
| **Quality** | [How installs were matched](#how-installs-were-matched), [Match confidence & referrer health](#match-confidence--referrer-health) and [Apple Search Ads](#apple-search-ads) |
| **Activity** | [Recent events](#recent-events) and [Recent installs](#recent-installs) |

## Controls

Every tab opens with the [setup banner](#setup-banner), when there is a step left, and a date bar.

| Control | What it does |
|---|---|
| **Date range**: **7 days**, **30 days**, **90 days** | Selects the time range for every tab. The default is **7 days**. Every range is whole calendar days in UTC, today included: **7 days** starts at midnight UTC 6 days ago, **30 days** 29 days ago and **90 days** 89 days ago. The totals come from the daily rollups, so only today's rows are read row by row (see [Scheduled jobs](/guides/scheduled-jobs-and-retention/#daily-rollups-both-triggers)). |
| **Window** | The dates the range covers, such as "Nov 20 – Nov 26 UTC · against Nov 13 – Nov 19, to 14:05": the window, and the [previous period](#how-deltas-work) every tile is compared with. |
| Live refresh | "Live · updates every minute", at the end of the date bar. Every minute the page reloads the overview numbers, but only while its tab is on screen. A hidden tab does not refresh; coming back to it refreshes at once when the last refresh is a minute old. The recent events load each time the **Activity** tab opens, and the match-confidence read-out when the **Quality** tab opens or the range changes; neither takes part in the minute refresh. |
| **Set up with your agent** | In the top bar, on wide screens. Copies the prompt `Read https://adto.app/SKILL.md and help me get started with AdTo` to the clipboard. The label reads "Prompt copied — paste it into your agent" for two seconds. If the clipboard is blocked, a browser prompt shows the text instead. See [Automation and agents](/guides/automation-and-agents/). |

While the overview loads, four gray placeholder tiles show. If the overview request fails, a red alert with the server's error message replaces the tab's content under the date bar. If only the match-confidence request fails, that panel says so and the rest of the Quality tab still renders. If the recent-events request fails, the Recent events card shows its empty state.

## Setup banner

While an app still has setup steps left, a banner at the top of every tab, above the date bar, names the next one from the app's [Are we live yet?](/dashboard/apps/#are-we-live-yet) checklist, for example "Next step for My App: Save the app’s identifiers.", with the step's hint, how many steps are done, a link to the rest, and a button to where the step is done:

| Step | Button |
|---|---|
| Save the app's identifiers, Fix the Universal Links file, Fix the App Links file | **Open iOS settings** or **Open Android settings**: the app's editor opens at that section with the cursor in its first empty field |
| Install the SDK | **Install the SDK** ([Installation](/sdk/installation/), in a new tab) |
| Tap a link | **Open your links** |
| Register a first install | **Initialize the SDK** ([Initialize and handle links](/sdk/initialize-and-handle-links/)) |
| Attribute a first install to a link | **Test attribution** ([Testing](/sdk/testing/)) |
| Send a first event | **Send events** ([Events](/sdk/events/)) |

An account with no app sees **Register your app** instead. With several apps, the banner checks the first five in the order the Apps screen lists them and shows the first one with a step left. The optional webhook step is never shown.

**Later** hides the step for three days. Once the app has an install, the SDK, attributed-install and event steps show **Hide** instead, which hides that step for that app for good and moves on to the next one: a live app may never do them (an older SDK build that does not report its version, no install from a link yet, no events sent). Identifier and file steps always come back after three days, because links do not open the app until they pass. Hidden steps are remembered in this browser only.

Viewers do not see the banner. If loading it fails, the Overview shows without it.

## How deltas work

Each KPI tile shows its change and the previous period's number. For example, a tile might read "+9.4% from 2,325 the previous 7 days". Hover over the comparison for the dates.

Both periods include the same number of UTC days, with the last day counted up to the same time. At 14:05 UTC on Nov 26, **7 days** compares Nov 20 at midnight through Nov 26 at 14:05 with Nov 13 at midnight through Nov 19 at 14:05. The rest of Nov 19 falls outside both periods. Counting those extra hours would make steady traffic look like a drop each morning.

- For counts and revenue, the change is `(current − previous) ÷ abs(previous) × 100`, rounded to one decimal. A smaller net loss counts as an increase.
- When a count or revenue was zero, the tile shows the earlier zero without a percentage change. If both values are zero, it shows **0%**.
- An up arrow with a green `+` means an increase. A down arrow with a red `−` means a decrease. A gray zero with no arrow means no change.
- **Conversion** shows the difference between the two displayed rates in percentage points. A rise from 43.3% to 46.4% reads **+3.1 pts**.
- For the last day of the previous period, AdTo counts raw rows up to the cutoff. Once [retention](/guides/scheduled-jobs-and-retention/) has removed those rows, the tiles use the same fraction of the daily total as the fraction of the day elapsed. At noon they count half the day. AdTo rounds counts to whole numbers and revenue to two decimal places.
- **Unique visitors** of the previous period need the visitor hashes of the clicks, so they read low once retention has deleted that period's raw clicks.

## KPI tiles

**Summary** shows four tiles, by default **Clicks**, **Installs**, **Opens** and **Revenue**. The pencil on a tile lists the ten KPIs below; picking one shows it in that tile, and a KPI already in another tile is marked "shown". The choice is kept in this browser only.

Selecting a tile charts its metric in [the chart](#the-summary-chart) under the tiles, and an orange dot marks the tile. **Unique visitors** and **Referrals** have no chart, so their tiles cannot be selected.

Counts use the server's own timestamps, so an install counts in the window in which the SDK reported it, not when the device installed the app.

| Tile | Caption | What the number is |
|---|---|---|
| **Clicks** | | Every click in the window: web taps on your links plus clicks reported by the SDK. Requests from bots never create a click. |
| **Unique visitors** | | The number of distinct hashed IP addresses among those clicks. It counts IP addresses, not devices or people: two phones on one Wi-Fi network are one visitor, and one phone that moves from Wi-Fi to cellular is two. |
| **Installs** | `new installs · {n} attributed · {n} flagged` | New installs reported in the window: first installs (on a device the server had not seen install the app before) and [reinstalls after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install). "Attributed" is the subset the server matched to a click; "flagged" (shown when any) the ones that tripped a [fraud rule](/start/fraud-rules/). App updates are not installs: when an existing user updates into your first build with AdTo, the SDK reports the install as an app update. A [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) is a new install. When the window has any app updates, a second line reads `{n} app updates by existing users, not counted`. |
| **Reinstalls** | `on a device that had the app before` | Reinstalls reported in the window: the server had seen the device install the app before, or the SDK found its own first-install date on the device. They go through the same matching as any other install and are counted here instead of under Installs. A [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) is the exception: it counts under Installs, not here. |
| **Conversion** | `attributed installs ÷ clicks` | Attributed new installs divided by clicks, as a percentage with one decimal. Organic installs had no tap to convert, so they are left out. |
| **Revenue** | `tracked conversions` | Net revenue of the window: purchases minus refunds, each converted into your revenue currency (Settings) with the exchange rate of its day. Amounts whose rate is not known yet count as 0 until the daily conversion run. |
| **Leads** | `each person once` | People who sent the [app's lead event](/dashboard/apps/#lead-event) for the first time in the window. The tile names the event, as in **Leads (signup)**, and its menu links to the setting. With `signup`, the automatic signup lead is recorded only on a first install, never on a reinstall (one that counts as a new install included) or an app update, so existing users signing in after an update do not count. |
| **Trials** | `free trials started · {n} paid this period`, then `{n} of {n} ended trials paid ({n}%) · {n} still running` | [Free trials](/sdk/revenue/#free-trials) started in the window, linked or not. The second line is the trial conversion rate: of the trials that ended in the window, the percent that paid. Trials still running are left out of it. Some end dates can be [estimates](/sdk/revenue/#free-trials). Not shown by default; pick it with the pencil. |
| **Opens** | `link re-opened the installed app` | App opens in the window: times a link opened an already installed app, as reported by the SDK. |
| **Referrals** | `referred users who signed up` | Referrals recorded in the window whose referred user signed up (status `converted`). See [Referral programs](/guides/referral-programs/). |

## The Summary chart

Under the tiles, a chart of one metric per day: one point per calendar day in UTC of the range, today included, so it covers the same days as the tiles. Days with nothing show 0. Labels are short dates such as "Oct 3". It reads the raw rows through [the analytics query](/api/admin-api/#the-analytics-query), as [Breakdown](#breakdown) does.

With **Compare by** set to **Nothing**, a dashed gray line draws the [previous period](#how-deltas-work), each day against the day as many days earlier: on **7 days**, Nov 26 lines up with Nov 19. Its last day stops at the same time of day as today. Hover a day to see both numbers, the previous one as "Previous period (Nov 19)". The legend under the chart reads "Clicks 2,544" for the current line and "Previous period Nov 13 – Nov 19, to 14:05 UTC" for the dashed one. With a comparison dimension there is no dashed line, since five lines of each period would not read.

| Control | What it does |
|---|---|
| **Show** | The metric: **Clicks** (the default), **Installs** (new installs), **Reinstalls**, **Opens**, **Conversion** (attributed installs ÷ clicks of each day), **Leads**, **Trials** or **Revenue**. Selecting a tile picks its metric here too. |
| **Compare by** | **Nothing**, or any dimension [Breakdown](#breakdown) offers that the metric has data for. **Region**, **City** and **Browser** are stored on taps only, so Installs, Reinstalls, Leads, Trials and Revenue don't list them. The chart then draws the 5 largest values of that dimension over the window as lines, orange first, with a legend of each value and its total (no total for Conversion). When there are more, a note says "The 5 largest {dimension} values are shown." |
| **Add filter** | Opens a panel: **Filter on** (a dimension), **Values** (one or more of its values, searchable), then **Keep these** or **Leave these out**, and **Add filter**. Each filter becomes a chip such as "Country is EG, SA" or "Platform is not Desktop"; **×** removes it. One filter per dimension: adding another for the same dimension replaces it. Filters stay while you change the metric or the comparison, but are not saved. |

Empty state, over the chart: "Nothing in this window. Try a longer range.", or "Nothing in this window with these filters. Try a longer range or remove a filter."

## Sources tab

### Installs by campaign

One row per campaign and platform: the platform's mark, the full name, its new installs, and a bar of new installs and, lighter, reinstalls. The line under the bar names the ad network when the platform's mark does not already say it, the conversion rate (new installs ÷ clicks; left out for a bucket with no clicks), the reinstalls, what the campaign [spent](/dashboard/reports/#spend) and the cost per install where AdTo knows them, and the installs flagged for fraud, each when there is one.

- Each attributed install is grouped by the platform and campaign of the click it was matched to, read as [Reports reads a campaign](/dashboard/reports/#how-adto-reads-a-campaign): the click's `utm_campaign`, else the link's **Campaign**. One name on two platforms is two rows. `(direct)` collects matched clicks that carried neither. A reinstall counts under a campaign only when a new tap won it; one routed to its first install's click is `Organic`.
- `Organic` collects installs that were not matched to any click. It has 0 clicks, so it never shows a conversion rate.
- An install an [ad network](/api/clicks-and-installs/#ad-networks) has counts under that network's campaign instead of `Organic`. The network has it when Apple Ads attributed it or Meta's install referrer named the ad. The campaign is its name, or its id when there is no name (Apple Ads sends ids only), or **No campaign** when the network named none. It shares a row with the links' clicks and installs of the same platform and name.
- Clicks are grouped the same way by their own platform and campaign, so a campaign with clicks but no installs still appears, with a bar of 0.
- Conversion per bucket is new installs from a link ÷ clicks, one decimal.
- The list shows the top 8 buckets, sorted by new installs, then clicks.
- A Meta campaign with iPhone taps also shows what App Store Connect calls it, as **App Store:** and the name, when the app has a [provider token](/dashboard/apps/#app-store-campaign-counts).
- A row adds **flagged for fraud** when any: new installs from a tap on that campaign that tripped a [fraud rule](/start/fraud-rules/), whether credited or not. An install whose credit a blocked rule withheld is counted under `Organic` for installs but under its tap's campaign here, so a campaign that only draws fraud still shows it. If an ad network has the withheld install, its installs count under the network instead of `Organic`. A flagged install with no tap counts under its ad network's campaign, else `Organic`.

See [URL parameters](/links/url-parameters/) for the values a tap carries.

#### Names of Meta campaigns

Links in Meta ads often carry IDs, as the [ad link](/dashboard/integrations/#ad-link) AdTo gives you does once Meta is connected: `utm_campaign={{campaign.id}}`, `utm_term={{adset.id}}`, `utm_content={{ad.id}}`. With an app [connected to Meta](/guides/send-installs-to-meta/#connect-to-meta) and your ad account selected in Meta's dialog, AdTo reads the names and shows them with the ID beside them, for past and new taps. They show here, in the chart's comparison, in Breakdown, filters and reports, on a customer's page and in an install's details.

The ID stays the value: two campaigns with one name are two rows, and filters, CSV files, webhooks and the API keep the ID. An ID without a name yet shows as it is. New IDs usually get their name within 30 minutes; a long history takes longer, the campaigns with the most taps first. A campaign renamed at Meta gets its new name within about a week.

### Installs by source

The clicks and installs grouped by the tap's `utm_source`, with no top-8 limit: the first 8 show, and **Show all** lists the rest. Rows have no conversion rate. An install an ad network has counts under the network's name, **Apple Ads** or **Meta**. That bar stays separate even when a link's `utm_source` has the same name.

### Where clicks come from

Subtitle: "The site or app each click came from."

The 8 sites and apps with the most clicks in the window, each with its clicks and its share of all clicks, not only of the rows shown. A share under 1% shows as `<1%`. The bars are of all clicks too. When some clicks came from ads, a bar's darker part is **From ads** and its lighter part **Other**. A click is from an ad when its `utm_medium` says it was bought, the rule of the [`paid` channel](/api/admin-api/#the-analytics-query).

- **A known network or service** is one row under its name, whatever address the click came from: `l.instagram.com` and `www.instagram.com` are **Instagram**, `t.co` and `twitter.com` are **X**, and Google's country domains are **Google**. Its Android app counts there too.
- **A part of a network with a use of its own** keeps its address, such as `business.facebook.com` or `adsmanager.facebook.com`. Gmail is a row of its own, not Google.
- **Any other site** is its host, without `www.`. AdTo stores only the origin of the referring page (`https://news.ycombinator.com`), never the full URL.
- **An Android app** AdTo doesn't know by name shows as its package.
- **Opened in the app** is a tap that opened your app right away, without a browser, so there is no page to name. The SDK reported it.
- **No referrer** is a tap in a browser that did not say where it came from: a message, an email, a QR code, an address typed in, or an app or a site that hides it. A tap that came from one of AdTo's own domains counts here too.

Under the rows is the number of all clicks in the window and how many came from other sites. The card counts the clicks AdTo still keeps one by one, so past your plan's data retention it can say fewer than the **Clicks** tile. **See all in Reports** opens [every site](/dashboard/reports/#every-link-by-one-dimension) with the same names and numbers. The card names the 5,000 most clicked addresses. Past that, a site can show fewer clicks here than in the report.

Empty state: "No clicks in this window."

## Breakdown

On the **Sources** tab, under the charts, **Breakdown** puts every metric side by side for one dimension: clicks, installs (new installs), reinstalls, conversion, opens, leads, revenue and LTV (the net revenue to date of the window's new installs, per install: what an install from that source has been worth so far; app revenue only, since a website purchase has no install), per link, campaign (a platform and a name, as in [Reports](/dashboard/reports/#how-adto-reads-a-campaign)), ad platform, placement ([where the ad was shown](/dashboard/reports/#how-adto-reads-a-placement)), link campaign (the link's **Campaign** field), country, platform, OS, language, referrer (the address as it arrived), site or app (the referrer by name, as in [Where clicks come from](#where-clicks-come-from)), channel (the referrer and UTM values read as one source: search, social, AI assistant, email and so on, listed under [the analytics query](/api/admin-api/#the-analytics-query)), UTM value, app version, match source, ad network and ad network campaign (the network that has the install, as on [Installs](/dashboard/installs/)), install store (the App Store, Google Play or another Android store), install source (what Google Play says brought an Android install: Instagram, a Google search, Gemini, an ad), routing rule (to compare A/B variants), page button (the button a visitor took on a link page), event source (the app, the website through `adto.js`, or a store) or sign-up method (how the customer first signed up) (the **By** menu). It covers the range selector's window, cut into days in your browser's time zone, and loads on its own rather than on the minute refresh.

- Click a value to keep only it. A chip appears above the table, "Country is GB"; click another value to add it to the chip.
- Hover a row and click **−** to leave that value out instead: "Country is not US". A chip keeps values or leaves them out, not both; picking the other way for the same dimension replaces it.
- Click **is** or **is not** on a chip to turn it around, **×** to remove it, **Clear** to remove them all. Chips stay when you change **By**, so you can keep Germany and break it down by campaign.
- `(organic)` is what no link brought, such as installs no tap won. It includes the installs an ad network has: pick **Ad network** under **By** to split those out. `(none)` is a link that carried no value for the dimension, such as a tap without a `utm_source`; **Campaign**, **Ad platform** and **Placement** write it **Not set**. By ad network, `(none)` is an install no network has. **Country** is the install's own, so organic installs and their revenue have one too; a payment whose install AdTo doesn't know takes the country RevenueCat names. **Region** and **City** are the tap's. A metric the dimension does not apply to shows `—`: taps have no app version, and only installs have a match source, an ad network, an install store or an install source. **Sign-up method** splits leads and revenue only, with an **Unknown** row for events whose customer's method is not known or that name no customer.
- An install counts under its winning tap's values, an event under the link it is credited to (the re-opening link inside its window, else the install's), the same rules as the [link stats](/dashboard/links/).

The table shows the 50 largest values by clicks. **Export CSV** downloads it with up to 1,000; **Raw rows…** downloads the clicks, installs, app opens or events of the window that pass the chips; the installs file has every install report, reinstalls and app updates included, and a chip the rows cannot have (clicks by match source) stops the download with a message. A file over 50,000 rows is written in the background when the deployment has an exports bucket: the card says so and turns into a download link, good for 7 days. See [Export raw data](/api/export/).

Breakdown reads the raw rows that your account keeps. The KPI tiles also use daily totals, which can outlast those rows. For **7**, **30** and **90 days**, both views include today. The tiles start each day at midnight UTC and Breakdown uses midnight in your browser's time zone. The day boundaries agree when your browser uses UTC. The [Admin API](/api/admin-api/#the-analytics-query) and the MCP `analytics` tool use the same query as Breakdown.

## Audience tab

One switch above **Platforms** and **Top countries** sets what both cards count: **Installs**, **Clicks** or **Customers**. It opens on **Installs**. The choice is kept in the address (`?by=clicks`, `?by=customers`), so it stays when you change the range or reload. Each card's subtitle says what it counts. The window is that of the range selector, in whole UTC days with today included.

| Choice | Counts | Country | Platform |
|---|---|---|---|
| **Installs** | New installs, as the **Installs** tile counts them, from a link or not | The install's | The install's OS |
| **Clicks** | Clicks in the window | The visitor's | The device that clicked |
| **Customers** | Customers first seen in the window, website sign-ups included | Their install's, or their first website sign-up's when they are known only from the website | Their install's OS; **Website** when they are known only from the website; **Unknown** when they have no install otherwise |

### Platforms

A donut by platform, with a legend reading `{percent} · {count}`: **iOS**, **Android**, **Desktop** and **Other**, and for customers also **Website** and **Unknown**.

For clicks, "Desktop" is any browser that does not identify as iPhone, iPad, iPod or Android. Safari on an iPad asking for desktop sites counts as iOS when the touch check identifies the iPad. The check runs when the app is set up for iOS or there is an iOS URL on the link, on any rule, or in `adto_redirect_ios` on the tapped URL. The normal rule match still decides which rule applies to the tap.

### Top countries

The ten countries with the most, each a flag and the country's name, with a bar, the number and its share of the whole; hover a row for the full name. An **Other countries** line holds the rest, when there is any. **Tor** and **Unknown** are rows like the countries: a visit through Tor has no country.

Empty states: "No new installs in this period.", "No clicks in this period.", "No customers first seen in this period."

The **Installs** numbers can differ a little from the tile, because each is kept for up to a minute on its own. When your account keeps its data for less time than the window, the installs and clicks of the deleted days still count, with the country **Unknown**. The Customers screen reads its dates in your time zone; with the same UTC days, its total is the same.

### Retention

On the **Audience** tab, under Platforms and Top countries, **Retention** answers "did the users stay?" for the installs of the last 90 days, whatever the range selector says. Two boxes filter it: **All links** or one link (installs credited to it), and **All platforms**, **iOS** or **Android**. The card loads on its own and does not take part in the minute refresh.

The cohort is the new installs that carry a device id; the other reinstalls and app updates are left out, and a device counts once, on the day of its earliest new install in the window.

A device is active on a day when AdTo received its daily ping, or an install or a batch of events sent with the SDK key. These are the [active days](/api/events-and-attribution/#post-apiv1device-ping) that monthly active users count. Retention also counts a day with a link open or a recorded event that carries the device id, whichever key sent it.

Days are calendar days in UTC. Day 1 is the UTC day after the install's, so an install at 23:30 that opens again at 00:30 is retained on day 1, and one that opens again at 23:50 the same day is not.

| Part | What it shows |
|---|---|
| **Day 1**, **Day 7**, **Day 30** | The share of installs at least that many days old that were active on that exact day after their install, with "{retained} of {installs} installs"; "no installs old enough yet" until one is |
| The weekly table | One row per install week (Monday to Sunday, UTC), newest first, with its installs, then for each of the next eight weeks the share active in that week, shaded darker from 10%, 30% and 60%. A week that has not started is `·`. Hover a cell for the counts. |
| The note under the table | How many installs carried no device id (the app turned collection off) and are not counted |

The figures read the raw rows, so they reach back as far as the retention window keeps them. See [Admin API](/api/admin-api/#analytics).

### Top devices

The top 8 device models among installs in the window that reported a model, with an install count. Models are stored lowercased. A model AdTo knows shows its marketing name with the code after it (`Samsung Galaxy S23 Ultra sm-s918b`, `iPhone 17 iphone18,3`), or the name alone when the SDK already sent the marketing name (`iPhone 17`); any other shows as `{model} · {manufacturer}`. Android names come from Google Play's supported-devices list, refreshed weekly for the models your installs report; iPhone names from a list in AdTo for the iPhone 8 to the iPhone 18 Pro Max. The count is first installs; when the model also had reinstalls the row adds `+{n} reinstalls`. App updates are left out.

Empty state: "No device data yet. Turn on the device tier in the SDK (`AdtoCollection.deviceTier`)." See [Device data and privacy](/sdk/device-data-and-privacy/).

### Carriers

Subtitle: "Mobile network codes (MCC/MNC), Android only."

The top 8 mobile carriers among installs that reported one, as `{mcc}/{mnc}` with an install count, reinstalls included and app updates left out. Only the Android SDK reports carrier codes.

Empty state: "No carrier data yet."

### Connectivity at install

The top 6 connection types reported at install, such as `wifi` or `mobile`, with install counts, reinstalls included and app updates left out.

Empty state: "No connectivity data yet."

## Quality tab

### How installs were matched

Subtitle: "A deterministic referrer or copied link beats the fingerprint. An ad network has an install no link has, when it names the ad."

New installs in the window, grouped by how they were matched, as bars reading `{percent} · {count}` in this order:

| Bar | Installs counted |
|---|---|
| **Install referrer (deterministic)** | Matched through an install referrer handed over by a store (Google Play, Huawei, Samsung, Xiaomi, vivo) or by Meta's on-device referrer. |
| **Copied link (deterministic)** | Matched through a link found on the device's clipboard: the iOS tap-to-store page copies it, or the user pasted it. |
| **Device fingerprint (probabilistic)** | Every other matched install, including rows that record no match source. |
| **Ad network (Apple Ads, Meta)** | Not matched to a click, and an [ad network](/api/clicks-and-installs/#ad-networks) has it: Apple Ads attributed it, or Meta's install referrer named the ad. |
| **Organic** | Installs not matched to a click that no ad network has, including those whose credit a blocked [fraud rule](/start/fraud-rules/) withheld. |

Empty state: "No installs in this window."

Inside the card, an amber box appears when at least one new install in the window carries fraud flags: `{n} new install(s) flagged for fraud`, then `· {n} acted on by a blocked rule` when an app's blocked rules acted on some, followed by a chip per rule reading `{label} · {count}` (and `({n} acted on)`). Hovering a chip explains the rule; clicking it opens [Installs](/dashboard/installs/) filtered to that rule. The total and the chips count the same new installs; one install can trip several rules. See [Fraud rules](/start/fraud-rules/).

## Match confidence & referrer health

On the **Quality** tab, under How installs were matched, this panel reads a separate endpoint and answers a different question from the cards above: not how many installs, but how reliably they were matched. Its intro text: "How reliably installs were matched in the last {N} days: the confidence the server assigned, how often the store answered when asked for the install referrer, and whether the fingerprint agreed with the referrer when both existed."

:::caution[Different totals]
The panel counts every install in the window, including reinstalls and app updates. Its totals are higher than the Installs KPI, which counts new installs only.
:::

### Tiles

| Tile | Value | Caption | Color rule |
|---|---|---|---|
| **Credited installs** | Matched installs ÷ all installs. | `{m} of {n} matched to a click` | None. |
| **Android store answered** | Android installs whose store install-referrer read returned `ok` or `organic`, divided by all Android installs. | `{answered} answered · {missing} missing · {other} other of {n}`, with **other** left out when zero, or `no Android installs in this window`. **Missing** counts `service_unavailable`, `timeout`, `error` and `not_available`. **Other** is a store too old to answer, a developer or permission error, or no status. | Amber when more than 5% of Android installs are missing. |
| **Fingerprint accuracy** | Among installs matched by a deterministic signal, the share where the fingerprint, run in the background, would have picked the same click with high confidence. | `shadow match agreed on {a} of {n} referrer installs`, or `needs referrer-matched installs to measure`. | Green at 90% or above. |
| **Click → install** | `{median} median`: the median time between the server-side click time and the install report, over up to the 5,000 most recent matched installs in the window. | `p90 {x} · {n} matched installs`, or `no matched installs yet`. | None. |

**iCloud Private Relay**, above the tiles whenever the window has iOS link taps, installs or not: the share of checked iOS link taps that came through Apple's relay, such as `7% of iOS link taps (20 of 283 checked) came through Apple's relay`. Safari sends an iCloud+ user's taps through the relay when Private Relay is on, while their apps use the phone's own address, so the fingerprint cannot match those taps; the tap-to-store page's copied link still can. Taps are checked against Apple's published list of relay addresses, which the server downloads when it is built. The line says instead when the server has no copy of the list, when no tap in the window was checked yet (right after the check was turned on, every tap is older), and when the list is over 30 days old, since taps through newer relay addresses then count as not through the relay. A team member with the viewer role does not see whether a single tap came through the relay.

Durations are formatted as `45s`, `2m 10s`, `1h 5m` or `3d 2h`. A `—` means there is nothing to measure.

### Confidence per platform

One bar per platform (the install's reported OS: **iOS**, **Android**, or the raw value), sorted by installs and updates. The label on the right reads `{percent} credited · {n} installs and updates`, and on Android adds `· store answered {percent}`.

Each bar is split into segments by the confidence the server assigned. Hover a segment for `{Label}: {count} ({percent}) — {hint}`:

| Segment | Color | Hint | Meaning |
|---|---|---|---|
| **Guaranteed** | dark green | `install referrer, copied link or paste naming a recorded tap` | A deterministic signal named a click AdTo recorded. Credited. |
| **High** | light green | `fingerprint, corroborated and unique, or a referrer or paste naming a tap with no record — credited` | The fingerprint found one clearly best click, or a deterministic signal named a click AdTo has no record of (flagged [`unrecorded_tap`](/start/fraud-rules/#unrecorded-taps)). Credited. |
| **Medium** | amber | `routed to the link, not credited` | The fingerprint found a plausible click. The app receives the deep-link route, but the install does not count as attributed. |
| **Low** | light gray | `two devices tied on different links, or contradicted — nothing` | A tie between taps on different links, or a contradiction. No route, no credit. |
| **No candidate** | near white | `no click from this network in the window` | Installs the server assigned no confidence to: no click from the same network within the window, or an install that skipped matching (app updates, new users reported after one, replayed signals). |

The legend under the bars repeats the five labels, each with its hint on hover. What the levels mean, and the windows involved, are explained in [How attribution works](/start/how-attribution-works/).

### Install referrer reads

Chips reading `{status} · {count}` for every referrer-read status reported in the window, sorted by count. Hover a chip for its plain-English meaning. Statuses that indicate a failed read are amber.

| Status | Tooltip | Amber |
|---|---|---|
| `ok` | referrer delivered | |
| `organic` | store reported organic | |
| `feature_not_supported` | store too old for the API | |
| `service_unavailable` | store service unavailable | yes |
| `developer_error` | developer error | yes |
| `permission_error` | permission error | yes |
| `timeout` | timed out | yes |
| `error` | read error | yes |
| `not_available` | no store app | |
| `not_android` | iOS (no referrer API) | |
| `unknown` | not reported (older SDK) | |

Empty state: "No referrer telemetry yet."

### Kept out of matching

`{n} existing users who updated to an SDK build — recorded as app updates, never matched against the click pool.` This is the number of app updates reported in the window: the app was already on the device before the SDK shipped, so there is no install to attribute. A [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) skips the fingerprint too, but is not counted here.

### Signals on known matches

A table over the installs in the window that a store referrer, pasted link or Meta referrer matched to a recorded tap: for each signal, how often that tap and the install **Agree**, **Mismatch** or are **Missing** one side. The signals worth 0 points carry `· not scored`. Two last rows carry `· network`: **Same IP address** (whether that tap came from the install's address, which the fingerprint needs) and **Same IP version** (both IPv4 or both IPv6). Its note reads "Over {n} installs a store referrer, pasted link or Meta referrer proved: how often each signal agreed with that tap. A signal marked not scored earns points only once these numbers support it. The network rows say how often that tap came from the install’s address at all, which the fingerprint needs, and whether a change of address was a switch between IPv4 and IPv6." Empty state: "No install in this window had a deterministic match to compare with." See [Signals recorded for no points](/start/how-attribution-works/#signals-recorded-for-no-points).

### Rejected requests

Calls to the `/api/v1` API that the server refused as malformed (400, 413 or 422) in the window, grouped by route and reason, most frequent first, at most 10 rows: the route (for example `POST /api/v1/events`), the error code and message, how often and when last. The server keeps the request's SHA-256 and size, never its body, and deletes the rows after 30 days. Authentication failures and rate limits are not listed. An SDK build sending a field the server rejects shows up here before anyone notices missing data. So does an [`adto.identify()`](/sdk/web/#when-a-call-is-refused) call from your website that the server refused, as `POST /api/v1/web-identify` with the reason (`signature_invalid`, `signature_expired`…); of these, at most 20 an hour are kept for each reason.

### SDK versions in the wild

A table of the SDK builds that reported in the window: the build (`flutter_adto 1.0.0`), the **New installs** registered by it, the **Events** it sent, and when it was **Last seen**. New installs show what your current release ships; events show which older builds are still running. Up to 20 builds, most recently seen first. Empty: "No SDK build reported in this window."

### Empty and failed states

- "No installs in this window." when the window has no installs at all.
- "The attribution-quality read-out is unavailable right now." when the endpoint fails. The rest of the Overview still renders.

## Apple Search Ads

On the **Quality** tab, this card appears only once the window contains at least one install whose iOS SDK sent an AdServices token, whatever the outcome of the lookup. Its text: "iOS installs whose AdServices token Apple matched to one of your campaigns. Apple sends campaign ids, not names; they match your Apple Ads reports."

| Tile | Caption | Counts installs whose lookup status is | Color rule |
|---|---|---|---|
| **Attributed** | `installs Apple credited to a campaign` | `resolved`: Apple returned an attribution. | Green when above 0. |
| **No attribution** | `Apple found no matching record` | `no_attribution`. | None. |
| **Pending** | `waiting on Apple · {n} expired or invalid` | `pending`. The `{n}` in the caption adds up `expired` (no answer within 24 hours of the token), and `invalid` (Apple rejected the token, or none arrived). | Amber when above 0. |

Below the tiles, up to 8 rows list the campaigns behind the attributed installs: `campaign {id}` (or `campaign —` when Apple sent no id), a chip reading `view-through` for impression claims and `tap-through` otherwise, and the install count. Rows are grouped by campaign id and claim type, so one campaign can appear twice.

These counts include reinstalls. The lookup lifecycle (three inline attempts, hourly retries, the 24-hour token limit) is described in [Clicks and installs](/api/clicks-and-installs/).

## Activity tab

## Recent events

Subtitle: "Leads, conversions and custom events your app sent with the AdTo SDK."

The 12 most recent events of any type (`identify`, `lead`, `conversion`, `custom`), newest first. **This card ignores the time range**, and loads each time the Activity tab opens. Each row shows a type chip (green for `conversion`, orange for `lead`, gray otherwise), the event name (or the type when there is no name), `/{slug}` when the event is attributed to a link, and on the right either the amount in the event's own currency (a refund with a minus sign) when the event carries revenue, or the event's date. A purchase that started a [free trial](/sdk/revenue/#free-trials) shows a blue `trial` label and "free"; the paid purchase that converted one shows a green `trial converted` label next to its amount.

Empty state: "No events yet. Call `identify` or `trackConversion` in the SDK." See [Events](/sdk/events/).

## Recent installs

On the **Activity** tab, next to Recent events. Its subtitle: "Open one to see why it was credited, signal by signal, with its tap, opens and events." The 12 newest installs, whatever the range: a chip with how each was matched (`referrer`, `clipboard`, `fingerprint`, `organic`, or `app update`), the link it was credited to, the OS and device model, a fraud chip when rules fired, and the time. **All installs** opens the [Installs](/dashboard/installs/) screen, which lists every install with filters and a Watch mode for testing. Clicking one opens the **install detail**:

- **Verdict**: credited link, organic, or `credit to /{slug} withheld`, match source, confidence, reinstall, fraud flags. On a reinstall, a line says whether it counts as a new install and why. When an ad network has the install, its name (**Apple Ads**) replaces `organic`; the chip in the card still reads `organic`.
- **Ad network**, for an install whose app sent an Apple Ads token: the ad Apple Ads says led to the install, or why no network has it (see [Installs](/dashboard/installs/#the-install-detail)).
- **Fraud checks**: every install rule with what it compared, flagged, clear or not checked (see [Installs](/dashboard/installs/#the-install-detail)).
- **Why**: the signal that named the click (store referrer, pasted link, Meta referrer, a late claim), or the fingerprint's best and runner-up candidates with each signal marked agree, mismatch or missing (device model, OS version, language, screen, network), their scores, the gap between them, the window that applied and how many repeat taps were merged. Under each candidate, **Recorded, not scored** marks the signals worth 0 points the same way: OS minor version, text size, dark mode, Increase Contrast, Reduce Motion, time zone (the UTC offset), language and region, and Android WebView build. **Show values** adds what the app and the tap each reported next to every signal (see [Installs](/dashboard/installs/#the-install-detail)). When a deterministic signal decided, a block **The tap the signal named, signal by signal** shows how that tap compares with the install, scored and unscored signals alike, and under **Network** whether it came from the install's address and IP version, when one was recorded (see [Attribution internals](/start/attribution-internals/#the-stored-explanation)), and the fingerprint's own pick is shown as well. When the fingerprint did not run, the reason is given.
- **Tap**: the credited (or routed) tap with its time, device and country, the tap that assisted it (**Assisted by**, a website banner that took the visitor to the store when another link had brought them to the website), and any late claim that upgraded the verdict. With an assist, the tap's device, browser and country are the assist's, the installer's own; the credited tap lends its link, time and campaign values only.
- **App opens** and **Events** of that install, then its **Screens**: the install's app sessions with the screens shown in each, as on a [customer](/dashboard/customers/#screens).
- **This device's data**: **Download everything stored (JSON)** and **Erase this device**, for a person's request to see or delete their data; see [A request from one person](/guides/privacy-and-data/#a-request-from-one-person). Erasing asks for confirmation, then shows what went ("Device erased: 1 install, 3 events…"). An install past the retention window has no device id left, and says so.

Installs recorded before match explanations existed show the verdict without the **Why** part.

## Numbers that do not add up to each other

These differences are by design. Knowing them saves you from chasing phantom discrepancies. To compare AdTo with the app stores, an ad network or another tool, see [Why numbers differ](/guides/why-numbers-differ/).

- **Installs vs the quality panel.** Reinstalls are matched like any other install; only app updates, [new users reported after one](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) and replayed signals skip the fingerprint. The Installs KPI, the attribution-quality chart and the per-link install counts leave reinstalls out, except a [reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install), which counts as a new install everywhere; the Reinstalls KPI, the campaign and source charts, Breakdown and the Links screen show the others next to the new installs; the Match confidence panel, Carriers, Connectivity and Apple Search Ads count them in.
- **Conversion above 100%.** A click before the window can lead to an attributed install inside it. Organic installs do not count toward Conversion.
- **Revenue.** Net of refunds and converted into one currency, here and on the Links and Customers screens. A purchase in a currency whose rate has not arrived yet counts as 0 until the next daily run.
- **Summary chart and tiles.** The chart reads the raw rows, as Breakdown does, and the tiles the daily rollups, so they can differ the way [Breakdown](#breakdown) and the tiles do.
- **Campaign and source charts.** The source chart reads `utm_source` from the tapped URL. The campaign chart reads `utm_campaign`, and the link's **Campaign** field only when the tap has no `utm_campaign`.
- **Recent events.** Always the latest 12, whatever the range.
- **Per-link numbers.** The [Links](/dashboard/links/) screen shows lifetime totals, so its columns do not match a 7-, 30- or 90-day Overview.
- **Fraud counts.** New installs only, in the total and in each rule's chip.
- **Withheld installs.** An install whose credit a blocked fraud rule withheld appears as Organic in the match sources and installs, or under the ad network that has it, even though the server still records which link it came from; the flagged counts place it under that link and campaign. See [Fraud rules](/start/fraud-rules/).

