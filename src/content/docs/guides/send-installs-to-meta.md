---
title: Send installs to Meta
description: Connect an app to Meta's Conversions API with Connect to Meta, so each new install that came from a Facebook or Instagram ad is reported back to Meta; what exactly is sent, the optional customer details, sign-up and purchase events, what is held back and why, how to test it, and how to disconnect.
sidebar:
  order: 5
---

When an ad on Facebook or Instagram opens an AdTo link, Meta sees the tap and nothing after it: not the store, not the install. A campaign then can only optimise for link clicks. With this connection, AdTo reports each new install that came from such a tap to your own Meta dataset through the [Conversions API](https://developers.facebook.com/documentation/ads-commerce/conversions-api), so Ads Manager can count installs per ad and optimise for them.

It works with the SDK your app already has, and it is off until you connect an app. One exception: with the default settings an iPhone install is sent only when the app supplies an advertising ID (in Flutter, usually with the optional [`flutter_adto_adid`](/sdk/device-data-and-privacy/) package), which needs the App Tracking Transparency prompt ([below](#iphone-and-app-tracking-transparency)).

## How it works

1. Meta adds its click id, `fbclid`, to the link's URL when someone taps your ad. AdTo already stores it on the tap.
2. The person installs the app, and AdTo credits the install to that tap as usual.
3. AdTo sends one event to your dataset: the name you chose (`Lead` by default), the install's time, and Meta's click id in the `fbc` form Meta matches on.

Only installs AdTo credited to a tap are sent, and sign-ups and purchases only for those installs. An organic install, or one whose tap had no `fbclid`, is never sent.

## Connect an app

You need a Meta dataset (the pixel your ad account already uses is one) in a business portfolio you have full control of.

An app is connected in one way: **Connect to Meta**, a login in the dashboard. Normally you choose a dataset from a list. You copy no access token, and AdTo takes none: the token is one Meta gives AdTo for your business, and you never see it. A person has to do it in the dashboard; an API key or an MCP client cannot log in to Facebook, so the [Admin API](/api/admin-api/) connects nothing. Once the app is connected, the API reads the connection and changes its settings.

A test environment cannot be connected: its installs are debug builds, and Meta would count them. It has no Meta Conversions API card.

### Connect to Meta

In the AdTo dashboard open **Apps**, the app, **Integrations → Meta Conversions API**.

1. Press **Connect to Meta**. Meta's dialog opens.
2. In Meta's dialog choose your business portfolio and the dataset AdTo may send to, and confirm. AdTo asks for two permissions, `ads_read` and `business_management`. It asks for no ad account and no Page, and cannot create or change ads.
3. Back on the card, AdTo shows the business by name and its datasets. Pick the dataset and press **Connect**. AdTo first reads that dataset with the login: if the business lists a dataset the login may not use, the card says so and you pick another. You have 15 minutes; after that the login can no longer be used, and you press **Connect to Meta** again. The next scheduled run deletes the login and asks Meta to end its token. If Meta does not answer, AdTo keeps asking as after a [disconnect](#disconnect).

The card then says **Connected**, and its three tabs are there: **Results**, **Events** and **Connection**. The business, the dataset and who connected are on the **Connection** tab. Installs are sent as `Lead` until you choose [another event name](#choose-the-event-name).

What AdTo receives from Meta and keeps: the business's ID and name, the dataset's ID and name, and an access token that belongs to your business (a system user of the business, not your personal Facebook account). The token is stored encrypted, never shown, never returned by the API and never written to a log. AdTo does not receive your Facebook profile, name or email. Because the token is the business's, the connection keeps working when the person who connected leaves your team or changes their Facebook password.

Things that can happen on the way:

- **The business has no dataset.** The card says so. Create one in [Events Manager](https://business.facebook.com/events_manager2) (**Connect data**), then press **Connect to Meta** again.
- **Meta refuses to list the datasets.** This is the one case where you type a dataset ID. Until Meta has reviewed AdTo's app, Meta may refuse to let it list a business's datasets. The card then asks for the dataset ID; copy it from Events Manager → the dataset → **Settings**. AdTo reads that dataset with your login before it connects, and refuses an ID the login may not use. Where Meta lists the datasets, the card shows the list and takes no typed ID.
- **Meta doesn't answer.** If Meta is unreachable, slow or rate limiting when AdTo asks for the datasets, the card says **Meta didn't answer** and offers **Try again**. It does not ask for a dataset ID. Your login stays good for its 15 minutes.
- **You press Cancel.** AdTo deletes the login and asks Meta to end its token.
- **You close Meta's dialog, or it takes more than 10 minutes.** Nothing is connected. Press the button again.

### The card

One switch at the top, **Sending**, turns everything on or off. Its label reads **Off**, **Paused** or **Sending**. Off keeps the connection and sends nothing. Paused is a [pause](#when-meta-refuses): nothing is sent, and the card offers **Resume** or **Connect again**. The switches save at once; the event name has a **Save** of its own.

- **Results** shows what was sent in the last 7 days, by kind: installs, sign-ups, trials, subscriptions and purchases, with the held back (by reason), failed and waiting counts, the last 24 hours and the last send. Beside the counts is Meta's [match score](#results) for each event. Under them are the ad sets that use the events, or a strip when none does, and the [recent sends](#the-delivery-log).
- **Events** is what is sent: installs always, under the name in **Send as**; the **Sign-ups** and **Trials and payments** switches; and **Send a test event**.
- **Connection** shows the business, the dataset and who connected, with **Change dataset**, **Connect again** and **Disconnect**.

### When there is no card

The **Meta Conversions API** card is on an app's page only for an account that Connect to Meta is offered to.

- **Hosted AdTo:** the login is being opened account by account while Meta reviews AdTo's app. Until your account has it, the app page has no Meta Conversions API card.
- **Self-hosted:** the login needs your own Meta app. Set `META_APP_ID`, `META_APP_SECRET` and `META_LOGIN_CONFIG_ID` (the ID of a Facebook Login for Business configuration made from Meta's "Conversions API partner integration" template), and name the accounts that get it in `META_LOGIN_ACCOUNTS` (usernames or account IDs, comma-separated, or `*` for every account). With any of the first three unset, or for an account that is not named, there is no card. Apps that are already connected need only the first two: with `META_APP_ID` and `META_APP_SECRET` set their installs are sent, their logins are checked and renewed, and AdTo asks Meta to end a token it lets go of. Keep those two set while any app is connected; unsetting `META_LOGIN_CONFIG_ID` alone only stops new logins.
- **A test environment** never has it.

Without the card the Admin API routes answer `404 meta_not_available`, and `GET /api/admin/me` says `meta_login_available: false`.

One exception: an app that was connected while the login was offered keeps its card, so a connection that still sends can always be seen, changed and disconnected. Only **Connect again** is missing.

## Choose the event name

**Send as**, on the **Events** tab, is the Meta event the install arrives under. **Save** saves another name. Choose one that nothing else sends to the same dataset.

- `Lead` is the default. It is a standard event every campaign objective accepts, and an app rarely sends it.
- If your app already sends an event through Meta's SDK or your site sends it through the pixel (for example `Subscribe` or `AddPaymentInfo`), do not pick that name: Meta would add the two together.
- A custom name such as `AdtoInstall` also works; create a custom conversion from it in Events Manager before optimising for it.

Then, in Ads Manager, set the campaign's conversion event to that name. Meta's delivery system needs about 50 of the chosen event per ad set per week to leave its learning phase; with fewer installs than that, it still reports them, and optimises less precisely.

Each install event's `event_id` is the AdTo install id. If your own server also reports the same install to the same dataset under the same event name, send the install id as `event_id` and Meta counts it once.

## What is sent

One request per event, to `https://graph.facebook.com/v27.0/<dataset ID>/events`. With [customer details](#customer-details-ip-address-and-country) off, which is the default, the install event looks like this:

```json
{
  "data": [
    {
      "event_name": "Lead",
      "event_time": 1796981412,
      "event_id": "0b0f3c0e-6c1b-4d0b-9a57-2f6f6f1f2a10",
      "action_source": "website",
      "event_source_url": "https://go.example.com/ej2A4",
      "user_data": {
        "fbc": "fb.1.1796981203551.IwZXh0bgNhZW0CMTEAAR…",
        "client_user_agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) …"
      }
    }
  ],
  "partner_agent": "adto",
  "access_token": "…",
  "appsecret_proof": "…"
}
```

| Field | Value |
|---|---|
| `event_time` | The install's time: when AdTo's server registered it, in seconds. |
| `event_id` | The AdTo install id. |
| `event_source_url` | The credited link's current public URL, rebuilt from its slug, without a query string. |
| `fbc` | `fb.1.`, the tap's time in milliseconds, and the `fbclid` exactly as Meta sent it. |
| `client_user_agent` | The user agent of the installer's browser. Meta requires it for website events. |
| `access_token`, `appsecret_proof` | The token Meta gave AdTo for your business, and a proof that the request comes from AdTo's own Meta app. Both go in the request body, never in a URL. |

If someone installs from a shared landing URL, the original tap supplies the link and `fbc`. Device and browser details come from the installer's own banner tap.

With customer details off, real install and sign-up events include no IP address and no customer fields. AdTo never sends a device ID or advertising ID, whatever the switches say.

### Customer details, IP address and country

**Also send customer details and the tap's IP address and country** is off by default. With it on, AdTo adds these fields to `user_data` for a directly credited tap, on install, [sign-up](#sign-ups-completeregistration) and [purchase](#trials-subscriptions-and-purchases) events alike. Each is left out when AdTo has no usable value for it.

| Field | Value |
|---|---|
| `client_ip_address` | The tap's IP address, in plain text. A self-hosted server with `STORE_RAW_IP=0` stores none, so sends none. |
| `country` | A SHA-256 hash of the tap's two-letter country code, in lower case. Only a valid country code is sent. |
| `external_id` | A SHA-256 hash of the customer ID. |
| `em` | A SHA-256 hash of the email address, trimmed and lower-cased. |
| `ph` | A SHA-256 hash of the phone number's digits, without a `(0)` or leading zeros. Only a number written with its country code (starting `+` or `00`) that has at least seven digits left is sent. |
| `fn`, `ln` | SHA-256 hashes of the first and last word of the name, lower-cased and reduced to letters and their combining marks. A name Arabic writes as two words counts as one, with or without vowel marks: `عبد` joins the word after it, `الله` and `الدين` the word before, and `آل` or `ال` after a first name joins the family name, so `عبد الرحمن` is one word. Latin spellings stay apart: `Abdul Rahman` is two words. The stretched letter `ـ` is dropped. A one-word name gives `fn` alone, and a name that holds an `@` is not sent. |

The customer is the first one your app [identified](/sdk/events/#identify) on that install, with their details as they are when the event is sent. A trial, subscription or purchase uses the customer linked to that purchase instead, and carries no customer fields when the purchase has none.

With customer details on, an install credited to the installer's own tap waits up to ten minutes after the install for your app to identify the customer. It is sent as soon as the app does, else after the ten minutes with what AdTo has. If the credit belongs to a tap from a different visit (below), AdTo sends the event without waiting.

A tap is **directly credited** when the tap that gets the credit is also the one the installer came to the store from. On a [shared landing page](/sdk/web/#the-link-that-brought-the-visitor-keeps-the-install) they can differ: the installer tapped your website's banner or app button, and the install is credited to the link that brought them to the page. Someone may have shared that page's URL, so the ad click and the install can be two different people's. Such an event carries none of the fields above, and no App Store `subscription_id`; the click id, the browser's user agent and the link's URL are sent as usual.

Turn the switch on only if your privacy policy and consent cover sharing these details with Meta. It changes what an event carries, not which events are sent: the [hold-back rules](#what-is-held-back) stay the same.

## What is held back

Each install that came from a Meta ad tap and was **not** sent is counted under **Held back** on the **Results** tab, by reason, and kept in the delivery log with its reason.

| Reason | Meaning | Can you change it? |
|---|---|---|
| The tap came from Meta's own network | Meta's reviewers load a new ad's link from Meta's own servers. Those are not people. | No |
| Meta's own install referrer reported it | The install arrived with Meta's install referrer, which Meta's SDK already reports. Sending it again would count it twice. | No |
| A reinstall or an app update | App updates, and reinstalls that don't count as new installs, are held back. A [reinstall after the app's configured long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) counts as a new install and can be sent. | No |
| A test device | A device on your [test devices](/start/fraud-rules/#test-devices) list. | Remove it from the list |
| iPhone or iPad: the user did not allow tracking | See below. An install whose operating system AdTo does not recognise is treated the same way. | The first switch |
| From the EEA, the UK, the Crown Dependencies or Switzerland | See below. | The second switch |
| The country is unknown | Consent cannot be ruled out. | The second switch |
| No browser user agent | The installer's tap stored none, and Meta requires it for website events. | No |
| The customer was erased | You erased a customer identified on the install while it was still waiting to be sent. | No |

An install held back stays held back; a switch you turn on applies to the installs that arrive after it. The other way round is immediate: an install that is still waiting to be sent (Meta was unreachable, or the connection was paused) is checked again before every attempt, so a switch you turn off, or a device you add to the test list, holds it back.

### iPhone and App Tracking Transparency

Apple's rules call it tracking when data about a user from your app is linked with data from another company's app or site for advertising. Reporting an install to Meta together with Meta's click id is that. It needs the user's permission through the App Tracking Transparency prompt.

AdTo cannot see the prompt's answer directly. It takes the user to have allowed tracking when the install reported an advertising ID (IDFA) that is not all zeros and not marked as limited. The SDK reads none itself: your app supplies it through `advertisingIdProvider`. In Flutter, the optional [`flutter_adto_adid`](/sdk/device-data-and-privacy/) package is the standard way, and it reads the ID only after the user tapped **Allow**. So by default an iPhone install is sent only when it carries a real advertising ID. The ID is not sent to Meta.

**Also send iPhone installs whose user did not allow tracking** removes that check. Turn it on only if your app's App Store privacy answers and your own legal advice cover it. This setting does not affect Android installs; the consent setting below does.

### Consent in Europe

Meta's Business Tools Terms make you responsible for having a lawful basis, which in the EEA, the UK, the Crown Dependencies (Jersey, Guernsey and the Isle of Man) and Switzerland means the person's consent, before data about them is shared with Meta. AdTo does not know whether your app asked. By default an install is held back when the install's country or the tap's country is in one of those places, or when neither is known.

**Also send installs from the EEA, the UK, the Crown Dependencies and Switzerland** removes that check. Turn it on only if your app collects that consent.

## Sign-ups (CompleteRegistration)

The **Sign-ups** switch, on the **Events** tab, sends Meta's `CompleteRegistration` website event once per install: the first time your app [identifies](/sdk/events/#identify) its user on it, whether that is a new sign-up or a login. It is off by default, and only a first identification within 167 hours of the install counts.

The event is built from the install's own ad tap, like the install event: the Meta click id (`fbc`), the tapping browser's user agent and the link's URL. With [customer details](#customer-details-ip-address-and-country) on it carries them too, and does not wait for them. Its `event_id` is `reg_` followed by the install id, so a retry is counted once. Its time is the time of the identification, or of the install if the app identified the person first. The same hold-back rules as for installs apply, and are checked again before every send and retry. A second identify, a later customer on the same install, or turning the switch on later sends nothing more.

Two things to know before you turn it on:

- **The event name.** The card refuses to turn the switch on while installs are sent as `CompleteRegistration`, because installs and sign-ups would then be the same event. Pick another name for installs, such as `Lead`.
- **Your own CompleteRegistration.** Turn the switch on only if your app does not send `CompleteRegistration` to this dataset itself, through Meta's SDK or your site's pixel: Meta would count both.

Meta needs about 50 results a week in an ad set to finish learning; with fewer sign-ups than that, use them for reporting. With sign-ups on, the [Results](#results) tab also lists the ad sets that use `CompleteRegistration` on this dataset.

## Trials, subscriptions and purchases

The **Trials and payments** switch, on the **Events** tab, is off by default. With it on, AdTo also sends these website events for an install from a Meta ad tap:

| Meta event | When |
|---|---|
| `StartTrial` | The install's first free trial. |
| `Subscribe` | The install's first paid payment for a subscription, or the first paid renewal after a trial. |
| `Purchase` | Each one-time purchase. |

A subscription payment is never a `Purchase`: the first one goes as `Subscribe`, once per install, and a later renewal is not sent at all.

Only [purchases](/sdk/revenue/) AdTo has verified are sent: an App Store purchase from Apple's server notification or from the signed transaction your app sends, a Google Play one-time purchase confirmed by Google's notification, or a purchase RevenueCat reports. A Google Play notification alone cannot tell a trial from a paid start, so Play trials and subscriptions need RevenueCat.

Each event is built from the same ad tap (`fbc`, the browser's user agent and the link's URL), with its own `event_id` and the time of the purchase. It adds the product ID and the store's order ID when known, and the value and currency when the currency is known (a trial's value is 0). An App Store subscription also carries the original transaction ID, as `subscription_id`. A Google Play purchase token is never sent. These fields are sent whether [customer details](#customer-details-ip-address-and-country) are on or off.

The [hold-back rules](#what-is-held-back) for installs apply. Also not sent: App Store and RevenueCat sandbox purchases, refunds, [web purchases](/sdk/revenue/) (your checkout's pixel may already have reported them), a paid event with no known currency, a trial or subscription bought before the install, and a purchase more than 167 hours old. A refund stops an event that is still waiting. Turning off auto-renew does not take the payment back: an event that is still waiting is still sent. A web trial or first subscription still counts as the install's first, so a later store one is not sent.

While this is on, don't pick `StartTrial`, `Subscribe` or `Purchase` under **Send as**: installs would be counted with those events. The card does not stop you. And if your app or site already reports these events to this dataset, Meta counts both.

## Test the connection

1. On the **Events** tab, press **Send a test event**.
2. Open the dataset's **Test events** tab in Events Manager, where the card's **Open Test events** link goes, and copy the code shown there (for example `TEST12345`).
3. Paste it into **Test event code** and press **Send test**. The card shows Meta's answer, and the event appears under **Test events** within a minute. **Send test** is disabled until a code is pasted, and while the event name has an unsaved change.

The code is used for that one test event only. AdTo stores it nowhere, so there is nothing to remove afterwards, and no real install is ever sent with a code.

Meta's documentation says events sent with a code "are not dropped": they show under Test events **and** are processed like any other event. So the test event is one real event in your dataset. It is named `AdToTest`, whatever name you chose for installs. It carries no click id, so it is credited to no ad.

The test event names no install or tap. It includes the requesting browser's user agent and, if available, its IP address in plain text, regardless of the customer details switch. It carries no customer fields. It is never sent a second time. If Meta answers it by refusing the login itself, the connection pauses as it does after any send (see below), and the card shows it.

## When Meta refuses

| What happened | What AdTo does |
|---|---|
| Meta is unreachable, answers with a server error, or reports a rate limit | Tries again after 1, 5, 30 and 120 minutes, then 12 and 24 hours, then daily. |
| Meta no longer accepts AdTo's access to your business | Pauses the connection and says so on the card ("Meta no longer accepts AdTo's access to this business") and in the [audit log](/dashboard/settings/#audit-log). Nothing is sent while paused. It happens when someone removes AdTo under Connected apps in Meta Business Settings, or the access expires. AdTo notices within about half an hour even when no install arrives, because it asks Meta about each connection every 30 minutes; it also notices when you press **Refresh** on the **Results** tab or change the dataset. The token is dead, so AdTo deletes it; the dataset, your settings and the log stay. The card offers **Connect again** and no **Resume**: press it, and what waited and is under 167 hours old goes out. Saving a setting does not resume it. |
| Meta asks AdTo to delete the data of the Facebook login that connected the app | The connection pauses and the card says so. AdTo deletes that login's token and the ID Meta gave it; the dataset, your settings and the log stay. Press **Connect again**. |
| Meta does not know the dataset any more, or the login may not send to it | The same pause, with a **Resume** button on the card. Press it, or on the **Connection** tab press **Change dataset** and pick another; or press **Connect again** and include the dataset in Meta's dialog. |
| Meta rejects the event itself | The event is marked failed with Meta's message, and is not retried. |
| Self-hosted: `META_APP_SECRET` is wrong or no longer set | Meta refuses the proof AdTo signs each request with. That is the server's fault, not the install's: the install waits and is tried again on the schedule above, nothing is paused and no token is deleted. While a `META_*` setting is missing the server logs an error once an hour. Fix the setting, and what waited and is under 167 hours old goes out. |

Meta's event window is seven days. AdTo keeps the last hour in reserve and stops sending events older than 167 hours: one that waited longer is marked failed instead of sent.

## Results

The **Results** tab of a connected app shows what AdTo sent and what Meta does with it.

On the left, the events sent in the last 7 days, by kind: installs, sign-ups, and trials, subscriptions and purchases while [purchases](#trials-subscriptions-and-purchases) are on or some were sent. Under them, the events held back in the last 7 days by reason, the failed ones, and those waiting now, however old. Then the sends of the last 24 hours and the time of the last one.

Beside the counts, **Match score out of 10** is Meta's Event Match Quality for each event AdTo sends to the dataset: how well Meta can tell who each event is about. Each event has a score and a bar, with a mark at the score to aim for, 8.5. **Details** shows the score's last 7 days, how often each match key arrives with the event, and a warning when the score is under 6 or fell by more than 0.5. Under a low score the card says what would help most. The scores are read from Meta when the tab opens, every 30 minutes in the background and when you press **Refresh**, though never more than once a minute for one connection.

Under that, the ad sets in your Meta account that use the events AdTo sends from this dataset, each with its objective, its spend as Meta reports it, the event, and whether it uses it for **Optimisation** or only for **Targeting**. When they use the events only for targeting, the card says that none of them optimises for these events yet.

When no ad set uses any of the events, to optimise or to target, a strip says:

> No ad set uses these events yet. Meta records them but doesn't learn from them.

Press **Set up in Ads Manager** and set an ad set's conversion event to one of these events on this dataset, or change **Send as** to the event your ad sets already use. The strip shows only for Meta's answer about the settings as they are now, while Sending is on and nothing is being saved.

At the bottom, **Recent sends** lists the latest four sends with their result, and **All sends** the latest 200, of every kind, with a test marked as one.

The match score and the ad sets show while the connection isn't paused. If Meta refuses to say which ad sets use the events, the tab shows Meta's message. If Meta cannot be reached, AdTo keeps the last answer and records the failure: the tab shows that answer, with the time it was read and a line saying the latest try failed, and the scheduled checks try again. Neither affects sending or pauses the connection. If Meta refuses the login itself, the connection pauses, as under [When Meta refuses](#when-meta-refuses). The stored answer stays available through the [Admin API](/api/admin-api/).

## Disconnect

On the **Connection** tab, press **Disconnect** and confirm. AdTo deletes the connection with its token, the business and dataset details and the delivery log, and asks Meta to end the token. The card then says what came of it.

| Meta's answer | What AdTo does |
|---|---|
| It ended the token | Deletes its copy. |
| It no longer accepts the token (HTTP 400 with code 190 or 102) | Deletes its copy. Access through that token has already ended, and the card shows no link to Connected apps. |
| It refuses to end the token (for example with a permission error, code 10 or 200–299) | Deletes its copy and does not ask again. The token may still work: to end it, remove AdTo under Connected apps. |
| No answer | Keeps the token, encrypted and with nothing else beside it, and asks again for up to 24 hours. The last try is due at the 24-hour mark, never later. Then AdTo deletes the token, and it may still work until you remove AdTo under Connected apps. |

Except when access has already ended, the card links to **Connected apps** in Meta Business Settings (`https://business.facebook.com/latest/settings/connected_apps/`), where you can remove AdTo from the business itself; that step is yours, AdTo cannot do it for you. Removing AdTo there ends its access for every app connected with that business, not only this one. Disconnect does not: each login has its own token, so disconnecting one app leaves your other apps connected, to the same business or another.

Deleting the app does the same as disconnecting it. Logging in again on a connected app replaces its token, and AdTo asks Meta to end the earlier one. A login that was never finished is ended the same way: when you press **Cancel**, log in again before picking a dataset, or disconnect or delete the app meanwhile, AdTo deletes that login and asks Meta to end its token. A login whose 15 minutes passed can no longer be used, and the next scheduled run does the same. If the login ends this way while you are picking its dataset, nothing is connected and the card says the login is no longer waiting.

If you remove AdTo under Connected apps first, that ends its access for every app connected with that business. Each of those connections pauses within about half an hour, AdTo deletes the tokens Meta no longer accepts, and nothing more is sent for them. If you ask Meta to have AdTo delete your data there, Meta tells AdTo: AdTo deletes the token that login gave and the ID Meta gave it, asks Meta to end the token, pauses the connection, and the [audit log](/dashboard/settings/#audit-log) records it. In both cases the business and dataset names, the ad sets and the delivery log stay in your AdTo account until you press **Disconnect**.

## The delivery log

The **Results** tab counts every kind but tests: sent in the last 7 days by kind, sent in the last 24 hours, failed and held back (by reason) in the last 7 days, and waiting now, however old. **Recent sends** lists the latest 4 rows and **All sends** the latest 200, of every kind, with Meta's answer. `GET /api/admin/apps/:id/meta-conversions/deliveries` returns up to 200; see the [Admin API](/api/admin-api/).

A row holds the install id, the event name and time, the result and Meta's trace id. It holds no click id and no user agent: the request is built from the install and its tap each time it is sent. Rows are deleted after 30 days, or at your retention window when that is shorter. Deleting a link together with its data deletes the rows of its installs. Erasing a device deletes the rows of its installs, and an install that was still waiting is then never sent. A device's [data export](/guides/privacy-and-data/) lists its install, sign-up, trial, subscription and purchase deliveries under `sent_to_meta`, including those held back. A customer's export includes the deliveries of devices only they used, plus their own sign-up and purchase deliveries (trials and subscriptions included) on shared devices. Erasing the customer removes their completed personal deliveries and marks affected pending deliveries `customer_erased`.

Disconnecting deletes the token and the log. The [audit log](/dashboard/settings/#audit-log), which is kept as long as your account, records that the app was connected, changed, paused or disconnected and which settings changed; it never names the business or the dataset, so none of that is left in AdTo after you disconnect. What Meta already received stays with Meta; manage it in Events Manager.

## Not included yet

- In-app events other than the [sign-up](#sign-ups-completeregistration) and [trials, first subscriptions and purchases](#trials-subscriptions-and-purchases), and subscription renewals. If your app reports those through Meta's SDK, keep doing so.
- Reinstalls that don't count as new installs.
- Meta's app-events route (`action_source: "app"`), which needs the dataset linked to the app in Meta.
- Other ad networks.
