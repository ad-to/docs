---
title: Customers
description: The Customers screen lists the users your app or website identified and shows, for each one, the click and install that brought them in, their sign-up on your website, their devices, events and app opens.
sidebar:
  order: 5
---

The Customers screen, at https://dashboard.adto.app/dashboard/customers, lists every customer your app or your website has identified by calling `identify`, together with the link that brought each one in. Its intro reads "Users your app or website identified with `identify`, and the link that brought them in." The screen is read-only: there is no edit and no delete.

A customer exists as soon as the SDK sends an `identify` event with a customer ID, or your website names one with [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins). How the app sends one, and what the server stores, is in [Events](/sdk/events/).

## The list

| Element | Behavior |
|---|---|
| **Search** (placeholder "Search name, email, phone or ID") | Waits 250 ms after you stop typing, then searches on the server for the text anywhere inside the customer ID, name, email or phone. The query is cut to 200 characters. Every new search returns to page 1. |
| **First seen** | Two day fields, from and to, both days included: the customers first seen in that range, in your browser's time zone. Either may stay empty. A range typed by hand that cannot be read shows "Enter days from 2000 to 2100." or "The end day is before the start day.", then "The list stays as it is until the range is valid." |
| **Filters** | The filters in use, each as a chip such as **Country: Germany, France**, or "Every customer." with none. **Add filter** opens the editor; see [Filters](#filters). |
| Rows | Clicking anywhere on a row opens the customer's detail page. The name is also a link, for keyboard users. |
| Pagination | 50 customers per page, newest first. A footer reading `1–50 of 312` with **Previous** and **Next** appears only when there are more than 50 results. |

### Columns

| Column | What it shows |
|---|---|
| **First seen** | The date and time of the customer's first `identify`. |
| **Customer** | The name, or the customer ID when there is no name. Under it: the email masked as `e****@domain.com` (the detail page shows it in full), or the ID in monospace when there is a name but no email. An amber **Shared device · {n}** chip appears when other customers sent events from one of this customer's devices; its tooltip reads "Shares a device with {n} other customer(s)". |
| **Attributed link** | `/{slug}` of the link credited with the customer's install. When no link is credited and an [ad network](/api/clicks-and-installs/#ad-networks) has the install, a chip names the network and, when it says, the app its ad ran in, such as **Meta · Instagram** or **Apple Ads**; its tooltip names the campaign. **Organic** when neither has it (also when a blocked [fraud rule](/start/fraud-rules/) withheld a link's credit and no network has the install). **Unknown** when the customer's device data was deleted (see **Country**). For a customer [known only from your website](#customers-known-only-from-your-website), the link their first sign-up there came through and a **Website** chip: `/{slug}`, the slug with a **deleted** chip for a link deleted since, **Deleted link** for one deleted with its history, or **Organic** without a link. |
| **Country** | A flag and the name of the country the customer's install request came from, by the geolocation of its network address, for attributed and organic customers alike. **Device data deleted** when erasing the customer's device took its install and events, so neither the country nor the link is known any more; its tooltip gives the date and time. **Unknown** when no install is linked yet or its request had no country. For a customer known only from your website, the country their first sign-up there came from. |

Empty states: "No customers match your search." for a search, "Every customer has an install." for the **Install** filter alone, "No customers match these filters." for any other filter, and for an account with no customer yet "No customers yet — call `AdTo.identify(customerId: …, name: …, email: …, phone: …)` in your app after sign-in." above three made-up rows in the list's columns, marked **Example**, to show what a customer row looks like.

### Filters

**Add filter** opens an editor under the line: **Filter on** ("Choose what to filter"), then the values, then **Add**. A chip opens the same editor on its filter, with **Apply**; its **×** removes it. **Clear filters** empties the filters, the search and the days.

