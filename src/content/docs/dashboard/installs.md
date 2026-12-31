---
title: Installs
description: The Installs screen lists every install with the reason it was credited, filters and a search, and a Watch mode that shows taps and installs as they arrive while you test on a phone.
sidebar:
  order: 3
---

The Installs screen, at https://dashboard.adto.app/dashboard/installs, lists every install the SDK recorded, newest first, with how it was matched. Its intro reads "Installs and why each was credited." An app update that no link or ad network has shows `app update` instead of `organic`. **Watch** sits in the top bar, and **Search**, **Kind**, **Platform**, **Verdict** and **Fraud** in a filter bar above the list. The Overview's [Recent installs](/dashboard/overview/#recent-installs) card links here with **All installs**, and the installs sheet on the [Links](/dashboard/links/) screen with **Open in Installs**, which opens the screen searched for that link.

## The list

Each row shows when the app was installed, the verdict (`referrer`, `clipboard` or `fingerprint` with the confidence, `organic`, `credit withheld` when a fraud rule the app blocks withheld it, or the ad network that has the install, **Apple Ads** or **Meta** with the app the ad ran in (**Meta · Instagram**, **Meta · Facebook**), with its campaign when you hover it), the link it was credited to (or, for a withheld one, the link that was tapped), the OS with its version and the device model, the app version, and chips for a reinstall, an app update, a removed app and each fraud flag, labelled by rule (for example **Emulator** for a simulator build). A flag chip is amber when the rule only flags and red when a blocked rule acted on it; hovering it explains the rule. See [Fraud rules](/start/fraud-rules/). 25 rows load at a time; **Load more** adds the next 25. An install an ad network has reads the network's name, as in the [install detail](#the-install-detail); next to `credit withheld` when a blocked rule took a link's credit.

**reinstall** means one of two things: the app reported that it was installed on this device before, or the server already has an install with the same device id in this account. On an iPhone the SDK knows from a first-install date it keeps in the Keychain, which survives deleting the app; Android cannot tell on the phone, so there only the server's check applies. A reinstall is credited like any install and counted under the Overview's Reinstalls and each link's `+{n} reinstalls`, not under Installs.

**counted as new**, a green chip beside **reinstall**, marks a reinstall that came after a long absence: by default at least 90 days since the device's last counted install and 14 days without opening the app. It counts under Installs, not Reinstalls. See [a reinstall after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install).

**uninstalled**, a gray chip, marks an install whose app was removed from the device; hovering it shows when. AdTo learns of a removal only from your server, on Android, so an install without the chip is not known to be still there. See [Uninstall tracking](/guides/uninstall-tracking/).

**app update** means an existing user updated into your first build with AdTo: the app was on the device before the SDK was, so the SDK reports the install as an update. It is never matched to a tap and counts as neither an install nor a reinstall; the Overview's Installs card counts app updates on a line of their own. Its first identify records no signup lead and no referral. A [new user reported after an app update](/start/how-attribution-works/#a-new-user-reported-after-an-app-update) is a new install, so it has no chip.

Above the list:

- **Search** finds one install id, one device id or one link. A viewer searches install ids and links only, because viewers never see device ids.
- **Kind** shows **All** at first, so app updates are in the list with their `app update` chip, beside new installs and reinstalls. **New installs**, **App updates** and **Reinstalls** narrow the list to one kind. It goes back to **All** when you search for something else, choose a fraud flag or **Blocked by a fraud rule**, turn on **Watch**, or select **Every install from this device →**. You can then pick a kind again.
- **iOS and Android** narrows to one platform.
- **Every verdict** narrows to credited or organic installs (**Organic** leaves out installs an ad network has), to **Ad network (Apple Ads, Meta)**: installs an ad network has, to one signal (**Store referrer**, **Pasted link** or **Fingerprint**), or to **Blocked by a fraud rule**: installs a blocked rule acted on.
- **With or without fraud flags** narrows to **Any fraud flag** or to one rule. The Overview's fraud chips open the screen with this filter and **New installs** (`?flag=<rule>&kind=install`).

Clicking a row opens the install detail, described below.

When filters match nothing, the list says "No install matches these filters." When you have picked a kind and installs of another kind do match, it says so, for example "No new install matches these filters, but app updates or reinstalls do.", and offers **Show all kinds**. An account with no install yet sees "No installs yet. The SDK records one the first time the app starts." above three made-up rows in the list's columns, marked **Example**, to show what an install row looks like.

## Watch

**Watch** is for testing on a phone. While it is on, and the browser tab is in view, the screen fetches the newest installs and the latest taps again every 5 seconds. A pulsing dot reads "Watching · updated 3 s ago". **Stop watching** turns it off.

A **Latest taps** card appears above the list with the 10 newest taps of the account: the link, the OS, browser and device model, the screen size the page reported (`402×874 @3`), the country, and the time. A chip says whether the page's beacon arrived (**page beacon**): it carries the screen size and device settings the fingerprint compares, so a tap without it can only be matched on fewer signals. A tap that brought an install shows **Installed →**, which opens that install; otherwise it reads "no install yet".

New installs appear at the top of the list, tinted until you change a filter or reload. The filters apply to the refreshed list too.

To test a link:

