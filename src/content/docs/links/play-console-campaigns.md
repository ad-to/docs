---
title: Play Console campaigns
description: Keep your own Google Play referrer fields, add optional campaign tags, and compare Play Console install clicks with AdTo installs.
sidebar:
  order: 3
---

When AdTo sends an Android tap to Google Play through a [store redirect](/links/app-stores-and-oem-routing/#how-the-store-url-is-tagged), the `referrer` starts with the click ID and the link name. These let AdTo match the install to the tap. You can also add campaign tags for Play Console, even before you integrate an SDK.

## Your own referrer fields are kept

AdTo keeps the fields in a saved Play referrer for every app, whether or not campaign tagging is on. This applies to the app's **Play Store URL**, a link's **If the app isn't installed (Android) › Custom URL**, and each routing rule's Android redirect. It also applies when Chrome opens the store through an Android intent's fallback.

AdTo replaces any saved `adto_click` and `adto_l` with fresh values. The other fields keep their order, repeated keys and escapes. Outer parameters such as `id`, `hl` and `gl` keep their values.

| Saved Play URL | Decoded referrer with tagging off |
|---|---|
| `…details?id=com.acme.app` | `adto_click=<id>&adto_l=acme/summer` |
| `…details?id=com.acme.app&referrer=utm_source%3Dnewsletter%26utm_campaign%3Dspring` | `adto_click=<id>&adto_l=acme/summer&utm_source=newsletter&utm_campaign=spring` |

For example, to keep a literal `&` in a field value, encode it as `%26` inside the referrer, then encode that referrer once for the Play URL. The saved URL will contain `%2526`.

**If the fields cannot be combined, AdTo sends only its two keys**, even with tagging on. Check the following if [Link health](/links/how-a-tap-is-routed/#link-health) shows a warning.

- Use just one outer `referrer` parameter.
- Inside it, use `name=value` pairs joined by `&`. A bare token, an empty name or a null character makes the value unusable.
- Leave room for the AdTo keys and any campaign tags. AdTo keeps up to 8,192 characters in the decoded install referrer. A campaign name on a tap can be longer than the default shown in Link health.

A Play redirect supplied on the tap itself (`adto_redirect` or `adto_redirect_android`) loses its entire incoming referrer so a visitor cannot inject tracking IDs. The app's campaign setting still applies. Phone makers' stores get just AdTo's two keys. The QR page's Play badge links directly to the saved URL. A generic target, fallback URL or expired link destination does not go through the Play store redirect logic.

## Campaign tags for Play Console

On the [Apps page](/dashboard/apps/), open the app, choose **Platforms** and turn on **Tag campaigns for Play Console** below **Play Store URL**. Save changes. The switch is off by default (`play_campaigns_enabled` in the [API](/api/apps/)).

For example, a tap with `?utm_campaign=Leads_KSA` can send this decoded referrer to Google Play.

```text
adto_click=<id>&adto_l=acme/summer&utm_source=adto&utm_medium=link&utm_campaign=Leads_KSA
```

AdTo adds the three tags immediately after its two keys, before any other saved fields. The source is `adto` and the medium is `link`. For `utm_campaign`, AdTo picks the first nonblank name in this order.

1. The tap's `adto_campaign`, then its `utm_campaign`. For a repeated key, the first value applies.
2. The link's **Campaign**, then its `utm_campaign`.
3. The link's slug.

AdTo uses the same naming rules as iOS. It keeps ASCII letters, digits, `_`, `-` and `.`, replacing everything else with `_`. It merges repeated underscores, trims them from both ends, cuts the name to 30 characters and removes any trailing underscore. If nothing remains, AdTo uses the cleaned slug. An all-underscore slug becomes `_`. Different names can produce the same tag.

**Your campaign wins.** AdTo skips all three tags when the saved referrer contains even one of these fields, in any letter case.

- Any `utm_*` field
- `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `dclid`, `msclkid` or `anid`
- `link_click_id`, `google_search_install_referrer`, `adjust_tracker`, `adjust_campaign`, `adjust_adgroup` or `adjust_creative`

Turn the switch off to stop adding tags on future taps. This leaves saved tracking fields in place. An install from an earlier tap can still carry that tap's tags.

## Where to read the numbers

In Play Console, open **Grow users › Store presence › Store listings › Listing conversion analysis**. Choose **Ads and referrals**, then **UTM source** (look for `adto`) or **UTM campaign**. Google lists no breakdown by medium there. The [report guide](https://support.google.com/googleplay/android-developer/answer/9859173?hl=en) describes listing impressions, unique users who clicked Install, Open or Pre-register, and click-through rate.

Small sources and campaigns can appear under **Other**. Google does not specify a reporting delay or guarantee that browser-only visits appear. Before relying on the breakdown, try a distinct campaign on a phone and check the report. Google describes the UTM dimensions but does not specify how it handles a referrer that also contains AdTo keys.

### Why Play's numbers differ from AdTo's

AdTo records the tap before the visitor reaches Play. Play counts an eligible listing visitor once per day per dimension, and only when the app is on none of their devices.

Play can [credit a listing view](https://play.google.com/console/metrics/acquisitions/) when a user clicks Install in the same Play session, even elsewhere in the store. The download can fail or the user might never open the app. AdTo counts an install when the SDK reports the first open. Compare the two measures separately. AdTo does not import Play's totals.

## What other tools see

Firebase, Google Analytics and other attribution tools can read the install referrer. Review the effect before enabling the switch on paid traffic.

- **Firebase and Google Analytics.** When the manual tags receive credit, first user source / medium can become `adto / link` and the campaign can become the AdTo campaign name. [Usable auto-tagging takes precedence](https://support.google.com/analytics/answer/11242870?hl=en). Check the credit assigned to imported Firebase first opens in Google Ads.
- **Other attribution tools.** [Adjust](https://help.adjust.com/en/article/measure-installs-with-google-play-install-referrer), AppsFlyer and [Branch](https://help.branch.io/apidocs/attribution/overview) can see the same referrer. Keep tagging off while comparing attribution results until you have checked how each tool assigns credit.
