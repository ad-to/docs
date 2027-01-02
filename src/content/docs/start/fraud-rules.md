---
title: Fraud rules
description: Every fraud rule AdTo checks installs and referrals against, how strong each one is, what an app gets when it blocks a rule instead of only flagging it, and the test devices no rule runs on.
sidebar:
  order: 4
---

Every install is checked against a fixed set of explainable rules. A hit is a **flag**: it rides on the install verdict as `fraud_flags`, on the `app.installed` and `app.install_updated` webhooks, in exports and in the dashboard, and attribution stands. Each app can also choose rules that **act**: withhold an install's credit, stop routing a stale link, or reject a referral. Nothing acts until you tick it.

Each rule is a plain comparison with a name, so every flag can be explained. The install detail on the [Installs](/dashboard/installs/) page lists every rule with what it compared: flagged, clear, or not checked and why.

## Install rules

| Rule | Label | Strength | Fires when |
|---|---|---|---|
| `emulator` | Emulator | strong | The SDK reports a simulator or emulator, the device model names one (`sdk`, `emulator`, `simulator`, `genymotion`, `virtual`, `gphone`, `pdv`, `avd`), or an Android phone reports an x86 CPU. A Chromebook is a real x86 device that installs Android apps from Play, so an install whose build id is a ChromeOS release (such as `R143-16463.51.0`) is not flagged for its CPU. |
| `impossible_speed` | Too fast | strong | The app was downloaded after the matched tap and first launched less than 10 seconds after it. No store download is that fast. Not checked when the app was already on the phone, or on its way, before the tap. |
| `click_injection` | Tap after download | strong | Android: the matched tap came more than 5 seconds after Google Play began the download, and this phone had not tapped the link before it, so the tap cannot have caused the install. |
| `installer_mismatch` | Not installed by Play | strong | Android: a Google Play install referrer names a tap, but the app was installed by something other than Google Play. Never flagged when the installer is unknown, or for Play Instant. |
| `signing_cert_mismatch` | Unknown signing key | strong | Android: the app on the device is signed with a certificate that is none of the app's **SHA-256 fingerprints** on the Apps page: a modified or re-signed build. |
| `install_velocity_ip` | Many installs, one network | moderate | At least 5 other installs (25 on cellular data) came from the same network in the 24 hours before this one. |
| `click_storm_ip` | Tap flood | moderate | The matched tap's network sent more than 100 taps in the hour before it. Never for a tap through iCloud Private Relay, whose addresses many people share. |
| `unrecorded_tap` | Unrecorded tap | moderate | A store referrer, pasted link or Meta referrer names a tap on one of your links that AdTo has no record of. The match is rated `high` instead of `guaranteed`. |
| `stale_referrer` | Old store referrer | weak | The store referrer names a tap more than 30 days older than the first launch. |
| `stale_clipboard` | Old pasted link | weak | A pasted link names a tap older than the app's [pasted-link, Meta and web sign-up window](/dashboard/apps/#advanced) (7 days by default). It routes the user but earns no credit. |
| `stale_meta` | Old Meta referrer | weak | The same for Meta's install referrer. |
| `click_reuse` | Reused tap | strong | A store referrer or pasted link names a tap another device's install already holds: a replayed signal. It never earns credit. |

**Strong** rules have no honest explanation. **Moderate** ones have honest explanations: `install_velocity_ip` and `click_storm_ip` trip on busy shared networks (an office, a university, a hotel), and `unrecorded_tap` on a real tap whose record is missing. **Weak** ones mostly mean an old link.

### Unrecorded taps

The links AdTo sends to the stores carry the tap's id and the link's name, so an install can be credited to its link even when the tap itself was not recorded (a [QA tap marked no-track](/links/how-a-tap-is-routed/), for example). AdTo cannot tell such a tap from one that never happened. So it keeps the credit, rates the match `high`, and adds the flag. Block the rule if you would rather give no credit without a recorded tap: a few real installs may then count as organic, also one the fingerprint had credited before the referrer arrived. Installs stored before this rule existed keep their rating and flags.

### People who tap the link again

Someone who gets the app from your link often taps the link a second time to open it. That is a real user, not fraud, so the two rules leave them alone:

- **The app was already on the phone before the tap.** The tap only opened it. `impossible_speed` is not checked, and the install detail says so.
- **The download had begun before the tap.** `impossible_speed` is not checked. `click_injection` looks for an earlier tap on the same link, from the same network, that fits this phone and came before the download. If there is one, the rule is clear. On cellular data the earlier tap must also name the phone's model, because strangers share addresses there.