| Filter | Values | Keeps the customers |
|---|---|---|
| **Country** | Any country, searched by name or code. The list starts with the countries your customers are in, most first, each with its number of customers, then every other country by name. | Whose install request came from that country: the **Country** column. |
| **Platform** | **iOS**, **Android** | Whose install is on that platform. |
| **Source** | **A link**, **An ad network**, **Organic** | Whose install is credited to a link, is one an ad network has, or neither: what the **Attributed link** column shows. |
| **Link** | Your links by slug, searched as you type, deleted and referral links too | Whose install is credited to one of those links. |
| **Ad network** | **Apple Ads**, **Meta** | Whose install that network has. |
| **Gender** | **Female**, **Male**, **Not set** | Of that gender, as `identify` sent it. |
| **Sign-up method** | **Email**, **Google**, **Apple**, **Facebook**, **GitHub**, **Phone**, **Guest**, **Other**, **Unknown** | Who first signed up that way: **Signed up with** on [their page](#profile). **Unknown** is those whose sign-up named no method. |
| **Paying** | **Paid** or **Not paid** | **Paid**: net revenue above 0, purchases minus refunds, in your revenue currency. **Not paid**: everyone else. |
| **Email** | **Hidden by Apple** | Whose email Apple made because they chose **Hide My Email** in Sign in with Apple: it ends in `@privaterelay.appleid.com`. |
| **Missing details** | **Name**, **Email**, **Phone**, **Gender** | Missing any one of those chosen: "Customers missing any one of those chosen." |
| **Install** | **Not arrived yet** | Whose events reached AdTo before their install did. The SDK sends the install again on the app's later launches, and the customer is linked to it when it arrives. |

How they combine:

- **Several values of one filter** keep a customer that any of them fits: **Country: Germany, France** is Germany or France.
- **Different filters** must all fit: **Country: Germany** with **Paying: Paid** is paying customers in Germany.
- **Source, Link and Ad network count together**, because an install has one source: a customer is kept when any of the three fits. With more than one set, a line under the filters says how it reads, such as "Source, Link and Ad network count together: through /spring-sale, or from Meta."
- **A customer with no install yet** fits none of **Country**, **Platform**, **Source**, **Link** and **Ad network**.
- **A customer [known only from your website](#customers-known-only-from-your-website)** is filtered by what their row shows, their first sign-up there: **Country** is that sign-up's country, **Link** the link it came through, and **Source** is **A link** or **Organic**. **Platform**, **Ad network** and **Source: An ad network** never keep them, and neither does **Install: Not arrived yet**: no install is on its way.

With a filter or a **First seen** range on, a line above the list reads "{n} customers match these filters." With the **Install** filter alone it reads "{n} customers whose install has not arrived yet. Their events reached AdTo but the install request did not: the SDK tries again on the app's later launches, and each customer is linked to the install when it arrives."

The filters are part of the page's address, so a filtered list can be bookmarked or sent to a teammate, and the browser's back button returns to the list as it was:

```text
https://dashboard.adto.app/dashboard/customers?country=DE,FR&platform=ios&paying=paid
```

The address also carries the search as `q`, the days as `from` and `to`, and the time zone they were picked in as `tz`, so the range means the same days for whoever opens it. The parameters are those of [`GET /api/admin/customers`](/api/admin-api/#filtering-the-customer-list).

### Customers known only from your website

A customer is known only from your website when [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins) named them there, they have no install, and no app has sent an event of theirs. Their row has the **Website** chip, and the list says under its filters: "**Website** means they signed up or in on your website, and AdTo has no app install for them." The row shows their first sign-up on the website: the one that made them a customer, else the earliest.

Once an app sends an event of theirs or their install is found, the row shows the install like any other customer's, and the website sign-up stays on [their page](#web-sign-up). For such a customer with an organic install, hovering **Organic** reads "The install came through no link. Open the customer for website sign-ups."

### How a customer is tied to an install

The server resolves one install per customer, trying in order:

1. the install ID the first `identify` call carried;
2. the install ID stamped on the customer's earliest event that has one;
3. the newest install on any device that sent the customer's events, preferring attributed installs.

The third step matters because the SDK forgets the install ID across restarts; the device ID still links the events to the install.

## The detail page

Opening a row loads `?id={customer_id}`. The page starts with an **← All customers** link, then the name (or ID), the ID in monospace, and the shared-device chip when applicable. "Loading customer…" shows while it loads; an unknown ID shows the server's error `Customer not found`.

### Stats

Four tiles: **Events**, **Leads** (1 when this customer has sent the [app's lead event](/dashboard/apps/#lead-event), however often; 0 if the app first sent it before they signed in), **Conversion events** (events of type `conversion`) and **Net revenue**: purchases minus refunds in your revenue currency. The profile also shows the date of the customer's **First purchase**, their first paid purchase, and **Trial started**, the date of their first [free trial](/sdk/revenue/#free-trials), when they had one. A trial start is a conversion event, so it counts under **Conversion events**.

### Profile

Subtitle: "Set by identify(). A later call replaces each field it sends; fields it leaves out keep their value. How they signed up changes only for a guest, to their first other method."

| Field | Value |
|---|---|
| **Name**, **Email**, **Phone** | As sent by `identify`. A later `identify` that sends a field overwrites the stored value; a field the later call omits keeps its old value. The subtitle's "first-seen values win" describes only the install association: the first install a customer was identified on stays attached. The email is shown in full here. |
| **Signed up with** | How the customer first signed up, from the sign-in method `identify` sent: **Email** (email and password), **Google**, **Apple**, **Facebook**, **GitHub**, **Phone**, **Guest** or **Other**. It is set once and never changes, except for a guest: the first other method they sign in with takes its place. Your website's signature says when the account was made, so an older account that signs in there has **Unknown**; an app cannot say it, so there it is the first method AdTo heard of. An `identify` that names no method leaves room for one that comes within 10 minutes; after that it stays **Unknown**. |
| **Last sign-in** | The method of their latest sign-in, by the time the app or website sent it. An `identify` without a method changes nothing. |
| **Customer ID** | Your identifier. |
| **First seen** | When the customer record was created. |
| **Last identified** | The last time an `identify` touched the record. |
| **First event**, **Last event** | From the customer's events. |
| **Referred by** | The customer whose referral this customer's signup recorded, the link, and where they signed up, such as `1042 via /invite · app` or `1042 via /r-3fa94c1b2e · website`. A website referral reads **website · not compared with the referrer's browser** when the sign-up or the referrer had no browser id, so the [browser rules](/guides/referral-programs/#when-the-browsers-could-not-be-compared) had nothing to compare, and **website · not checked for fraud** when it is from before the [website's fraud rules](/guides/referral-programs/#fraud-rules-on-a-website-referral) ran. The id opens that customer's page; it is plain text when the app has never identified that id (a `adto_referrer` can name anyone); a **rejected** chip when a referral rule the app blocks hit, and the referral's fraud flags. When the install's link or tap named a referrer but the signup recorded no referral, the referrer shows muted with a **not credited** chip and the reason under it: the device had the app before (a reinstall), the user already had the app and updated it to a build with AdTo (an app update), the customer existed before the install, they signed up more than 30 days after it, a blocked fraud rule withheld the install's credit, the link named the customer themself, or another customer signed up on the install first (an install credits one referral). See [Referral programs](/guides/referral-programs/#2-the-friend-installs-and-signs-up). |
| **Referred** | The customers this customer referred, up to 50, newest first, each with where they signed up (**app** or **website**, with the same two notes as above), its **rejected** chip and fraud flags. Each id opens that customer's page. |
| **Devices** | Up to 20 distinct device IDs seen on the customer's events, plus the install's device. |

An email that Apple made for **Hide My Email** has a **Hidden by Apple** label. Press it to read: "Apple made this address for your app. Emails reach the person only if your sender address is registered with Apple." On a wide screen the list shows the label too. A hidden address from iCloud+ ends in `@icloud.com`, like a normal one, and has no label.

Empty fields are hidden, except **Signed up with** and **Last sign-in**, which read **Unknown**: customers from before your app or website sent the method have none until their next sign-in, and their sign-up stays **Unknown**, unless that sign-in is as a guest: then the next other method is how they signed up. Name, email and phone are stored in plain text; see [Privacy and data](/guides/privacy-and-data/).

### Attribution

For a customer known only from your website, [**Web sign-up**](#web-sign-up) takes this card's place.

Subtitle: "The link click or the ad network that led to this customer's install. Open install shows why it matched or stayed organic." Empty state: "No install linked to this customer yet.", or, when the customer's device data was deleted, "This customer's device data was deleted on {date · time}: its install, with the attributed link and country, and its events."

| Field | Value |
|---|---|
| **Attributed link** | `/{slug}` as a link to the live URL for a permanent link; the slug in plain monospace when the link was temporary; the slug with a **credit withheld** chip when a blocked [fraud rule](/start/fraud-rules/) withheld the credit; hidden when no link is credited and an ad network has the install; **Organic** otherwise. |
| **Assisted by** | When a visitor another AdTo link brought to your website then installed through its banner or a button that uses `adto.link()`: the banner's link, `/{slug}`, and when it was tapped. The **Attributed link** above, the one that brought them, has the install; this is the tap that took them to the store. The tap's device, browser, IP and place shown for the customer are the banner tap's, their own: the earlier tap lends only the link, its time, campaign and UTM values, referrer, tags and ad click ids, because a landing URL shared with its click id makes it someone else's. See [The link that brought the visitor keeps the install](/sdk/web/#the-link-that-brought-the-visitor-keeps-the-install). Hidden otherwise. |
| **Ad network** | The [ad network](/api/clicks-and-installs/#ad-networks) that has the install when no link is credited, and the app its ad ran in when it says, such as **Meta · Instagram** or **Apple Ads**. When a link is credited and its click came from an ad, the network that ad ran on, read from the click's tags: **Google Ads** for a `gclid`, `gbraid` or `wbraid`; **TikTok** for a `ttclid`; **Meta**, with the app, when `utm_source` is one Meta's URL parameters write (`fb`, `ig`, `an`, `msg`) and `utm_medium` is one the [`paid` channel](/api/admin-api/#the-analytics-query) counts as bought (`paid`, `cpc`, `paid_social`…). A Meta source or an `fbclid` alone is not enough: Facebook adds the `fbclid` to shared posts too. `utm_id` is not read, because a click keeps no `utm_id`. |
| **Click ID from** | **X** when the click carried a `twclid`, **Snapchat** when it carried a `sccid`, **LinkedIn** when it carried a `li_fat_id`. It is a row of its own because none of these ids alone shows the tap was paid. |
| **Campaign** | The campaign the reports count this customer's install under, and below it what named it: **from the ad network**, **from utm_campaign** or **from the link's campaign**. Its name, else its id (Apple Ads sends ids only). Hidden when nothing names one. |
| **Match** | **Install referrer (deterministic)**, **Copied link (deterministic)**, **Device fingerprint (probabilistic)**, **Ad network** or **Organic**; `· credit withheld` follows the match when a blocked fraud rule withheld the credit. |
| **Referrer source** | Which store or SDK handed over the referrer: `google_play`, `huawei`, `samsung`, `xiaomi`, `vivo` or `meta`. |
| **Clicked at**, **Installed at** | The server-side times of the matched click and of the install report. |
| **Country**, **Region**, **Network** | From the click, so where the link was tapped: the country and city, the region, and the network provider with its AS number. The install's own country is under **App & device**; the two can differ. |
| **Click device** | The click's device type, OS and browser, such as `android · Android 14 · Chrome`. |
| **Referrer** | The origin of the page that sent the click. |
| **UTM** | The click's `utm_*` parameters, as `source=… · medium=… · campaign=…`. |
| **Placement** | Where the ad was shown, from the click's [`placement`](/links/url-parameters/#placement), such as **Instagram Stories**. Hidden when the click has none. |
| **Link params** | The tracking values stored on the click, as `label=… · campaign=… · adgroup=… · creative=… · tracker=…`, from the link's Tracking fields or `adto_*` overrides. |
| **Deep link** | The `adto_deeplink` route the click carried; with an assist, the route the app opened on: the assisting tap's, else the credited one's. |
| **Click IP** | The raw IP address of the click; `—` when the deployment sets `STORE_RAW_IP=0`. |
| **Fraud flags** | A chip per [fraud rule](/start/fraud-rules/) the install tripped, such as **Emulator** or **Reused tap**: amber when the rule only flags, red when a rule the app blocks acted on it. Hovering a chip explains the rule. |

Below the fields, **Open install** opens the [install detail](/dashboard/overview/#recent-installs) with its attribution parts only: the verdict, its **Why** (the signal that named the click with the tap it named, signal by signal, or the fingerprint's candidates with each signal marked agree, mismatch or missing), the tap and the device's data. That is where an organic customer's near misses show. It leaves out the app opens, events and screens, which this page already lists for the customer.

What each match method and confidence means is explained in [How attribution works](/start/how-attribution-works/).

### Web sign-up

Shown when your website named the customer with [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins). It shows the first time: the sign-up that made them a customer, else the earliest. Subtitle: "The first time they signed up on your website, and the link that brought them there." ("signed in" for a customer AdTo already knew.) For a customer known only from your website it reads "They signed up on your website and AdTo has no app install for them. This is the first time, with the link that brought them."

| Field | Value |
|---|---|
| **Signed up**, or **Signed in** | The date and time. **Signed up** when the call made a new customer. |
| **New customer** | **Yes**, or **No, an existing user**: what [`new_customer`](/api/webhooks/#from-your-website) said in the webhook. |
| **Website** | The website the call came from, such as `shop.example.com`. |
| **Link** | `/{slug}` of the link whose tap brought them, as a link to its live URL; the slug with a **deleted** chip for a link deleted since; **Deleted link** for one deleted with its history; **Organic** when no tap counted. |
| **Tapped at** | When that link was tapped. |
| **Ad network**, **Click ID from**, **Campaign**, **UTM**, **Placement** | Read from the tap, as in [Attribution](#attribution). |
| **Country** | Where the call came from, with its flag. |
| **Browser & system** | The browser and operating system of the call. |

Empty fields are hidden. The tap's fields are also hidden once [retention](/guides/scheduled-jobs-and-retention/) has removed the tap.

**Later sign-ins** lists the other times, newest first, 10 at most (the heading then says "the newest 10 of {n}"): the date and time, the link or **No link**, the country, and the browser and system. Its note reads "One row for each link tap, and one for sign-ins with no tap: not every sign-in." A repeat after the same tap adds no row.

### Shared device

Shown only when other customers share a device. Subtitle: "Other customers identified on one of this customer's devices — account sharing, multiple accounts, or a test device." A table of **Customer** (a link to that customer, with the email), **Device ID** and **Last seen on device**, up to 50 rows.

### App & device

Subtitle: "Reported by the SDK at install; the country and IP are the install request's." Shown when the customer has an install; empty values are hidden.

**Platform**, **App version** (with the build number in parentheses), **Package**, **OS** (name and version), **Device** (manufacturer and model), **Device kind**, **Physical device** (Yes or No), **Reinstall** (Yes or No; `Yes, after a long absence: counted as a new install` on a [reinstall that counts as new](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install)), **App update** (`Yes, an existing user` when the user already had the app and updated it to a build with AdTo; `Reported after an update by a new user: counted as a new install` on a [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update); hidden otherwise), **Screen** (such as `1080×2400 @2.625x`), **CPU**, **Language**, **Timezone**, **Country** (where the install request came from, with its flag), **Connectivity**, **Carrier (MCC/MNC)**, **Installer** (the package that installed the app), **Install time (device)**, **Install IP** (the raw IP of the install report; `—` when the deployment sets `STORE_RAW_IP=0`), **Device ID** and **Install ID**.

Which of these the SDK sends depends on its data tier; see [Device data and privacy](/sdk/device-data-and-privacy/).

### Events

Titled **Events ({total})**, where the total counts every event of the customer. The table shows the latest 200, newest first.

| Column | Value |
|---|---|
| **When** | Date and time. |
| **Type** | A chip: `conversion` (green), `lead` (orange), `identify` (blue) or `custom` (gray). |
| **Name** | The event name, or `—`. An event your website sent has a **website** chip beside it. |
| **Revenue** | The amount followed by its currency code, such as `9.99 EUR`, or `—`. A free trial's start shows a `trial` label and "free"; the purchase that converted it, a `trial converted` label. |
| **Link** | `/{slug}` when the event is attributed, or `—`. |
| **Metadata** | The event's JSON, shortened; hover to see it formatted in full. |

Empty state: "No events for this customer."

### Screens

Hidden for a customer known only from your website: screens are the app's.

Subtitle: "App sessions on this customer's devices, newest first, with the screens shown in each: the whole session, so the screens before sign-in too. Screen views count in no total." A session is one run of the app, by the SDK's session id; it belongs to the customer when they signed in (`identify`) during it or it ran signed in, so the screens before `identify` show with the rest. Each session shows its date and time (the device's clock at its first screen), the link that opened the app when there was one (**opened by** `/{slug}`), how many screens it had, and the screens in order, each with its time on hover. The 20 newest sessions are listed, with the first 50 screens of each and "and {n} more" beyond. The screens come from the SDK's [`trackScreenView` or its navigator observer](/sdk/events/#screen-views); without them the section says so. The install detail on [Overview](/dashboard/overview/#recent-installs) has the same list for one install.

### App opens

Shown only when there are any. Subtitle: "Times an AdTo link re-opened the installed app on this customer's devices." Each row is `/{slug}` with the date and time; the latest 50 across the customer's devices.


### Personal data

At the bottom of the page: **Download everything stored (JSON)** saves what AdTo holds about the customer (the record, its events, its referrals and its devices), and **Erase this customer** deletes it after a confirmation, together with each device only this customer used. A device another customer also used keeps that customer's data. The page then shows what went, for example "Customer erased: 1 customer record, 1 device, 1 install, 5 events". Both are recorded in the [audit log](/dashboard/settings/#audit-log) without the customer id. What each covers is in [A request from one person](/guides/privacy-and-data/#a-request-from-one-person).
