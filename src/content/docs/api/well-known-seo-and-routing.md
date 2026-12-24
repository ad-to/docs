---
title: Well-known files, SEO and routing
description: How the worker serves the Apple and Android association files, robots.txt, the sitemap and blog post previews, and which host and path reaches which handler.
sidebar:
  order: 9
---

AdTo answers the site (`adto.app`), the dashboard (`dashboard.adto.app`), the API (`api.adto.app`) and every account host (`<username>.adto.app`). This page lists what each host and path does.

## Association files

Universal Links and App Links need two files on the account host. The worker generates both from the apps registered in [Dashboard: Apps](/dashboard/apps/); nothing is uploaded. Setup on the app side is in [Platform setup](/sdk/platform-setup/).

| Path | Built from |
|---|---|
| `/.well-known/apple-app-site-association` | Every app of the account that has both `ios_team_id` and `ios_bundle_id`. |
| `/.well-known/assetlinks.json` | Every app of the account that has `android_package`. Fingerprints come from `android_sha256_fingerprints` and default to `[]`, which never verifies. |

### Which account the file is for

1. A `?u=<username>` query parameter always wins. This is how the dashboard's Verify buttons fetch the file on the app host, and the only form that works in path mode or on `localhost`.
2. Otherwise, when `ROOT_DOMAIN` does not start with `localhost`, the first label of the Host header: `acme.adto.app` serves the account `acme`.
3. Otherwise: `400 {"error": {"code": "invalid_request", "message": "Subdomain not found in host"}}`.

An unknown username, or a known one with no qualifying app, answers `404 {"error": {"code": "not_found", "message": "Configuration not found"}}`.

### Response

Both files are served with `content-type: application/json; charset=utf-8` and three extra headers: `x-hostname`, the request's Host header, `x-subdomain`, the resolved username (or the first host label when none was resolved), and `access-control-allow-origin: *`, so the dashboard's setup checklist can read them from your live host.

```json title="https://acme.adto.app/.well-known/apple-app-site-association"
{
  "applinks": {
    "apps": [],
    "details": [
      { "appIDs": ["8H7C9JL2K3.com.example.app"], "components": [{ "/": "/*" }] }
    ]
  },
  "webcredentials": { "apps": ["8H7C9JL2K3.com.example.app"] }
}
```

One `details` entry per qualifying app; `webcredentials.apps` lists the same app ids, so password AutoFill can be associated too. Every path on the host is claimed (`/*`).

```json title="https://acme.adto.app/.well-known/assetlinks.json"
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "com.example.app",
      "sha256_cert_fingerprints": ["AA:BB:CC:…"]
    }
  }
]
```

One statement per qualifying app. Include the Play App Signing certificate's fingerprint, not only your upload key's, or verification fails on devices that installed from Play.

```bash title="Check what a host serves"
curl -si https://acme.adto.app/.well-known/apple-app-site-association
curl -s 'https://api.adto.app/.well-known/assetlinks.json?u=acme'
```

### Free validators for any domain

The site's [AASA validator](https://adto.app/tools/aasa-validator) and [assetlinks.json validator](https://adto.app/tools/assetlinks-validator) check any domain, your AdTo host or someone else's, with no account. Each fetches the file the way the platform's verifier does: https on port 443, the fixed `.well-known` path, and no redirect followed. Each then reports:

- the transport rules: a 200, https, `application/json` and no byte-order mark;
- the file's own rules:
  - Apple: at most 128 KB, at least one app in `applinks.details`, each a Team ID and bundle ID claiming a path;
  - Google: an array whose `android_app` statements grant `handle_all_urls`, each with a package and well-formed SHA-256 fingerprints;
- the apps the file names, with each app's paths or fingerprints;
- with an app ID, or a package and fingerprint, whether the file lists that app;
- what phones actually read:
  - **Apple:** the copy on Apple's CDN (`app-site-association.cdn-apple.com`), and whether it matches the live file;
  - **Google:** the statements Google's Digital Asset Links API returns for the domain.

These outside copies refresh on their own schedule, so they are shown but not scored. A file of `{}` is valid JSON but fails, because it names no app.

