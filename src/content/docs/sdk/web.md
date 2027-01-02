---
title: Web pixel (adto.js)
description: Credit sign-ups and purchases on your website to the link that brought the visitor, name the user who signed up there with adto.identify(), carry a visit's source and ad click id into your app links, and open the app on the page being read, from the websites you list, with consent where the law asks for it, and no IP stored.
sidebar:
  order: 9
---

Your links also send people to your website: the desktop QR page's website link, a mobile custom redirect, a link whose target is a web page. `adto.js` on that website reports what those visitors do there (a sign-up, a purchase), names the user who signed up or signed in, and AdTo credits it to the link they tapped, next to the app's installs and events. The Overview's Breakdown shows it under **Event source: web**, and the Links table in a **Web** column.

## Set it up

1. **List your website.** In [**Settings > Website > Websites**](/dashboard/settings/#websites), add the address of each site, like `shop.example.com` (it must use `https`; `localhost:3000` works while you develop), up to 20. Add each subdomain on its own. With more than one app, pick the app each site belongs to. AdTo takes events only from a listed address. A [test environment](/dashboard/settings/#test-environment) has its own list.

   From then on, a link that sends a visitor to a listed website [adds the click id](#the-click-id-on-your-links) to the address by itself.
2. **Add the script** to every page, before your own code that calls it:

```html
<script>window.adto = window.adto || [];</script>
<script src="https://api.adto.app/adto.js" data-account="acme" async></script>
```

`data-account` is your account's username (`t-acme` for the test environment of `acme`). It is public: it sits in your page source, and it only lets a listed website record leads, purchases and custom events. The snippet in Settings has the right host and username. A name from before a [change of link address](/dashboard/settings/#link-address) keeps working, in `data-account` and in [signatures](#the-signature). The script is about 5 KB gzipped and has no dependencies. Browsers keep it for an hour. A site with a Content-Security-Policy needs that host in `script-src` and `connect-src`.

## The click id on your links

A link whose web destination is on one of your listed websites gets `adto_click=<click id>` added to it: the link's target, a [routing rule's](/links/how-a-tap-is-routed/#geo-and-language-routing), a fallback URL (the link's or the app's), a custom redirect and the QR page's website link, on permanent, referral and temporary links, with or without an app. There is nothing to turn on. The address has to match a listed one exactly (scheme, host and port): `https://www.example.com` is not `https://example.com`, so list both if you send visitors to both.

Never to an App Store, Play or other store URL, an AppsFlyer, Adjust or Singular link, or an app scheme, listed or not. A URL that already has `adto_click` keeps it, and the rest of the URL stays as you wrote it.

### A site that redirects and drops the query

`adto.js` reads `adto_click` from the address of the page it runs on. A site that redirects the visitor before the script runs (to `www.`, to a language path, to a sign-in page) has to keep the query string on the way, or the click is lost. Check by opening one of your links and looking for `adto_click` in the address you end up on.

If a redirect of yours cannot keep the query string, read `adto_click` on your server before it redirects, keep it in the visitor's session, and pass it yourself as [`clickId`](#sign-ups-and-sign-ins) when the user signs up. Do not pass it for a visitor who said no: `clickId` is sent whatever they answered.

## Across subdomains

A cookie belongs to the host that wrote it, so a visitor who lands on `www.example.com` and signs up on `app.example.com` arrives there without the click. Add `data-cookie-domain` to the script tag on both:

```html
<script src="https://api.adto.app/adto.js" data-account="acme" data-cookie-domain="example.com" async></script>
```

`adto.js` then writes all its [cookies](#consent) for `example.com`, and deletes them there, so its subdomains share the click, the visit's source and the visitor's answer about consent. The value is the page's own host or a parent of it; any other value is ignored, and so is a domain that many sites share, such as `github.io`. Put the attribute on every page: a page without it does not write the domain's cookies again, so in Safari a visitor who only sees such pages for 7 days loses them. Settings offers the attribute when two or more addresses on your list share a domain. Each of them still has to be listed: the attribute shares cookies, not the permission to send events.

## Track what happens

```js
adto.track('signup');                                        // a lead
adto.track('purchase', { revenue: 49.9, currency: 'EUR', order_id: 'A-1001', transaction_id: 'your-checkout-transaction-id' });
adto.track('newsletter', { type: 'lead' });                  // any name, as a lead
adto.track('viewed_pricing');                                // a custom event
```

| Name | Recorded as |
|---|---|
| `purchase` | A conversion. `revenue` is required; `currency` is an ISO code (the account's currency when left out). |
| `signup`, `lead` | A lead |
| anything else | A custom event, unless `type` says `lead` or `conversion` |

Reports count as leads the [app's lead event](/dashboard/apps/#lead-event), `signup` unless changed, each person once. A lead under another name is stored and sent to webhooks, but counts in reports only when it is that event.

The second argument also takes `customer_id`, `metadata` (an object) and `event_id`. Pass `order_id` for every purchase: it becomes the event's id (`order-<order_id>`), so a reloaded thank-you page or a second tab never counts the order twice. For anything else that must count once, pass `event_id` yourself, for example `adto.track('download', { event_id: 'download-' + adto.clickId() })`; an action [sent to TikTok](/guides/send-website-actions-to-tiktok/) needs one. Calls made before the script loaded wait in `window.adto` when the page pushes them as `window.adto.push(['track', 'signup'])`; the first line of the snippet makes that possible, and the snippet Settings copies has it. `push` keeps working once the script has loaded, so a page can use it for every call.

`transaction_id` is the checkout's transaction id. If [RevenueCat](/sdk/revenue/#web-purchases) also reports your web checkouts (Stripe, Web Billing or Paddle), pass the same ID RevenueCat sends, or the purchase counts twice. With the same ID it counts once, as RevenueCat's row (source `revenuecat`, not `web`). That row keeps the tap the page reported, so the purchase stays in the link's **Web** column, unless it already had an install or a link when the page's report arrived (from the subscriber RevenueCat named, or from your server's report). Then that credit stays and the tap is not recorded.

The event counts for the link of the click in `adto_click` when the visitor landed with one (from the URL, else from the cookie), with that tap's country, campaign and UTM values in analytics. An event without a click, or with another account's click id, is stored without a link. Webhooks deliver leads and conversions as `event.lead` and `event.conversion` with `source: "web"`.

Call `adto.track` when the visitor acts: in the click or the form submit, also when that leaves the page. Do not call it from a `pagehide`, `beforeunload` or `unload` handler. The event is [encrypted](#encrypted-requests) first, and Firefox and Safari stop the page before that ends, so the event is lost.

## Sign-ups and sign-ins

`adto.identify()` says who signed up or signed in on your website, as `identify` does in the mobile SDKs. AdTo then ties that user to the link that brought them, sends [`customer.identified`](/api/webhooks/#from-your-website) to the webhooks that ask for it, and records a [referral](/guides/referral-programs/#sign-ups-on-your-website) when a new user came through a referral link. Each call also notes the browser it came from, which the [fraud rules of a website referral](/guides/referral-programs/#fraud-rules-on-a-website-referral) compare a later sign-up with. [Website sign-ups and referrals](/guides/website-sign-ups-and-referrals/) sets it up step by step.

```js
window.adto.push(['identify', {
  customerId: user.id,            // the id your app passes to identify
  name: user.name,                // optional, as are email, phone and gender
  email: user.email,
  signInMethod: 'google',         // optional: how they signed up or in just now
  signature: user.adtoSignature,  // required: your server makes it
}]);
```

`push` works before and after the script has loaded. `adto.identify({ … })` does the same once it has.

| Field | Value |
|---|---|
| `customerId` | Required. Your id for the user, a string or a number: the same id your app passes to `identify`, so the website and the app name one customer. It is sent exactly as given, because the signature covers it. AdTo stores it trimmed, 200 characters at most. |
| `signature` | Required. [Made on your server](#the-signature) for this user. |
| `name`, `email`, `phone`, `gender` | Optional. Stored on the customer as the app's `identify` stores them: a field you send replaces the stored one, a field you leave out keeps it. Cut to 200, 254, 32 and 16 characters. |
| `signInMethod` | Optional. How the user signed up or signed in just now: `email` (email and password), `google`, `apple`, `facebook`, `github`, `phone`, `guest` or `other`. `anonymous` is read as `guest`, and any other text is stored as `other`. Leave it out when the page does not know, and on any page that does not follow a sign-up or sign-in. Sent within 10 minutes of the account being made, it is kept as how they signed up (a guest's becomes the first other one), and each later one as their [last sign-in](/dashboard/customers/#profile). |
| `clickId` | Optional. A click id you kept yourself (from [`adto.clickId()`](#the-app-banner), or from `adto_click` on [a page that redirects](#a-site-that-redirects-and-drops-the-query)): 8 to 32 letters, digits, `-` and `_`. Without it the script sends the click the visitor landed with. |

Without `customerId` or `signature` nothing is sent, and the browser console says which one is missing.

### When to call it

- When the account is made, and at every sign-in. Not while the page closes (`pagehide`, `beforeunload`, `unload`).
- When the account is made is better than when the email is confirmed: a confirmation link may open in another browser, which has no click.
- The same call is sent once a page load, so calling it on every page is safe. A new signature alone does not send it again, unless its `signed_at` is an hour or more from that of the last call sent, so a server that signs on every render is fine. Anything else that changed is sent again.
- `identify` does not wait for `adto.consent()`: it is sent in every `data-consent` mode.

### The click that goes with it

`adto.js` saves the `adto_click` cookie as soon as the visitor lands with a click id, in every `data-consent` mode, so a sign-up on a later page still has it. It is not saved for a visitor with a saved no, or whose browser sends Global Privacy Control and has no saved yes, and `adto.consent(false)` deletes it.

| The visitor | The click `identify` sends |
|---|---|
| Has not answered, or said yes | `clickId` when you pass one, else the one in this page's address, else the saved one |
| Said no | Only `clickId` |
| Browser sends Global Privacy Control, no saved yes | `clickId`, else the one in this page's address |

A click counts when it is one of your account's and no older than the app's **Pasted-link, Meta and web sign-up window** ([Apps > Advanced](/dashboard/apps/#advanced), 7 days by default): the app of the click's link, else the website's app, else the account's first. With any other click, or none, the user is recorded without a link. AdTo never guesses one.

### The signature

A page can say anything, so a user counts only with a signature your own server made. Create a signing secret in [**Settings > Website > Web sign-ups**](/dashboard/settings/#web-sign-ups) (`idsec_` and 64 hex characters, shown once) and keep it on the server, never in the page.

The signature is one string:

```text
v1.<account_created_at>.<signed_at>.<mac>
```

- `account_created_at` is when you made this user's account, and `signed_at` is now, both in Unix seconds.
- `mac` is the lowercase hex HMAC-SHA256, with the secret's text as the key, of this UTF-8 text:

  ```text
  v1.<account>.<account_created_at>.<signed_at>.<customer_id>
  ```

- `account` is your username in lower case, the one in `data-account`. `customer_id` is exactly what the page passes as `customerId`.

```js title="Node"
import { createHmac } from 'node:crypto';

const SECRET = process.env.ADTO_IDENTIFY_SECRET; // idsec_…
const ACCOUNT = 'acme'; // your username, as in data-account

// accountCreatedAt: the Date this user's account was made.
export function adtoSignature(customerId, accountCreatedAt, now = new Date()) {
  const created = Math.floor(accountCreatedAt.getTime() / 1000);
  const signed = Math.floor(now.getTime() / 1000);
  const mac = createHmac('sha256', SECRET)
    .update(`v1.${ACCOUNT}.${created}.${signed}.${customerId}`)
    .digest('hex');
  return `v1.${created}.${signed}.${mac}`;
}
```

```php title="Laravel"
<?php
// app/Services/AdtoSignature.php
namespace App\Services;

use DateTimeInterface;

class AdtoSignature
{
    // $accountCreatedAt: when this user's account was made.
    public static function for(int|string $customerId, DateTimeInterface $accountCreatedAt, ?int $now = null): string
    {
        $secret = config('services.adto.identify_secret'); // idsec_…
        $account = 'acme'; // your username, as in data-account
        $created = $accountCreatedAt->getTimestamp();
        $signed = $now ?? time();
        $mac = hash_hmac('sha256', "v1.{$account}.{$created}.{$signed}.{$customerId}", $secret);

        return "v1.{$created}.{$signed}.{$mac}";
    }
}

// config/services.php: add this to its array.
'adto' => ['identify_secret' => env('ADTO_IDENTIFY_SECRET')],

// Your controller, for the signed-in user:
// add "use App\Services\AdtoSignature;" at its top,
// and send $signature to the page.
$user = $request->user();
$signature = AdtoSignature::for($user->id, $user->created_at);
```

The Laravel code reads the secret through `config()`, because after `php artisan config:cache` an `env()` call outside the config files returns `null`.

```python title="Python"
import hashlib
import hmac
import os
from datetime import datetime, timezone

SECRET = os.environ["ADTO_IDENTIFY_SECRET"]  # idsec_…
ACCOUNT = "acme"  # your username, as in data-account


# account_created_at: when this user's account was made, as a datetime with a time zone.
def adto_signature(customer_id, account_created_at, now=None):
    created = int(account_created_at.timestamp())
    signed = int((now or datetime.now(timezone.utc)).timestamp())
    text = f"v1.{ACCOUNT}.{created}.{signed}.{customer_id}"
    mac = hmac.new(SECRET.encode(), text.encode(), hashlib.sha256).hexdigest()
    return f"v1.{created}.{signed}.{mac}"
```

All three give the same value for the same input. To check your own code, sign these values and compare. The secret below is published here: never use it on an account.

| | |
|---|---|
| Secret | `idsec_0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef` |
| Account | `acme` |
| Account created at | `1766500000` (2025-12-23 14:26:40 UTC) |
| Signed at | `1766500060` (2025-12-23 14:27:40 UTC) |
| `customer_id` | `anna.müller@example.com` |
| Signed text | `v1.acme.1766500000.1766500060.anna.müller@example.com` |
| `signature` | `v1.1766500000.1766500060.a7e42e32d16520ffaed712ce6bf925dfde6dfa9d2756e6b243c8a9d52597277e` |

- **It works for one hour** after `signed_at`, and from 5 minutes before it, for a server whose clock runs ahead. Make a new one each time your server answers a sign-up or a sign-in.
- **`account_created_at` decides what is new.** A user counts as a [new customer](/api/webhooks/#from-your-website) only when their account was made after the tap, so send the real time and not the time of the call. One later than `signed_at` plus 5 minutes is refused as `signature_invalid`.
- **It proves the id and the two times, nothing else.** `name`, `email`, `phone`, `gender`, `signInMethod` and `clickId` are not signed, and a visitor can change them. Do not treat them as verified. A visitor can also pick which tap is credited, so decide rewards on your server.
- **Two secrets can work at once.** To change one, create a second, move your server to it, then delete the first. A deleted secret's signatures stop working at once.

### When a call is refused

The page is not told the answer, so a refusal is silent there. Find it in two places:

- **The browser console**, with [`data-debug`](#see-what-is-sent) on the script tag: it shows the server's status and reason.
- **The dashboard**, under [Overview > Quality > Rejected requests](/dashboard/overview/#rejected-requests): the route `POST /api/v1/web-identify`, the reason, how often and when last. At most 20 an hour are kept for each reason.

| Reason | Status | What to do |
|---|---|---|
| `signature_missing` | 422 | Pass `signature`. |
| `signature_invalid` | 422 | The signature does not match this account and `customer_id`. Compare your code with [the test value](#the-signature); check that the page sends the same id the server signed, and that `account` is the username in `data-account`. Both times are whole seconds, not milliseconds, and the id must not be empty or `undefined`. |
| `signature_expired` | 422 | Older than an hour, or dated more than 5 minutes ahead. Sign when you answer the sign-up or sign-in, and check the server's clock. |
| `identify_not_set_up` | 422 | The account has no signing secret: create one in Settings > Website > Web sign-ups. |
| `origin_not_allowed` | 403 | The page's address is not in Settings > Website > Websites, or `data-account` is wrong. Not listed under rejected requests. |

A refused call stores no customer and no sign-up.

## See what is sent

Add `data-debug` to the script tag while you test. The browser console then shows each request before it is encrypted, and the server's answer. When the server refuses one, the answer says why: for example `origin_not_allowed`, `consent_required` or `signature_invalid`. Take it out when you are done.

```html
<script src="https://api.adto.app/adto.js" data-account="acme" data-debug async></script>
```

## Encrypted requests

The script encrypts what it sends in the visitor's browser, events and `identify` calls alike, so the values cannot be read in the browser's Network tab, in a HAR file or in a session recording. There is nothing to set up.

- It needs `https` or `localhost`. In a browser without Web Crypto, or when the server has no key, the request goes out as plain JSON.
- It does not prove who sent a request. The page holds the values first, and anyone can encrypt a request, so the checks of the website and of consent are the same, and an `identify` still needs its signature.
- The script first asks the server for a key, and a call made in that moment waits for the answer, 3 seconds at most. If the page closes before the key is ready, the request goes out as plain JSON.

## Consent

`adto.js` stores first-party cookies, so where the law asks for consent first, it waits for it.

| `data-consent` on the script | Behaviour |
|---|---|
| `auto` (default) | The script asks the server where the visitor is. In the EU and EEA, the UK, Switzerland, Jersey, Guernsey and the Isle of Man, and wherever the server cannot tell the visitor's country, it stores only [the click](#the-click-that-goes-with-it) and its start time, and sends no event, until `adto.consent(true)`; elsewhere it starts at once. |
| `required` | Always waits for `adto.consent(true)`, wherever the visitor is. Until then it stores only the click and its start time, and sends no event. |
| `granted` | Your page already has consent; it starts at once, and every event says the visitor agreed. It does not override an answer: a visitor with a saved no, or whose browser sends Global Privacy Control and has no saved yes, still gets nothing stored and no event sent. Your site states by it that it collected the consent itself, for storing and for whatever the events are used for (an action [sent to TikTok](/guides/send-website-actions-to-tiktok/#consent-in-europe), for one), and is responsible for it. |

Call `adto.consent(true)` or `adto.consent(false)` from your consent banner. The answer is remembered in `adto_consent` for a year; `false` also deletes every other AdTo cookie, the closed banner's included, except `adto_since` or `adto_since_d`, which then notes only the answer, and drops anything queued. A browser that sends Global Privacy Control (Brave does by default) counts as no, unless the visitor already has a saved yes (`adto_consent=1`) or the page calls `adto.consent(true)`; `data-consent="granted"` alone does not override it. The server enforces the same rule: from a consent country or an unknown one, or with a `Sec-GPC: 1` header, an event without `consent: true` is answered `202` and not stored.

| Cookie | Holds | Lifetime |
|---|---|---|
| `adto_click` | The click id the visitor landed with | 30 days |
| `adto_consent` | `1` or `0` | 365 days |
| `adto_banner` | `closed`, when the visitor closed the app banner | 30 days |
| `adto_src` | The visit's source: the landing URL's `utm_*` values and the origin of the page that sent the visitor | 30 days |
| `adto_ids` | The ad click ids the visitor landed with (`gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `ScCid`, `twclid`, `li_fat_id`), when there were any | 30 days |
| `adto_browser` | A random id for this browser, which the [fraud rules of a website referral](/guides/referral-programs/#fraud-rules-on-a-website-referral) compare. Made by the first `identify`, where storing is allowed | 365 days |
| `adto_since` | When each cookie above was first written, so that writing it again does not make it last longer | As long as the longest of those |
| `adto_since_d` | The same, on pages with [`data-cookie-domain`](#across-subdomains) | As long as the longest of those |

All of them are first-party, `SameSite=Lax`, and `Secure` on https pages; with [`data-cookie-domain`](#across-subdomains) they are written for that domain. Web events never store an IP address; the server only hashes it for the rate limit. Each page load writes the cookies it may keep again, with only the time they have left, so each lifetime counts from when the value was first written. Two things start the time again: each call to `adto.consent()`, for the answer, and each landing with `utm_*` values or an ad click id, for the source.

Safari shortens the lifetimes. By [WebKit's tracking-prevention rules](https://webkit.org/tracking-prevention/), it deletes cookies written by a script after 7 days in which the visitor did not click, tap or type on your website, and limits them to 24 hours on a page opened from a link with a tracker's click id. So expect a visitor to lose them after about 7 days without a visit, or after a day when they came from such a link.

If your consent tool deletes cookies it does not know, tell it about `adto_since` and `adto_since_d`. Without them the lifetimes start again.

### Before the visitor has answered

One thing works before consent, because it stores nothing: on the page the visitor landed on, [`adto.link()`](#carry-the-visits-source-into-the-link) and the app banner copy the `utm_*` values, the ad click id and the AdTo click id ([`adto_via`](#the-link-that-brought-the-visitor-keeps-the-install)) from that page's own URL onto your app link. The values are read from the address the visitor is on, at the moment of the call, and go no further than the link they tap.

- The source is not saved, so the next page has nothing to add: there the link gets no source until the visitor agrees. The same goes for a single-page site once it has changed the address to one without those values.
- The page that sent the visitor is not part of the URL, so [`adto_web_referrer`](/links/url-parameters/#adto_web_referrer-the-page-that-sent-the-visitor) waits for consent with the cookies.
- A cookie left from an earlier visit is not read into the link.
- After `adto.consent(false)`, or in a browser that sends Global Privacy Control and has no saved yes, the link gets no source, on the landing page too. A no also forgets a source kept earlier, so a yes given later on the same page starts from none.
- The in-app route of the [`deeplink` option](#open-the-app-on-the-page-being-read) is not part of the source. It is added whatever the visitor answered.

Whether this needs consent where your visitors are is your call as the site's owner; AdTo has not taken legal advice on it. To switch it off, hold back your own calls to `adto.link()` and `adto.banner()` until your consent banner has an answer.

## The app banner

```js
adto.banner({ link: 'https://acme.adto.app/app', text: 'Get the Acme app', button: 'Open' });
```

A bar at the bottom of the page (`position: 'top'` moves it) that opens an AdTo link, on iPhones, iPads and Android only unless `mobileOnly: false`. Point it at a link of yours, so the tap is a click like any other and the install that follows is attributed to it. Closing it hides it for 30 days when storing is allowed.

| Option | What it does |
|---|---|
| `link` | The AdTo link the button opens. Required. |
| `text`, `button` | The bar's text (`Get the app`) and the button's label (`Open`). |
| `position` | `'top'`, or the bottom by default. |
| `mobileOnly` | `false` shows it on desktop too. |
| `deeplink`, `deeplinkQuery` | Opens the app on the page being read; see [Open the app on the page being read](#open-the-app-on-the-page-being-read). |
| `onShow`, `onClick`, `onClose` | Your functions, called when the bar appears, when its button is tapped and when the visitor closes it. |

### Give the banner a link of its own

Create one link used only by the banner (a slug like `web-banner`) and use it nowhere else. A link's numbers are then the banner's numbers: its clicks in the [Links table](/dashboard/links/) are the banner's taps, and its installs, events and revenue are what those taps brought. A banner that shares a link with a button, an email or a QR code cannot be told apart from them.

A visitor who found your website some other way (a search, an assistant, an ad that lands on the website) and installs through the banner counts for the banner's link. The visit's campaign values and ad click id still travel with the tap, as [below](#carry-the-visits-source-into-the-link).

### The link that brought the visitor keeps the install

A visitor whom another AdTo link of yours brought to the website (an Instagram bio link, an email, a QR code) has tapped two links by the time they tap the banner. The install goes to the link that brought them:

- **The credit:** that first link gets the install, with its own tags (`adto_label`, `adto_referrer`…) and its tap's time. The [install webhooks](/api/webhooks/#the-install-events) name it in `slug` and `link`, and the [Customers page](/dashboard/customers/#attribution) shows it as the **Attributed link**.
- **The app** still opens where the banner was tapped: the banner tap's route (from the [`deeplink` option](#open-the-app-on-the-page-being-read)), else the first link's.
- **The banner** is kept as the assist: `assist` in the install webhooks, **Assisted by** on the Customers page and in the install detail.
- **The visitor's own details** come from the banner tap. The first tap lends only the credit (its link, time, campaign and UTM values, referrer, tags and ad click ids); the device, browser, IP address and place shown for the install, counted in the reports' region, city and browser, and in the device's data export, are the banner tap's (none at all once the banner tap is gone, its link deleted for good). Someone may have shared the landing URL, click id included, so the first tap can be another person's.
- **Connected apps:** if the install qualifies for [Meta](/guides/send-installs-to-meta/#help-meta-match-more-installs) reporting and another tap lends it credit, AdTo reports it without the customer's details. See the [privacy policy](https://adto.app/privacy).
- **Ad click ids** in the webhooks' `ad_click_ids` are the banner tap's (the ones `adto.js` carried from the landing), else the first tap's.

This works when the first link sends the visitor to one of your listed websites, so the address [carries the click id](#the-click-id-on-your-links): `adto.js` then puts that tap's id on the banner's link as [`adto_via`](/links/url-parameters/#adto_via-the-tap-the-visitor-came-through), and `adto.link()` does the same for your own buttons. It follows the same consent rule as the visit's source: [before the visitor has answered](#before-the-visitor-has-answered) only from the landing page's own address, and not at all after a no, or under Global Privacy Control without a saved yes. A later visit from an ad or a campaign (`utm_*` values or an ad click id, and no AdTo click id) stops it: that visit did not come through the earlier link, so its source is carried alone. Coming back from a search result or another site does not.

The first tap must be your account's, on a link of the same app, and no older than the app's deterministic window (7 days by default; Safari also deletes `adto.js`'s cookie after 7 days without a visit). A visitor who taps the banner twice, coming back to the website from the first tap's page in between, still credits the link they came in by. It also counts only once: if another install already has that first tap (the landing URL, with its click id, was shared, and someone else installed first), the banner keeps this install. Otherwise the banner's tap is credited, as before. Branch keeps the original link the same way; Adjust and AppsFlyer offer it as a setting.

The banner's own link therefore counts the installs of visitors no other AdTo link brought. The installs it assisted are in each install's detail and the webhooks, not yet in the Links table or the Overview's reports.

### Know when it is shown, tapped and closed

```js
adto.banner({
  link: 'https://acme.adto.app/web-banner',
  onShow:  function (e) { analytics.track('app_banner_shown'); },
  onClick: function (e) { analytics.track('app_banner_tapped', { link: e.link }); },
  onClose: function (e) { analytics.track('app_banner_closed'); },
});
```

Each function gets one object, `{ link }`: the URL the button opens, with the visit's source and route on it. They are for your own analytics; AdTo records the tap as a click on the link and nothing for a view or a close. `onShow` runs once, when the bar is added to the page, so it does not run on desktop, or for a visitor who closed the banner before. `onClick` runs just before the browser follows the link. An error thrown by one of your functions is written to the console and the banner carries on.

### Beside Apple's Smart App Banner

`adto.banner()` shows whether or not the page has Apple's `<meta name="apple-itunes-app">` tag, so Safari on an iPhone would show both. Take Apple's tag off the pages that run `adto.banner()`. A tap on Apple's banner goes straight to the App Store without passing through a link: the install gets no link credit, no campaign values and no in-app route.

`adto.clickId()` returns the click id the visitor came with, or `null`. On a later page it returns `null` until storing is allowed (see [Consent](#consent)).

## Carry the visit's source into the link

A visitor finds your website through a search engine, an AI assistant or a campaign, then taps **Get the app**. Without help that tap's source is your own website. `adto.link()` returns your AdTo link with the visit's source added, so the tap, and the install that follows, are credited to where the visitor really came from:

```html
<a id="get-the-app" href="https://acme.adto.app/app">Get the app</a>
<script>
  document.querySelector('#get-the-app').addEventListener('click', function (e) {
    if (window.adto && adto.link) e.currentTarget.href = adto.link('https://acme.adto.app/app');
  });
</script>
```

Read the link when the button is tapped, as above, not when the page loads: by then the script has loaded and knows whether it may use the source. A button whose link was set at page load would usually get the plain link.

The source is what the visitor arrived with: the landing URL's `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content`, the [ad click id](#ad-click-ids) on it, and the origin of the page that linked to your site (never one of your own pages). `adto.link()` adds them to the link as `utm_*`, the click id under its own name and [`adto_web_referrer`](/links/url-parameters/#adto_web_referrer-the-page-that-sent-the-visitor); a value the link already carries stays as it is.

- The source is kept in the `adto_src` and `adto_ids` cookies for 30 days (in Safari, deleted after about 7 days without a visit, or after a day when the link had a tracker's click id: see [Consent](#consent)), so a button on a later page, or on a later visit, still has it.
- A later visit that arrives with `utm_*` values or an ad click id replaces the kept source whole. A referring page alone does not: coming back from a payment page, or over from your blog on another subdomain, keeps the source the visitor first arrived with.
- Until storing is allowed (see [Consent](#consent)), nothing is kept. On the landing page the link still gets the `utm_*` values and the ad click id of that page's URL ([Before the visitor has answered](#before-the-visitor-has-answered)); on later pages it comes back unchanged. `adto.consent(false)` deletes the cookies.
- A visit with no UTM values, no ad click id and no outside referrer has no source: the link comes back unchanged and the tap is credited to your website.
- The [app banner](#the-app-banner) does this for its button; you only call `adto.link()` for your own buttons.
- With the default `data-consent="auto"`, the script first asks the server whether this visitor needs consent; until it has the answer the link has only what the page's URL says, without the page that sent the visitor, which is one more reason to read it on the tap.
- A browser that sends Global Privacy Control (Brave does by default) counts as no, so there the link gets no source unless the visitor already has a saved yes or the page calls `adto.consent(true)`.
- When the tap opens the installed app directly (a Universal Link or App Link), the app reports the tap itself: its `utm_*` values are kept, the referring page and the ad click id are not.

In the [Breakdown](/dashboard/overview/#breakdown), such a tap then shows the real referrer and UTM values.

### Ad click ids

An ad that lands on your website puts the network's own id on the landing URL: Google Ads `gclid` (or `gbraid` and `wbraid` on iOS), Meta `fbclid`, TikTok `ttclid`, Snapchat `ScCid` (also read as `sccid`), X `twclid`, LinkedIn `li_fat_id`. `adto.link()` and the banner carry these eight onto your app link, so the tap keeps the id of the ad that brought the visitor. Your server gets it back in the [`click.recorded` webhook](/api/webhooks/#events), the [raw clicks](/api/export/) and, when that tap is credited with an install, the install webhooks' `ad_click_ids`; see [Ad click ids](/links/url-parameters/#ad-click-ids). That is what you need to report the install to the network as a conversion.

- A landing with only a click id counts as a new source, like one with `utm_*` values.
- A new campaign that arrives without a click id drops the kept one, so an old ad's id is never sent with a later campaign's tap.
- An id that would take more than 512 bytes in the cookie is left out whole, never cut. The networks' ids are far shorter.
- All eight ids at full length do not fit in the cookie together. When they would not, `li_fat_id` is the one left out of it: the landing page's link still carries it, a later page's does not.
- The ids do not change the tap's channel or the Overview's reports. Meta also adds `fbclid` to ordinary shares, so an id alone does not prove an ad; tag ad URLs with `utm_medium=cpc` (or another paid medium) for the tap to read as paid.
- One place in the dashboard does read them: a customer's [Attribution card](/dashboard/customers/#attribution) names **Google Ads** or **TikTok** as the ad network when the credited tap carries a Google or TikTok id. So an install that a Google ad sent through your website to the banner now shows Google Ads there.
- A landing whose id is too long to keep still counts as a new source, and campaign values too long for a cookie (several thousand bytes) are not kept at all, so a later page never has an id without its campaign.
- Other networks' ids (`msclkid`, `dclid` and so on) are not carried.

## Open the app on the page being read

A visitor reading a product page taps **Open in the app** and should land on that product, not on the app's home screen. The `deeplink` option sets the tap's in-app route, [`adto_deeplink`](/links/url-parameters/#adto_deeplink-the-in-app-route), from the page:

```js
adto.banner({ link: 'https://acme.adto.app/web-banner', deeplink: true });

// or on your own button
e.currentTarget.href = adto.link('https://acme.adto.app/app', { deeplink: true });
```

| `deeplink` | The route |
|---|---|
| `true` | The page's path: on `https://shop.example.com/products/42` the route is `products/42`. |
| A string | A fixed route: `deeplink: 'offers/today'`. It may start with your app's own scheme (`acme://offers/today`). |
| A function | Called with `location`; returns the route, or nothing for a page that has none: `deeplink: function (loc) { return 'item/' + loc.pathname.split('/').pop(); }` |

The app receives the route the same way as any `adto_deeplink`: in the URL that opens the installed app, and after an install as `deep_link`. Your app decides what to show for it, so its routes must understand the paths you send.

With `deeplink: true`:

- **The query string stays out.** A page's query often holds things that are not for the app: a session, a token, an email address. Name the fields the app needs and only those are added: `deeplinkQuery: ['color', 'size']` turns `/products/42?color=black&session=abc` into `products/42?color=black`.
- **A tag on the page wins over the path.** When your app's routes differ from your website's paths, put `<meta name="adto:deeplink" content="products/42?color=black">` in the page's `<head>`. Its content is used as written.
- **The page is read at the tap.** The banner works its link out again when its button is tapped, so on a single-page site the route is the page being shown then, not the one the visitor arrived on. Do the same for your own buttons: call `adto.link()` in the click handler.
- **The home page has no route**, so the link opens where it always does, whatever `deeplinkQuery` lists.
- **The path arrives percent-encoded**, as the browser writes it: `/café menu/` is sent as `caf%C3%A9%20menu/`, and a `:` or `;` as `%3A` or `%3B`. Your app decodes each part of the path before using it, as it would for a web URL.

A route is left off, and the script writes a warning to the browser console, when the server would drop it: longer than 512 characters, a web address (`https://…`), or with a `:`, `;`, `#`, space or control character in a string, a tag or a function's result. The link still works and opens its own default route. One case only the server can tell: a route behind a scheme that is not your app's own (`other://x`) is sent and dropped there without a warning. A route the link already carries (`?adto_deeplink=…`) stays as it is.

Two taps by the same visitor from two different pages carry two different routes. An install that names its tap opens that tap's route. One matched by the device's fingerprint opens the newer tap's route when both taps show the same phone; when neither tap carries a device model or screen profile they tie, and the app gets no route and the link no credit ([Confidence levels](/start/how-attribution-works/#confidence-levels)). A banner tap that carries the tap the visitor arrived through does not tie with it: the two are one visit, the first link gets the install and the app opens on the banner tap's route ([above](#the-link-that-brought-the-visitor-keeps-the-install)).

The route is added whatever the visitor answered about consent: it names a page, not the visitor, and nothing is stored for it. Keep it off pages whose path itself holds something private, such as a password-reset token; give those pages no `deeplink`, or a function that returns nothing for them.

## The endpoints

`adto.js` uses three routes; you can call them yourself.

| Route | Request | Answer |
|---|---|---|
| `GET /api/v1/web-config?account=<username>` | From a listed website (`Origin` header) | `200 {consent_required, cookie_days, sealing_key?}`, cached privately for an hour. `sealing_key` (`{id, key}`) is the public key the script encrypts with; left out when the server has none |
| `POST /api/v1/web-events` | `{account, click_id?, consent?, now?, events: [{type, event_name?, revenue?, currency?, transaction_id?, transaction_type?, store?, client_event_id?, customer_id?, metadata?, ts?, page?}]}` as JSON (sent as `text/plain`, so no preflight), at most 20 events and 128 KB. adto.js sends this JSON encrypted; your own calls can send it plain. `store` (`app_store`, `play` or `web`) is checked but not saved: a website event has no store. `ts` (when the visitor acted, in milliseconds) and `page` (the page's address without query string or fragment) are added by adto.js to every event, and `now` (the page's clock when the request was sent, in milliseconds) to every request, so the server reads how long ago the visitor acted and not a clock that may be wrong; they are not stored with the event, and are read only for an action that goes to [TikTok](/guides/send-website-actions-to-tiktok/) | `200 {accepted, duplicates, rejected: [{index, error}], credited_slug}`; `202` when consent is required and missing. `credited_slug` is the link of the request's click, or `null` without one. It is also `null` when RevenueCat already holds every event of the request without that tap |
| `POST /api/v1/web-identify` | `{account, customer_id, signature, click_id?, browser_id?, name?, email?, phone?, gender?, sign_in_method?, page?, now?, signals?: {screen?, pixel_ratio?, time_zone?, language?}}` as JSON (sent as `text/plain`, so no preflight), at most 16 KB, plain or encrypted. `customer_id` is a string, [signed](#the-signature) as sent. `page` is the page's address without query string or fragment, `now` the page's clock when the request was sent, in milliseconds, and `signals` the screen size (`"1512x982"`), the pixel ratio, the time zone (`"Europe/Berlin"`) and the language (`"en-GB"`), all added by adto.js. `browser_id` is the browser's own random id, 32 lowercase hex digits, which adto.js sends where storing is allowed and the [fraud rules of a website referral](/guides/referral-programs/#fraud-rules-on-a-website-referral) compare. A `page`, a signal or a `browser_id` that is not of its shape is left out and refuses nothing | `200 {accepted: true, duplicate, new_customer, credited_slug}`. `duplicate`: this customer was already recorded for this tap, so the profile is updated and nothing is sent again. `new_customer`: see [the webhook](/api/webhooks/#from-your-website). `credited_slug`: the link of the tap that counted, or `null` |

Errors of `web-events`: `403 origin_not_allowed` for a page origin that is not on the account's list, for no origin and for an account that does not exist (the message names the origin), `400` for a batch with no valid event (`type` is `lead`, `conversion` or `custom`; to name a user, see [Sign-ups and sign-ins](#sign-ups-and-sign-ins)) and for an encrypted body that does not open (`sealed_version`, `sealed_invalid`, `sealed_key_unknown`, `sealed_unreadable`), `413` past 20 events or 128 KB, `429` past 120 requests a minute from one network. The origin check keeps other sites from reporting into your account from a browser; it is not authentication, since a script outside a browser can send any `Origin`.

Errors of `web-identify`: the `422` refusals [above](#when-a-call-is-refused), the same `403 origin_not_allowed` and encrypted-body errors, `400` for a body that is not a JSON object or has no `customer_id`, `413` past 16 KB, and `429` past 120 calls a minute from one network, counted apart from the events' 120.

### Coming from site keys

Site keys and `data-site-key` are gone, and a page that still has the old tag records nothing. List the website in Settings > Website > Websites, then change the tag to `data-account="<username>"`.