The earlier tap only clears the flag. The credit stays with the matched tap. When AdTo knows neither when the app arrived nor when the download began, `impossible_speed` is judged by the time between the tap and the first launch alone.

Installs flagged before 27 December 2026 keep their flags.

### How the timing rules tell time

The timing rules are `impossible_speed`, `click_injection` and `stale_referrer`:

- The tap time is AdTo's own record of the tap. The time a store or Meta referrer gives counts only when AdTo had no record of the tap and made one from the referrer.
- The install time is the first launch as AdTo received it, or Google's server-side install-begin time.
- The time the app arrived on the phone comes from the phone. AdTo goes by how old the app was when the phone reported it, so a phone with a wrong clock is judged correctly too.

A claim that arrives on a later launch judges the install as of its first launch.

### Signing certificate notes

`signing_cert_mismatch` compares the certificate the SDK reads on the device with the **SHA-256 fingerprints** of the install's own app (the app whose Android package equals the one the SDK reports). It is skipped when the app lists no fingerprints, for any other package (debug and flavour builds with a suffix), and in a [test environment](/dashboard/settings/#test-environment).

- **Play App Signing:** a store build is signed with Google's app signing key. List that key's fingerprint, from Play Console, Setup, App signing. Your upload key alone flags every store install.
- **Internal app sharing** and **debug builds** with the app's own package are signed with your upload or debug key. List it too while you test, or expect the flag.
- **Key rotation:** the SDKs read the oldest certificate in the rotation history. Keep the original key's fingerprint in the list.

## Referral rules

A [referral](/guides/referral-programs/) from an app install carries the install's flags plus two rules of its own:

| Rule | Label | Strength | Fires when |
|---|---|---|---|
| `referral_same_device` | Referrer's own device | strong | The referred customer signed up on a device the referrer used: the referrer identified on it, had a session on it, or installed the app on it first. This is someone signing in on a fresh install through their own link, then making a second account. |
| `referral_same_network` | Referrer's network | weak | The referred install came from a network one of the referrer's other devices used (an install or a link open) in the 30 days before. Never on cellular data, where strangers share addresses. A household also trips it. |