The AASA validator also takes a **path to test** and says which app may open it, judged on the copy iPhones read (Apple's CDN copy, else the host's file). It matches the way iOS matches:
- **Order:** patterns are tried in order, and the first match decides, an exclude included. A `NOT /admin/*` placed after `/*` never applies.
- **Each app's entry:** an app is judged only by the first `details` entry that names it.
- **Wildcards:** `*` matches zero or more characters, `?` exactly one, and `?*` one or more. `/buy/*` also matches `/buy`.
- **Paths:** repeated slashes and a trailing slash are ignored.
- **Case and encoding:** matching is case-sensitive and on the encoded URL, unless `caseSensitive` or `percentEncoded` says otherwise.
- **Substitution variables:** built-in ones like `$(digit)` and the file's own work. `$(lang)` and `$(region)` stand for Apple's ISO lists, so a path that only those could decide is answered "can't tell".
- **Older formats:** signed (PKCS #7) files and the older dictionary form of `details` are read, since Apple still reads them.

Where Apple's documentation is silent, the rules come from Apple's own matcher (`swcutil verify` on macOS). The test suite replays its answers for 166 cases.

The [deep link tester](https://adto.app/tools/deep-link-tester) scores one link from 0 to 100, using what can be checked without the app:

| Check | Weight |
|---|---|
| The link is https | 10 |
| It answers a phone's browser | 10 |
| The Universal Links file passes | 20 |
| The file iPhones read lets an app open this path (checked once the file passes) | 15 |
| The App Links file passes | 20 |
| Facebook's crawler finds a title, a description and an image | 10, 5, 10 |

Android's path filters live in the app's manifest, so the path is not judged there. Where an iPhone's and an Android phone's browser request ends without the app (the App Store, Google Play or a web page) is shown but not scored. Each address may run 4 tests a minute.

The validators refuse an IP address, a port, credentials and private names. Each address may run 10 checks a minute, and the site asks for a Turnstile check. The API behind them is `POST /api/tools/universal-links`, `POST /api/tools/app-links` and `POST /api/tools/deep-link`, with `POST /api/tools/social-preview` behind the [social preview checker](/links/social-previews-and-qr/#for-any-page).

## robots.txt and sitemap.xml

Both are generated by the worker on every host because the blog lives in the database, not in the static export.

`GET /robots.txt` (`text/plain`):

```text
User-agent: *
Allow: /
Allow: /api/blog/
Disallow: /dashboard
Disallow: /api

Sitemap: https://adto.app/sitemap.xml
```

`/api/blog/` is open because the blog pages load their posts from it in the browser (see [Blog post pages](#blog-post-pages)), and a renderer that may not fetch it, such as Google's, would see no post. It comes before `Disallow: /api` for crawlers that take the first matching rule; Google takes the longest. The blog API's responses carry `X-Robots-Tag: noindex`, so the JSON itself stays out of search results.

`GET /sitemap.xml` (`application/xml`) lists `SITE_URL` plus `/`, `/about`, `/blog`, `/contact`, `/customers/istoria`, `/firebase-dynamic-links-alternative`, `/pricing`, `/privacy` and `/terms`, then `/blog/<slug>` for every published post, newest first, with `<lastmod>` set to the post's `updated_at` date (`YYYY-MM-DD`). Drafts are never listed. The origin is `SITE_URL` (`https://adto.app` on the hosted service), the host that serves those pages; the dashboard host sends them there with a permanent redirect.

## Blog post pages

The static export has no page per post. `/blog/<slug>` on the site host is answered with the export's article page, `/blog/article`, which loads the post in the browser; `/blog/` is the blog itself. The article page's head has no title, description or share tags of its own. Link unfurlers never run the page's script, so for a published post the worker adds them to the head before sending the page:

| Tag | Value |
|---|---|
| `<title>` | `<post title> — AdTo Blog` |
| `description`, `og:description`, `twitter:description` | The post's excerpt. Left out when the excerpt is empty. |
| `og:title`, `twitter:title` | The post's title. |
| `og:url` | `SITE_URL` plus `/blog/<slug>`, the address the sitemap lists. |
| `og:site_name`, `og:type` | `AdTo`, `article` |
| `og:image`, `twitter:image` | The post's featured image, else the site card `SITE_URL/media/og-card.png` with its `og:image:width` (1200), `og:image:height` (630) and `og:image:alt`. |
| `twitter:card` | `summary_large_image` |

The head also gets a canonical link to the same `og:url` address, and one BlogPosting JSON-LD block with the headline, the excerpt as description (when there is one), the address, the image, `datePublished`, `dateModified` (the post's `updated_at`) and AdTo as author and publisher.

Each added tag carries a `data-post-head` attribute; the page removes them when the visitor moves on to another page of the app. The page is sent without the export's `ETag`.

Search and AI crawlers that run no script would find no article in the page, so the worker also writes the post's title as an `<h1>`, followed by its body, into the page's loading state. The body keeps the editor's markup (headings, paragraphs, lists, links, images, tables, code) and loses scripts, styles, frames, embedded objects, media, SVG, forms, every attribute outside a short list (so every event handler), and any `href` or `src` that is not `http`, `https`, `mailto` or relative. Once the post has loaded in the browser, the page shows it in place of the loading state.

Drafts and unknown slugs get the article page unchanged, with status `404`, so search engines drop the address. The page still loads, gets a `404` for the post from the API, shows "Article Not Found" and titles itself `Article Not Found — AdTo Blog`. Only a `404` does that: when a published post's request fails any other way (blocked, offline, a server error), the page keeps the article the worker wrote into it. A HEAD request gets the status a GET would: `200` with the export's headers for a published post, `404` otherwise. A path under `/blog/` that cannot be a slug, such as `/blog/__next._tree.txt`, one of the files the browser's router fetches, is served from the static export as it is, or answers `404` when the export has no such file.

### The blog index

The exported `/blog` page has its own title and share tags but loads the list of posts in the browser. On a GET, the worker writes the published posts into the page's loading state, newest first and at most 50: each post's title as a link to `/blog/<slug>`, its excerpt when it has one, and its publication date (`Oct 11, 2026`, in UTC). The page is then sent without the export's `ETag`. With nothing published, and for HEAD, the page is served as exported. When the page's own request for the list fails, the worker's list stays; a failed search or category filter shows no posts.

## Host and path routing

Some paths belong to the worker on every host: anything under `/api/`, `/r/`, `/.well-known/` and `/_/`, plus exactly `/healthz`, `/readyz`, `/robots.txt` and `/sitemap.xml`. `/mcp` and `/adto.js` belong to the worker on the site and dashboard hosts; on an account's link host they are ordinary slugs. `/openapi.json` belongs to the worker only on the API and dashboard hosts; anywhere else, the site included, it is routed like any other path, and on an account's link host it finds no link, since slugs can't contain a dot. Everything else depends on the host. The port is ignored when matching hosts.

The site host and the dashboard host both serve the dashboard's static export (its `/_next`, `/media` and `/fonts` files are shared), each owning some of its pages: the site pages (`/`, `/about`, `/blog`, `/blog/<slug>`, `/contact`, `/customers/istoria`, `/firebase-dynamic-links-alternative`, `/pricing`, `/privacy`, `/terms`) belong to the site host, the dashboard pages (`/login`, `/dashboard`, `/invite`, `/reset-password`) to the dashboard host. A page asked of the other host answers `301` to the same path and query string on its own host. When `SITE_URL` and `WEB_URL` name the same host, that host serves every page and nothing redirects.

| Host | Path | Result |
|---|---|---|
| any | `/api/…` | The REST and admin APIs. |
| any | `/r/<username>/<slug>` | The redirect engine (path-mode link URL). |
| any except `APP_HOST` | `/?user=<username>/<slug>` | The redirect engine (query-mode link URL). |
| any | `/.well-known/…` | The association files above. |
| any | `/_/collect` | The link pages' beacon (POST): the screen profile and device settings, and which button the visitor took. |
| any | `/healthz`, `/readyz`, `/robots.txt`, `/sitemap.xml` | See this page. |
| `api.adto.app`, `adto.app` | `/mcp` | The [MCP server](/guides/automation-and-agents/#mcp-server). |
| `api.adto.app`, `adto.app` | `/adto.js` | The [web pixel](/sdk/web/). |
| `api.adto.app`, `dashboard.adto.app` | `/openapi.json` | The [OpenAPI description](/api/overview/) of every route customers can call. |
| `adto.app` | `/`, `/about`, `/contact`, `/customers/istoria`, `/firebase-dynamic-links-alternative`, `/pricing`, `/privacy`, `/terms`, `/SKILL.md`, `/llms.txt`, the export's files | The static export: the landing page, the site pages and the agent docs, so `curl https://adto.app/SKILL.md` works without a redirect. |
| `adto.app` | `/blog`, `/blog/<slug>` | The export's blog pages with the worker's additions; an unknown slug answers `404` (see [Blog post pages](#blog-post-pages)). |
| `adto.app` | `/login`, `/dashboard…`, `/invite`, `/reset-password` | `301` to `WEB_URL` plus the path and the query string: `https://adto.app/login?tab=signup` goes to `https://dashboard.adto.app/login?tab=signup`. |
| `dashboard.adto.app` | `/` | `302` to `/dashboard` with a valid session cookie, else to `/login`, with `cache-control: private, no-store`. |
| `dashboard.adto.app` | `/about`, `/blog…`, `/contact`, `/customers…`, `/firebase-dynamic-links-alternative`, `/pricing`, `/privacy`, `/terms` | `301` to `SITE_URL` plus the path and the query string: `https://dashboard.adto.app/contact?ref=x` goes to `https://adto.app/contact?ref=x`. |
| `dashboard.adto.app` | any other path | The dashboard's static export. `/login` and `/login/` with a valid session cookie answer `302 /dashboard` with `cache-control: private, no-store`. |
| the apex without an assets binding (local development) | any path but `/` | `301` to `SITE_URL` plus the path and the query string; `/` answers `302` to `SITE_URL`. |
| `www.adto.app` | any path but the worker's | `301` to `SITE_URL` plus the path and the query string: `https://www.adto.app/pricing?ref=x` goes to `https://adto.app/pricing?ref=x`, so search engines keep one address per page. The worker's paths (`/api/…`, `/.well-known/…`, `/healthz` and the rest above) answer as on any host. Not when `SITE_URL` or `APP_HOST` is itself `www.<ROOT_DOMAIN>`. `www` is also a reserved username. |
| `<username>.adto.app` | `/` | Known username: `302` to `WEB_URL`. Unknown username: `302` to `UNKNOWN_HOST_REDIRECT` (`https://adto.app/` on the hosted service), or `404 {"error": {"code": "not_found", "message": "Not found"}}` when it is unset. |
| `<username>.adto.app` | `/<slug>` | The redirect engine. An unknown username here also follows `UNKNOWN_HOST_REDIRECT`; an unknown slug gets the 404 page and an expired temporary link the 410 page. See [How a tap is routed](/links/how-a-tap-is-routed/). |
| `<username>.adto.app` | two or more path segments | `404 {"error": {"code": "not_found", "message": "Not found"}}`. |

In the hosted deployment `WEB_URL` is `https://dashboard.adto.app`, `PUBLIC_BASE_URL` is `https://api.adto.app` and `SITE_URL` is `https://adto.app`, so account roots send visitors to the dashboard host and unknown hosts to the site.

### HEAD requests

A HEAD request runs the same handler as GET and the response is returned without a body, with the same status and headers. The redirect engine is the exception: a HEAD to a link URL is treated like a bot and answers the social preview page's headers without recording a click. Point uptime checks at `/healthz` or `/readyz`, not at link URLs.

## Health check

`GET /healthz` answers on every host:

```json
{ "ok": true, "service": "adto", "version": "v1", "host": "api.adto.app" }
```

`host` echoes the request's Host header (`null` when absent). The route needs no authentication and is not rate limited.

`GET /readyz` is the readiness check. It runs `SELECT 1` against the database and compares the migrations it has applied with the ones bundled into this build:

```json
{ "ok": true, "database": true, "migrations": { "expected": 2, "applied": 2, "missing": [] }, "web_sealing": { "status": "on", "keys": ["k1"] } }
```

It answers `503` with `ok: false` when the database does not answer or a migration is missing, and lists the missing file names. `web_sealing` says whether [`adto.js`](/sdk/web/#encrypted-requests) can encrypt what it sends: `on`, `off` (no key is set, so requests are plain) or `broken` (`problems` names the wrong entries). It never changes the status. It sends `cache-control: no-store`. Use it in deploy smoke tests: `/healthz` passes even when the database is down.
