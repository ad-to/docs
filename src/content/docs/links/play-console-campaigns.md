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
- Leave room for the AdTo keys and any campaign tags. AdTo keeps up to 8,192 characters in the decoded install referrer. The source, medium and campaign on a tap can be longer than the defaults used by Link health.

A Play redirect supplied on the tap itself (`adto_redirect` or `adto_redirect_android`) loses its entire incoming referrer so a visitor cannot inject tracking IDs. The app's campaign setting still applies. Phone makers' stores get just AdTo's two keys. The QR page's Play badge links directly to the saved URL. A generic target, fallback URL or expired link destination does not go through the Play store redirect logic.

## Campaign tags for Play Console

On the [Apps page](/dashboard/apps/), open the app, choose **Platforms** and turn on **Tag campaigns for Play Console** below **Play Store URL**. Save changes. The switch is off by default (`play_campaigns_enabled` in the [API](/api/apps/)).

Suppose someone taps this ad in Instagram on Android and the app isn't installed.

```text
https://go.example.com/promo?utm_source=ig&utm_medium=paid&utm_campaign=Leads_ios_ksa_ADTO&fbclid=...
```

With tagging on and no saved tracking fields, Google Play receives this decoded referrer.

```text
adto_click=<id>&adto_l=acme/promo&utm_source=ig&utm_medium=paid&utm_campaign=adto-Leads_ios_ksa_ADTO
```

AdTo adds three tags after its two keys, before any other saved fields. The tap's other parameters, including `fbclid`, `utm_content`, `utm_term` and `utm_id`, stay out of the referrer.

For **source and medium**, AdTo uses the values recorded for the tap, including any QR handoff and scan overrides. It picks each field separately.

| Field | First choice | Next choice | Default |
|---|---|---|---|
| `utm_source` | Tap's source | Link's source | `adto` |
| `utm_medium` | Tap's medium | Link's medium | `link` |

AdTo keeps uppercase and lowercase ASCII letters, digits, `_`, `-` and `.`. It replaces other characters with `_`, merges repeated underscores and trims them from both ends. It cuts each value to 50 characters and removes any trailing underscore. If a value cleans to nothing, AdTo tries the next choice. For example, a tap with only `utm_source=ig` on a link with `utm_medium=Paid Social` gives `ig / Paid_Social`.

For `utm_campaign`, AdTo picks the first nonblank name in this order. A placeholder the ad network left unfilled, such as `{{campaign.name}}`, counts as blank.

1. The tap's `adto_campaign`, then its `utm_campaign`. For a repeated key, the first value applies.
2. The link's **Campaign**, then its `utm_campaign`.
3. The link's slug.

As on iOS, AdTo cleans the name with the same character rules, adds the `adto-` prefix once, for ad partners too, and limits the whole campaign to 30 characters, trimming any trailing underscore. If the name cleans to nothing, AdTo uses the cleaned slug. An all-underscore slug becomes `adto-_`. Different names can produce the same tag.

**Your campaign wins.** AdTo skips all three tags when the saved referrer contains even one of these fields, in any letter case.

- Any `utm_*` field
- `gclid`, `gbraid`, `wbraid`, `fbclid`, `ttclid`, `sccid`, `twclid`, `li_fat_id`, `dclid`, `msclkid` or `anid`
- `link_click_id`, `google_search_install_referrer`, `adjust_tracker`, `adjust_campaign`, `adjust_adgroup` or `adjust_creative`

Turn the switch off to stop adding tags on future taps. This leaves saved tracking fields in place. An install from an earlier tap can still carry that tap's tags.

## Where to read the numbers

In Play Console, open **Grow users › Store presence › Store listings › Listing conversion analysis**. Choose **Ads and referrals**, then **UTM source** (look for `ig` in this example) or **UTM campaign**. Google lists no breakdown by medium there. The [report guide](https://support.google.com/googleplay/android-developer/answer/9859173?hl=en) describes listing impressions, unique users who clicked Install, Open or Pre-register, and click-through rate.

Small sources and campaigns can appear under **Other**. Google does not specify a reporting delay or guarantee that browser-only visits appear. Before relying on the breakdown, try a distinct campaign on a phone and check the report. Google describes the UTM dimensions but does not specify how it handles a referrer that also contains AdTo keys.

### Why Play's numbers differ from AdTo's

AdTo records the tap before the visitor reaches Play. Play counts an eligible listing visitor once per day per dimension, and only when the app is on none of their devices.

Play can [credit a listing view](https://play.google.com/console/metrics/acquisitions/) when a user clicks Install in the same Play session, even elsewhere in the store. The download can fail or the user might never open the app. AdTo counts an install when the SDK reports the first open. Compare the two measures separately. AdTo does not import Play's totals.

## What other tools see

Firebase, Google Analytics and other attribution tools can read the install referrer. Review the effect before enabling the switch on paid traffic.

- **Firebase and Google Analytics.** When these manual tags get credit, Firebase and Google Analytics report the tap's source and medium with campaign `adto-<name>`. In the example above, first user source / medium is `ig / paid` and the campaign is `adto-Leads_ios_ksa_ADTO`. [Usable auto-tagging takes precedence](https://support.google.com/analytics/answer/11242870?hl=en). Check the credit assigned to imported Firebase first opens in Google Ads.
- **Other attribution tools.** [Adjust](https://help.adjust.com/en/article/measure-installs-with-google-play-install-referrer), AppsFlyer and [Branch](https://help.branch.io/apidocs/attribution/overview) can see the same referrer. Keep tagging off while comparing attribution results until you have checked how each tool assigns credit.
