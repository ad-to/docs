---
title: Social previews and the QR page
description: What link unfurlers and bots receive, where the Open Graph title, description and image come from, the auto-fill from a web page, and the branded QR page desktop visitors land on.
sidebar:
  order: 4
---

Two kinds of visitors never go through the normal routing: link unfurlers, which get a page of Open Graph tags, and desktop visitors with nowhere to go, which get the branded QR page. Both pages use the social preview you configure per app and per link.

## Who gets the preview page

A request is treated as a bot when it is a `HEAD` request or when its user agent matches the bot list. The list is case-insensitive: the word `bot` on its own (so a Cubot phone does not match), `crawler`, `spider`, `facebookexternalhit`, `twitterbot`, `slackbot`, `whatsapp`, `telegrambot`, `linkedinbot`, `discordbot`, `googlebot`, `bingbot`, `applebot` (Apple's crawler for Siri and Spotlight), `redditbot`, `pinterestbot`, `cardyb` (Bluesky), `mastodon/`, `embedly`, `iframely`, `skypeuripreview` (Teams and Skype), `preview`, `fetcher`, `monitor` and `headless`. Pinterest's crawler is matched under each of the three user agents it documents (`Pinterest/0.2 (+https://www.pinterest.com/bot.html)`, `Mozilla/5.0 (compatible; Pinterestbot/1.0; …)` and an Android-looking one that ends the same way). The Pinterest in-app browser, which real people use, says `[Pinterest/iOS]` without `bot` and is not matched.

The list also names in full the crawlers and server-side fetchers those words miss, most of them because `bot` is glued to a name: `gptbot`, `oai-searchbot`, `claudebot`, `claude-searchbot`, `amazonbot`, `amazonadbot`, `petalbot`, `mediapartners-google` (AdSense), `googleother`, `google-cloudvertexbot`, `google-inspectiontool`, `google-site-verification`, `google-notebooklm`, `googleproducer`, `googleimageproxy`, `compatible; googledocs`, `google-apps-script`, `google-cws`, `appengine-google` and `googlemessages` (Google Messages' link preview).

Bots receive a `200` page with Open Graph tags and no redirect, and **no click is recorded**. A `HEAD` request gets the same status and headers with no body. The page is served for permanent and temporary links alike; an expired temporary link answers `410` even to bots, and an unknown slug `404`.

Search engines are bots too: Google, Bing and the other crawlers on the list may read a link, but the page tells them not to index it, so links (an invite that carries its sender, for example) stay out of search results. The fetchers that social and chat platforms use to draw a card index nothing, and get the page without that instruction. A crawler the list does not know is treated as a visitor: it is redirected like one, or gets [the QR page](#the-qr-page), which says `noindex` as well. Ad reviews, and fetchers that read or check a link as its visitor would (Google's Read Aloud among them), are not on this list on purpose: they are routed like a visitor, but record no click (see [When the click is recorded](/links/how-a-tap-is-routed/#when-the-click-is-recorded)).

## The tags

| Tag | Value |
|---|---|
| `og:title` and `<title>` | The link's title, else the temporary link's, else the app's, else `Open in the app` |
| `og:description` | The link's description, else the temporary link's, else the app's, else `Continue to {host}{path} in the app.` (for example `Continue to example.com/sale in the app.`, or `Continue to example.com in the app.` for a bare domain) built from the link's target or the app's fallback URL, or `Continue in the app.` when neither exists |
| `og:image` and `twitter:image` | The link's image, else the temporary link's, else the app's. Omitted when none is set. |
| `og:url` | The canonical link URL, `https://acme.adto.app/welcome`, with no query string |
| `og:type` | `article` when the title and the description both come from the link, the temporary link or the app; `website` when either one is the generic copy |
| `og:site_name` | The app's name. Omitted for an account without an app. |
| `twitter:card` | `summary_large_image` when an image exists, else `summary` |
| `al:ios:url`, `al:android:url` | [App Links](#app-links-on-facebook): the app's custom URL scheme opening the link's in-app route, `myapp://products/42?adto_l=acme/welcome` (a route on the shared URL, `adto_deeplink`, wins over the link's), or `myapp://acme/welcome?adto_l=acme/welcome` without one. It also carries the shared URL's tracking values (`adto_campaign` and the others, `adto_referrer`) and `utm_*`, else the link's own `utm_*`, so a direct open keeps the campaign. Omitted when the app has no scheme for that platform, and for a link with [routing rules](/links/how-a-tap-is-routed/#geo-and-language-routing). |
| `al:ios:app_store_id`, `al:android:package`, `al:ios:app_name`, `al:android:app_name` | The App Store id from the app's App Store URL, its Android package, and its name. |
| `fb:app_id` | The app's **Facebook App ID**, when it is a number. |
| `robots` | `noindex`, for every crawler except the platforms' link-preview fetchers: Facebook, X, LinkedIn, Pinterest, Slack, Discord, WhatsApp, iMessage, Telegram, Reddit, Bluesky, Mastodon, Embedly, Iframely, Teams, Google Messages and any agent that says `preview` |

Each field falls back on its own, so a link with only a custom title still takes the app's image. The body holds a plain link to the target ("Redirecting to {target}") or, without one, "Open this link on your phone to continue in the app."; there is no meta refresh. The app used for the fallbacks is the link's app, or the account's default app for links without one and for temporary links.

## App Links on Facebook

The page carries [App Links](https://developers.facebook.com/docs/applinks) tags, which Facebook and Messenger read to open the installed app straight from a post or a message instead of the link's web page. They use the same custom URL scheme a tap would: set the **iOS app scheme** and **Android app scheme** on the [Apps page](/dashboard/apps/), and the link's deep-link paths decide the screen. The URL carries `adto_l`, so the SDK knows which link opened the app, and the shared URL's campaign values and `utm_*`, which the SDK reports with the open. A link with routing rules gets no app URL: Facebook's one fetch cannot stand for each visitor's country, language or A/B share, so Facebook follows the link through AdTo, where the rules apply. Such an open never reaches AdTo's servers, so it records no tap of its own; where the app is not installed, Facebook follows the link as usual and the tap is counted. Each tag is left out when its value is missing or cannot be trusted: a scheme the browser handles itself, an App Store URL without an id, a Facebook App ID that is not a number.

## Pinterest Rich Pins

Pinterest saves a page as an **Article Rich Pin** when it says `og:type` `article` and has a title and a description: the Pin then carries that title and description, and Pinterest keeps them in step with the page. A link's preview page says exactly that once its title and description are yours, so there is nothing more to set up in AdTo:

- Give the link, or its app, a **title** and a **description**. With only the generic copy the page stays a `website`, which Pinterest saves as a plain Pin.
- Give it an **image**. A Pin is a picture, so a link without one has nothing to save.
- The site name Pinterest reads is the app's name (`og:site_name`).

Pinterest reads the tags when someone saves the link, says a Pin can take up to 24 hours to pick them up, and decides for itself what it shows as an article. Its help centre says pages with these tags become Rich Pins without a request, while its developer pages still speak of applying; if Pinterest asks you to validate a page, give it a link that has a title, a description and an image. [Check the preview on each platform](#check-the-preview-on-each-platform) tells you whether a link meets the conditions. Product and recipe Rich Pins need a price or recipe markup, which a link page does not carry.

## Setting the preview

| Level | Where | Fields |
|---|---|---|
| App | **Apps > Social sharing preview** | **Image URL**, **Title**, **Description (optional)**. Used for every link without its own preview. |
| Link | **Links > Edit > Which social preview should this link use?** | **App preview** (the default) or **Custom preview** with **Image URL**, **Title** and **Description**. Available for permanent and temporary links. |
| API | `og_title`, `og_description`, `og_image_url` on `POST`/`PUT /api/v1/links`, `/api/v1/temp-links` and the app routes | `null` or an empty string means "use the level above". |
| SDK | `ogTitle`, `ogDescription`, `ogImageUrl` on `createLink`, `updateLink`, `createTempLink`, `updateTempLink` | Same semantics. |

Limits: the title and the description are each at most 150 characters after trimming; the image must be an http(s) URL. The editor hints "Recommended 30 to 60 characters. Maximum 150 characters." for titles. Choosing **App preview** in the editor clears a link's custom fields.

Use a 1200 × 630 px JPG or PNG. That is the size the link editor recommends and the size large-image cards expect; the Apps form still hints 200 × 200 px, but the same 1200 × 630 px image works best there too. Previews are cached by each platform, so a change can take a while to show up in an existing chat or post.

## Check the preview on each platform

The link editor's **Check the preview on each platform** (`GET /api/admin/links/:slug/preview-check`) shows what nine platforms get for a link, as their crawlers ask for it. Pick a platform to see its card drawn the way that platform shows it:

| Platform | User agent it is checked with |
|---|---|
| Facebook | `facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)` |
| X | `Twitterbot/1.0` |
| LinkedIn | `LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)` |
| Pinterest | `Mozilla/5.0 (compatible; Pinterestbot/1.0; +https://www.pinterest.com/bot.html)` |
| Slack | `Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)` |
| Discord | `Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)` |
| WhatsApp | `WhatsApp/2.23.20.0 A` |
| iMessage | a Safari user agent ending in `facebookexternalhit/1.1 Facebot Twitterbot/1.0` |
| Telegram | `TelegramBot (like TwitterBot)` |

The link is rendered through the redirect engine itself with each user agent, so the check sees exactly what the engine answers that crawler, and records no click. A crawler the engine took for a person would be redirected (or get the QR page); the check then fetches that destination as the platform would and reports "not taken for a crawler" with the title it shows instead. The preview image is fetched over the network with each crawler's user agent, because image hosts and CDNs often refuse some of them.

| Issue | Meaning |
|---|---|
| No title | The platform shows the bare address. |
| No image | A card without a picture. On Pinterest, nothing to save as a Pin. |
| The image host refused … (HTTP 401, 403 or 429) | That platform shows no picture; allow its crawler on your image host. |
| The image is … MB | X and LinkedIn skip images over 5 MB, Facebook over 8 MB. |
| The image address answers … rather than an image | The URL is a page, not a picture. |
| X shows the picture as a small square | `twitter:card` is not `summary_large_image`. The link page sets it whenever there is an image. |
| Pinterest saves this as a plain Pin, not a Rich Pin | The page is not an article with a title and a description. Give the link, or its app, both. |

### For any page

The site's free [social preview checker](https://adto.app/tools/social-preview) runs the same nine crawlers against any page or link, with no account. It differs from the link editor's check in three ways:

- **Redirects:** it follows them one hop at a time, up to five. Every hop must be a public http or https address on the default port, and so must the image. The card shows where each crawler ended up.
- **Your own links:** a hop onto one of your AdTo links, such as a shortener in front of it, is answered by the redirect engine for that crawler, and nothing is counted.
- **Refusals:** a site that answers 401, 403 or 429 is reported as refusing *a request in that crawler's name*. Bot protection often checks the crawler's address too, so the platform's own crawler may still get a preview.

Each address may run 4 checks a minute, since each check is up to 18 requests to the page's site.

## Auto-fill from a web page

On the Apps page, **Auto-fill from fallback URL** reads the Open Graph tags of the app's Fallback URL and fills the empty preview fields; existing values are kept. It appears once the Fallback URL is a valid http(s) address and at least one preview field is empty, and reports "Filled from your fallback URL" on success, with a reminder to review and save.

The fetch runs server-side (`GET /api/admin/og-preview?url=`) with these rules:

| Rule | Value |
|---|---|
| Allowed URLs | Public http(s) only. `localhost`, `*.local`, `*.internal`, the private, loopback, link-local and carrier-grade NAT IPv4 ranges, `::1` and `fc`/`fd`/`fe80` IPv6 addresses are refused with "Enter a valid public http(s) URL". |
| Request | Follows redirects, identifies as `AdToBot/1.0` with a `facebookexternalhit/1.1` token so sites serve their crawler tags, 8-second timeout, reads at most 512 KB. |
| Title | `og:title`, then `twitter:title`, then `<title>` |
| Description | `og:description`, then `twitter:description`, then the `description` meta tag |
| Image | `og:image:secure_url`, then `og:image`, then `twitter:image`, then `twitter:image:src`, resolved to an absolute http(s) URL |
| Precedence | The first occurrence of each tag wins |
| Length | Title and description are cut to 150 characters with an ellipsis |

Errors: "Enter a valid http(s) URL", "Enter a valid public http(s) URL", "Couldn't reach that URL", "That URL returned HTTP {status}", "That URL isn't an HTML page" and "No title, description or image found on that page".

## Download a QR code

Open a permanent link in **Links** to preview its QR code, then choose **Download SVG** or **Download PNG**. The preview shows the SVG; both formats encode the same public link. The SVG can
be scaled for print or placed in a digital campaign. It encodes the public link,
so changing the link's saved destination also changes where a printed code sends people.

Scripts can download the same file with a signed
`GET /api/v1/links/{slug}/qr.svg` request using a key with `links:read` scope.
The response is an `image/svg+xml` attachment named `{slug}-qr.svg`.
Use `/qr.png` instead for a 1024 × 1024 PNG (`image/png`) named `{slug}-qr.png`,
with the same signature and scope requirements.

Downloading records no click. Scans count as ordinary taps, without a separate scan
label or tracking-parameter override. Paused or expired links still follow their current
pause or expiry settings. Deleted and unknown links return 404. Downloads currently
support permanent links with a four-module margin. In
[Settings → QR code style](/dashboard/settings/#qr-code-style), owners can change the
pattern, corner borders and centers, colors, and PNG/JPG logo. The saved style applies
to downloads, the link editor preview and [the QR page](#the-qr-page). Already downloaded images retain
their design. Temporary links and bulk downloads are not supported.

## The QR page

Desktop visitors land on the QR page when the link or its app chooses it (**QR page** under **Desktop**, the `desktop_qr` field), or when no other destination applies: no `adto_redirect` or `adto_fallback` on the URL, no custom desktop fallback on the link, no Fallback URL on the app. A URL's `adto_redirect` or `adto_fallback` still wins over the QR page. Mobile visitors see it only when they have no destination at all (no store URL, no custom redirect, no app fallback, no target). The visit records a click.

The page has two columns, which stack on screens narrower than 720 px. On the left, a phone-shaped card shows what the link opens; on the right, the code and the stores.

| Element | Content |
|---|---|
| Card | The app's store icon (else the app's initial on a dark tile), the app's name (else "AdTo"), and the link's social preview title and description (else the app's). The preview image stays in the page's Open Graph tags: the page loads no image from another host. |
| QR code | An SVG in the account's [QR code style](/dashboard/settings/#qr-code-style) (shapes, colors and logo, as in downloads), of the link URL, `https://acme.adto.app/welcome`, with the tapped URL's parameters: `adto_*` (the in-app route, overrides, tracking values), `utm_*` and your own (a share-time `ref`). When they come to more than 100 characters, the code holds a short handoff instead (`?adto_qr=` and the desktop click), and the scan picks up every parameter from that click for 24 hours. AdTo's internal markers, `adto_nt`, `adto_click` and `adto_b` are left out. Scanning it opens the same screen with the same campaign and referral values, as a fresh mobile tap with its own click and store tag. The code is drawn larger as it gets denser, so a phone can read it off the screen. |
| Heading | "Scan to download the app" |
| Store badges | Under an "or" rule: Apple's **Download on the App Store** badge (the US/UK one in every language) and Google's **Get it on Google Play** badge in the page's language, linking to the plain store URLs without an attribution tag |
| Scheme buttons | **Open in the iOS app** and **Open in the Android app**, one per configured scheme, or a single **Open in app** when both platforms share a scheme (the Android deep-link path is preferred). These carry no `adto_click`. |
| Continue link | "Continue to {host} on desktop": where the redirect would have gone, the link's fallback URL, else the app's Fallback URL, else the link's target; left out when there is none |
| Footer | "Powered by AdTo" when the page is branded with an app name |
| Search engines | The page says `noindex`, like every page a link shows people |

The texts are in the visitor's language (English, German, French, Spanish or Italian), and which button the visitor took is recorded on the click; see [The link pages](/links/how-a-tap-is-routed/#the-link-pages). The page's own Open Graph tags come from the link's social preview, else the app's (title, description, image and the canonical `og:url`); unfurlers never reach this page, so they only matter to a browser that saves or shares it. The scheme buttons use the link's deep-link paths or a `adto_deeplink` from the URL; without a path they open `scheme://acme/welcome`.
