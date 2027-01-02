---
title: Settings
description: Your account details, your link address and how an owner changes it, your hosted plan, the account key for servers and the SDK keys for apps, how to view, copy, create, revoke and regenerate them, the link configuration of the deployment, and the audit log of every change.
sidebar:
  order: 6
---

The Settings screen, at https://dashboard.adto.app/dashboard/settings, groups its cards under tabs in the top bar. The open tab is part of the address (`?tab=developers`); **General** is the default.

| Tab | Cards |
|---|---|
| **General** | [Account](#account), Quiet-source emails, [Revenue currency](#revenue-currency) |
| **Team** | [Team](#team) |
| **Billing** | [Plan](#plan) |
| **Links & domains** | [Link address](#link-address), [Link configuration](#link-configuration), [Custom domain](#custom-domain), [QR code style](#qr-code-style) |
| **Website** | [Websites](#websites), [Web sign-ups](#web-sign-ups) |
| **Testing** | [Test environment](#test-environment), [Test devices](#test-devices) |
| **Developers** | [Account key](#account-key), [SDK keys](#sdk-keys), [Flutter SDK quickstart](#flutter-sdk-quickstart), [Connected apps](#connected-apps) |
| **Audit log** | [Audit log](#audit-log) |

Which you see depends on your [role](/dashboard/account-and-sign-in/#teams) in the account: **Account key** is for owners; **SDK keys**, **Test devices** and the **Team** and **Audit log** tabs are hidden from viewers; only owners can change the link address, the revenue currency and the retention window. **Billing** shows only where the deployment bills, as the hosted service does. A tab you cannot see opens **General** instead.

A link to a card opens its tab: `#billing`, a plan picked on the pricing page (`?plan=`) and the return from checkout (`?billing=done`) open **Billing**; `#link-address` and `#custom-domain` open **Links & domains**; `#websites` and `#web-signups` open **Website**; `#test-environment` and `#test-devices` open **Testing**; `#source-alerts` and `#revenue-currency` open **General**; `#team` opens **Team**; `#audit-log` opens **Audit log**. Older links that name the tab a card was on before (`?tab=general` or `?tab=developers`) follow the card.

If you signed up with a password, [confirm your email](/dashboard/account-and-sign-in/#confirm-your-email) to get the account key, invite people, add webhooks or connect assistants, stores and ad accounts. Where a setting needs confirmation, you can send the email again from that card.

Messages appear in a banner above the cards of every tab: green for a copied or regenerated key, red for an error.

Changing the account or environment in one tab does not retarget edits from another tab. If a page reports that the account changed, reload it before editing. Dashboard clients send the account id returned by `/api/admin/me` as `X-Adto-Account`; mismatched mutations return `409 account_changed`.

## Account

| Field | Value |
|---|---|
| **Email** | The email you sign in with. |
| **Sign in with Google** | Shown when the deployment has Google sign-in configured: **Connect Google** links a Google account to your sign-in (yours, in every account you work in), and the row then reads **Connected**. Connecting signs out your other sessions. See [Connect Google](/dashboard/account-and-sign-in/#connect-google). |
| **Data retention** | How many days the account keeps raw taps, installs, events and active days, 1 to the deployment's maximum (400 on the hosted service). Empty keeps the maximum. **Save** applies it from the next daily run (03:17 UTC): older rows lose their personal columns, or go once the daily totals hold their day; totals stay. See [Scheduled jobs and retention](/guides/scheduled-jobs-and-retention/#anonymization-sweep-daily). |

Apart from the retention window and connecting Google nothing on this card is editable. The link address is a card of its own, under **Links & domains**. There is no way to change the account's email or delete it; see [Account and sign-in](/dashboard/account-and-sign-in/).

## Link address

The first card under **Links & domains**, at `https://dashboard.adto.app/dashboard/settings/#link-address`. It lists the addresses that work, the current one first, `acme.adto.app` on the hosted service, and says "The start of every link you share. The first part is `username` in the SDK." With a [custom domain](#custom-domain) it says "Your links use your own domain, `go.yourbrand.com`, and stay on it. This is the address under it."

Only an owner can change the address. Members and viewers see it and read "Only the account’s owners can change it." The [test environment](#test-environment)'s address follows the live one, so there an owner reads "Your test links are on `t-acme.adto.app`, which follows this address. Switch to live to change it."

### Change the address

Select **Change** next to the current address and type a new one under **New link address**. As you type, the form tells you whether the name is available, taken, reserved or already yours. Checking a name doesn't reserve it. If the check fails you can still submit the change. AdTo checks again when you save.

The hint reads "Use your app or company name. You can choose 5 more new addresses.", counting down to "You have used all your new addresses. You can still go back to one you had." Addresses the account gave up are buttons under "You had these before:", and taking one back is free. What else the form says depends on the account's links:

| The account's links | The form says | After the change |
|---|---|---|
| None | "You have no links yet, so nothing breaks." | Both addresses work. Change again before the first link and the new choice takes the older one's place: that one stops working and stays the account's. |
| Some, none tapped | "New links use the new address. The links you have keep working on `acme.adto.app` too." | Both addresses work. |
| Some, tapped | "People already use your links. Without the old address, every link on `acme.adto.app` stops working." with **Keep my old address working too**, ticked. | Ticked, both addresses work. Unticked, the form turns red: "Links on `acme.adto.app` will stop working, including the ones people already shared, posted or printed. Nobody else can get this address, and you can take it back later." The old address must be typed again, the button reads **Change and stop old links**, and only the new one works. |

Then the card says "Your link address is now `new.adto.app`. `acme.adto.app` still works." (or "`acme.adto.app` no longer works.").

### Two addresses

At most two addresses work at once: the current one, marked **New links**, and one older one, marked **Still works**. With two, the card says "Two addresses can work at once. To choose a new one, remove the older one first." The older one has two buttons:

- **Use this one again** asks "Use `acme.adto.app` for new links again? `new.adto.app` keeps working too." and makes it the current one. Both keep working. With webhooks the question ends with: Your webhooks will send "acme" as username.
- **Remove** shows "Links on `acme.adto.app` will stop working, including the ones people already shared, posted or printed. Nobody else can get this address, and you can take it back later.", asks for the address to be typed again, and **Remove this address** ends with "`acme.adto.app` no longer works. It stays yours, and you can take it back."

The rules:

- Five new addresses per account over its life; the one it signed up with is not one of them. Going back to one the account had is free.
- An address an account has used never goes to another account, even after it stops working or the account is gone.
- A new one follows the rules of sign-up: 3 to 32 lowercase letters, digits or hyphens, starting and ending with a letter or digit, and no reserved name. One that another account has answers "That link address is taken".
- Ten changes a minute at most.
- The account's email gets a message about each change, "Your AdTo link address was changed", saying who made it; each change is in the [audit log](#audit-log).

### What else a change touches

- **Your app.** The address is written inside the app. The card lists what to add, "iPhone: add to Associated Domains" `applinks:new.adto.app` and "Android: add to the app link’s intent filter" `android:host="new.adto.app"`, under "Your app needs an update. Your link address is written inside your iPhone and Android app. Links on the new address open in the browser until you add it to the app and release an update." Leave the old entry in the app while the old address works: "Links on `acme.adto.app` keep opening the app, so leave that address in the app too." See [Platform setup](/sdk/platform-setup/).
- **The test environment.** The same note lists its entries "in the debug build": `applinks:t-new.adto.app` and `android:host="t-new.adto.app"`, next to `t-acme.adto.app`.
- **A custom domain.** Live links stay on the domain, new ones too; only the address under it changes. With a test environment the note is then about the debug build alone: "Your debug build needs an update. Your live links stay on your own domain, but the links of your test environment use the new address. They open in the browser until you add it to the debug build."
- **Webhooks.** "Your webhooks will send the new name as username, also for older links and installs." That takes about a minute after the change. See [Webhooks](/api/webhooks/).
- **Your website.** `data-account` and the signatures of `adto.identify` keep working with a name from before the change. See [`adto.js`](/sdk/web/).

If the address was changed in another tab in the meantime, nothing changes and the card says "Your link address was changed in the meantime. This is how it is now."

## Revenue currency

The currency every revenue total in the dashboard is in, on a card of its own under **General**. It is one of the 154 currencies with a daily exchange rate: the 30 the European Central Bank publishes and the other current ISO 4217 currencies but SYP. Each purchase is converted with the exchange rate of its day, and keeps the amount and currency your app sent. See [Revenue](/sdk/revenue/).

- **Where it starts:** a new account starts in the currency of the country it was opened from (the sign-up's, Google sign-up's or, for someone who joined from an invite, the one where they opened their own account): EGP from Egypt, SAR from Saudi Arabia. Without a known country, or from Syria, whose currency has no rate, it starts in EUR.
- **Changing it:** the button shows the current currency; an owner opens it and searches by code (`egp`), by a word of the name (`egyptian`, `riyal`, `dinar`) or by `UAE`, `KSA`, `UK` or `USA`, then picks one with a click or the arrow keys and Enter. Escape closes the list without a change. Every stored amount is converted again, after fetching the day's rates when the server has none for the new currency yet.
- Members and viewers see the currency but cannot change it.

## Plan

Your account's plan on hosted AdTo: its name, price (per month, or per year on yearly billing) and the monthly active users it covers (see [Pricing](https://adto.app/pricing)), and a line on where the subscription stands: when it renews, that a failed payment is being retried, or when a cancelled plan ends. Payments, invoices and tax are handled by [Creem](https://www.creem.io), AdTo's merchant of record. The plan is the live account's: the test environment shows the same one. Every role sees the card; only owners act on it, and others read "An owner of this account chooses and manages the plan."

A bar shows **monthly active users** against your plan's limit. Each device ID counts once in the 30 UTC days through yesterday, however often it's active. Test environments don't count.

A device is [active](/api/events-and-attribution/#post-apiv1device-ping) on the day AdTo receives its daily ping, or an install registration or batch of events with the SDK key. Installs and events sent by your server with the account key don't count.

The count updates once a day, so today's devices appear tomorrow. An account that [keeps](#account) fewer than 30 days of data is counted over the days it keeps, and the card says so. At or over the limit the bar turns amber and the card highlights the plan that fits.

From 80% of the limit until the limit is reached, and while no over-limit warning stands, the card adds a notice, for example "You've used 82% of your plan's monthly active users.", names the next plan up and highlights it. An owner whose paid plan cannot be switched now is told what to do first. On the largest plan, or with a custom limit, it says to email support@adto.app. The notice is only in this card.

**What AdTo did in the last 30 days** shows link clicks, new installs, attributed installs and referrals of the live account, for the same days as the monthly active users (fewer when the account keeps fewer, and the title says so). They are counted as on the [Overview](/dashboard/overview/#kpi-tiles), whose last 30 days include today, so the two can differ. Only monthly active users count towards the limit.

When the daily count finds the account at or over its limit, AdTo emails its owner that day, again 7 days later, and after 14 days pauses the SDK traffic of its apps: installs, in-app clicks, events and opens are refused with `402 plan_limit` until a plan that fits is chosen, which resumes them within a minute. Links, the daily ping that counts users, the SDK configuration and the dashboard keep working, as the [Terms](https://adto.app/terms) say. The card says where the warning stands ("Over the limit since October 20. If the account is still over on November 3, the SDK traffic of your apps pauses"), and while paused, since when; the bar turns red. The same standing is a banner at the top of every dashboard page, amber while the warning runs and red once traffic is paused, with the plan that fits as a button ("Choose Starter · $19/month", or "Resume with Starter" while paused) that opens this card with that plan picked; members and viewers see who can act instead. A custom plan is the account's own limit, set by AdTo, which the card shows in place of the plan's: "Free, with a custom limit of 1,000,000 monthly active users".

| Action | What happens |
|---|---|
| **Monthly** / **Yearly** | Shown to owners on the Free plan: how the plan you choose next is billed. Yearly costs ten months' price, two months free, and each plan shows its yearly price with what that comes to a month. The pricing page has the same switch, and a plan picked there yearly opens this card on Yearly. |
| **Choose Starter**, **Choose Growth**, **Choose Scale** | Shown to owners on the Free plan. Opens Creem's checkout for that plan, billed monthly or yearly as the switch above says, with your email filled in. After paying you come back to Settings, which says "Payment received" until Creem confirms it, usually within a minute; the card then shows the plan. The **Choose** buttons on the [pricing page](https://adto.app/pricing) open this card with that plan picked, through sign-in if you are signed out. |
| **Switch to Starter**, **Switch to Growth**, **Switch to Scale** | Shown to owners on a paid plan that is running, for the other two plans. Asks for confirmation, then switches at once, billed the same way as now (monthly stays monthly, yearly stays yearly): moving up charges the difference for the rest of the month or year to your card now, moving down refunds the unused part of it. To move between monthly and yearly billing, cancel and choose a plan again once the period you paid for ends. The card says "Switching to …" until Creem confirms, usually within seconds. Not offered while a payment is failing or after you cancel. |
| **Manage billing** | Shown to owners once the account has had a subscription. Opens Creem's customer portal, where you update your card, download invoices or cancel. Creem reports each change back within moments, and the card shows it the next time Settings loads. |

When you cancel in the portal, Creem ends the subscription at once and charges nothing more, but the plan stays until the end of the month or year you paid for; the card says "Cancelled: the Starter plan ends on …, then the account is on Free." You can choose a plan again once it has ended. A payment that fails keeps the plan while Creem retries it; update your card in **Manage billing**. Refunds within 14 days of your first payment are by email to support@adto.app; see the [Terms](https://adto.app/terms).

Plan changes are recorded in the [audit log](#audit-log), by **AdTo**.


## Account key

The key your servers and scripts authenticate with. It has every scope, including creating, changing and deleting links, so it never goes into an app: apps get an [SDK key](#sdk-keys). It is `adto_` followed by 32 lowercase hex characters, 36 characters in total. Only owners see this card.

Copy the key when you [confirm your email](/dashboard/account-and-sign-in/#confirm-your-email) or sign up with Google. You see it just once. If the card says **No account key yet**, confirm your email or, if it's already confirmed, select **Create key**. AdTo keeps only its SHA-256 and its first 9 characters, so the card shows those characters followed by dots, for example `adto_3f9a••••••••••••••••••••••••••••`, and nobody, AdTo included, can show the key again.

| Action | What happens |
|---|---|
| **Create key** | Makes an account key and shows it once. Copy it before you leave the page. |
| **Regenerate** (red) | Asks "Regenerate the account key? Servers and scripts that use it must be updated; SDK keys are not affected." and then replaces the key in one step. The new key is shown in full with **Copy**, and "New account key generated. Copy it now: it is not shown again. The old key no longer works." Requests that use the old key fail with `401` (`invalid_api_key`) from that moment on. There is no grace period and no password prompt. |
| **Copy** | Shown only with a key just generated: copies it and shows "Account key copied to clipboard." |

Hint under the key: "Full access, including creating and deleting links: use it on your servers and in scripts, never in an app. It is shown once, when created; if it is lost, Regenerate replaces it at once."

## SDK keys

The keys your apps ship with, `adto_pub_` followed by 32 hex characters. Anyone can extract a key from an app build, so an SDK key can only register installs, report clicks, events and opens, pull the attribution verdict, read links and create temporary links. Creating, changing or deleting links needs a key created with **Allow creating and changing links (links:write)**. See [Authentication](/api/overview/#authentication) for the scopes route by route.

A new account starts with one SDK key, "App key". The card lists every key with its name, the full key, its scope chips, when it was created and last used (stamped at most once an hour), and **Copy** and **Revoke** buttons. Revoked keys stay listed, greyed out, with the date. Until you confirm your email you can use the public app key, but you cannot create or copy a key with `links:write`.

| Action | What happens |
|---|---|
| **Create SDK key** | Creates a key with the name in the box (default "App key") and, when ticked, the links:write scope. An account can hold 20 active SDK keys. |
| **Copy** | Copies the full key. |
| **Revoke** | Asks for confirmation, then refuses the key: calls answer `401` with code `revoked_api_key`, at once on the edge location that handled the revoke and within a minute on the others. Release a build with a new key before you revoke the old one. |

### How the keys are stored

Requests are authenticated with a SHA-256 hash of the key; the first characters are kept for display. The account key is stored that way only. SDK keys also keep an AES-256-GCM encrypted copy, under a key derived from the deployment's `JWT_SECRET`, so this page can show them again: an SDK key ships inside your app, so a copy gives nothing away that a build does not. On a deployment whose `JWT_SECRET` changed since a key was created, that key shows masked; revoke it and create another. How requests are authenticated and signed is in [API overview](/api/overview/).

## Link configuration

Read-only facts about the deployment that serves your links.

| Field | Value |
|---|---|
| **URL mode** | **Wildcard subdomain**: links are `https://{username}.adto.app/{slug}`. |
| **Root domain** | The domain under which link hosts live: `adto.app` on the hosted service. |
| **Example link** | Your link URL for the slug `welcome`, in the mode above, or on your custom domain once it is active. |

Both forms are explained in [Concepts](/start/concepts/).

## Websites

The websites [`adto.js`](/sdk/web/) reports from, at most 20. A link that sends a visitor to one of them adds [the click id](/sdk/web/#the-click-id-on-your-links) to the address. Enter an address (`shop.example.com`, or `localhost:3000` while you develop; only the host and port are kept), each subdomain on its own, and select **Add website**. Each row shows the address, when it was last used, the app it belongs to (a menu when the account has more than one) and **Delete**. Below the list is the snippet for those pages, with your account's username in `data-account`, and **Copy snippet**. When two or more of the addresses share a domain, a checkbox adds [`data-cookie-domain`](/sdk/web/#across-subdomains) to the snippet. Owners add, change and delete websites; everyone else reads the list. With a [custom link domain](#custom-domain), the card suggests that domain's own site (`example.com` and `www.example.com` for `go.example.com`) until the list holds an address of it. A line under the snippet links to [rejected requests](/dashboard/overview/#rejected-requests), where refused calls are listed.

## Web sign-ups

For [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins): the secrets your server signs its users with, and the code to copy. The card's text reads "Call `adto.identify()` when someone signs up on your website, and AdTo sends `customer.identified` to your webhooks. Your server signs each user with a secret, so nobody else can make users up."

**Signing secret.** **Create signing secret** makes one, `idsec_` and 64 hex characters, and shows it once under "Copy your new secret now. You won't see it again.", with **Copy secret** and **Done**. After that the list shows each secret by its last four characters (`idsec_…cdef`), when it was created and when it was last used (to the hour), with **Delete**. An account holds at most two, any of which may sign: to change a secret, select **Create a second secret**, move your server to it, then delete the first. **Delete** asks first: signatures made with that secret stop working at once, and with the last one gone, website sign-ups are refused until your server uses a new one. The server keeps the secrets encrypted and never returns one again. Owners and members create and delete secrets; viewers read the list.

**Set it up** gives the three steps with code filled in for your account: the signature on your server (**Node** and **Python** tabs), the page's call to `adto.identify()` after the snippet from Websites, and the **Web sign-ups and referrals** switch on your app's [webhook](/dashboard/apps/#webhooks). The same steps, with what each one does, are in [Website sign-ups and referrals](/guides/website-sign-ups-and-referrals/). The card ends with a link to [rejected requests](/dashboard/overview/#rejected-requests), for a sign-up that does not arrive.

## Connected apps

AI assistants signed in to AdTo through [MCP](/guides/automation-and-agents/#mcp-server) from the browser: Claude, Codex, Cursor or any other MCP client. Once you confirm your email, the card shows a prompt to paste into any agent, with **Copy**, and the Claude Code command (`claude mcp add --transport http adto https://api.adto.app/mcp`). Each app in the list shows its name, who connected it (**You** for your own), when it was connected and last used, and **Disconnect**, which ends its access at once. Apps connected to the [test environment](#test-environment) are listed too, marked **Test**; the others work in the live account. When the account has a test environment, the Allow page offers both when you approve an assistant in the browser; see [Live or test environment](/guides/automation-and-agents/#live-or-test-environment). The owner sees and disconnects every app on the account; everyone else sees only their own. An app works with its person's role in the live account, so it also stops when they leave the account or sign out everywhere. The card is hidden in support sessions.

## Custom domain

On Growth, Scale and custom plans, it puts your links on a subdomain of your own, like `go.yourbrand.com`. On Free and Starter, the card says it comes with Growth and Scale, and **See plans** leads to the Plan card. Enter the subdomain and select **Add**; the card then shows the DNS records to add (the TXT records, then the CNAME), each marked **✓ Found** or **Not found yet** (for the CNAME, also **Points to** another host, or **Hidden by Cloudflare: make it DNS only** when your Cloudflare proxies or flattens it), a status chip (**Waiting for DNS**, **Issuing certificate**, **Ready: point the CNAME**, **Active**, **No longer points here**, **Failed**, or **Removed**), Cloudflare's own message while it waits, **Check now** and **Remove**. Once the domain is active, the card lists what your apps need and **Copy steps for your AI assistant** copies those steps with your apps' IDs. While the domain is pending, the card checks again every minute on its own. Select a record's name or value to copy it. A removed domain shows when it will be deleted, and **Restore**, or, on a plan without a domain, the plans to move to. The whole flow is in [Custom domains](/links/custom-domains/).

## Team

The card lists the people who work in the account and their roles. Open **Compare roles** for the [full table](/dashboard/account-and-sign-in/#teams). Owners can change a role or **Remove** someone. To change a role, copy an invite link or invite someone, an owner must [confirm their email](/dashboard/account-and-sign-in/#confirm-your-email). Choosing **Owner** asks for confirmation because owners can delete data, change keys and manage the team and billing.

To invite someone, enter their email and choose **Member**, **Viewer** or **Owner**. Read the description below the menu, then select **Invite**.

A new invite replaces the earlier invite for that address. Removing someone, or their leaving, revokes their open invite. If an owner leaves, is removed or changes to member or viewer, their pending invites for this account end too. The invite email's link works 7 days, once, for that address only; someone new joins from it with a password or Google and no link address needed (see [Joining by invite](/dashboard/account-and-sign-in/#joining-by-invite)). Pending invites are listed with **Copy link** and **Revoke** (at most 20 at a time). **Copy link** copies the link the email carries, for you to send another way when the email does not arrive (it may land in junk mail); it works the same, 7 days, for that address only. If **Copy link** is missing after you confirm, revoke the invite and invite again. Someone who belongs to the account but does not own it sees **Leave {account}** at the bottom. What each role can do is in [Teams](/dashboard/account-and-sign-in/#teams).

## Test environment

A second account, `t-<username>`, for debug builds. **Create test environment** makes it with copies of your apps and shows its first SDK key; the key is also listed under **SDK keys** in the test environment. Put that key in debug builds: their installs, events, customers and links stay out of your live numbers, and test links carry `t-<username>` where yours carry your username (`https://t-acme.adto.app/<slug>` on the hosted service), so add that host to the debug build's associated domains. Its link address follows the live account's: change yours under [Link address](#link-address) and the test environment's changes with it, older address included.

Once it exists, a **Live** / **Test** switch sits at the top of the sidebar. In the test environment every page shows the test account, an amber banner says so, and **Back to live** returns. Keys you create there are test keys; the custom domain stays with the live account. Changes made there are recorded in the test environment's own audit log, under your email, except team changes: the team is the live account's, so an invite or a role change made while in Test is in the live account's log. The test environment is never signed in to on its own: it has no password. Assistants can [connect to it over MCP](/guides/automation-and-agents/#live-or-test-environment) too: pick the test environment on the Allow page, or send its account key from a server.

## Test devices

The phones and emulators your team tests the app on. No [fraud rule](/start/fraud-rules/#test-devices) runs on their installs, late claims or referrals, so a test is never flagged or blocked. Each row shows the device's name (or **Unnamed device**), its device ID and when it was added. On **Live**, only owners can add or remove devices. Members can see the list and erase a listed phone from its install. On **Test**, members can also change the list and erase any device or customer.

To add a device, enter its **Device ID** and an optional **Name**. Choose **Remove** to take it off the list. The quickest way to add your own phone is **Mark as a test device** in one of its installs on the [Installs](/dashboard/installs/#the-install-detail) page, where its device ID is. A device counts from its next install on. The live account and its test environment each keep their own list, at most 100 devices.

## Audit log

Every change to the account, newest first, 25 at a time (**Show older** loads more):

- links, temporary links, apps, webhooks, SDK keys, websites, signing secrets, the account key, the custom domain, the revenue currency and the link address, whether changed in the dashboard or through the API (for temporary links, see the exceptions below);
- a plan checkout or plan switch started, and every change to the subscription that follows (bought, plan changed, payment failing, cancelled, ended);
- the warning for being over the plan's limit, its reminder, the pause and the resumption of SDK traffic, and a custom limit set by AdTo;
- sign-ins, wrong passwords, sign-outs, confirmation emails sent again, email confirmations and password resets;
- every CSV export.

Each entry has its number, when it happened, what happened and to what (the link, app, key or webhook), who did it, and the fields that changed, before and after. Who is the email of the person signed in, the account key (by its prefix), an SDK key (by name and prefix), **AdTo** for changes AdTo made itself, or **Someone not signed in** for a wrong password or a reset request. AdTo's own changes are a webhook turned off after 20 failed deliveries, a custom domain's status moving (for example to **Active**), a custom domain removed when the plan no longer includes one, a removed domain deleted at the end of its grace, and the subscription changes Creem reports.

What is never recorded:

- **Secrets.** A key, a webhook secret, a password or a token never enters the log. A field whose name or value looks like one shows as `[redacted]`. A webhook URL is kept as its origin only (`https://hooks.slack.com`), because the path of a Slack-style URL is a credential.
- **IP addresses.** The log keeps the same salted hash as clicks.

What is not recorded: what apps and websites report (installs, clicks, events, opens, pings), the referral links apps make, a temporary link created through the API or MCP (with any key or sign-in), a temporary link changed, deleted or restored with an SDK key, store notifications, and the card's own once-a-minute domain check. A change that fails, and deleting something that is not there, write nothing. A wrong password is recorded only when the email belongs to an account, in that account's log.

Entries are numbered 1, 2, 3… and are never changed or removed. **Check for gaps** confirms the numbering has no hole ("Complete: 42 entries, numbered 1 to 42 with none missing") or lists the missing numbers. The numbering shows a deleted entry. It cannot show an entry rewritten by someone with direct access to the database: the log is a plain append-only table, not a hash chain. The log is kept as long as the account. The same entries come from [`GET /api/admin/audit`](/api/admin-api/#audit-log).

## Flutter SDK quickstart

A code block you can paste into your app:

```dart
await adto.initialize(AdtoConfig(
  apiKey: 'adto_pub_…',
));
```

The snippet uses your first active SDK key, never the account key. Without an SDK key it says "create an SDK key above". The SDKs default to AdTo's hosts, so the snippet names `baseUrl` and `linkRootDomain` only when this server's differ. See [Initialize and handle links](/sdk/initialize-and-handle-links/).



## QR code style

Owners can customize the account's link QR previews and downloads:

- **Shape style:** square, rounded or dots for the QR pattern.
- **Border style:** square, rounded or extra rounded for the three outer corner frames.
- **Center style:** square, rounded or extra rounded for the inner corner squares.
- **Color** and **Background color:** use a dark pattern on a light background. Low-contrast combinations are rejected.
- **Logo (PNG or JPG):** upload a file up to 2 MB. AdTo resizes it to fit the center without stretching. **Remove logo** clears it.

The live preview uses a sample link. Choose **Save QR style** to apply the design to
new previews, SVG/PNG downloads and the code on the desktop QR page across the account. **Reset to default** prepares
black on white, square shapes and no logo; save to apply the reset. Members and
viewers can view the style, but only owners can change it.

PNG downloads remain 1024 × 1024 pixels. SVG downloads embed the logo, so you do
not need to send a separate image file. The SVG pattern scales; an uploaded logo
remains a raster image. Logos are normalized to PNG at up to 256 × 256 pixels.
Styled codes use high error correction and retain a four-module quiet zone. Scan
the downloaded code before printing, especially with a logo.

Saving a style does not change the appearance of previously downloaded or printed
codes, their destination, or the QR shown on the desktop fallback page.
