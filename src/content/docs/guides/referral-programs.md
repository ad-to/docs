---
title: Referral programs
description: Give each user a referral link, show the invited friend who invited them, learn on the server when they signed up in the app or on your website, and reward the referrer from your webhook.
sidebar:
  order: 4
---

A referral program needs three things: a link that names the user who shares it, a reliable record that a new user arrived through it, and a moment to hand out the reward. AdTo provides all three. The record is made on the server from the link the install was credited to, so a modified app cannot claim someone else's reward.

## 1. Give each user their referral link

```dart
final link = await adto.createReferralLink(customerId: currentUser.id);
share(link.url); // e.g. https://acme.adto.app/r-3fa94c1b2e
```

`createReferralLink` returns the user's referral link, creating it on the first call and returning the same link afterwards. It works with the app's ordinary SDK key, which cannot create other links. The link has no destination of its own: it opens the app, or sends the visitor to the store and your app's fallback URL, like any link bound to your app. With several apps, the link belongs to the app that made it (Flutter 1.5.3 and later, React Native 1.3.0 and later, and the iOS and Android SDKs). From an older version it belongs to your oldest app. `customerId` is the id you pass to `identify`. The link's campaign is `referral` unless you pass `campaign`. Slugs starting with `r-` belong to referral links: no other link or temporary link can take one.

From a server, the same call is `POST /api/v1/referral-links` with `{"customer_id": "…"}`; it answers 201 with the new link, or 200 with the existing one.

### Or: one link with the referrer in the URL

If your backend already builds share links, Adjust-style, skip the call: add the user's id to any permanent link as `adto_referrer`, with whatever else the tap needs.

```
https://acme.adto.app/invite?adto_referrer=1042&adto_label=eyJpIjoxMDQyfQ%3D%3D&adto_fallback=https%3A%2F%2Facme.com%2F
```

Everything below works the same: the install gets `referrerCustomerId` `"1042"` (and the label as `install.clickParams?.label`), and the signup records the referral and sends `referral.converted`. The difference is trust. A referral link's customer is fixed on the server; a `adto_referrer` is whatever the URL says, so anyone can edit it to name someone else. The referral fraud rules apply to both kinds of link, [in the app](#5-watch-for-self-referrals) and [on your website](#fraud-rules-on-a-website-referral).

## 2. The friend installs and signs up

Nothing extra in the app: the friend taps the link, installs, opens the app, and your signup code calls `identify(customerId: newUser.id, name: newUser.name, email: newUser.email)` (with every contact field the app has). When that identify is the first one of a **new** customer on an install that is at most 30 days old, not a reinstall or an app update, and credited to a referral link, the server records a referral:

| Field | Value |
|---|---|
| `referrer_customer_id` | The customer the link belongs to |
| `referee_customer_id` | The new user |
| `install_id`, `link_slug` | The install and the referral link |
| `match_source`, `match_confidence` | How the install was attributed (`referrer`, `clipboard`, `fingerprint`; `guaranteed` or `high`) |
| `fraud_flags` | The install's fraud flags and the referral rules that hit (see step 5); empty when clean |
| `status` | `converted`, or `rejected` when the app blocks a referral rule that hit |