1. Use the [test environment](/dashboard/settings/#test-environment)'s SDK key in debug builds, so test installs stay out of your live numbers.
2. Turn on **Watch**.
3. Tap the link on the phone and check the tap appears, with **page beacon** if the link shows a page.
4. Install and open the app. The install appears within a few seconds; open it to read the verdict.

On **Live**, an owner can erase any device. A member can erase a phone on the account’s [test device list](/dashboard/settings/#test-devices). If your phone is missing, ask an owner to mark it as a test device. In **Test**, members can mark and erase any phone.

To run the same test again on the same phone, delete the app from the phone, open the install, choose **Erase this device**, tap the link again, then install the app. An Android phone's next install then counts as new. An iPhone remembers the app after you delete it, so mark it as a test device before you erase it; otherwise it arrives as a reinstall. Erasing removes the device's installs and strips the taps they were credited to of everything personal, so the fingerprint can no longer match an old tap. See [A request from one person](/guides/privacy-and-data/#a-request-from-one-person).

Erasing clears the server's data, not the phone's. On Android that is enough for the next install to count as new. An iPhone keeps the SDK's first-install date and saved device id in the Keychain, which survives deleting the app, so its next install still arrives as a reinstall. For a fresh install:

- **iOS simulator**: delete the app, then run this in Terminal on your Mac. It clears the Keychain of every app on the running simulator.

  ```sh
  xcrun simctl keychain booted reset
  ```

  Then tap the link in the simulator's Safari and build and run the app again.
- **iPhone**: one app's Keychain cannot be cleared, so use a phone that never had the app.

## The install detail

The detail opens from this screen, from the Overview's Recent installs and from a link's installs. Under its title are the install's time, OS and device model, and the country the install request came from. It shows:

- **Verdict**: credited link, organic, or `credit to /{slug} withheld`, match source, confidence, reinstall, **test device** when the install came from one, fraud flags. When a blocked rule acted, a line says what it did. On a reinstall, a line says whether it counts as a new install and why: the days since the device's last counted install, the days without opening the app, and the two periods the app asks for. On an install that counts as new although the SDK reported an app update, a line says so, with when the app was installed and since when builds with AdTo were seen in the store. On an install whose app was removed, a line says when, and how long after the install. When an ad network has the install, its name (**Apple Ads**) replaces `organic`.
- **Ad network**, for an install whose Apple Ads token AdTo accepted or whose Meta ad was opened: whether an ad network has the install. When Meta has it, the part shows the campaign, ad set and ad with their names and ids, the placement (the app and the place in it, such as **Instagram · Reels**), and when the user tapped the ad; when a credited link or an app update keeps an install Meta claims, it says so. When Apple Ads has it, the part says whether the user tapped the ad or saw it (a view-through), when (Apple sends the time only when the user allowed tracking), and the campaign, ad group and ad ids, which match your Apple Ads reports (Apple sends ids, not names). Otherwise it says why no network has it: Apple has not answered yet (AdTo can ask again for up to 24 hours after the app sent its token), Apple claims the install too but the credited link keeps it, the install is an app update, Apple found no ad, or Apple turned down the token or it expired. See [Ad networks](/api/clicks-and-installs/#ad-networks).
- **Fraud checks**: every install rule with its label, what it means and **Flagged**, **Flagged · acted**, **Clear** or **Not checked** with the reason (for example no Google Play install-begin time on iOS), and the values it compared: physical device, model and CPU; the tap time and the gap to the first launch or to the download's start; the installer; the signing certificate and how many fingerprints the app lists; other installs from the network in 24 hours and the line; taps from the network in the hour before; the tap's age. Installs recorded before these checks existed show none. An install from a [test device](/start/fraud-rules/#test-devices) shows one line instead: **No fraud rule ran: the install came from a test device**.
- **Why**: the signal that named the click (store referrer, pasted link, Meta referrer, a late claim), or the fingerprint's best and runner-up candidates with each signal marked agree, mismatch or missing, their scores, the gap between them, the window that applied and how many repeat taps were merged. The full list of signals is under [Recent installs](/dashboard/overview/#recent-installs).
- **Show values**: a checkbox above the signals. With it on, each signal also shows what the app and the tap reported, as `app 1206×2622 · tap 402×874 @3 = 1206×2622`. The screen compares the app's physical pixels with the tap's screen times its pixel ratio; the time zone reads `UTC+3`; the network reads `AS36935`; the IP version reads `IPv4` or `IPv6`. A dash means that side reported nothing, which is why the signal reads missing. No IP address is ever shown. A viewer sees no network values.
- **Tap**, **App opens**, **Events** and **Screens**, as on the [Overview](/dashboard/overview/#recent-installs).
- **Previous attempt**, when the SDK registered the install on a retry and said why the attempt before failed: **Timed out**, **No connection (host lookup failed)**, **Secure connection failed**, **Connection failed**, **Refused: HTTP 503** (with the server's error code when there was one, as in **Refused: HTTP 401 (stale_timestamp)**), **App closed before it finished** or **Failed**.
- **This device's data**: whether the device is a [test device](/start/fraud-rules/#test-devices), with **Mark as a test device** (it asks for an optional name, the device model to start with) or **Remove from test devices** for owners and, in Test, members. Members and owners can **Download everything stored (JSON)**. **Erase this device** appears when you can use it. **Every install from this device →** searches the list for the device id. Viewers do not see this part.

