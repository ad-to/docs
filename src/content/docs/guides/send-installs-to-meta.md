---
title: Send installs to Meta
description: Connect an app to Meta's Conversions API with Connect to Meta, so each new install that came from a Facebook or Instagram ad is reported back to Meta; how to help Meta match more installs, sign-up and purchase events, your app's own events, what is held back and why, how to test it, and how to disconnect.
sidebar:
  order: 5
---

When an ad on Facebook or Instagram opens an AdTo link, Meta sees the tap and nothing after it: not the store, not the install. A campaign then can only optimise for link clicks. With this connection, AdTo reports each new install that came from such a tap to your own Meta dataset through the [Conversions API](https://developers.facebook.com/documentation/ads-commerce/conversions-api), so Ads Manager can count installs per ad and optimise for them.

It works with the SDK your app already has, and it is off until you connect an app.

## How it works

1. Meta adds its click id, `fbclid`, to the link's URL when someone taps your ad. AdTo already stores it on the tap.
2. The person installs the app, and AdTo credits the install to that tap as usual.
3. AdTo reports the install to your dataset under the event name you chose (`Lead` by default), so Meta can credit the right ad. You can [help Meta match more installs](#help-meta-match-more-installs).

Only installs AdTo credited to a tap are sent, and sign-ups, purchases and your app's own events only for those installs. An organic install, or one whose tap had no `fbclid`, is never sent.

## Connect an app

**Before you connect:** You are responsible for having a lawful basis and obtaining any permissions required by Meta's Business Tools Terms and applicable law. On iOS, obtain App Tracking Transparency permission before tracking users. AdTo does not check their tracking permission or country before reporting eligible events to Meta.

You need a Meta dataset (the pixel your ad account already uses is one) in a business portfolio you have full control of.

An app is connected in one way: **Connect to Meta**, a login in the dashboard. Normally you choose a dataset from a list. You copy no access token, and AdTo takes none: the token is one Meta gives AdTo for your business, and you never see it. A person has to do it in the dashboard; an API key or an MCP client cannot log in to Facebook, so the [Admin API](/api/admin-api/) connects nothing. Once the app is connected, the API reads the connection and changes its settings.

A test environment cannot be connected: its installs are debug builds, and Meta would count them. It has no Meta Conversions API card.

### Connect to Meta

In the AdTo dashboard open **Integrations → Meta**, choose the app at the top, and go to **Meta Conversions API**.

1. Press **Connect to Meta**. Meta's dialog opens.
2. In Meta's dialog choose your business portfolio, the dataset AdTo may send to and, to see [campaign names](/dashboard/overview/#names-of-meta-campaigns) in place of IDs and what campaigns cost, your ad account, and confirm. AdTo asks for two permissions, `ads_read` and `business_management`. It asks for no Page, and cannot create or change ads.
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

One switch at the top, **Sending**, turns everything on or off. Its label reads **Off**, **Paused** or **Sending**. Off keeps the connection and sends nothing. Paused is a [pause](#when-meta-refuses): nothing is sent, and the card offers **Resume** or **Connect again**. The switches save at once; a new name has a **Save** of its own. Members and owners change the card; a viewer can change nothing.

- **Results** shows what was sent in the last 7 days, for installs, sign-ups, trials, subscriptions, purchases and each of your app's own events, with the held back (by reason), failed and waiting counts, the last 24 hours and the last send. Beside the counts is Meta's [match score](#results) for each event. Under them are the ad sets that use the events, or a strip when none does, and the [recent sends](#the-delivery-log).
- **Events** is one list of what is sent: what happens in your app, its name on Meta, and a switch. Installs always go. Under the **Sign-ups**, **First free trial**, **First subscription payment** and **One-time purchases** rows are [your app's own events](#your-apps-own-events), with **Add event**. **Send a test event** is at the bottom.
- **Connection** shows the business, the dataset, the ad accounts AdTo can read campaign names from and who connected, with **Change dataset**, **Connect again** and **Disconnect**.

### When there is no card

The **Meta Conversions API** card is under **Integrations → Meta** only for an account that Connect to Meta is offered to.

- **Hosted AdTo:** the login is being opened account by account while Meta reviews AdTo's app. Until your account has it, that page has no Meta Conversions API card.
- **Self-hosted:** the login needs your own Meta app. Set `META_APP_ID`, `META_APP_SECRET` and `META_LOGIN_CONFIG_ID` (the ID of a Facebook Login for Business configuration made from Meta's "Conversions API partner integration" template), and name the accounts that get it in `META_LOGIN_ACCOUNTS` (usernames or account IDs, comma-separated, or `*` for every account). With any of the first three unset, or for an account that is not named, there is no card. Apps that are already connected need only the first two: with `META_APP_ID` and `META_APP_SECRET` set their installs are sent, their logins are checked and renewed, and AdTo asks Meta to end a token it lets go of. Keep those two set while any app is connected; unsetting `META_LOGIN_CONFIG_ID` alone only stops new logins.
- **A test environment** never has it.

Without the card the Admin API routes answer `404 meta_not_available`, and `GET /api/admin/me` says `meta_login_available: false`.

One exception: an app that was connected while the login was offered keeps its card, so a connection that still sends can always be seen, changed and disconnected. Only **Connect again** is missing.

## Choose the event name

On the **Events** tab, the name beside **New installs** is the Meta event the install arrives under. To change it, press the pencil, type a name under **Send as** or pick one of Meta's events, and press **Save**. Ad sets keep using the old name until you change them in Meta. Choose one that nothing else sends to the same dataset. The card refuses a name that one of your app's own events that is on already uses.

- `Lead` is the default. It is a standard event every campaign objective accepts, and an app rarely sends it.
- If your app already sends an event through Meta's SDK or your site sends it through the pixel (for example `Subscribe` or `AddPaymentInfo`), do not pick that name: Meta would add the two together.
- A custom name such as `AdtoInstall` also works; create a custom conversion from it in Events Manager before optimising for it.

Then, in Ads Manager, set the campaign's conversion event to that name. Meta's delivery system needs about 50 of the chosen event per ad set per week to leave its learning phase; with fewer installs than that, it still reports them, and optimises less precisely.

Each install event's `event_id` is the AdTo install id. If your own server also reports the same install to the same dataset under the same event name, send the install id as `event_id` and Meta counts it once.

## Help Meta match more installs

Meta matches an install on the click id, and on what it knows about the person. Your app can give AdTo more for Meta to match on: [identify](/sdk/events/#identify) the user with their email address, phone number and name, as soon as you have them.

- **Phone numbers need the country code.** Pass them starting with `+` or `00`, such as `+447700900123`. A number without one is not used.
- **Identify early.** After an install, AdTo waits up to fifteen minutes for your app to identify the person. It sends the install as soon as the app does, else after the fifteen minutes with what it has. If the app identifies them without both a name and a gender, AdTo gives it five minutes from that identify to send the rest. Meanwhile the card counts the install as waiting.
- **Shared links are the exception.** On a [shared landing page](/sdk/web/#the-link-that-brought-the-visitor-keeps-the-install), the link that gets the credit may be one someone else tapped and shared. AdTo then sends the install without the customer's details, and without waiting.

The [privacy policy](https://adto.app/privacy) describes what the hosted service sends to Meta.

## What is held back

When AdTo holds back an install under one of the rules below, it is counted under **Held back** on the **Results** tab, by reason, and the delivery log shows why.

| Reason | Meaning | Can you change it? |
|---|---|---|
| The tap came from Meta's own network | Meta's reviewers load a new ad's link from Meta's own servers. Those are not people. | No |
| Meta's own install referrer reported it | The install arrived with Meta's install referrer, which Meta's SDK already reports. Sending it again would count it twice. | No |
| A reinstall or an app update | App updates, and reinstalls that don't count as new installs, are held back. A [reinstall after the app's configured long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) counts as a new install and can be sent. | No |
| A test device | A device on your [test devices](/start/fraud-rules/#test-devices) list. | Remove it from the list |
| No browser user agent | The installer's tap stored none, and Meta requires it for website events. | No |
| The customer was erased | You erased a customer identified on the install while it was still waiting to be sent. | No |

An install held back stays held back. An install that is still waiting to be sent (the app has not identified the person yet, Meta was unreachable, or the connection was paused) is checked again before every attempt, so a device you add to the test list meanwhile is held back.

The install's country and the iPhone tracking prompt hold nothing back. Rows logged before the 20 December 2026 update may still give a country or tracking permission as their reason.

## Sign-ups (CompleteRegistration)

The **Sign-ups** switch, on the **Events** tab, sends one website event per install, Meta's `CompleteRegistration` unless you rename it: the first time your app [identifies](/sdk/events/#identify) its user on it, whether that is a new sign-up or a login. It is off by default, and only a first identification within 167 hours of the install counts.

To rename it, press the pencil on the **Sign-ups** row, pick one of Meta's events or type your own name (not `Purchase`), and press **Save**. A sign-up still waiting goes under the new name, and nothing already sent goes again. Ad sets keep looking for the old name until you change them in Meta.

The sign-up uses the same credited ad tap as the install. It waits only when the identification did not give both a name and a gender: then it goes five minutes after that identification, with the details the person has by then. The same [shared-link exception](#help-meta-match-more-installs) applies. Its `event_id` is `reg_` followed by the install id, so a retry is counted once. Its time is the time of the identification, or of the install if the app identified the person first. The same hold-back rules as for installs apply, and are checked again before every send and retry. A second identify, a later customer on the same install, or turning the switch on later sends nothing more.

Two things to know before you turn it on:

- **The event name.** Installs and sign-ups cannot share a name, because they would then be the same event: the card refuses to turn the switch on while installs are sent under the sign-ups' name. Give one of them another name.
- **Your own event.** Turn the switch on only if your app does not send that name (`CompleteRegistration` unless you changed it) to this dataset itself, through Meta's SDK or your site's pixel: Meta would count both.

Meta needs about 50 results a week in an ad set to finish learning; with fewer sign-ups than that, use them for reporting. With sign-ups on, the [Results](#results) tab also lists the ad sets that use the sign-up event on this dataset.

## Trials, subscriptions and purchases

Three rows on the **Events** tab send these website events for an install from a Meta ad tap. Each has its own switch and pencil.

| Row | When | Default name |
|---|---|---|
| **First free trial** | The install's first free trial starts. | `StartTrial` |
| **First subscription payment** | The install's first paid subscription payment, including the first one after a trial. | `Subscribe` |
| **One-time purchases** | Every purchase that isn't a subscription, such as a coin pack. An App Store non-renewing subscription counts as one too. | `Purchase` |

New connections start with all three off. A connection made before the rows were separate keeps its earlier setting for all three, and **Connect again** keeps your choices.

Press the pencil to pick one of Meta's events or type your own name. Only **First subscription payment** and **One-time purchases** can share a name or use `Purchase`. A payment that is still waiting goes under the name and switch as they are when it is sent. Renaming a row doesn't send a trial or first subscription payment again. A later renewal is not sent.

Only [purchases](/sdk/revenue/) AdTo has verified are sent: an App Store purchase from Apple's server notification or from the signed transaction your app sends, a Google Play one-time purchase confirmed by Google's notification, or a purchase RevenueCat reports. A Google Play notification alone cannot tell a trial from a paid start, so Play trials and subscriptions need RevenueCat.

Each event uses the install's credited ad tap, its own event ID and the time of purchase. A free trial has a value of zero when its currency is known. When another tap lends the install its credit, the event excludes personal details and the subscription ID.

The [hold-back rules](#what-is-held-back) for installs apply. Also not sent: App Store and RevenueCat sandbox purchases, refunds, [web purchases](/sdk/revenue/) (your checkout's pixel may already have reported them), a paid event with no known currency, a trial or subscription bought before the install, and a purchase more than 167 hours old. A refund stops an event that is still waiting. Turning off auto-renew does not take the payment back: an event that is still waiting is still sent. A web trial or first subscription still counts as the install's first, so a later store one is not sent.

Leave a row off if your app or site already sends its event to this dataset: Meta would count both.

## Your app's own events

An event your app sends with [`track`](/sdk/events/), such as `Workout_finished`, can go to Meta too. You set it up on the card; the app needs no update. It is sent for people AdTo credited to a Meta ad tap.

1. On the **Events** tab press **Add event**. The list shows the events your app sent in the last 30 days that are not on the tab yet, how often each came, and how many people from Meta ads sent it. An event whose name matches one of Meta's may already be on the tab, switched off.
2. Pick the event. **Not needed** marks one that sign-ups or payments already cover. You can still pick it.
3. Choose its name on Meta:
   - **Use a Meta event**, such as `AddToCart`. Ads can optimise for it directly.
   - **Keep its own name.** It shows in Meta's reports under that name. To optimise ads for it, first make a custom conversion from it in Events Manager. A name Meta does not take needs a short one: up to 50 letters, digits, spaces, `_` or `-`, starting with a letter.
4. Choose **Once per person** or **Every time**, and press **Add to list**. It is added switched off.
5. Turn on its switch. Check in Events Manager that your app does not already send that name to Meta itself (**Look in Events Manager** opens your dataset), tick the box and press **Turn on**. Meta would count both, and AdTo cannot check this for you.

The pencil changes a row. A new name on a row that is on is checked again before it is saved. **Remove** takes the event off the list.

- **Only from now on.** Events from before you turned it on are not sent. Nor are those from while its switch was off.
- **Once per person** means once for an install, a device and a customer, so a reinstall or a second phone with the same customer sends no second one.
- **One name, one event.** Two events that are on cannot share a name on Meta, and neither can take the name of an installs, sign-ups or payments row that is on.
- **The [hold-back rules](#what-is-held-back) for installs apply**, and an event more than 167 hours old is not sent. An event still waiting when you remove it, turn it off or rename it is not sent.
- **A warning on the row** says when your app has not sent the event for 7 days. It was probably renamed or removed in the app.
- An app can have up to 100 of its own events on the list. A change can take a minute to apply.

[Disconnecting](#disconnect) the app removes these events from the card. Each change is in the [audit log](/dashboard/settings/#audit-log).

## Test the connection

1. On the **Events** tab, press **Send a test event**.
2. Open the dataset's **Test events** tab in Events Manager, where the card's **Open Test events** link goes, and copy the code shown there (for example `TEST12345`).
3. Paste it into **Test event code** and press **Send test**. The card shows Meta's answer, and the event appears under **Test events** within a minute. **Send test** is disabled until a code is pasted, and while the event name has an unsaved change.

The code is used for that one test event only. AdTo stores it nowhere, so there is nothing to remove afterwards, and no real install is ever sent with a code.

Meta's documentation says events sent with a code "are not dropped": they show under Test events **and** are processed like any other event. So the test event is one real event in your dataset. It is named `AdToTest`, whatever name you chose for installs. It carries no click id, so it is credited to no ad.

The test event names no install, tap or customer. It is never sent a second time. If Meta answers it by refusing the login itself, the connection pauses as it does after any send (see below), and the card shows it.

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

On the left, the events sent in the last 7 days: installs, sign-ups, each of your app's own events under its name on Meta, and trials, subscriptions and purchases while [purchases](#trials-subscriptions-and-purchases) are on or some were sent. Under them, the events held back in the last 7 days by reason, the failed ones, and those waiting now, however old. Then the sends of the last 24 hours and the time of the last one.

Beside the counts, **Match score out of 10** is Meta's Event Match Quality for each event AdTo sends to the dataset: how well Meta can tell who each event is about. Each event has a score and a bar, with a mark at the score to aim for, 8.5. **Details** shows the score's last 7 days, how often each match key arrives with the event, and a warning when the score is under 6 or fell by more than 0.5. Under a low score the card says what would help most. Under the sign-ups' score the card can also say what part of the last 7 days' sign-ups hide their email with Apple's Hide My Email, because Meta can't match those by email. It needs at least 20 people. The scores are read from Meta when the tab opens, every 30 minutes in the background and when you press **Refresh**, though never more than once a minute for one connection.

Under that, the ad sets in your Meta account that use the events AdTo sends from this dataset, each with its objective, its spend, the event, and whether it uses it for **Optimisation** or only for **Targeting**. The spend is what Meta reports for the day it was asked, not the ad set's total: the card says **today** beside it, or the date when it shows an answer from an earlier day. When they use the events only for targeting, the card says that none of them optimises for these events yet.

When no ad set uses any of the events, to optimise or to target, a strip says:

> No ad set uses these events yet. Meta records them but doesn't learn from them.

Press **Set up in Ads Manager** and set an ad set's conversion event to one of these events on this dataset, or change the name of new installs to the event your ad sets already use. The strip shows only for Meta's answer about the settings as they are now, while Sending is on and nothing is being saved.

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

The **Results** tab counts every kind but tests: sent in the last 7 days by kind and by event name, sent in the last 24 hours, failed and held back (by reason) in the last 7 days, and waiting now, however old. **Recent sends** lists the latest 4 rows and **All sends** the latest 200, of every kind, with Meta's answer. `GET /api/admin/apps/:id/meta-conversions/deliveries` returns up to 200; see the [Admin API](/api/admin-api/).

A row holds the install id, the event name and time, the result and Meta's trace id. It holds no click id and no user agent: the request is built from the install and its tap each time it is sent. Rows are deleted after 30 days, or at your retention window when that is shorter. Deleting a link together with its data deletes the rows of its installs. Erasing a device deletes the rows of its installs, and an install that was still waiting is then never sent. A device's [data export](/guides/privacy-and-data/) lists its install, sign-up, trial, subscription and purchase deliveries under `sent_to_meta`, including those held back. A customer's export includes the deliveries of devices only they used, plus their own sign-up and purchase deliveries (trials and subscriptions included) on shared devices. Erasing the customer removes their completed personal deliveries and marks affected pending deliveries `customer_erased`.

Disconnecting deletes the token and the log. The [audit log](/dashboard/settings/#audit-log), which is kept as long as your account, records that the app was connected, changed, paused or disconnected and which settings changed; it never names the business or the dataset, so none of that is left in AdTo after you disconnect. What Meta already received stays with Meta; manage it in Events Manager.

## Not included yet

- Subscription renewals. If your app reports those through Meta's SDK, keep doing so.
- Reinstalls that don't count as new installs.
- Meta's app-events route (`action_source: "app"`), which needs the dataset linked to the app in Meta.
- Other ad networks.
