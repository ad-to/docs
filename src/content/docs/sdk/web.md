---
title: Web pixel (adto.js)
description: Credit sign-ups and purchases on your website to the link that brought the visitor, carry a visit's source and ad click id into your app links, and open the app on the page being read, with a public site key, consent where the law asks for it, and no IP stored.
sidebar:
  order: 9
---

Your links also send people to your website: the desktop QR page's website link, a mobile custom redirect, a link whose target is a web page. `adto.js` on that website reports what those visitors do there (a sign-up, a purchase) and AdTo credits it to the link they tapped, next to the app's installs and events. The Overview's Breakdown shows it under **Event source: web**, and the Links table in a **Web** column.

## Set it up

1. **Turn on the click id for those links.** In the link editor, on the Tracking tab, tick **Add the click id to website destinations** (`append_click_id: true` in the API). The link then adds `adto_click=<click id>` to its web destinations; never to an App Store or Play URL, an AppsFlyer, Adjust or Singular link, or an app scheme. A URL that already has `adto_click` keeps it.
2. **Create a site key.** In **Settings > Site keys**, list the origins of your site, like `https://shop.example.com` (scheme, host and port; no path), and select **New site key**. A site key (`adto_site_…`) is public: it sits in your page source, works only from the origins you listed, and can only record leads, purchases and custom events. It is not an SDK key and not the account key.
3. **Add the script** to every page, before your own code that calls it:

```html
<script>window.adto = window.adto || [];</script>
<script src="https://api.adto.app/adto.js" data-site-key="adto_site_0123456789abcdef0123456789abcdef" async></script>
```

The snippet in Settings has the right host. The script is about 3 KB gzipped and has no dependencies. A site with a Content-Security-Policy needs that host in `script-src` and `connect-src`.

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

The second argument also takes `customer_id`, `metadata` (an object) and `event_id`. Pass `order_id` for every purchase: it becomes the event's id (`order-<order_id>`), so a reloaded thank-you page or a second tab never counts the order twice. For anything else that must count once, pass `event_id` yourself, for example `adto.track('download', { event_id: 'download-' + adto.clickId() })`; an action [sent to TikTok](/guides/send-website-actions-to-tiktok/) needs one. Calls made before the script loaded wait in `window.adto` when the page pushes them as `window.adto.push(['track', 'signup'])`; the first line of the snippet makes that possible, and the snippet Settings copies has it. `push` keeps working once the script has loaded, so a page can use it for every call.