An install records at most one referral, and a customer is referred at most once, in the app and [on your website](#sign-ups-on-your-website) together. A user who identifies with the referrer's own id records none. An existing customer who identifies on the new install records none. When a link or tap named a referrer and no referral was recorded, the customer's page in the dashboard says which of these was the reason under **Referred by** ([Customers](/dashboard/customers/#profile)). A reinstall is the usual one in testing: on iOS the SDK keeps its device id in the Keychain, which survives deleting the app, so a test phone that had the app before reinstalls.

## 3. Show who invited them

The install result names the referrer. `install.link?.referrerCustomerId` is the customer whose referral link brought the install, and null for any other link. It arrives in `onAppInstalled` on the first launch, and `getAttributionData()` returns it on every later launch:

```dart
final install = await adto.getAttributionData();
final referrer = install?.link?.referrerCustomerId; // "u_1042", or null
if (referrer != null && !install!.isReinstall) {
  showInvitedBy(referrer); // look the name up in your own backend
}
```

React Native reads the same field: `(await adto.getAttributionData())?.link?.referrerCustomerId`. So do the [iOS](/ios/) and [Android](/android/) SDKs, as `install?.link?.referrerCustomerId`.

On a referral link the server sets it from the link, so nothing in the tapped URL can change it: a `adto_label`, a `adto_referrer` or any other parameter added to the link does not. On any other link it is the tap's `adto_referrer`, or null. It is there only when the install was credited (`matchConfidence` `guaranteed` or `high`), the same installs that can record a referral. A reinstall (`install.isReinstall`) never records one, so check it before promising a reward. `getAttributionData()` returns null while collection is off (`setEnabled(false)`).

Use it for the screen, not the reward: a modified app can show anything, so grant rewards from the webhook below.

## 4. Reward from the webhook

Webhooks subscribed to `referral.converted` that take the referral link's app (or every app) receive:

```json
{
  "event_id": "evt_1f0c…",
  "event": "referral.converted",
  "created_at": "2026-10-14T13:20:11.000Z",
  "attempt": 1,
  "data": {
  "username": "acme",
  "referral": {
    "id": "8b1d…",
    "referrer_customer_id": "u_1042",
    "referee_customer_id": "u_2210",
    "install_id": "3d2b6c1e-…",
    "match_source": "referrer",
    "match_confidence": "guaranteed",
    "fraud_flags": [],
    "created_at": "2026-10-14T13:20:11.000Z",
    "link": { "slug": "r-3fa94c1b2e", "url": "https://acme.adto.app/r-3fa94c1b2e" }
  },
  "processed_at": "2026-10-14T13:20:11.000Z"
  }
}
```

It is signed like every delivery and retried until delivered, with the same `event_id` each time (see [Webhooks](/api/webhooks/)). Grant the reward there, keyed on `referral.id`. If `match_confidence` matters to your policy, for example rewarding only `guaranteed` matches, decide it there too.

## 5. Watch for self-referrals

Every referral from an app install is checked against two [fraud rules](/start/fraud-rules/#referral-rules) of its own, on top of the install's:

- `referral_same_device`: the new customer signed up on a device the referrer used. The usual case is someone installing through their own link, signing in, then making a second account.
- `referral_same_network`: the install came from a network one of the referrer's other devices used in the 30 days before. Never on cellular data. A household trips it too, so it is weak evidence on its own.

`referral.fraud_flags` lists what hit, together with the install's own flags (an emulator, a re-signed build). Decide in your webhook what a flag costs, or let AdTo decide: on the [Apps](/dashboard/apps/#fraud-rules) page, tick **Reject referral** for either rule. A rejected referral is still recorded, as `rejected`, but sends no `referral.converted` and is not counted, so your reward code never sees it.

A referral from a sign-up on your website has no install. It has [three rules of its own](#fraud-rules-on-a-website-referral).

## Sign-ups on your website

A friend who taps a referral link on a computer has no app to install. When your users can also sign up on your website, [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins) there records the referral, and `referral.converted` reaches the same webhook. [Website sign-ups and referrals](/guides/website-sign-ups-and-referrals/) sets it up from an empty account.

The server records a referral when the call names a **new** customer, with a tap that still counts (7 days by default), on a referral link, or on a link whose tapped URL named a referrer with `adto_referrer`:

- **New** means two things: AdTo did not know the customer, and the account your server signed for was made after the tap. A user who had an account before they tapped is not referred.
- **The referrer comes from the link or the tap**, as in the app. Nothing the page sends names one.
- **None** for a user who names themself, through a deleted or a temporary link, or for a referrer who was erased since the tap.
- **One per tap.** Two new customers who sign up through the same tap make one referral, the first one's.

### One referral per new customer

A customer is referred once, wherever they sign up first:

| What happens | Referral |
|---|---|
| Signs up on the website through a referral link, then installs the app | One, from the website. In the app they are a known customer: their `customer.identified` says `new_customer: false`, and the install records no second referral, also when it came through another referral link. |
| Signs up on the website with no referral link, then installs through one | None. The website made them a customer first. |
| Signs up in the app, then signs in on the website | The app's, if it recorded one. The website's `customer.identified` says `new_customer: false`. |
| The website and the app name the same new customer at the same moment | One referral and one `referral.converted`: the call that made the customer has it. |

### The webhook

It goes only to webhooks with **Web sign-ups and referrals** turned on ([Integrations > Webhooks](/dashboard/apps/#webhooks)); the switch is off until you turn it on. The payload is the one of step 4 with `install_id: null`, `match_source: "web_click"`, `match_confidence: "guaranteed"`, a `fraud_flags` that lists only [the website's rules](#fraud-rules-on-a-website-referral), and two more fields, `source: "web"` and `web` (the website, the country, the tap and the link). A whole example is in [Webhooks](/api/webhooks/#a-referral-from-your-website). Key the reward on `referral.id`, as for the app's.

### Fraud rules on a website referral

The rules of step 5 compare the devices and networks of an install, and a website sign-up has none. Three [rules of its own](/start/fraud-rules/#referral-rules) run instead. They compare the sign-up with what AdTo noted each time the referrer, or another customer of yours, signed up or signed in on your website before:

- `referral_same_browser` (strong): the new customer signed up in a browser the referrer has signed up or signed in with. The usual case is someone who opens their own link, signs out and makes a second account.
- `referral_shared_browser` (moderate): the new customer signed up in a browser another customer of yours has used, who is not the referrer.
- `referral_same_network_device` (moderate): the referrer signed up or signed in from the same network in the 24 hours before, on a device with the same screen, time zone, language, browser and system, in a browser AdTo cannot tell is the same one. This is a referrer who cleared their cookies or opened a private window.

`referral.fraud_flags` lists the rules that hit, and nothing else: there is no install to add flags of its own. `guaranteed` means only that the page named a tap AdTo recorded.

**A flag changes nothing by itself.** The referral is recorded, and `referral.converted` goes out with the flags so your reward code can decide. A rule acts only when an app rejects on it: tick **Reject referral** for that rule under [Apps > Fraud rules](/dashboard/apps/#fraud-rules). The setting is read from the referral link's app, else from the website's app ([Settings > Website > Websites](/dashboard/settings/#websites)), else from your oldest app.

**A rejected referral** is stored as `rejected`, sends no `referral.converted` and is not counted, as in the app. The rest of the sign-up stays as it is: the customer, their `customer.identified` and the link's `signup` lead.

#### When the browsers could not be compared

AdTo knows a browser by a random id that `adto.js` keeps in a cookie, `adto_browser`, and sends with `identify`. The cookie is there only where storing is allowed ([Consent](/sdk/web/#consent)): where consent is asked for, not before the visitor has said yes, and never after a no, or under Global Privacy Control without a saved yes.

Each referral says whether the two browser rules had something to compare, as `browser_compared`:

| `browser_compared` | Meaning | On the customer's page |
|---|---|---|
| `true` | The sign-up and the referrer both had a browser id. | **website** |
| `false` | One of them had none. Only `referral_same_network_device` can then tie the sign-up to the referrer. | **website · not compared with the referrer's browser** |
| `null` | A referral from the app, or a website referral from before these rules ran. | **app**, or **website · not checked for fraud** |

It is on `referred_by` and each of `referrals` in [`GET /api/admin/customers/:customerId`](/api/admin-api/#analytics), and in the customer's [export](/guides/privacy-and-data/#a-request-from-one-person). The `referral.converted` payload does not have it. So an empty `fraud_flags` in the webhook means that no rule hit, and that can be because there was nothing to compare.

#### What these rules cannot do

They catch honest mistakes and simple cheating. They do not stop someone who sets out to cheat:

- **One real person with several real accounts.** A second account made on another device or in another browser looks like a new customer. The signature stops made-up users, not this.
- **The browser id is a cookie.** Cleared cookies, a private window or another browser have a new one, and a visitor who has not allowed storing has none. Safari deletes it after 7 days without a visit.
- **Two of the rules also hit honest people.** `referral_shared_browser` and `referral_same_network_device` hit families, schools and shared computers: several of your customers on one computer, or on the same kind of device on one network. We advise leaving these two as flags and not rejecting on them.

Decide the reward with that in mind:

- **Ask for a verified phone number** before an account can earn or give a reward. A second number costs more than a second email address.
- **Reward after the first purchase,** not at sign-up: wait for the referred customer's first `event.conversion` and pay then.
- **Cap it:** a limit on rewards per referrer, per day and in all.

## In the dashboard

The Overview shows a **Referrals** card once there is one; it counts converted referrals only. A customer's page shows who referred them and whom they referred, where each signed up (**app** or **website**, and for a website referral whether the browsers [could be compared](#when-the-browsers-could-not-be-compared)), a **rejected** chip and each referral's flags. The **Links** page lists referral links on their own **Referrals** tab, one row per customer with its clicks, installs and recorded referrals, and how many referrals were flagged or rejected; see [Links](/dashboard/links/#referral-links).
