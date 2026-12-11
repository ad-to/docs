---
title: Uninstall tracking
description: Count Android uninstalls by link, ad network, country and day. Firebase's app_remove event tells a Cloud Function in your project, and the function tells AdTo which install was removed.
sidebar:
  order: 5
---

Nothing runs in an app that was removed, so no SDK can report an uninstall. On Android, Firebase Analytics learns of it and logs the `app_remove` event. This guide connects that event to AdTo: your app tells Firebase which AdTo install it is, and a Cloud Function in your Firebase project reports the removal to AdTo.

iOS has no such event, so this counts **Android uninstalls only**.

## How it works

1. On Android, your app saves the install's AdTo id in a Firebase user property, `adto_install_id`.
2. The user removes the app. Firebase logs `app_remove` with the user properties the app had set.
3. A Cloud Function on that event reads the id and calls `POST /api/v1/app-installs/{id}/uninstall`.
4. AdTo stores the removal time on the install that was on the phone then. From then on the removal is counted, shown on the install and sent to your webhooks: see [what you get](#what-you-get).

No SDK update is needed: the install id is on the verdict the SDKs already return.

## Before you start

| You need | Why |
|---|---|
| An Android app with Firebase Analytics and the AdTo SDK | Firebase logs the removal; the SDK knows the install id. |
| The Firebase project on the Blaze plan | Cloud Functions do not deploy on the free plan. |
| One free user property | Firebase allows 25 user properties per project. |

## 1. Tell Firebase the install id

Set the user property on Android, on every launch: a reinstall is a new install with a new id. Setting it again sends no request of its own, because Firebase keeps the value on the phone and uploads it with its next batch.

Flutter, with `firebase_analytics`:

```dart
import 'dart:io' show Platform;

import 'package:firebase_analytics/firebase_analytics.dart';

/// Firebase reports removals on Android only.
Future<void> tellFirebaseTheInstall(String? installId) async {
  if (!Platform.isAndroid || installId == null) return;
  await FirebaseAnalytics.instance.setUserProperty(name: 'adto_install_id', value: installId);
}

// After adto.initialize(...):
adto.onAppInstalled.listen((install) => tellFirebaseTheInstall(install.installId));
try {
  final verdict = await adto.getAttributionData();
  await tellFirebaseTheInstall(verdict?.installId);
} catch (_) {
  // Offline or the server failed: the property keeps its last value, and
  // the next launch sets it again.
}
```

React Native, with `@react-native-firebase/analytics`:

```ts
import { Platform } from 'react-native';
import { getAnalytics, setUserProperty } from '@react-native-firebase/analytics';
import Adto from 'react-native-adto';

/** Firebase reports removals on Android only. */
async function tellFirebaseTheInstall(installId?: string | null) {
  if (Platform.OS !== 'android' || !installId) return;
  await setUserProperty(getAnalytics(), 'adto_install_id', installId);
}

Adto.onAppInstalled((verdict) => void tellFirebaseTheInstall(verdict.installId));
// After Adto.initialize(...):
try {
  const verdict = await Adto.getAttributionData();
  await tellFirebaseTheInstall(verdict?.installId);
} catch {
  // Offline or the server failed: the property keeps its last value, and
  // the next launch sets it again.
}
```

`onAppInstalled` covers the first launch, where the verdict arrives after the install is registered. `getAttributionData()` covers every later launch. It throws when the phone is offline or the server fails, so keep it in a `try`: an error there must not stop the app.

The id from `getAttributionData()` is not always that of this app's install on the phone. The read goes by device and answers the install a link has: on a phone that had your app before, that can be an earlier install, and on a phone with two of your apps (apps signed with the same key share the device id), it can be the other app's install. You do not need to correct for either. The function below sends the time of the removal and the package of the app that was removed, and AdTo stores the removal on that app's install that was on the phone at that time.

- **Send the install id, never a device id.** Google Analytics does not accept a device identifier the user cannot reset, such as `ANDROID_ID`, in a user property. The install id is a random id AdTo gives each install.
- **Keep the value as it is.** A user property's value holds at most 36 characters, and the install id is exactly 36. A prefix would be cut off.
- **Keep the name** `adto_install_id` unless you also change it in the function below. A user property's name holds at most 24 characters.
- **It is an identifier.** The property ties the app's Firebase Analytics data to its AdTo install, inside your own Firebase project. Treat it like any other identifier you send to Google Analytics.

## 2. Mark `app_remove` as a key event

Cloud Functions receive an Analytics event only when it is a key event (Firebase used to call these conversion events). In the Firebase console, open **Analytics**, **Events**, and turn on **Mark as key event** for `app_remove`. The same switch is in Google Analytics under **Admin**, **Key events**.

The event is listed once Firebase has logged it for your app at least once.

## 3. Deploy the function

The function needs an AdTo key. Create an SDK key for it in the dashboard (Settings, **SDK keys**, for example "Uninstalls function"), so that you can revoke it without touching the key your apps ship with. An SDK key is enough: this route does not need the account key.

Store the key as a secret in your Firebase project:

```bash
firebase functions:secrets:set ADTO_API_KEY
```

Then add the function. Analytics triggers exist only in Cloud Functions **1st gen**, which `firebase-functions` 6 and later exports from `firebase-functions/v1`. It needs the Node.js 20 runtime or later, for the built-in `fetch`.

```js title="functions/index.js"
const functions = require("firebase-functions/v1");
const { defineSecret } = require("firebase-functions/params");
const { createHash, createHmac } = require("node:crypto");

const ADTO_API = "https://api.adto.app";
// One try may take this long. Four tries and their waits fit in the
// function's 300 seconds.
const TRY_TIMEOUT_MS = 15_000;
const adtoApiKey = defineSecret("ADTO_API_KEY");

/**
 * Tells AdTo that the app of this install was removed.
 * Returns AdTo's answer, or null when AdTo holds no such install.
 * Throws when AdTo refuses the report or cannot be reached.
 */
async function reportUninstall(apiKey, installId, uninstalledAt, packageName) {
  const url = `${ADTO_API}/api/v1/app-installs/${encodeURIComponent(installId)}/uninstall`;
  // The signature covers the exact string that is sent.
  const body = JSON.stringify({ uninstalled_at: uninstalledAt, package_name: packageName });
  const bodyHash = createHash("sha256").update(body).digest("hex");

  for (let attempt = 1; ; attempt++) {
    const ts = Math.floor(Date.now() / 1000).toString();
    const sig = createHmac("sha256", apiKey).update(`${ts}.${bodyHash}`).digest("hex");
    let again = true;
    let failure;
    let waitSeconds = attempt * 2;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
          "x-adto-timestamp": ts,
          "x-adto-signature": `v1=${sig}`,
        },
        body,
        // Without a limit, one request that gets no answer holds the
        // function until the platform stops it.
        signal: AbortSignal.timeout(TRY_TIMEOUT_MS),
      });
      const answer = await res.json().catch(() => null);
      if (res.ok && answer) return answer;
      // AdTo holds no such install: nothing to count or to try again.
      if (res.status === 404) return null;
      failure = res.ok ? `HTTP ${res.status} without a JSON body` : `HTTP ${res.status} ${answer?.error?.code ?? ""}`.trim();
      // Only a busy or failing server is worth another try. A key AdTo
      // refuses (401) or a paused account (402) stays what it is.
      again = res.ok || res.status === 429 || res.status >= 500;
      // Over the rate limit, AdTo says how long to wait: a minute at most.
      if (res.status === 429) waitSeconds = Math.min(Math.max(Number(res.headers.get("retry-after")) || 60, 1), 60);
    } catch (e) {
      failure = `no answer (${e.name}: ${e.message})`;
    }
    if (!again || attempt === 4) throw new Error(`AdTo did not take the report: ${failure}`);
    await new Promise((resolve) => setTimeout(resolve, waitSeconds * 1000));
  }
}

exports.reportUninstallToAdto = functions
  .runWith({ secrets: [adtoApiKey], timeoutSeconds: 300 })
  .analytics.event("app_remove")
  .onLog(async (event) => {
    const installId = event.user?.userProperties?.adto_install_id?.value;
    // No id: the app was removed before it told Firebase its install.
    if (!installId) return;
    // logTime is when the app was removed, by the phone's clock, and
    // appInfo.appId the package of the app that was removed.
    const result = await reportUninstall(adtoApiKey.value(), installId, event.logTime, event.appInfo?.appId);
    functions.logger.info("AdTo uninstall report", { installId, result });
  });
```

```bash
firebase deploy --only functions:reportUninstallToAdto
```

The request is signed like every `/api/v1` call; see [Request signing](/api/overview/#request-signing). The route itself is described under [Clicks and installs](/api/clicks-and-installs/#post-apiv1app-installsiduninstall).

## 4. Check it

1. Install a build with step 1 on an Android phone and open it. The install appears on the dashboard's **Installs** screen.
2. Leave the app installed long enough for Firebase to upload the user property. Firebase sends data in batches, not at once; turning on its [debug mode](https://firebase.google.com/docs/analytics/debugview) on the test phone shortens the wait.
3. Remove the app.
4. Watch the function's log in the Firebase console. It runs when Firebase delivers `app_remove`, which is not the moment the app is deleted.
5. On the **Installs** screen, the install now carries an **uninstalled** chip, and its detail says when the app was removed. The function's log names the install in `result.install_id`.

If the log shows no run, check that `app_remove` is a key event. If it shows a run with `result: null`, AdTo does not hold that install: the id came from another AdTo account or a test database, the install is older than your [retention window](/dashboard/settings/), or the phone has no install of the removed app.

A run that ends with the error `AdTo did not take the report` says why:

| The error ends with | It means |
|---|---|
| `HTTP 401` | The key in `ADTO_API_KEY` is wrong or was revoked. Set the secret again and deploy. |
| `HTTP 402 plan_limit` | Your AdTo account is paused; see [Errors](/api/overview/#errors). |
| `HTTP 400` | AdTo refused what was sent. The function as written does not cause this, so look at a change to its body or its time. |
| `HTTP 429`, `HTTP 5xx`, `no answer` | AdTo was busy or out of reach for all four tries. That removal is not counted. |

## What you get

| Where | What |
|---|---|
| [Installs](/dashboard/installs/) | An **uninstalled** chip on the install, and in its detail the removal time and how long the app stayed. |
| [Webhooks](/api/webhooks/) | `app.uninstalled`, with the install and `uninstalled_at`. |
| [Export](/api/export/) | `uninstalled_at` on each install row. |
| [The analytics query](/api/admin-api/#the-analytics-query) and the MCP `analytics` tool | The `uninstalls` metric, when asked for by name: for the whole account, organic installs included, by day, link, network, country or any other install dimension. |

An uninstall counts on the day the app was removed, for the link or ad network that has the install. So "uninstalls by link" answers which link's users leave.

Each install is counted for itself. A user who came by a link, removed the app, installed it again from the store and removed it again is two uninstalls: one for the link, and one organic, for the second install.

The dashboard shows a removal on the install itself. Its **Overview** and **Reports** do not show an uninstall count: the count is Android only, and their numbers cover every platform, so the two would not compare. The count is in the analytics query and the MCP `analytics` tool.

A webhook that already exists does not start receiving `app.uninstalled` by itself: tick the event on the webhook. New webhooks have it ticked.

## What it does not do

- **iOS.** Apple offers no removal signal, so iOS installs never show as uninstalled.
- **Match Google Play's numbers.** Play Console counts uninstalls its own way, per device and per user, and Firebase says its `app_remove` count differs from them. Read the AdTo count as a trend and a comparison between sources, not as Play's total.
- **Catch every removal.** A removal reaches AdTo only when the user property reached Firebase first. An app removed minutes after its first launch can be reported without an id, and an app whose Analytics collection is turned off is not reported at all, or arrives without an id. Neither can be counted.
- **Reach past retention.** AdTo deletes an install at the end of your retention window (400 days unless you set less). A removal reported after that answers 404 and is not counted, and a removal already counted leaves the count when its install is deleted. With a short window, the uninstalls of a past day shrink as its installs age out.
- **Give an uninstall rate.** AdTo gives the count. Divide it by installs yourself with care: the installs of a period and the uninstalls of the same period are mostly different users.
- **Change the install.** The verdict and the credited link of the removed install stay as they were. A user who reinstalls gets a new install row; the old one stays uninstalled. One thing does change: a reinstall is never registered as the removed install again, so one that brings the same store referrer is a new install, where without the report it would have been answered with the old install again. The attribution read by device id does not look at removals: it can still answer a removed install while that is the phone's latest install with a link.
- **Know a reinstall that came first.** When the phone installs the app again before Firebase delivers `app_remove`, and the store hands the new install the referrer of the old one, AdTo answers the new launch with the old install, which is not marked removed yet. The report that follows then marks that install, which is on the phone again, and its next removal answers `recorded: false`: two removals count as one. It needs a reinstall in the hours before Firebase delivers the event, with the old referrer.
- **Correct the phone's clock.** The removal time is the phone's. A phone whose clock is a few minutes off, removing or installing the app minutes apart, can have the removal stored on the install before or after the one it removed.
