---
title: URL parameters
description: The adto_* query parameters that change routing, set the in-app route or tag a click per share, the utm_* parameters the Overview charts use, and the parameters AdTo reserves.
sidebar:
  order: 2
---

Any link can be shared with query parameters that change what happens on that tap. Only keys prefixed `adto_` are read for routing and tracking; `utm_*` keys are stored for analytics. The parameters are not stored on the link, so the same link can be shared many ways:

```text
https://acme.adto.app/welcome?adto_campaign=newsletter&adto_deeplink=products/42&utm_source=email
```

The same parsing applies to clicks the SDK reports when a link opens the installed app: the SDK sends the opened URL's `adto_*` keys as `link_params`, and the server validates them exactly as it does for a browser tap.

## `adto_deeplink`: the in-app route

`adto_deeplink` replaces the link's **iOS deep link path** and **Android deep link path** for this tap, on both platforms.

| Accepted value | Example | Stored as |
|---|---|---|
| A bare route with an optional query | `products/42?color=black` | `products/42?color=black` |
| The route behind one of the app's own schemes (case-insensitive) | `myapp://products/42` | `products/42` |
| Any other scheme | `https://example.com/x` | Dropped |

The route may be at most 512 characters and may not contain `:`, whitespace, `#`, `;` or control characters. A leading `/` is stripped. The app the value is checked against is the link's app, or the default app.

Where the route is used:

- the Android `intent://` bounce (`intent://products/42?color=black&adto_click=<id>`);
- the interstitial's **Open app** button and the tap-to-store page's **Open in app** button (`myapp://products/42?color=black&adto_click=<id>`);
- the QR page's "Open in app" buttons (without `adto_click`).

