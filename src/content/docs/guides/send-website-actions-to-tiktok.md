---
title: Send website actions to TikTok
description: Connect an app to TikTok's Events API with Connect with TikTok, so each download button press or form that followed a tap on your TikTok ad is reported to your pixel; what exactly is sent, what is held back and why, how to test it, and how to disconnect.
sidebar:
  order: 6
---

When an ad on TikTok opens an AdTo link, TikTok sees the tap and nothing after it. A campaign then can only optimise for clicks. With this connection, AdTo reports what the visitor did next on your website (pressed the download button, or sent a form) to your own TikTok pixel through the [Events API](https://business-api.tiktok.com/portal/docs), so TikTok Ads Manager can count those actions per ad and optimise for them.

**App installs are not sent.** TikTok accepts app installs only from its measurement partners, and AdTo is not one. AdTo still credits an install to a TikTok tap in its own reports, and the card shows how many there were; nothing about them goes to TikTok.

It is off until you connect an app, save the page and switch sending on.

## How it works

1. TikTok adds its click id, `ttclid`, to the link's URL when someone taps your ad. AdTo stores it on the tap.
2. The link sends the visitor on to your page, with AdTo's own click id in the address (`adto_click`).
3. On that page the visitor presses the download button, and the page tells AdTo with [`adto.track`](/sdk/web/).
4. AdTo sends one event to your pixel: `Download`, the time the visitor pressed, the page's address and TikTok's click id.

Only an action that followed a tap with a `ttclid` is sent. A visitor who came any other way is never sent.

## Before you connect

You need:

- A TikTok ad account with a **pixel** (a web data source in [TikTok Events Manager](https://ads.tiktok.com/i18n/events_manager)).
- The ad's destination set to an **AdTo link** that leads to a web page, with **Add the click id to website destinations** turned on for that link, and the link bound to the app.
- [adto.js](/sdk/web/) on that page, with the page's site on one of your **site keys**.

A test environment cannot be connected: its traffic is your own. It has no TikTok Events API card.

## Connect with TikTok

An app is connected in one way: **Connect with TikTok**, a login in the dashboard. You copy no access token, and AdTo takes none: the token is one TikTok gives AdTo, and you never see it. A person has to do it in the dashboard; an API key or an MCP client cannot log in to TikTok, so the [Admin API](/api/admin-api/) connects nothing. Once the app is connected, the API reads the connection and changes its settings.

In the AdTo dashboard open **Apps**, the app, **Integrations → TikTok Events API**.

1. Press **Connect with TikTok**. TikTok's authorization page opens.
2. On TikTok's page tick the ad accounts AdTo may use and confirm. AdTo asks for three permissions: reading the ad account's information, reading its pixels, and reporting conversion events. It cannot create or change ads, and it reads no spend, audiences or reports.
3. Back on the card, AdTo lists those ad accounts by name and ID. Pick one, then pick one of its pixels, and press **Connect**. AdTo asks TikTok again at that moment. If TikTok refuses permission to list ad accounts, AdTo can use the accounts the login authorised. If TikTok doesn't answer, nothing is connected. You have 15 minutes; after that the login can no longer be used, and you press **Connect with TikTok** again. The next scheduled run deletes the login and asks TikTok to end its token. Pressing **Cancel**, or logging in again before picking, does that at once. If TikTok does not answer, AdTo keeps asking as after a [disconnect](#disconnect).

The card then reads **Connected to TikTok · sending is off**, with the ad account, the pixel and who connected it.

While you choose, AdTo keeps up to 200 authorised ad accounts, with names when TikTok gives them. The finished connection keeps the chosen ad account and pixel (IDs and names), the list of permissions granted, and an access token. The token is stored encrypted, never shown, never returned by the API and never written to a log. AdTo does not receive your TikTok profile, name or email.

Things that can happen on the way:

- **The ad account has no pixel.** The card says so and links to TikTok Events Manager. You can press **Connect without a pixel** and pick one later; nothing is sent until you do.
- **TikTok will not list the pixels.** The card shows TikTok's message. It usually means a permission was unticked on TikTok's page: connect again and leave all three ticked.
- **TikTok gives no answer for the pixels, or stops part way.** The card says so and offers **Try again**. The pixels TikTok listed before stay on show, and one of them is picked for you; whether a pixel may be used is decided by TikTok's answer when you press **Connect**.
- **You leave TikTok's page, or it takes more than 10 minutes.** Nothing is connected. Press the button again.
- **TikTok gives no answer when you press Connect.** Nothing is connected, and the card says so. The login keeps waiting for its 15 minutes: press **Connect** again.
- **The login is no longer waiting when you press Connect** (you cancelled it in another tab, logged in again, disconnected the app, or its 15 minutes ran out). Nothing is connected: that login can no longer be used, and AdTo deletes it and asks TikTok to end its token. The card clears the picker and shows what is there now: press **Connect with TikTok** again.
- **TikTok no longer accepts the login** (someone removed AdTo at TikTok in the meantime). The login is deleted. Press **Connect with TikTok** again.

### When there is no card

The **TikTok Events API** card is on an app's page only for an account that Connect with TikTok is offered to.

- **Hosted AdTo:** the login is being opened account by account. Until your account has it, the app page has no TikTok Events API card.
- **Self-hosted:** the login needs your own TikTok for Business developer app. Set `TIKTOK_APP_ID`, `TIKTOK_APP_SECRET` and `TIKTOK_AUTH_URL` (the **Advertiser authorization URL** the developer portal shows on the app's page), register `<WEB_URL>/api/integrations/tiktok/callback` as the app's **Advertiser redirect URL**, and name the accounts that get the button in `TIKTOK_LOGIN_ACCOUNTS` (usernames or account IDs, comma-separated, or `*` for every account). With any of the first three unset, or for an account that is not named, there is no card. Apps that are already connected need only `TIKTOK_APP_ID` and `TIKTOK_APP_SECRET`: with those two set their actions are sent, their logins are checked, and a token AdTo lets go of is ended at TikTok. So keep those two set while any app is still connected; unsetting `TIKTOK_AUTH_URL` alone only stops new logins.
- **A test environment** never has it.

Without the card the Admin API routes answer `404 tiktok_not_available`, and `GET /api/admin/me` says `tiktok_login_available: false`.

One exception: an app that was connected while the login was offered keeps its card, so a connection that still sends can always be seen, changed and disconnected. Only **Connect again** is missing.

## Set up the page

A new connection sends nothing. The card lists what is still missing:

1. **Pick a pixel**, if you connected without one.
2. **Save the page.** **The page with the button or the form** is the https address of the page the visitor acts on. Its site must be on one of your site keys. Only actions reported from this page are sent, and TikTok is given this address without its query string.
3. **Report the action from that page**, with an id of its own:

   ```js
   document.querySelector('#download').addEventListener('click', () => {
     adto.track('download', { event_id: 'download-' + adto.clickId() });
   });
   ```

   `download` is the name the card expects by default; **The action's name on your page** changes it. The `event_id` is required: it is how AdTo tells a second press, a reload or a retry from a new action. With the id above, one tap on your ad counts as one download however often the button is pressed. An action without `event_id` is held back.
4. **Send a test event** ([below](#test-the-connection)), then turn on **Send actions to TikTok** and save. The switch cannot be turned on before TikTok has accepted a test event for this pixel.

### Choose the event

**Send each action as** is the TikTok event the action arrives under.

- `Download` is the default, for a button that leads to the store or starts a download.
- `Lead` is for a form the visitor sent. Use it only for a real form.

AdTo should be the only sender of that event to the pixel. If TikTok's own pixel on the same page also sends it, TikTok counts both.

In TikTok Ads Manager, set the campaign's optimisation event to the one you chose on this pixel.

## What is sent

One request per action, to `https://business-api.tiktok.com/open_api/v1.3/event/track/`, with the token in the `Access-Token` header:

```json
{
  "event_source": "web",
  "event_source_id": "CABC1234DEF567890GHI",
  "data": [
    {
      "event": "Download",
      "event_time": 1797077412,
      "event_id": "5f0d2a7e-0f0b-4c66-9f1c-0f6f3a0f8c21",
      "user": { "ttclid": "E.C.P.v3fQ2RHacdksKfofPmlyuStIIHJ4Af1tKYxF9zz2c2PLx1Oaw15oHpcfl5AH" },
      "page": { "url": "https://www.example.com/get" }
    }
  ]
}
```

| Field | Value |
|---|---|
| `event_source_id` | Your pixel's code. |
| `event` | `Download`, or `Lead`. |
| `event_time` | When the visitor acted, in seconds, on AdTo's clock. adto.js reports what the visitor's clock showed when they acted and when it sent the request; AdTo takes the difference from the time it received the request, so a visitor's clock that is hours wrong changes nothing. Never later than the time AdTo received it. |
| `event_id` | The AdTo event's id, the same at every attempt, so TikTok counts the action once. |
| `user.ttclid` | TikTok's click id, exactly as TikTok added it to the link when the ad was tapped. |
| `page.url` | The page the action was reported from: its origin and path, without query string, fragment or trailing slash. |

Nothing else about the person is sent: no IP address, no user agent, no device id, no advertising ID, no email or phone number (hashed or not), no customer id, no UTM or other campaign parameter, no revenue.

## What is held back

Each action that followed a TikTok ad tap and was **not** sent is counted on the card and kept in the delivery log with its reason.

| Reason | Meaning | Can you change it? |
|---|---|---|
| The tapped link belongs to no app | AdTo does not guess which app's pixel an action is for. | Set the link's app |
| The click id is a placeholder or malformed | The ad's URL was written by hand with `__CLICKID__` unfilled, or the value is not a click id. | Fix the ad's URL |
| The page gave the action no `event_id` | A repeat could not be told from a second action. | Pass `event_id` to `adto.track` |
| The page did not say where the action happened | The request named no page, or one of another site than it came from. | Update adto.js |
| The action came from another page | Not the page saved on the card. | Save that page instead |
| The time is in the future or too old | The action waited more than 47 hours on the page before it was sent, or the page sent an invalid timestamp. A missing timestamp counts as the time AdTo received the action. | No |
| A test device | The tap's device, or the device of an install credited to the tap, is on your [test devices](/start/fraud-rules/#test-devices) list. | Remove it from the list |
| The destination changed | You picked another pixel while the action waited. An action is never sent to a pixel it was not made for. | No |
| From the EEA, the UK, the Crown Dependencies or Switzerland | See [below](#consent-in-europe). | The consent switch |
| The country is unknown | Consent cannot be ruled out. | The consent switch |
| The page did not report the visitor's consent | The switch is on, and the page's request did not say the visitor agreed: the page did not call `adto.consent(true)` for this visitor, and its script tag does not say `data-consent="granted"`. | Call it when the visitor agrees |

An action held back stays held back. An action that is still waiting to be sent (TikTok was unreachable, or the connection was paused) is checked again before every attempt, so a switch you turn off, or a device you add to the test list, holds it back.

A test environment's actions are never looked at.

### Consent in Europe

TikTok's terms make you responsible for having a lawful basis, which in the EEA, the UK, the Crown Dependencies (Jersey, Guernsey and the Isle of Man) and Switzerland means the person's consent, before data about them is shared with TikTok. By default an action is held back when the visitor's country or the tap's country is in one of those places, or when neither is known.

**Also send actions of visitors in the EEA, the UK, the Crown Dependencies and Switzerland who agreed** changes that: such an action is then sent when your page reported the visitor's consent, and held back otherwise. A page reports it in one of two ways:

- It calls [`adto.consent(true)`](/sdk/web/#consent) for that visitor, from your consent banner. This is consent reported visitor by visitor.
- Its script tag says `data-consent="granted"`. adto.js then reports consent for **every** visitor of the page who has not refused, without asking. Use it only when your site has already collected consent for sharing with TikTok before the page loads adto.js: with that setting your site states that it did, and you are responsible for it. Calling `adto.consent(false)` stops reporting and clears queued events. Global Privacy Control counts as a refusal unless the visitor already has a saved grant or your page calls `adto.consent(true)`. The `granted` script setting alone does not override a refusal.

Turn the switch on only if your site collects that consent.

## Test the connection

1. In [TikTok Events Manager](https://ads.tiktok.com/i18n/events_manager) open your pixel, **Test Events**, **Test server events**, and copy the code shown there.
2. Paste it into **Test event code** on the card and press **Send test event**.
3. The card shows TikTok's answer, and the event appears under Test Events.

AdTo uses the code for that one request and stores it nowhere, so a real action never carries it. The test event names no visitor: it carries the example click id from TikTok's own documentation, the page you saved and the time now.

A test event TikTok accepted marks the pixel as tested, which **Send actions to TikTok** needs. Changing the ad account or the pixel switches sending off until the new pixel is tested.

A test event TikTok refuses for the pixel or the event pauses nothing: the card shows TikTok's message. If TikTok answers it by refusing the login itself, the connection pauses as it does after any send (see below), and the card shows it.

## When TikTok refuses

| What happened | What AdTo does |
|---|---|
| TikTok is unreachable, answers with a server error, reports a rate limit, or what comes back is not TikTok's own answer (an error page or a redirect from its network, without one of TikTok's return codes) | Tries again after 5, 30 and 120 minutes, then 12 hours, then daily, while the action is under 47 hours old. |
| TikTok no longer accepts AdTo's access | Pauses the connection and says so on the card and in the [audit log](/dashboard/settings/#audit-log). Nothing is sent while paused. It happens when someone removes AdTo from the ad account's authorised apps at TikTok. AdTo notices within about half an hour even when no action arrives, because it asks TikTok about each connection every 30 minutes; a test event, or the card reading the ad accounts or the pixels, finds it out at once. The token is dead, so AdTo deletes it; your settings and the log stay. Press **Connect again**. Saving a setting does not resume it. |
| TikTok no longer lists the ad account for this login, or the pixel is gone | The same pause, the token kept. Press **Change ad account or pixel** and pick another, or press **Connect again**. Saving resumes. |
| TikTok rejects the event itself | The event is marked failed with TikTok's message, and is not retried. |

TikTok's event window is 48 hours. AdTo keeps the last hour in reserve and stops sending actions older than 47 hours: one that waited longer is marked failed instead of sent.

## Disconnect

Press **Disconnect**. AdTo deletes the connection with its token, the ad account and pixel details and the delivery log, and asks TikTok to end the token. If TikTok does not answer, AdTo keeps that token, encrypted and with nothing else beside it, and asks again for up to 24 hours; then it deletes it, and the card has already told you that TikTok did not confirm. A login of the app that still waited for its pick is deleted and ended at TikTok with it. The [audit log](/dashboard/settings/#audit-log), which stays, says that an ad account and a pixel were set or changed and by whom, never which ones. The card then links to the page at TikTok where you see the apps you have authorised, and can remove AdTo yourself. If another of your apps holds the same TikTok login, connected or with a login still waiting for its pick, that access is left in place: the last one to let go ends it.

Connecting an app again with a new login replaces its token, and AdTo asks TikTok to end the earlier one. A login that was never finished is ended the same way: when you press **Cancel**, log in again before picking, or disconnect or delete the app meanwhile, AdTo deletes that login and asks TikTok to end its token. A login whose 15 minutes passed can no longer be used, and the next scheduled run does the same.

Deleting the app does the same as disconnecting it.

If you remove AdTo at TikTok first, the connection pauses within about half an hour, AdTo deletes the token TikTok no longer accepts, and nothing more is sent. The ad account and pixel names and the delivery log stay in your AdTo account until you press **Disconnect**.

## The delivery log

The card shows actions sent in the last 24 hours and 7 days, failed and held back (by reason) in the last 7 days, waiting now, however old, and the latest rows. `GET /api/admin/apps/:id/tiktok-events/deliveries` returns up to 200; see the [Admin API](/api/admin-api/).

A row holds the event name and time, the page, the country, the result and TikTok's request id. It also stores AdTo's event ID and click ID. TikTok's `ttclid` stays on the tap and is read again for each attempt. The delivery API doesn't expose the internal click ID. Rows are deleted after 30 days, or at your retention window when that is shorter. Deleting a link together with its data deletes the rows of its taps. Erasing a device or a customer deletes their rows, and an action that was still waiting is then never sent. A device's [data export](/guides/privacy-and-data/) lists them under `sent_to_tiktok`, and so does a customer's, for the actions that carry the customer's id.

Disconnecting deletes the token and the log. What TikTok already received stays with TikTok; manage it in TikTok Events Manager.

## Not included yet

- App installs and in-app events (TikTok takes those from its measurement partners only).
- Purchases and revenue.
- Hashed emails or phone numbers.
- Actions on a page a TikTok ad opened directly, without an AdTo link in between: the `ttclid` then never reaches AdTo.
- Counting an action once when TikTok's own browser pixel on the same page also sends it.