`transaction_id` is the checkout's transaction id. If [RevenueCat](/sdk/revenue/#web-purchases) also reports your web checkouts (Stripe, Web Billing or Paddle), pass the same ID RevenueCat sends, or the purchase counts twice. With the same ID it counts once, as RevenueCat's row (source `revenuecat`, not `web`). That row keeps the tap the page reported, so the purchase stays in the link's **Web** column, unless it already had an install or a link when the page's report arrived (from the subscriber RevenueCat named, or from your server's report). Then that credit stays and the tap is not recorded.

The event counts for the link of the click in `adto_click` when the visitor landed with one (from the URL, else from the cookie), with that tap's country, campaign and UTM values in analytics. An event without a click, or with another account's click id, is stored without a link. Webhooks deliver leads and conversions as `event.lead` and `event.conversion` with `source: "web"`.

## Consent

`adto.js` stores first-party cookies, so where the law asks for consent first, it waits for it.

| `data-consent` on the script | Behaviour |
|---|---|
| `auto` (default) | The script asks the server where the visitor is. In the EU and EEA, the UK, Switzerland, Jersey, Guernsey and the Isle of Man, and wherever the server cannot tell the visitor's country, it stores nothing and sends no event until `adto.consent(true)`; elsewhere it starts at once. |
| `required` | Always waits for `adto.consent(true)`. |
| `granted` | Your page already has consent; it starts at once, and every event says the visitor agreed. It does not override an answer: a visitor with a saved no, or whose browser sends Global Privacy Control and has no saved yes, still gets nothing stored and no event sent. Your site states by it that it collected the consent itself, for storing and for whatever the events are used for (an action [sent to TikTok](/guides/send-website-actions-to-tiktok/#consent-in-europe), for one), and is responsible for it. |

Call `adto.consent(true)` or `adto.consent(false)` from your consent banner. The answer is remembered in `adto_consent` for a year; `false` also deletes the click and source cookies and drops anything queued. A browser that sends Global Privacy Control (Brave does by default) counts as no, unless the visitor already has a saved yes (`adto_consent=1`) or the page calls `adto.consent(true)`; `data-consent="granted"` alone does not override it. The server enforces the same rule: from a consent country or an unknown one, or with a `Sec-GPC: 1` header, an event without `consent: true` is answered `202` and not stored.

| Cookie | Holds | Lifetime |
|---|---|---|
| `adto_click` | The click id the visitor landed with | 30 days |
| `adto_consent` | `1` or `0` | 365 days |
| `adto_banner` | `closed`, when the visitor closed the app banner | 30 days |
| `adto_src` | The visit's source: the landing URL's `utm_*` values and the origin of the page that sent the visitor | 30 days |
| `adto_ids` | The ad click ids the visitor landed with (`gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `ScCid`, `twclid`, `li_fat_id`), when there were any | 30 days |

All five are first-party, `SameSite=Lax`, and `Secure` on https pages. Web events never store an IP address; the server only hashes it for the rate limit. Safari shortens the lifetimes. By [WebKit's tracking-prevention rules](https://webkit.org/tracking-prevention/), it keeps a cookie written by a script for 7 days at most, and for one day when the visitor arrived from a site it classes as a tracker on a URL with a query string.

### Before the visitor has answered

One thing works before consent, because it stores nothing: on the page the visitor landed on, [`adto.link()`](#carry-the-visits-source-into-the-link) and the app banner copy the `utm_*` values, the ad click id and the AdTo click id ([`adto_via`](#the-link-that-brought-the-visitor-keeps-the-install)) from that page's own URL onto your app link. The values are read from the address the visitor is on, at the moment of the call, and go no further than the link they tap.

- No cookie is written, so the next page has nothing to add: there the link gets no source until the visitor agrees. The same goes for a single-page site once it has changed the address to one without those values.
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
- **Connected apps** use the installer's own device and browser details on shared links. [Meta](/guides/send-installs-to-meta/) receives the banner browser's user agent. [TikTok](/guides/send-website-actions-to-tiktok/) receives only website actions and gets no device or browser details.
- **Ad click ids** in the webhooks' `ad_click_ids` are the banner tap's (the ones `adto.js` carried from the landing), else the first tap's.

This works when the first link adds the click id to its website destination (**Add the click id to website destinations**, step 1 of [Set it up](#set-it-up)): `adto.js` then puts that tap's id on the banner's link as [`adto_via`](/links/url-parameters/#adto_via-the-tap-the-visitor-came-through), and `adto.link()` does the same for your own buttons. It follows the same consent rule as the visit's source: [before the visitor has answered](#before-the-visitor-has-answered) only from the landing page's own address, and not at all after a no, or under Global Privacy Control without a saved yes. A later visit from an ad or a campaign (`utm_*` values or an ad click id, and no AdTo click id) stops it: that visit did not come through the earlier link, so its source is carried alone. Coming back from a search result or another site does not.

The first tap must be your account's, on a link of the same app, and no older than the app's deterministic window (7 days by default; Safari keeps `adto.js`'s cookie 7 days at most, so that is also the most it can carry there). A visitor who taps the banner twice, coming back to the website from the first tap's page in between, still credits the link they came in by. It also counts only once: if another install already has that first tap (the landing URL, with its click id, was shared, and someone else installed first), the banner keeps this install. Otherwise the banner's tap is credited, as before. Branch keeps the original link the same way; Adjust and AppsFlyer offer it as a setting.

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

`adto.clickId()` returns the click id the visitor came with, or `null`.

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

- The source is kept in the `adto_src` and `adto_ids` cookies for 30 days (less in Safari, see [Consent](#consent)), so a button on a later page, or on a later visit, still has it.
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

`adto.js` uses two routes; you can call them yourself.

| Route | Request | Answer |
|---|---|---|
| `GET /api/v1/web-config?k=<site key>` | From an allowed origin (`Origin` header) | `200 {consent_required, cookie_days}`, cached privately for an hour |
| `POST /api/v1/web-events` | `{k, click_id?, consent?, now?, events: [{type, event_name?, revenue?, currency?, transaction_id?, transaction_type?, store?, client_event_id?, customer_id?, metadata?, ts?, page?}]}` as JSON (sent as `text/plain`, so no preflight), at most 20 events. `store` (`app_store`, `play` or `web`) is checked but not saved: a website event has no store. `ts` (when the visitor acted, in milliseconds) and `page` (the page's address without query string or fragment) are added by adto.js to every event, and `now` (the page's clock when the request was sent, in milliseconds) to every request, so the server reads how long ago the visitor acted and not a clock that may be wrong; they are not stored with the event, and are read only for an action that goes to [TikTok](/guides/send-website-actions-to-tiktok/) | `200 {accepted, duplicates, rejected: [{index, error}], credited_slug}`; `202` when consent is required and missing. `credited_slug` is the link of the request's click, or `null` without one. It is also `null` when RevenueCat already holds every event of the request without that tap |

Errors: `401 invalid_site_key` for an unknown or revoked key, `403 origin_not_allowed` for a page origin the key does not list (or none), `400` for a batch with no valid event (`type` is `lead`, `conversion` or `custom`; `identify` belongs to the app), `413` past 20 events, `429` past 120 requests a minute from one network. The origin check keeps other sites from using your key in a browser; it is not authentication, since a script outside a browser can send any `Origin`.