On your own website, [`adto.js`](/sdk/web/#open-the-app-on-the-page-being-read) can fill it in from the page being read (`adto.link(url, { deeplink: true })` and the app banner).

The value is stored on the click as `link_params.deep_link` and returned to the app after an attributed install as `deep_link` (`AdtoAppInstallResponse.deepLink`, also on `routing.deepLink` for medium-confidence routing). On a warm open the SDK exposes it as `AdtoLinkClick.clickParams.deepLink`. Without a path, scheme links take the form `myapp://acme/welcome`.

## Redirect and fallback parameters

These override the destination for one tap. Each value must be an http(s) URL of at most 2048 characters; it is normalized and used as is. They are never stored.

| Parameter | Applies to | Effect |
|---|---|---|
| `adto_redirect_ios`, `adto_redirect_android` | That mobile platform | Sets the destination for a visitor without the app ahead of the platform's rule, link and store URLs. On iOS, the [App Store campaign rules](/links/app-stores-and-oem-routing/#which-campaign-app-store-connect-shows) apply to `apps.apple.com` and `itunes.apple.com`. Other Apple URLs stay as given. On Android, AdTo adds the [store attribution tag](/links/app-stores-and-oem-routing/) to Google Play, Huawei, Samsung and Xiaomi store URLs. Web destinations can receive link-level UTM values, [forwarded query parameters](#your-own-parameters), `adto_click` or [MMP handoff parameters](/guides/migrate-from-branch-adjust-appsflyer/#running-both-for-a-while) according to the link and app settings. |
| `adto_redirect_macos`, `adto_redirect_windows`, `adto_redirect_linux` | That desktop OS | The destination, ahead of `adto_fallback`, the link's desktop fallback, the app fallback and the QR page. |
| `adto_redirect` | Every platform without its own `adto_redirect_<platform>` | Same as above for the platform it lands on. |
| `adto_fallback` | Desktop, and mobile visitors with no destination at all | Used after the platform redirects and before the link's desktop fallback. Ignored on a mobile tap that has a store, custom redirect, app fallback or target. |

The platform is derived from the user agent:

| Visitor | Platform key |
|---|---|
| User agent contains `iPhone`, `iPad` or `iPod`, or an iPad asking for desktop sites (see [How a tap is routed](/links/how-a-tap-is-routed/)) | `ios` |
| User agent contains `Android` | `android` |
| macOS | `macos` |
| Windows | `windows` |
| Linux | `linux` |
| Anything else | None: only `adto_redirect` applies |

The full order in which these compete with the link's and the app's own settings is in [How a tap is routed](/links/how-a-tap-is-routed/).

## Tracking parameters

Five free-form values are stored on the click and handed back to the app after an attributed install:

| Parameter | Falls back to |
|---|---|
| `adto_label` | The link's **Label** |
| `adto_campaign` | The link's **Campaign** |
| `adto_adgroup` | The link's **Adgroup** |
| `adto_creative` | The link's **Creative** |
| `adto_tracker` | Nothing; it has no link-level default |

Each value is trimmed; an empty value or one with control characters is dropped; longer values are truncated to 255 characters. Half of an emoji, such as the one a cut can leave at the end, is left out. The link's defaults are the Tracking fields of a permanent link (temporary links have none). The six stored values (`deep_link` plus the five above) live in the click's `link_params` and come back as `click_params` on the verdict and on the webhook, and as `AdtoClickParams` in the SDK, with `deepLink`, `label`, `campaign`, `adgroup`, `creative` and `tracker`. The tap's own parameters ride in the same object as `query` (see [Your own parameters](#your-own-parameters)).

## `adto_referrer`: who shared the link

`adto_referrer` names the customer who shared this link, by the id your app passes to `identify`:

```
https://acme.adto.app/invite?adto_referrer=1042&adto_label=spring
```

It is stored on the click, not in `click_params`. An install credited to the tap gets it as `install.link?.referrerCustomerId`, and the new user's first `identify` records a referral and sends `referral.converted`, exactly as a [referral link](/guides/referral-programs/) does. On a referral link the link's own customer wins and `adto_referrer` is ignored. The value is trimmed; one longer than 200 characters, with control characters or with half of an emoji is dropped, never cut. Anyone can edit the URL to name another customer, so when that matters, give each customer a referral link instead.

## `adto_web_referrer`: the page that sent the visitor

A tap on a link placed on your own website arrives with your website as its referrer. `adto_web_referrer` names the page that sent the visitor to your website in the first place:

```
https://acme.adto.app/app?adto_web_referrer=https%3A%2F%2Fwww.google.com&utm_source=spring
```

[`adto.js`](/sdk/web/#carry-the-visits-source-into-the-link) adds it for you (`adto.link()` and the app banner). The tap stores its origin as the click's `referrer`, in place of the `Referer` header. Only an `http` or `https` URL is accepted; anything else is ignored and the header is used. It is never passed on to a destination.

## `adto_via`: the tap the visitor came through

A tap on a link on your own website, by a visitor another AdTo link of yours brought there, names that earlier tap's click id:

```
https://acme.adto.app/web-banner?adto_via=3f9c2a71b0d84e65&adto_deeplink=products%2F42
```

[`adto.js`](/sdk/web/#the-link-that-brought-the-visitor-keeps-the-install) adds it for you, from the `adto_click` the visitor landed with. The tap keeps it when the named click is your account's, on a link of the same app, and no older than the app's deterministic window (7 days by default); anything else is ignored and the tap is an ordinary one. When the named tap itself came through an earlier one that is still that recent, the earlier one is kept. An install matched to the tap is then credited to the earlier tap, opens on this tap's route, and keeps this tap as its assist. It is never passed on to a destination, and it is not one of the tap's own parameters (`click_params.query`).

:::caution[Tracking values do not feed the Overview charts]
The Overview's **Installs by source** chart groups installs by the `utm_source` of the matched click, and **Installs by campaign** by its `utm_campaign`, using `adto_campaign` or the link's **Campaign** only when there is no `utm_campaign`. Use `utm_*` for dashboard charts and `adto_*` for values your app needs at runtime.
:::

## `utm_*` parameters

`utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content` are stored on the click as sent, up to 255 characters each; a longer value is cut there. A key the tapped URL does not carry is taken from the link's own UTM values, when it has them (see below). They are kept as long as the click (the retention window) and drive two Overview charts: installs grouped by the matched click's platform and [campaign](/dashboard/reports/#how-adto-reads-a-campaign) (`(direct)` when the click named none, `Organic` when the install matched nothing) and by its `utm_source`. The SDK sends the same five keys when it reports a click from an opened URL.

The tap also keeps `utm_id`, the campaign's ID at the ad network. No report reads it yet. A placeholder the network left unfilled, such as `{{ad.id}}`, counts as no value in `utm_id`, `utm_source`, `utm_term` and `utm_content`. For the last three, the link's own value takes its place.

### `placement`

`placement` on the tapped URL says where the ad was shown. Meta fills it in when the ad's URL parameters have `placement={{placement}}`, as [the text AdTo gives you](/guides/one-link-for-all-your-campaigns/#meta) does:

```
https://acme.adto.app/meta-ads?placement=instagram_stories
```

The tap keeps it, up to 255 characters, and [reports](/dashboard/reports/#how-adto-reads-a-placement) can split and filter by it. A `{{placement}}` left unfilled counts as none, and a link has no default for it. It is still one of the tap's own parameters, so the app and the website get it as below.

### Link-level UTM values

A link can carry its own `utm_source`, `utm_medium`, `utm_campaign`, `utm_term` and `utm_content` (API fields of the same names; **Tracking** in the link editor). They do two things:

- A click whose URL has no value for a key stores the link's.
- Every web destination of a tap gets the link's values added as query parameters, each only when the destination URL has none of its own: the desktop fallback, the custom redirect, the app's Fallback URL, the link's target, and a `adto_redirect` or `adto_fallback` URL. Store URLs never get them, and neither do scheme and `intent://` URLs.

So `https://shop.example.com/sale` behind a link with `utm_source=newsletter` opens as `https://shop.example.com/sale?utm_source=newsletter`, and the shop's web analytics name the same campaign as AdTo.

## Your own parameters

Keys without the `adto_` or `utm_` prefix, such as a share-time `ref` or an `item`, never change routing. They still reach the app and, when the link asks, the website.

**The app.** After a deferred install the verdict carries them as `click_params.query`, `{"productId": "42"}`. The SDKs expose that as `clickParams.query` (flutter_adto 1.2 and later, react-native-adto 1.0, and the iOS and Android betas). On a `medium`-confidence install, which routes the user without crediting the link (`matched: false`), they are on `routing.clickParams.query` instead. On a warm open the SDKs fill the same field from the opened URL with the server's rules, so an app that a Universal Link or App Link opened reads the same keys in both cases:

```dart
adto.onLinkClick.listen((click) => show(click.clickParams?.query)); // installed: {productId: 42}
adto.onAppInstalled.listen((install) => show(
  (install.clickParams ?? install.routing?.clickParams)?.query,     // after the install: the same
));
```

The rules:
- **Included:** each key at its first valid value, the pairs taken in URL order, at most 20 keys and 2 KB.
- **Dropped:** a key over 64 characters or a value over 256, `utm_*` keys (they are on the click already), and AdTo's [reserved parameters](#reserved-parameters).

A warm open still has the whole opened URL, unfiltered, in `click.queryParameters`. An app opened through its URL scheme, as the Android intent bounce and the "Open in app" buttons do, gets the route's URL instead, which carries none of the tapped URL's parameters.

**The website.** Turn on **Pass the link's query parameters to website destinations** in the link editor, under Tracking. Over the API, set `forward_query: true` on the link. The tap's own parameters are then copied onto every web destination that `utm_*` values reach (see above):

- **What is copied:** the same keys the app gets, plus the tap's `utm_*`.
- **Precedence:** a tapped key wins over the destination URL's own value for it, and over the link's `utm_*`.
- **Never copied:** onto store URLs or scheme and `intent://` URLs. `adto_*` keys and the reserved parameters are never copied.

So a link to `https://shop.example.com/sale?campaign=summer`, tapped as `…/spring-sale?ref=anna&campaign=instagram`, opens `https://shop.example.com/sale?campaign=instagram&ref=anna`.

Anyone who shares a link with this on can put parameters on your site's URL, `utm_*` included, so your site should treat them as untrusted input. An AppsFlyer, Adjust or Singular link never takes a tap's `clickid` or `pid`.

A route meant for the app belongs in `adto_deeplink` (`?adto_deeplink=products/42`), which the app gets on both paths as `deep_link` and which routes the intent and the "Open in app" buttons too. The prefix also keeps AdTo's keys apart from your website's own parameters. The reasons are in [Design decisions](/start/design-decisions/).

### Ad click ids

An ad network adds its own id to the URL an ad opens: Google Ads `gclid` (or `gbraid` and `wbraid` on iOS), Meta `fbclid`, TikTok `ttclid`, Snapchat `ScCid` (also read as `sccid`), X `twclid` and LinkedIn `li_fat_id`. A tap keeps these eight in fields of their own as well, whatever the 20-key and 256-character limits above leave out: the first value of each, as the network wrote it (Snapchat's is stored and returned as `sccid`), up to 1,024 characters. A longer one, an empty one or one with a control character is dropped, not cut, so a cut id never reaches a network.

LinkedIn adds `li_fat_id` only when [enhanced conversion tracking](https://www.linkedin.com/help/lms/answer/a423304) is on in your Insight Tag settings.

When the ad lands on your website and not on the link, [`adto.js`](/sdk/web/#ad-click-ids) carries the id from the landing page onto the link the visitor taps there.

They come back where your server needs them to report a conversion to the network: the [`click.recorded` webhook](/api/webhooks/#events), the [raw clicks](/api/export/), and the install webhooks as `ad_click_ids` of the [credited tap](/api/webhooks/#the-install-events). The verdict has no field for them: the app sees them only in `click_params.query`, within its limits. A tap the SDK reports from the installed app has none, since the SDK sends only the opened URL's `adto_*` and `utm_*` values. An install from a Google ad that no tap led to brings Google's click ids in its Play install referrer, and the install webhooks carry those as `install_referrer_ad_click_ids`; an app update brings the referrer of the install it updates, so it gets none.

## Reserved parameters

| Parameter | Set by | Meaning |
|---|---|---|
| `adto_click` | AdTo | The click id, added to Google Play and OEM store URLs (inside `referrer`), to scheme and `intent://` URLs and to the copied link. Do not add it to links you share; a reported click with an unknown id gets a fresh id. |
| `_ch` | AdTo | The marker of the one-shot client-hints redirect in front of the interstitial. |
| `_ipad` | AdTo | The answer of the touch check in front of a Mac Safari tap: `1` for an iPad asking for desktop sites, `0` for a Mac. |
| `_ref` | AdTo | The origin of the page that linked to a Mac Safari tap, carried past the touch check (whose own page would otherwise be the referrer). |

## Validation and what reaches the destination

Each invalid parameter is dropped on its own; the rest still apply, and routing continues as if the dropped one were absent. The visitor is sent to the destination URL as configured. AdTo adds only these:
- **Store tags:** `referrer` on Google Play and the OEM stores. App Store URLs can get [campaign parameters](/links/app-stores-and-oem-routing/#which-campaign-app-store-connect-shows). AdTo never adds the click ID to them.
- **The click id:** `adto_click` on scheme and intent URLs. Web destinations on one of your listed websites get it too (see [the click id on your links](/sdk/web/#the-click-id-on-your-links)).
- **The link's own UTM values,** on web destinations.
- **The tap's own parameters,** on web destinations, for a link with **Pass the link's query parameters to website destinations** on (see [Your own parameters](#your-own-parameters)). Social-preview bots and the QR code ignore parameters entirely; see [Social previews and the QR page](/links/social-previews-and-qr/).