A referral from a [sign-up on your website](/guides/referral-programs/#sign-ups-on-your-website) has no install, so it carries only these three:

| Rule | Label | Strength | Fires when |
|---|---|---|---|
| `referral_same_browser` | Referrer's own browser | strong | The referred customer signed up in a browser the referrer has signed up or signed in with on your website. |
| `referral_shared_browser` | Another customer's browser | moderate | The referred customer signed up in a browser another customer of the account, not the referrer, has signed up or signed in with. |
| `referral_same_network_device` | Referrer's network and device | moderate | The referrer signed up or signed in on your website from the same network in the 24 hours before, on a device that reports the same screen size and pixel ratio, time zone, language, browser and system with their versions, in a browser that is not known to be the same one. Never when the address is unknown or an iCloud Private Relay exit, or when the browser left one of those details out. The same device on another network is no hit. |

How the website's rules compare:

- Every accepted [`adto.identify()`](/sdk/web/#sign-ups-and-sign-ins) call notes the browser it came from: the browser id, the hashed address and the device details. AdTo keeps at most 20 of these per customer, the last seen.
- A sign-up is compared with what was noted before it. A referrer who uses that browser only later changes nothing.
- Only customers of one account are compared.
- The browser id is a cookie that waits for consent, so some sign-ups have none. [`browser_compared`](/guides/referral-programs/#when-the-browsers-could-not-be-compared) on the referral says whether both sides had one.

The referral is recorded either way, and `referral.converted` carries its `fraud_flags` so your reward code can decide.

## Blocking rules

On the [Apps](/dashboard/apps/) page, **Fraud rules** lists every rule with a checkbox. The setting is read from the app the verdict concerns: the credited or routed link's app, else the install's own app, else your oldest app. For a referral from your website it is the link's app, else the website's app, else your oldest app. A blocked rule acts as follows:

| Rule | Checkbox | What happens when it hits |
|---|---|---|
| Install rules (`emulator` to `stale_referrer`) | Withhold credit | A credited install counts as organic: `matched: false` and `match_source: null` in the app's verdict and the webhook, no `slug`, `link` or `deep_link`, and no routing. The tap stays used, so no other install can take it, and the install record keeps the match as evidence. |
| `stale_clipboard`, `stale_meta` | Don't route | The stale link no longer routes the user. |
| `referral_same_device`, `referral_same_network`, `referral_same_browser`, `referral_shared_browser`, `referral_same_network_device` | Reject referral | The referral is stored as rejected, sends no `referral.converted`, and is not counted on the Overview. On the website the customer, their `customer.identified` and the `signup` lead stay as they are. |
| `click_reuse` | none | Its signal never earns credit, so there is nothing to block. |

The rules that acted on an install are in `blocked_by` on the webhook, the Installs list and exports.

`referral_shared_browser` and `referral_same_network_device` also hit families, schools and shared computers. We advise leaving them as flags and not rejecting on them.

A fingerprint match whose credit was withheld can still be upgraded by a store referrer that arrives on a later launch: the claim judges the install again against the new tap, and if no blocked rule hits, the install is credited. An install a store referrer or pasted link decided stays as it is.

## Test devices

Testing trips the rules: an emulator, a reinstall seconds after a tap, a build installed from Android Studio, ten installs a day from the office network. If the app blocks those rules, the test install loses the very credit you are testing. List the phones and emulators your team tests on as **test devices**, and no rule runs on them.

- **Add one** from an install of it: open the install on the [Installs](/dashboard/installs/#the-install-detail) page and select **Mark as a test device** under **This device's data**. You can also paste its device ID under [Settings, Testing, Test devices](/dashboard/settings/#test-devices). The device ID is the one the SDK sends: the Android ID on Android, the IDFV on iOS. The SDK sends it only when its `collect` includes the device tier.
- **What it changes:** an install, a late claim or a referral from a test device has no `fraud_flags`, and nothing is blocked. The install detail says **No fraud rule ran: the install came from a test device**. The ladder's own rules (`stale_clipboard`, `stale_meta`, `click_reuse`) are skipped too, but the attribution windows still apply: an old pasted link routes the user without credit, and a reused tap earns none.
- **From when:** a device counts from its next install on. Installs it made before keep their flags.
- **Keep the IDs private:** AdTo matches the device ID the app sends, and anyone who pulls the SDK key out of your app can send any ID. A request naming a test device's ID skips the rules, so treat those IDs like a password, and remove a device whose ID may have leaked (for example in a shared export).
- **Not the website:** a sign-up on your website has no device ID, so the list does not cover the website's referral rules. A test sign-up in a browser the referrer used is flagged like any other.
- **Who:** members see the list; only owners change it, as only owners choose the rules an app blocks. The live account and its [test environment](/dashboard/settings/#test-environment) each keep their own list, at most 100 devices.
- **When the ID changes:** an Android ID differs between builds signed with different keys, so a debug build and the store build on one phone are two test devices. On iOS the SDK keeps the IDFV in the Keychain, so it survives a reinstall, unless the app sets `persistDeviceId: false` or the Keychain is reset (as `xcrun simctl keychain booted reset` does on the simulator). If a device starts getting flagged again, add the ID of its latest install. Erasing a device's data does not take it off the list.
- **Testing again after an erase:** listing a test device skips fraud checks, but a reinstall still earns no referral. Delete the app from the phone, choose **Erase this device** in the [install detail](/dashboard/installs/#the-install-detail), then tap the referral link, install the app again and sign up with a new account. The erased device's next install counts as new, so the whole flow runs again: matching, the lead, the referral and the verdict your app gets. This happens once per erase and per phone, not per app, and the reinstall after it is a reinstall again. It lasts 8 days and ends if you remove the device from the list. Add the device to the list before you erase it. On iOS the phone must send the same device ID after reinstalling, which it may not with `persistDeviceId: false`.

## Where you see flags

- **Installs:** each flag as a chip with the rule's label (amber when it only flags, red when a blocked rule acted), a filter by rule, and **Blocked by a fraud rule** under the verdicts. The install detail lists every rule with what it compared.
- **Overview:** the Installs card counts flagged new installs, the campaign and source charts show them per bar, and the Attribution quality card lists them by rule; each rule opens the Installs list on it.
- **Links:** each link counts its flagged installs, including those whose credit was withheld; a referral link counts its flagged and rejected referrals.
- **Customers:** the install's flags, and each referral's status and flags.

## What the rules cannot catch

The SDK key that signs requests ships inside your app, so anyone who extracts it can send requests that look like the SDK's, with any values they like. These rules catch abuse through the real SDK: emulators, modified or re-signed builds, sideloaded copies, device farms on one network, taps fired after a download began. The rules do not prove that a request came from a genuine device. Device attestation (Play Integrity, App Attest) is not part of AdTo yet.

The website's referral rules catch honest mistakes and simple cheating. They do not catch one real person with several real accounts, and a browser id is a cookie that anyone can clear. [What these rules cannot do](/guides/referral-programs/#what-these-rules-cannot-do) lists the limits and what to do about them.
