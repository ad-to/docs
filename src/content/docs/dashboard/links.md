---
title: Links
description: Create permanent and temporary links, read the per-link numbers, edit tracking, previews and routing, and pause, expire, archive, delete and restore links.
sidebar:
  order: 2
---

The Links screen, at https://dashboard.adto.app/dashboard/links, is where you create the links people tap. Its top bar holds **Groups**, which manages [link groups](#groups), **Import CSV** creates many links from a file ([Importing links](#importing-links)), and **New link**, which opens the create panel; the panel is always open while the account has no links. The **Create** menu's **Link**, at the top of every dashboard page, opens the same panel (`/dashboard/links?new=1`). On a phone the three top-bar buttons show only their icons.

On load the screen fetches your links, your apps (an account with exactly one app gets it preselected) and your username, which the deep-link previews use.

## Creating a link

The **New link** panel has up to four fields, and for a permanent link also **Name** and **Groups**. Submit with **Create link**, or **Create temporary link** when an expiry is set. The button reads "Creating…" while the request runs. Errors appear in red next to the button, verbatim from the server. On success the form resets, the panel closes and the list switches to the matching tab.

| Field | What to enter | Rules |
|---|---|---|
| **Fallback URL** | Either **App fallback URL (default)**, which inherits the Fallback URL of the selected app, or **Custom URL** with an address (placeholder `https://destination.com`). For temporary links the first option reads **Default app fallback**. Hint: "Where this link points when the app can't serve it (desktop continue button, last mobile fallback). The default inherits the app's Fallback URL from the Apps page." | The app option is disabled, with the tooltip "Set a Fallback URL on the Apps page to enable", while the app has no Fallback URL; **Custom URL** is then the only choice. A custom URL must be http(s), otherwise the server replies `Invalid target: must be a valid http(s) URL`. The field sits in the form only when it has to be filled in or there is nowhere else for it: temporary links, an account with no apps, or an app without a Fallback URL. Otherwise it is the first section of [Advanced options](#advanced-options). |
| **Link URL** | The slug after your link domain (placeholder `auto`). The prefix shows the host of your existing links, or `/` until you have one. | Optional for every link: leave it blank for a generated slug of 5 random letters and digits, such as `Xk3pQ`. The hint reads "Optional — leave blank for an auto-generated slug.", followed for temporary links by "Temporary links use your default app's routing and fallback." A slug you type has letters, digits, `_` and `-` only, up to 128 characters (`Invalid slug: only letters, numbers, hyphens and underscores are allowed`). Slugs starting with `r-` are kept for referral links (`Slugs starting with 'r-' are reserved for referral links`). A slug must be unique across your permanent **and** temporary links, otherwise `Slug already exists`; a generated one is drawn again until it is. Taps match a slug's exact case. |
| **App** | **Default app** or one of your apps. Tooltip: "App used for platform routing". Hidden for temporary links and when you have no apps. | **Default app** means your oldest app. The app decides store URLs, schemes, interstitial pages and the social preview for this link. |
| **Name** | Your own words for where the link is used (placeholder "e.g. Instagram bio, spring sale"). Hidden for temporary links. | Optional, up to 200 characters. Only you see it: it is never part of routing or attribution. The list shows it above the slug, and search finds it. |
| **Groups** | Any number of your [groups](#groups): the box opens a checklist, and typing a name not in use offers **Create "…"**. Hidden for temporary links. | Optional, up to 50 per link. |
| **Expires** | **Never** (default), **5 min**, **1 hour**, **1 day** or **7 days**. | Anything other than **Never** creates a temporary link. The dashboard offers only these four durations; the API accepts 60 seconds to 30 days. |

A permanent link is sent to `POST /api/admin/links`; a temporary one to `POST /api/admin/temp-links` with the chosen `ttlSeconds`. Temporary links always route through the default app and have no click counter, no deep-link paths, no tracking fields and no routing overrides. See [Temporary links](/links/temporary-links/).

### Advanced options

**Advanced options** appears under the form for permanent links once the account has at least one app. It starts with **Fallback URL** (see the table above) while the selected app has a Fallback URL of its own. Its header shows an orange chip for every section in use: `fallback URL` (a custom fallback chosen here), `deep link`, `iOS redirect`, `Android redirect`, `desktop fallback`, `tracking`.

#### Deep link · the route your app opens

Hint: "Optional app route this link opens — the path becomes the URI (e.g. scheme://login), so the app receives it exactly as typed. Without a path, links open scheme://username/slug. Schemes come from the selected app (manage them on the Apps page)."

| Field | What to enter | Rules |
|---|---|---|
| **iOS deep link path** | A route such as `products/42?color=black`. | Disabled, with the placeholder `no scheme set` and the hint "Set the iOS scheme on the Apps page to enable this path.", while the selected app has no iOS scheme. A live preview shows `scheme://path`, or `scheme://username/slug` while the box is empty. |
| **Android deep link path** | Same, for Android. | The same rules, with the Android scheme. |

Server rules for both paths: at most 512 characters; no `:`, whitespace, `#`, `;` or control characters, so no full URLs; a leading `/` is removed. The errors read `Invalid ios_deep_link_path: must be a relative path, not a full URL (no ":": no scheme, no spaces, no "#"/";")` and `Invalid ios_deep_link_path: deep link path is too long (max 512 chars)`, or the same with `android_deep_link_path`.

A `adto_deeplink` parameter on the tapped URL replaces the saved path for that tap; see [URL parameters](/links/url-parameters/).

#### Tracking · label, campaign, adgroup, creative

Hint: "Saved on every click of this link and returned to your app after install. Override any of them per share by adding ?adto_campaign=… (or adto_label, adto_adgroup, adto_creative) to the link URL."

| Field | Placeholder | Rules |
|---|---|---|
| **Label** | `partner-42` | Up to 255 characters, no control characters: `Invalid label: max 255 characters`. |
| **Campaign** | `spring_sale` | Same. |
| **Adgroup** | `instagram_stories` | Same. |
| **Creative** | `video_15s` | Same. |

These values are stored on every click of the link, can be overridden per tap with `adto_label`, `adto_campaign`, `adto_adgroup` and `adto_creative`, and come back to the app in the install verdict and in the `app.installed` webhook. They do not feed the Overview's campaign and source charts, which read `utm_campaign` and `utm_source`; see [Overview](/dashboard/overview/).

#### If the app isn't installed (iOS) and (Android)

Two sections, one per platform, each with a default and **Custom URL** (placeholder `https://promo.example.com/offer`). The default sends a phone without the app to the store configured on the app: **App Store (default)** on iOS, **Play Store (default)** on Android, which reads for example **Play Store, or the phone maker's store on Huawei phones (default)** when the app also names a phone maker's store. When the app has no store URL for that platform, the default says where the phone goes instead, such as **No App Store URL on the app: the app's fallback URL (default)**. **Custom URL** sends that platform's phones to the address instead; the other platform keeps its own choice. Stored as `ios_redirect_url` and `android_redirect_url`; each must be http(s). On create, an empty Custom URL leaves that platform's override unset.

Typing in one section fills the other, the way the two deep link paths do: choosing **Custom URL** on one side, or typing its address, sets the other side to **Custom URL** with the same address, until you change the other side yourself (its choice or its address, emptying it included). From then on the two are independent. Autofill avoids copying recognised store URLs to the wrong platform. An App Store, iTunes or TestFlight address entered for iOS leaves the Android field unfilled. Google Play, AppGallery, Galaxy Store and GetApps addresses entered for Android leave the iOS field unfilled.

A store address for the other platform shows a warning under the field, for example "play.google.com is an Android store. iPhones without the app will still be sent there.", and still saves as typed. Pasting a Play Store URL into the iOS field can also fill an untouched Android field while autofill is active. A vivo store address is not recognised as a store, since vivo's store has no fixed host, so it is copied like any other address and draws no warning.

On iOS, AdTo never adds the click to an App Store address. AdTo uses the app’s [App Store provider token](/dashboard/apps/#app-store-campaign-counts) first, then the URL’s own `pt`. With either, it adds `ct` and supplies `mt=8` if `mt` is absent. AdTo takes the first nonblank value from the tap's `adto_campaign`, the tap's `utm_campaign`, this link's **campaign**, its **UTM campaign** or its slug. The [campaign name](/links/app-stores-and-oem-routing/#which-campaign-app-store-connect-shows) is up to 30 characters: `adto-` and the name, or the name alone for an ad partner's tap. An address that already has its own `ct` is used as saved. On Android, AdTo adds its attribution tag to a Google Play, Huawei, Samsung or Xiaomi store address. Custom vivo addresses receive no tag.

#### If the app can't open the link (desktop)

First, what a desktop visitor gets: **App setting (Fallback URL)** or **App setting (QR page)** (the default, following the selected app's **Desktop** setting), **QR page** or **Fallback URL**. Stored as `desktop_qr` (`null`, `true`, `false`). The QR page shows a code to scan with a phone and the store badges, with a link on to the website. **Fallback URL** sends the click to a fallback URL, and still shows the QR page when neither the link nor the app has one. A line under the section says where a desktop click will go.

Then **Fallback URL:** **No website: QR page (default)**, or **App fallback URL (default)** when the selected app has one, or **Custom URL** (placeholder `https://web.example.com/page`). Stored as `fallback_url`; must be http(s). This is where desktop visitors go (or, with the QR page, the page's link on to the website), and the last stop for phones that have no destination at all. With no custom URL, the tap falls through to the app's Fallback URL and, if there is none, to the QR page. The header chips are `desktop fallback` for a custom URL and `desktop QR page` or `desktop fallback URL` for a choice other than the app's.

The complete decision order for a tap is in [How a tap is routed](/links/how-a-tap-is-routed/). In short, on a phone the chain is: custom redirect, then the store, then the app's Fallback URL (which outranks this link's own Fallback URL), then the link's Fallback URL. Desktop visitors are never redirected to the link's Fallback URL automatically; they get a "Continue to {host} on desktop" button on the QR page.

## The list

Three tabs in the top bar, **Permanent {n}**, **Temporary {n}** and **Referrals {n}**, pick the list; the open tab is part of the address (`?tab=temporary`). The list is one card: a toolbar, then a table. In the toolbar, **Active**, **Archived** and **Deleted** pick which links the tabs show: active links (paused and expired ones included), archived links, or deleted links, with a count once there is one. On the Permanent tab, **Group: any** (once you have groups) shows only the links in one group, or **In no group**; a group chip on a row picks that group too. **Made with: any** narrows the list to links made with the **Dashboard**, the **API**, an **SDK** key or **MCP**, or to **Unknown** links: those made before AdTo recorded it, whose creation the audit log no longer holds. The **Search links** box filters the current tab in the browser, case-insensitively: slug, name, destination, campaign, label and group names on the Permanent tab; slug and destination on the Temporary tab; slug, customer and campaign on the Referrals tab. There is no pagination; the screen loads every permanent and temporary link, and the referral links when their tab opens.

### Permanent links

| Column | What it shows | Period |
|---|---|---|
| **Link** | The link's name, when it has one; then `/slug`, which opens the live link in a new tab; a copy icon that turns into a check mark for 1.5 seconds; chips for the campaign and the label when set, and **Paused** (amber; hover for your reason), **Expired** (red; hover for where taps go) or **Archived**; underneath, the destination host and path, or `App fallback` when the link inherits the app's Fallback URL, then `· expires in 3d 4h` when an expiry is set. Between them, a chip for each group the link is in, and one such as **Meta ads** for each network whose ads use the link ([ad link](/dashboard/integrations/#ad-link)). | |
| **Clicks** | The link's click counter. It increases on every web tap, every click reported by the SDK and every click the server reconstructs from an install referrer, and it never decreases. A green `+{n} 7d` underneath counts the clicks of the last 7 days. | Lifetime; the `7d` line covers a rolling 7 days |
| **Installs** | New installs matched to one of this link's clicks: first installs and [reinstalls after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install). Underneath, `+{n} reinstalls` counts the other reinstalls a new tap on this link won (a reinstall routed back to its first install's click stays organic), and `{n}% conv.` is new installs ÷ the click counter, rounded to a whole percent, shown only when both are above 0, and `{n} flagged` counts the new installs from a tap on this link that tripped a [fraud rule](/start/fraud-rules/), credited or not: a link whose installs a blocked rule withheld still shows them. | Lifetime Click the number to list those installs; each opens the install detail described on [Overview](/dashboard/overview/#recent-installs), and **Open in Installs, to filter or watch →** opens the [Installs](/dashboard/installs/) screen searched for the link. |
| **Opens** | Times this link opened the already installed app. | Lifetime |
| **Leads** | People credited to this link who sent the [app's lead event](/dashboard/apps/#lead-event), each counted once: those from installs it brought, plus those within the re-engagement window after it re-opened the app. | Lifetime |
| **Revenue** | Net revenue (purchases minus refunds) credited to this link, in your revenue currency; `—` when 0. A second line, `… after re-open`, shows the part credited because the link re-opened the installed app within the app's re-engagement window. | Lifetime |
| **Web** | Leads, purchases and custom events [`adto.js`](/sdk/web/) sent from your website for this link, with their net revenue below; `—` when none. Part of Leads and Revenue, not on top of them. | The retention window |
| **Created** | The creation date, such as `Oct 12, 2026`. | |

All per-link numbers are all-time totals, which is why they do not match the Overview's 7-, 30- or 90-day figures.

Each row ends with **Edit** (a pencil; the label reads "Edit (custom social preview)" and the icon carries a dot when the link has its own preview), **Clone** (a copy icon with a plus), **Over time** (a line chart: opens the link alone in an unsaved [report](/dashboard/reports/)), **Screens after open** (a numbered list), **Pause** or **Resume**, **Archive** or **Unarchive**, and **Delete** (a trash can). On the **Deleted** view the row offers **Restore** and, for owners, **Delete permanently** instead. See [Pausing, archiving and deleting](#pausing-archiving-and-deleting).

**Clone** asks for the copy's slug, suggesting `{slug}-copy`; left blank, it is generated. A slug cannot be changed later. It then makes the new link from that one and opens it in the link editor, where you can change the rest before sharing it. The copy keeps:
- the destination and app;
- the preview, routing and routing rules;
- the tracking values and UTMs;
- the switch **Pass the link's query parameters**.

It starts with no clicks, no external id, no expiry and is not paused. See [Clone](/api/links/#clone).

### Compare

A box at the start of each permanent link's row chooses it; the box in the header chooses every link shown. With one or more chosen, a bar reads `{n} links chosen` with **Compare** and **Clear**. **Compare** opens the chosen links, up to 100, in an unsaved [report](/dashboard/reports/) over the last 30 days, ready to filter and save.

### Screens after open

The numbered-list icon opens a side panel with the screens people reached in your app right after this link opened it, for the last 7, 30 or 90 days. An open is the first launch of an install credited to the link, or a later re-open through it; a screen counts once per open when it was viewed within 30 minutes, an app restart in those minutes included. A link tapped while the app was already running keeps that run's screens with the open that started it. **Reached** is how many opens got to the screen, with its share of the opens that reported any screen; **First screen** is how many started there, which shows whether the link's deep link landed people where you meant. At most 20 screens are listed. The screens come from the SDK's [`trackScreenView` or its navigator observer](/sdk/events/#screen-views); without them the panel stays empty. Screen views count in no event total on this page or any other.

### Temporary links

| Column | What it shows |
|---|---|
| **Link** | `/slug`, the copy icon, and the destination or `App fallback`. |
| **Expires** | A red **Expired** chip, or a green countdown such as `42m left`, `3h 5m left` or `2d 4h left`. |

Temporary links show no click, install or revenue numbers.

**Delete expired** appears on the Temporary tab of the Active view once at least one link has expired. It asks "Delete all expired temporary links? They leave this list. Their clicks, installs and revenue stay in your stats, and you can restore them from Deleted." and deletes every temporary link whose expiry has passed, as the trash icon does: they move to the **Deleted** view with their clicks and installs, and keep their slugs until you restore them or delete them permanently. The server's daily job does the same automatically 24 hours after a link expires, except for links with an expired URL, which keep sending taps there.

### Referral links

Your app makes one referral link per customer with [`createReferralLink`](/guides/referral-programs/); they are listed here rather than among the permanent links.

| Column | What it shows | Period |
|---|---|---|
| **Customer** | The customer the link belongs to, which opens their page. Viewers see `—`. | |
| **Link** | `/slug`, the copy icon, a chip for the campaign when it is not `referral`, and the **Paused**, **Expired** or **Archived** chips. | |
| **Clicks** | The click counter, with `+{n} 7d` underneath. | Lifetime |
| **Installs** | New installs credited to the link, with `+{n} reinstalls` underneath when a new tap on it won any. Click the number to list them. | Lifetime |
| **Referrals** | New customers who signed up after installing through the link: the referrals recorded for the customer. Underneath, `{n} flagged · {n} rejected` counts the referrals that tripped a [fraud rule](/start/fraud-rules/) and those a referral rule the app blocks rejected; a rejected referral is not in the number above. | Lifetime |
| **Created** | The creation date. | |

A referral link has no **Edit**: the server made it for one customer. Each row offers **Screens after open**, **Pause** or **Resume**, **Archive** or **Unarchive**, and **Delete**; pause or delete the link of a customer who abuses the program. A deleted referral link stays the customer's: `createReferralLink` answers `410 link_deleted` for them until you restore it.

Empty states: "No permanent links yet.", "No temporary links. Pick an expiry when creating a link to make one." and "No links match your search."

## Groups

**Groups** opens a panel listing your groups with how many links each holds (deleted links not counted). Type a name and press **Create** to add one; names are unique, up to 100 characters. **Rename** edits a name in place; **Delete** asks first, and the group's links stay, in any other groups they are in. A link joins groups from the create form or under **Name and groups** in the link editor. See [Link groups](/api/links/#link-groups).

## Importing links

**Import CSV** opens a panel with four column presets: **AdTo columns** (headers named like the API fields, such as `slug`, `target`, `ios_redirect_url`, `android_redirect_url`, `campaign`, `utm_source`, `external_id`; a `redirect_url` column from an older file fills both platforms' URLs where the row leaves them empty), **Firebase Dynamic Links export** (see [Importing an FDL export](/guides/migrate-from-firebase-dynamic-links/#importing-an-fdl-export)), **Branch link export** and **AppsFlyer OneLink export** (see [Importing your links from a CSV](/guides/migrate-from-branch-adjust-appsflyer/#importing-your-links-from-a-csv), which also says which links cannot move).

The panel chooses a preset from the headers alone. A file with an AdTo column such as `slug` or `target` stays on **AdTo columns**. The panel names any vendor columns it will ignore, and the AdTo columns that vendor's preset would ignore instead. To import them, choose that vendor's preset. The panel recognizes an export from a single vendor, including Branch's complete bulk file with its shared `campaign` column and a Firebase export with its `utm_*` columns. If no export matches or several do, the panel starts on **AdTo columns** and asks you to choose.

Check the first ten rows in the preview. If two headers map to the same name, the panel lists them and uses the first non-empty value in each row, from left to right. Your choice of preset stays in effect until you close the panel.

Press **Import {n} links** to create up to 100 links per request. {n} leaves out the rows with no matching fields, which are skipped and reported as failures. A row with matching fields but no slug gets a generated slug. The result shows "{n} created, {m} failed." and lists each failed row in line order, with its line number and error.

## Editing a link

**Edit** opens the link's own page, `/dashboard/links?edit=<slug>`, in place of the list. Its top bar reads **Links /** and the link's name (or its `/slug` when it has none), with the link's URL and a copy button under it, and holds **Close** (**Discard** once something changed) and **Save changes**. The **Links** link goes back to the list. The blocks are in tabs (`&section=` in the address): **General** (name and groups, the QR code, expiry), **Campaigns**, **Social preview** (the preview and routing), **Routing** (routing rules and the route check), **Tracking** and **Health**. Temporary links have no Campaigns or Tracking tab and no name, groups, QR code or routing rules. A tab whose fields changed carries an orange dot, and **Save changes** saves every tab at once.

**Link health**, on the **Health** tab, checks the saved link when the page opens: a score from 0 to 100, the checks that fail with a shortcut to settings when available, the passing ones folded away, and what a tap does with and without the app on an iPhone, an Android phone and a computer. A Play referrer warning can appear even at score 100. Correct a link or rule URL in the link editor. **Check again** reruns it after you save. See [Link health](/links/how-a-tap-is-routed/#link-health).

### Name and groups

Permanent links only, on the **General** tab. **Name** (up to 200 characters, only you see it) and **Groups**, the same checklist as the create form, where a new group can be created on the spot. Clearing the name and unticking every group both save. The top bar shows the name, with the slug under it, when the link has one.

### Campaigns

Permanent links only. The campaigns that came through this link in the last 30 days, with the taps and installs of each. One link can serve every campaign of an ad network, and this is where you see them apart. It shows up to 50 campaigns; **Open the full report** has the rest, and other periods. How AdTo reads the name is in [How AdTo reads a campaign](/dashboard/reports/#how-adto-reads-a-campaign).

### Tracking

Permanent links only. The label, campaign, adgroup and creative from the create form, and the link's **UTM source**, **UTM medium**, **UTM campaign**, **UTM term** and **UTM content** (added to its web destinations; see [Link-level UTM values](/links/url-parameters/#link-level-utm-values)), each up to 255 characters, then one checkbox, off by default: **Pass the link's query parameters to website destinations**, which copies a tap's own parameters (such as `?ref=anna`) onto those URLs, over their own values and the link's UTMs (see [Your own parameters](/links/url-parameters/#your-own-parameters)). A web URL on one of your [websites](/dashboard/settings/#websites) gets `adto_click` by itself ([the click id on your links](/sdk/web/#the-click-id-on-your-links)). **Save changes** at the foot of the editor saves them with the editor's other changes; an emptied field clears the stored value.

### Expiry

**Expires at** (permanent links; a date and time in your browser's time zone, empty for never) and **After expiry, send visitors to** (a URL; empty serves a "Link expired" page with status 410). A temporary link shows its fixed expiry instead of the date box. While the link is paused, a third box, **Why it is paused (only you see this)**, edits the pause note. **Save expiry** sends the block. An expired link records no clicks: taps go straight to the URL, or get the 410 page.

### Geo and language routing

Permanent links only (the block is titled **Routing rules**). **Add rule** adds a block with its name in the header (placeholder `Rule 1`; recorded on each click it routes), **Countries** (two-letter codes such as `DE, AT, CH`), **Languages** (such as `de`), **From** and **Until** (scheduled routing, in your browser's time zone), **Share of visitors (%)** (an A/B split, a whole number such as `50` or `50%`; empty for everyone), and the destinations it replaces for a matching tap: **Desktop destination**, **Fallback URL**, **iOS without the app**, **Android without the app**, **iOS deep link path** and **Android deep link path**. The two "without the app" fields are separate: a rule that sets only one leaves the other platform on the link's own choice (placeholder "The link's own when empty"). Empty fields keep the link's own. The first matching rule wins; **Move up** reorders and **Remove** deletes a rule. **Save rules** sends them all; the server's error, such as `routing_rules[0] needs a condition: countries, languages, percent, starts_at or ends_at`, shows next to the button. Taps that match no rule are routed as usual. See [How a tap is routed](/links/how-a-tap-is-routed/#geo-and-language-routing).

### Preview

One tab per platform: Facebook, X, LinkedIn, Pinterest, Slack, Discord, WhatsApp, iMessage and Telegram. The selected one's card is drawn as that platform draws it, in the reader's system font. It updates as you edit the fields below, before you save.

The card uses the tags the link's preview page would serve:
- **Title, description and image:** the link's own, or the app preview's. A missing title shows as "Open in the app".
- **X's card type:** a large card when there is an image.
- **Pinterest's article type:** when both a title and a description are written.
- **Site name:** the app's name, which Telegram, Slack and Discord show.

The note under it reads "Drawn from the fields below as you edit. After you save, "Check the preview on each platform" fetches the link as each crawler does." That check (below) is the one that sees a blocked image or a host that refuses a crawler.

Under the card, **Which social preview should this link use?** offers:

- **App preview** (marked **Default**), followed by the title of the app preview it would use. Choosing it clears the link's own preview on save, so the link falls back to the app's social preview and then to a generic "Open in the app" card.
- **Custom preview**, which reveals three fields.

| Field | What to enter | Rules |
|---|---|---|
| **Image URL** | An image address (placeholder `https://…/preview.jpg`). Hint: "JPG or PNG. Recommended size 1200 × 630 px (shown as a large card)." | http(s), or the server replies `og_image_url must be a valid http(s) URL`. |
| **Title** | Placeholder `My App`. Hint: "Recommended 30 to 60 characters. Maximum 150 characters." | The box stops at 150 characters; the server rejects longer values with `og_title must be at most 150 characters`. |
| **Description** (optional) | Hint: "Maximum 150 characters." | Same limit: `og_description must be at most 150 characters`. |

The card and the **App preview** line are built from the app currently selected in the **New link** form's App dropdown, or from your oldest app when nothing is selected there. The preview people actually see when they share the link is resolved by the server from the link, then the link's app, then a generic card; see [Social previews and QR](/links/social-previews-and-qr/).

On the **Social preview** tab, **Check the preview on each platform** asks for the link as the crawlers of Facebook, X, LinkedIn, Pinterest, Slack, Discord, WhatsApp, iMessage and Telegram do. Each platform is a tab with a dot (green, amber for issues, red for no preview); the selected one shows its card drawn the way that platform shows it, with **Looks right**, **{n} issues** or **No preview**, and each issue in a sentence: no image, an image host that refuses that crawler, an image too large for the platform, an image address that is a page, a link Pinterest would save as a plain Pin rather than a Rich Pin. It checks the saved link, so save first. See [Check the preview on each platform](/links/social-previews-and-qr/#check-the-preview-on-each-platform).

### Routing

Permanent links only.

| Field | Options |
|---|---|
| **iOS deep link path**, **Android deep link path** | Free text, placeholder `products/42?color=black`, with the same server rules as the create form. Each box is disabled, with the placeholder `no scheme set`, while the link's own app has no scheme for that platform, because a path is only used in a scheme URL. The editor's app preview and fallback default also come from the link's own app. |
| **If the app isn't installed (iOS)**, **If the app isn't installed (Android)** | The same two sections as the create form, with the store choice marked **Default**; they set `ios_redirect_url` and `android_redirect_url`. They fill each other and warn about the other platform's store the same way, with one difference: on a link that already has a saved custom URL on either side, one side never changes the other. |
| **Mobile landing pages** | **iOS tap-to-store page** and **Interstitial page**, each **App setting (on)** or **App setting (off)** (the default, following the link's app), **On for this link** or **Off for this link**. See [How a tap is routed](/links/how-a-tap-is-routed/#mobile-delivering-it). |
| **If the app can't open the link (desktop)** | **Desktop visitors see**: **App setting (Fallback URL)** or **App setting (QR page)** (the default, following the link's app), **QR page for this link** or **Fallback URL for this link**; sets `desktop_qr`. Below it, **Fallback URL**: **None (QR page only)**, or **App fallback URL** when the link's app has one (marked **Default**), or **Custom URL** (placeholder `https://web.example.com/page`); sets `fallback_url`. A line under it says where a desktop click goes, for example "No fallback URL is set, so desktop clicks get the QR page, with a link on to shop.example." |

**See where this link goes**, on the **Routing** tab, routes one tap from an iPhone, an Android phone and a computer through the saved link and lists where each one ends up, without counting any of them. See [Check where a link goes](/links/how-a-tap-is-routed/#check-where-a-link-goes).

The last row sets the same `fallback_url` field, with the same labels, as the create form. The field is the desktop and no-destination tail: with no custom URL, a desktop visitor gets the app's Fallback URL if there is one, otherwise the branded QR page.

**Save** sends the preview choice and, for permanent links, every routing field at once; an emptied field clears the stored value. Before sending, the editor checks "Enter the custom URL for iOS without the app", "Enter the custom URL for Android without the app" and "Enter the custom fallback URL" when a Custom URL option is selected with an empty box. Success shows "Saved ✓"; failures show the server's message.

## Pausing, archiving and deleting

| Action | What happens |
|---|---|
| **Pause** | Asks "Pause "{slug}"? Taps get a "link paused" page and nothing is recorded." with an optional reason that only you see. Every tap then gets a "Link paused" page with status 410, bots included, and nothing is counted: no click, no install credit, no app open. **Resume** turns it back on and clears the reason. |
| **Archive** | Moves the link to the **Archived** view. It keeps working and counting; archiving only tidies the list. **Unarchive** moves it back. |
| **Delete** | Asks "Delete link "{slug}"? It stops working and leaves this list. Its clicks, installs and revenue stay in your stats, and you can restore it from Deleted." The link answers 404, moves to the **Deleted** view, and keeps its slug: creating a link with that slug fails until you restore it or delete it permanently. Thirty days after the delete, its clicks and app opens lose their device data (IP hash, device id, user agent), the same anonymisation retention applies after `RETENTION_DAYS`; the counts stay. |
| **Restore** | On the **Deleted** view: the link works again, with its history. |
| **Delete permanently** | On the **Deleted** view, for owners only: it takes the link's history. See below. |

A link that your ads use at a network says so before you pause, archive or delete it, or let it expire: "Your Meta ads use this link." The API does not ask.

### Delete permanently

A link your ads use can't be deleted permanently. Choose another link, or none, for that network in [Integrations](/dashboard/integrations/#ad-link) first. The API answers `409 ad_link_in_use`.

The trash icon on the **Deleted** view asks:

> Delete "{slug}" permanently?
>
> This also deletes its {n} clicks, the installs, events and app opens attributed to it, and removes them from the Overview. This cannot be undone.

For temporary links the first line reads "its clicks" without a count.

Deleting permanently is a single atomic batch that removes, in this order:

1. the events attributed to the link, by slug or through one of its installs;
2. the app opens through the link, and the referrals it converted;
3. the `first_install_id` of customers whose first install came through the link (the customer record itself stays);
4. the installs matched to one of the link's clicks;
5. the link's clicks;
6. the link itself.

The Overview, the Customers screen and the per-link totals drop those rows immediately. The request succeeds even for a slug that no longer exists. If the request fails, the list reloads and shows "Could not delete "{slug}": …".

The slug is free again as soon as the link is gone, for permanent and temporary links alike.

