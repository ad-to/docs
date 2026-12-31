---
title: Apple ad reports
description: Get Apple's anonymous reports of installs from ads (SKAdNetwork and AdAttributionKit postbacks) in AdTo, with the Info.plist lines to add, a test on an iPhone, and what the numbers mean.
sidebar:
  order: 6
---

When an ad wins an install, Apple can send the app's developer a copy of its anonymous report, also for people who refused tracking. Apple calls the report a **postback**. It comes from one of two Apple systems: SKAdNetwork (AdTo takes version 2.1 and later) and AdAttributionKit.

AdTo checks Apple's signature on each one and shows, for the last 7, 30 or 90 days:

- installs and redownloads by ad network,
- reports in each of the three conversion windows,
- the conversion values.

**These installs are already in your install numbers, so don't add the two together.**

## Set it up

In the dashboard open [**Integrations**](/dashboard/integrations/) **→ Apple ad reports** and choose the app at the top. The card is there for an app with an iPhone version, and says what is still missing.

**Copy steps for your AI assistant**, on the card, copies all of this as instructions for your coding agent. Or do it yourself:

1. **Save your App Store URL.** In **Apps → Platforms**, with the number in it, such as `https://apps.apple.com/app/id123456789`. Apple's reports name an app only by that number.
2. **Let Apple confirm that the app is yours.** AdTo needs something signed by Apple from the App Store version of your app. One of these is enough: a version with an AdTo SDK that sends [Apple's receipt](/api/events-and-attribution/#post-apiv1app-transaction) (the next SDK version does), opened once; an [App Store notification](/sdk/revenue/#store-notifications) that reaches AdTo; or an in-app purchase that the SDK reports with Apple's signature. A build from Xcode or TestFlight doesn't count, and neither do RevenueCat's webhooks. The bundle ID in **Apps → Platforms** must be the app's. Reports that arrive earlier are kept and show afterwards.
3. **Add these lines to the app's `Info.plist`**, at the top level:

   ```xml title="Info.plist"
   <key>NSAdvertisingAttributionReportEndpoint</key>
   <string>https://adto.app</string>
   <key>AttributionCopyEndpoint</key>
   <string>https://adto.app</string>
   ```

   The first is for SKAdNetwork and the second for AdAttributionKit. The first is also Apple's address for Private Click Measurement, its reports about ads that lead to a website. AdTo doesn't take those. Xcode lists the second as **AdAttributionKit - Postback Copy URL**. That is only its label: don't put the key inside an `AdAttributionKit` dictionary.
4. **Check that the app registers with Apple.** Apple sends reports only for an app that registers with SKAdNetwork once, the first time it is opened after an install. Adjust, Firebase Analytics and Meta's SDK normally do this. The AdTo SDK does not yet. If your app has one of them, add nothing. [How to check](#register-with-skadnetwork).
5. **Release an app update.** The lines work only in a version that has them.

Then wait. Apple decides when to send a report, often days after the install.

### If another tool gets the reports now

Each key holds one address. If one is there already, for example for Adjust or AppsFlyer, that tool stops getting Apple's copies when you replace it. The ad networks still get their own.

### Reports about returning users

An ad can also bring back someone who has the app already. For AdAttributionKit's reports about those, on iOS 18 and later, add this too:

```xml title="Info.plist"
<key>EligibleForAdAttributionKitReengagementPostbackCopies</key>
<true/>
```

### Register with SKAdNetwork

Apple sends reports only for an app that registers with SKAdNetwork once, the first time it is opened after an install. The app does that when it [updates its conversion value](https://developer.apple.com/documentation/storekit/configuring-an-advertised-app). SKAdNetwork passes the call on to [AdAttributionKit](https://developer.apple.com/documentation/adattributionkit/adattributionkit-skadnetwork-interoperability), so one call covers both.

The AdTo SDK does not do this yet. Look for an SDK in your app that does:

- **Meta's SDK** does it, unless `FacebookSKAdNetworkReportEnabled` is off in your `Info.plist` or code. Meta must also have it switched on on its side, which you can't see in your app.
- **Adjust's SDK** does it, unless SKAdNetwork is turned off in its config (`disableSkanAttribution`).
- **Firebase Analytics** [does it](https://firebase.google.com/docs/analytics/ios/get-started), unless `GOOGLE_ANALYTICS_REGISTRATION_WITH_AD_NETWORK_ENABLED` is `NO` in your `Info.plist`.
- **Other ad SDKs**, TikTok's too: ask them whether they register with SKAdNetwork on current iOS versions.

**If one of them does it, add nothing.** A second call can replace the value it reports to your ad networks.

**If nothing in your app does it**, your developer can call [`SKAdNetwork.updatePostbackConversionValue(0)`](https://developer.apple.com/documentation/storekit/skadnetwork) once per install, at the first launch, and keep a flag that it was done. Not at every launch, and not after an update: it could replace a value that is waiting at Apple.

**If you remove an SDK that did this**, reports stop until something else registers.

## What the card says

| State | What it means |
|---|---|
| **App Store URL is missing** | Save it first, with the number in it. |
| **Waiting for Apple to confirm the app is yours** | AdTo has nothing signed by Apple yet that says so. See step 2. |
| **Waiting for a report from Apple** | AdTo is ready. The rest is up to the app and Apple. |
| **A test report arrived on …** | Apple's reports reach AdTo. No real one has come yet. |
| **Last report on …** | The latest real one. |

Reports show in your live environment only.

## Test it on an iPhone

Apple can make a test report without an ad. You need an iPhone with iOS 18.4 or later, signed in with a normal Apple Account, and a Mac with Xcode. The test uses AdAttributionKit, so it doesn't test the SKAdNetwork line.

1. Do steps 1 to 5 above. Then install the app **from the App Store** and don't open it yet. If it was opened on this iPhone before, delete it and install it again. In a build from Xcode, Apple's test report has `0` in place of your app's number, so AdTo can't tell which app it is for.
2. Connect the iPhone to the Mac and pair it in Xcode. Then turn on [Developer Mode](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device) in **Settings → Privacy & Security**. It shows there only after pairing.
3. Open **Settings → Developer** and find **Ad Attribution Testing**. Turn on **AdAttributionKit Developer Mode**. A conversion window then takes 3 minutes. Apple turns this off again after two weeks.
4. Tap **Development Postbacks**, type the app's bundle ID and tap **Configure Development Postbacks**.
5. Tap **Use Developer Postback URL**. It reads the address from your app's `Info.plist`, so it must show `https://adto.app/.well-known/appattribution/report-attribution/`. If it doesn't, the installed version doesn't have the lines.
6. Fill in the rest and create the test report.
7. Open the app. Its SDK registers now, which starts the 3-minute window.
8. Wait 3 minutes, go back to **Development Postbacks** and tap **Transmit Development Postbacks**.

Open the card again: it says **A test report arrived on …**. Test reports are not counted in the numbers. Apple describes the tool in [Creating postbacks in developer settings](https://developer.apple.com/documentation/adattributionkit/creating-postbacks-in-developer-settings).

## What the numbers mean

| Number | Meaning |
|---|---|
| **Installs** | Someone installed the app after an ad. |
| **Redownloads** | The same, by someone who had the app before. |
| **Re-engaged** | An ad brought back someone who has the app. Shown only when there are some. |
| **1st, 2nd, 3rd window** | Apple can send up to three reports for one install: for days 0 to 2 after the first launch, days 3 to 7, and days 8 to 35. The second and third come only for newer ads (SKAdNetwork 4 or AdAttributionKit), and only when the app updates its value in those days. |
| **Conversion values** | What your app or its ad SDK told Apple about the user: a number from 0 to 63, or **low**, **medium** or **high**. What each means is set there, not in AdTo. |
| **no value** | Apple left the value out, or the app set none. Apple leaves it out when few people installed from the ad, to protect them. |

Installs, redownloads and re-engagements are counted from the report of the first window, so a second or third report doesn't count an install again. The days are those on which a report arrived, in UTC.

An ad network shows by name when it publishes its ID, and otherwise by its ID, such as `example123.skadnetwork`.

### Why they differ from your installs

- They are **already in** your install numbers. The SDK reports every install, with or without permission to track.
- They cover only installs that Apple credits to an ad.
- They arrive days later, and can be missing: for people on an older version of the app, for example.
- They never change which link gets credit in AdTo. A report names no person and no device.

See also [Why numbers differ](/guides/why-numbers-differ/).

## Deleting

AdTo keeps the reports for your [retention period](/guides/scheduled-jobs-and-retention/). Deleting the app deletes them, unless another app of yours has the same App Store number.
