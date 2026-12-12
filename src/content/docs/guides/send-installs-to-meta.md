---
title: Send installs to Meta
description: Connect an app to Meta's Conversions API, with Connect with Facebook or a pasted access token, so each new install that came from a Facebook or Instagram ad is reported back to Meta; what exactly is sent, what is held back and why, how to test it, and how to disconnect.
sidebar:
  order: 5
---

When an ad on Facebook or Instagram opens an AdTo link, Meta sees the tap and nothing after it: not the store, not the install. A campaign then can only optimise for link clicks. With this connection, AdTo reports each new install that came from such a tap to your own Meta dataset through the [Conversions API](https://developers.facebook.com/documentation/ads-commerce/conversions-api), so Ads Manager can count installs per ad and optimise for them.

It works with the SDK your app already has, and it is off until you connect an app. One exception: with the default settings an iPhone install is sent only when the app reports an advertising ID, which needs the [`flutter_adto_adid`](/sdk/device-data-and-privacy/) package and the App Tracking Transparency prompt ([below](#iphone-and-app-tracking-transparency)).

## How it works

1. Meta adds its click id, `fbclid`, to the link's URL when someone taps your ad. AdTo already stores it on the tap.
2. The person installs the app, and AdTo credits the install to that tap as usual.
3. AdTo sends one event to your dataset: the name you chose (`Lead` by default), the install's time, and Meta's click id in the `fbc` form Meta matches on.

Only installs AdTo credited to a tap are sent. An organic install, or one whose tap had no `fbclid`, is never sent.

## Connect an app

You need a Meta dataset (the pixel your ad account already uses is one) in a business portfolio you have full control of.

There are two ways to connect. Both send the same events, and either can replace the other on the same app at any time.

| | Connect with Facebook | Access token |
|---|---|---|
| What you do | Log in, choose the business and the dataset | Copy a dataset ID and a token from Events Manager |
| Where | The dashboard only | The dashboard or the [Admin API](/api/admin-api/) |
| The token | A token of your business that AdTo receives from Meta; you never see it | One you generate and paste |
| The card also shows | The business and dataset by name, and [which ad sets use the event](#in-meta) | The token's last four characters |
| Available | Where the button shows (see below) | Always |

A test environment cannot be connected either way: its installs are debug builds, and Meta would count them.

### Connect with Facebook

In the AdTo dashboard open **Apps**, the app, **Integrations → Meta Conversions API**.

1. Press **Connect with Facebook**. Meta's dialog opens.
2. In Meta's dialog choose your business portfolio and the dataset AdTo may send to, and confirm. AdTo asks for two permissions, `ads_read` and `business_management`. It asks for no ad account and no Page, and cannot create or change ads.
3. Back on the card, AdTo shows the business by name and its datasets. Pick the dataset and press **Connect**. AdTo first reads that dataset with the login: if the business lists a dataset the login may not use, the card says so and you pick another. You have 15 minutes; after that the login is deleted, and you press **Connect with Facebook** again.

The card then reads **Connected to Meta**, with the business, the dataset and who connected it. Installs are sent as `Lead` until you choose [another event name](#choose-the-event-name).

What AdTo receives from Meta and keeps: the business's ID and name, the dataset's ID and name, and an access token that belongs to your business (a system user of the business, not your personal Facebook account). The token is stored encrypted, never shown, never returned by the API and never written to a log. AdTo does not receive your Facebook profile, name or email. Because the token is the business's, the connection keeps working when the person who connected leaves your team or changes their Facebook password.

Things that can happen on the way:

- **The business has no dataset.** The card says so. Create one in [Events Manager](https://business.facebook.com/events_manager2) (**Connect data**), then press **Connect with Facebook** again.
- **Meta will not list the datasets.** The card asks for the dataset ID instead; copy it from Events Manager → the dataset → **Settings**. AdTo checks with your login that it may use that dataset before it connects.
- **You close Meta's dialog, or it takes more than 10 minutes.** Nothing is connected. Press the button again.

**When does the button show?** On hosted AdTo, Connect with Facebook is being opened account by account while Meta reviews AdTo's app; until your account has it, the card shows the access token form alone. On a self-hosted server the button needs your own Meta app: set `META_APP_ID`, `META_APP_SECRET` and `META_LOGIN_CONFIG_ID` (the ID of a Facebook Login for Business configuration made from Meta's "Conversions API partner integration" template), and name the accounts that get the button in `META_LOGIN_ACCOUNTS` (usernames, comma-separated, or `*` for every account). With any of the first three unset there is no button, and the access token works as before.

### With an access token

1. In [Meta Events Manager](https://business.facebook.com/events_manager2), open the dataset. Copy the **dataset ID** shown at the top of **Settings**.
2. In **Settings → Conversions API**, choose **Generate access token** and copy the token. It needs no app review.
3. On the card, choose **Use an access token instead** if the button is showing. Paste both, choose the event name, and press **Connect**.

The token is stored encrypted. It is never shown again, never returned by the API and never written to a log; only its last four characters are displayed. To replace it, paste a new one and save.

### Switch between the two

- From a token to a login: press **Connect with Facebook instead** on the card. Your event name, test code and switches stay.
- From a login to a token: choose **Use an access token instead**, paste the dataset ID and the token, and save. AdTo first ends the login's access at Meta, then sends with your token.

## Choose the event name

**Send each install as** is the Meta event the install arrives under. Choose one that nothing else sends to the same dataset.

- `Lead` is the default. It is a standard event every campaign objective accepts, and an app rarely sends it.
- If your app already sends an event through Meta's SDK or your site sends it through the pixel (for example `Subscribe` or `AddPaymentInfo`), do not pick that name: Meta would add the two together.
- A custom name such as `AdtoInstall` also works; create a custom conversion from it in Events Manager before optimising for it.

Then, in Ads Manager, set the campaign's conversion event to that name. Meta's delivery system needs about 50 of the chosen event per ad set per week to leave its learning phase; with fewer installs than that, it still reports them, and optimises less precisely.

Each event's `event_id` is the AdTo install id. If your own server also reports the same install to the same dataset under the same event name, send the install id as `event_id` and Meta counts it once.

## What is sent

One request per install, to `https://graph.facebook.com/v27.0/<dataset ID>/events`:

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
  "access_token": "…"
}
```

| Field | Value |
|---|---|
| `event_time` | When the app first launched (the install's time), in seconds. |
| `event_id` | The AdTo install id. |
| `event_source_url` | The link that was tapped, without its query string. |
| `fbc` | `fb.1.`, the tap's time in milliseconds, and the `fbclid` exactly as Meta sent it. |
| `client_user_agent` | The user agent of the browser that tapped the link. Meta requires it for website events. |

Nothing else about the person is sent: no IP address, no device id, no advertising ID, no customer id, no email or phone number.

## What is held back

Each install that came from a Meta ad tap and was **not** sent is listed on the card with its reason.

| Reason | Meaning | Can you change it? |
|---|---|---|
| The tap came from Meta's own network | Meta's reviewers load a new ad's link from Meta's own servers. Those are not people. | No |
| Meta's own install referrer reported it | The install arrived with Meta's install referrer, which Meta's SDK already reports. Sending it again would count it twice. | No |
| A reinstall or an app update | Only new installs are sent. | No |
| A test device | A device on your [test devices](/start/fraud-rules/#test-devices) list. | Remove it from the list |
| iPhone or iPad: the user did not allow tracking | See below. An install whose operating system AdTo does not recognise is treated the same way. | The first switch |
| From the EEA, the UK or Switzerland | See below. | The second switch |
| The country is unknown | Consent cannot be ruled out. | The second switch |

An install held back stays held back; a switch you turn on applies to the installs that arrive after it. The other way round is immediate: an install that is still waiting to be sent (Meta was unreachable, or the connection was paused) is checked again before every attempt, so a switch you turn off, or a device you add to the test list, holds it back.

### iPhone and App Tracking Transparency

Apple's rules call it tracking when data about a user from your app is linked with data from another company's app or site for advertising. Reporting an install to Meta together with Meta's click id is that. It needs the user's permission through the App Tracking Transparency prompt.

AdTo cannot see the prompt's answer directly. It knows the user allowed tracking when the install reported an advertising ID (IDFA), which the SDK can only read after the user tapped **Allow** (it needs the [`flutter_adto_adid`](/sdk/device-data-and-privacy/) package). So by default an iPhone install is sent only when it carries a real advertising ID. The ID is used for this decision only; it is not sent to Meta.

**Also send iPhone installs whose user did not allow tracking** removes that check. Turn it on only if your app's App Store privacy answers and your own legal advice cover it. This setting does not affect Android installs; the consent setting below does.

### Consent in Europe

Meta's Business Tools Terms make you responsible for having a lawful basis, which in the EEA, the UK and Switzerland means the person's consent, before data about them is shared with Meta. AdTo does not know whether your app asked. By default an install is held back when the install's country or the tap's country is in one of those places, or when neither is known.

**Also send installs from the EEA, the UK and Switzerland** removes that check. Turn it on only if your app collects that consent.

## Test the connection

1. In Events Manager open the dataset's **Test events** tab and copy the code shown there (for example `TEST12345`).
2. Paste it into **Test event code** on the card and save.
3. Press **Send test event**. The card shows Meta's answer, and the event appears under **Test events** within a minute.
4. Remove the code and save.

A test event code does not turn counting off. Meta's documentation says events sent with a code "are not dropped": they show under Test events **and** are processed like any other event. So:

- While a code is saved, **every** real install is sent with it and still counts. The card says so in an amber note. Remove the code once the connection is checked.
- The test event itself is one real event of the name you chose, in your dataset. It carries no click id, so it is credited to no ad.

The test event names no install and no tap. The only user agent in it is the browser you pressed the button in.

## When Meta refuses

| What happened | What AdTo does |
|---|---|
| Meta is unreachable, answers with a server error, or reports a rate limit | Tries again after 1, 5, 30 and 120 minutes, then 12 and 24 hours, then daily. |
| The token is expired, revoked or wrong | Pauses the connection and says so on the card and in the [audit log](/dashboard/settings/#audit-log). Nothing is sent while paused. Save a new token and everything that waited goes out. |
| Meta no longer accepts AdTo's access to your business (connected with Facebook) | The same pause, with the text "Meta no longer accepts AdTo's access to this business". It happens when someone removes AdTo under Connected apps in Meta Business Settings. AdTo notices within about half an hour even when no install arrives, because it asks Meta about each login every 30 minutes. The token is dead, so AdTo deletes it; the dataset, your settings and the log stay. Press **Connect again**, or paste an access token; saving a setting does not resume it. |
| Meta asks AdTo to delete the data of the Facebook login that connected the app | The connection pauses and the card says so. AdTo deletes that login's token and the ID Meta gave it; the dataset, your settings and the log stay. Press **Connect again**, or paste an access token. |
| Meta does not know the dataset ID, or the token may not send to it | The same pause. Check both and save again. For a login: change the dataset, or connect again and include it. |
| Meta rejects the event itself | The event is marked failed with Meta's message, and is not retried. |

Meta accepts no event older than 7 days, so an install that waited that long is marked failed instead of sent.

## In Meta

For an app connected with Facebook, the card has an **In Meta** panel: the ad sets in your Meta account that use the event AdTo sends from this dataset, each with its objective, its spend as Meta reports it, and whether it uses the event for **Optimisation** or only for **Targeting**. It comes from Meta's Dataset Quality API. AdTo reads it when you open the card if its copy is more than 5 minutes old, every 30 minutes in the background, and when you press **Refresh**, though never more than once a minute for one connection.

When no ad set optimises on the event, the panel says:

> No ad set optimises on Lead in this dataset, so Meta is not learning from these installs.

AdTo is then sending installs that no campaign is tuned by. In Ads Manager, set an ad set's conversion event to that event on this dataset, or change **Send each install as** to the event your ad sets already use.

If Meta refuses to say, the panel shows Meta's message. If Meta cannot be reached, the panel keeps what Meta last said, with the time it was read and a line saying the latest try failed, and AdTo asks again every minute until Meta answers. Either way sending is not affected, and the connection is not paused. A connection made with a pasted token has no panel: that token can only send.

## Disconnect

- **Connected with Facebook:** press **Disconnect**. AdTo asks Meta to end the token, then deletes the token, the business and dataset details and the delivery log. The card then links to **Connected apps** in Meta Business Settings (`https://business.facebook.com/latest/settings/connected_apps/`), where you can remove AdTo from the business itself; that step is yours, AdTo cannot do it for you. Each login has its own token, so disconnecting one app leaves your other apps connected, to the same business or another.
- **Connected with a token:** press **Remove**. AdTo deletes the token and the log. The token is your own: delete it in Events Manager if you no longer want it to exist.

Deleting the app does the same as disconnecting it. Logging in again on a connected app replaces its token, and AdTo asks Meta to end the earlier one.

If you remove AdTo under Connected apps first, the connection pauses within about half an hour, AdTo deletes the token Meta no longer accepts, and nothing more is sent. If you ask Meta to have AdTo delete your data there, Meta tells AdTo: AdTo deletes the token that login gave and the ID Meta gave it, pauses the connection, and the [audit log](/dashboard/settings/#audit-log) records it. In both cases the business and dataset names, the ad sets and the delivery log stay in your AdTo account until you press **Disconnect**.

## The delivery log

The card shows the counts for the last 24 hours and 7 days (sent, waiting, failed, held back by reason) and the latest 20 rows. `GET /api/admin/apps/:id/meta-conversions/deliveries` returns up to 200; see the [Admin API](/api/admin-api/).

A row holds the install id, the event name and time, the result and Meta's trace id. It holds no click id and no user agent: the request is built from the install and its tap each time it is sent. Rows are deleted after 30 days, or at your retention window when that is shorter. Deleting a link together with its data deletes the rows of its installs. Erasing a device deletes the rows of its installs, and an install that was still waiting is then never sent. A device's [data export](/guides/privacy-and-data/) lists them under `sent_to_meta`.

Removing or disconnecting the connection deletes the token and the log. What Meta already received stays with Meta; manage it in Events Manager.

## Not included yet

- In-app events, purchases and subscriptions. If your app reports those through Meta's SDK, keep doing so.
- Reinstalls.
- Meta's app-events route (`action_source: "app"`), which needs the dataset linked to the app in Meta.
- Other ad networks.
