---
title: Revenue
description: Report purchases, renewals and refunds with their store transaction so revenue counts once, renewals stay with the link that won the user, and every amount is summed in one currency. Verify App Store purchases with StoreKit 2, and let the App Store and Google Play report renewals and refunds themselves.
sidebar:
  order: 7
---

`trackConversion` puts revenue on the link that brought the user. Three things make that number trustworthy: the store's transaction id, so a purchase reported twice counts once; the subscription's first purchase on every renewal, so the renewal stays with the same link; and one currency for every total.

## Purchases

Pass the transaction id the store gave you and the store:

```dart
await adto.trackConversion(
  revenue: 9.99,
  currency: 'EUR',
  productId: 'pro_monthly',
  transactionId: purchase.transactionId,
  store: AdtoStore.appStore,       // or AdtoStore.play
  purchaseType: AdtoPurchaseType.subscription,
);
```

The server stores each transaction once per store and type. A purchase you report again after a restore, reinstall or retry counts once. A verified transaction can supply missing trial information. Without a `transactionId` every call is a new purchase.

## Renewals

A renewal is a purchase with its own transaction id that names the subscription's first purchase as `originalTransactionId`:

```dart
await adto.trackConversion(
  revenue: 9.99,
  currency: 'EUR',
  productId: 'pro_monthly',
  transactionId: renewal.transactionId,
  originalTransactionId: renewal.originalTransactionId,
  store: AdtoStore.appStore,
  purchaseType: AdtoPurchaseType.subscription,
);
```

The renewal is credited to the link and install of that first purchase, even when it is reported from another device or after a reinstall.

## Refunds and cancellations

```dart
await adto.trackConversion(
  revenue: 9.99,                      // the amount refunded
  currency: 'EUR',
  transactionId: refunded.transactionId,
  store: AdtoStore.appStore,
  transactionType: AdtoTransactionType.refund,
);
```

A refund is subtracted from the link's net revenue and is credited to the same link as the purchase it refunds. A `AdtoTransactionType.cancel` records that a subscription will not renew; it moves no money and needs a `revenue` of 0.

## Google Play transaction ids

On Google Play, pass the order id as `transactionId` and the purchase token as `originalTransactionId`. Send the whole token. For tokens longer than 128 characters, AdTo stores a SHA-256 hash and uses it to match notifications. The token stays the same across a subscription's renewals, so it plays the part Apple's original transaction id plays, and Play's notifications name it:

```dart
// in_app_purchase on Android
await adto.trackConversion(
  revenue: 4.99,
  currency: 'EUR',
  productId: purchase.productID,
  transactionId: purchase.purchaseID,                                  // GPA.…
  originalTransactionId: purchase.verificationData.serverVerificationData, // the purchase token
  store: AdtoStore.play,
  purchaseType: AdtoPurchaseType.subscription,
);
```

## Store-verified App Store purchases

With StoreKit 2, pass the transaction's `jwsRepresentation` as `appStoreJws`. With `in_app_purchase` on iOS it is the purchase's `verificationData.serverVerificationData`:

```dart
await adto.trackConversion(
  revenue: 9.99,
  currency: 'EUR',
  store: AdtoStore.appStore,
  appStoreJws: purchase.verificationData.serverVerificationData,
);
```

The server checks Apple's signature against Apple Root CA - G3 and that the transaction belongs to one of your apps (its iOS bundle ID), then takes the transaction id, original transaction id, product, price and currency from the transaction instead of the values you passed. The row is marked as store-verified. A JWS that does not verify, or names an app you do not have, rejects that event: it is listed in the batch's `rejected` answer and the queue drops it. The stored event's metadata names the transaction's environment as `store_environment`.

A Sandbox transaction, which is what TestFlight, App Review and Sandbox test accounts produce, is only recorded in your [test environment](/dashboard/settings/#test-environment). Sent with a live key, its event is listed in `rejected` as `app_store_jws is a Sandbox purchase; send it with your test environment's key`, nothing is stored and the queue drops it. Any other environment than `Production` is treated the same way. So give your test builds the test environment's SDK key. A conversion without `appStoreJws` names no environment and is recorded with either key.

## Store notifications

The stores can report purchases, renewals and refunds themselves, including renewals that happen while the app is closed and refunds the app never hears about. Turn it on per app in the dashboard: **Integrations → App Store and Google Play → Turn on store notifications**. It shows two URLs; each contains a token that names the app, and **New URLs** replaces them.

### App Store

In App Store Connect, open the app, then **App Information → App Store Server Notifications**, choose **Version 2** and paste the App Store URL for Production. For Sandbox, paste the URL of the same app in your [test environment](/dashboard/settings/#test-environment): switch the dashboard to **Test**, then **Integrations → App Store and Google Play → Turn on store notifications**. Sandbox purchases (TestFlight, App Review and Sandbox test accounts) then count in the test environment. Sent to the live URL, a Sandbox notification is logged as `sandbox` and changes nothing. The server verifies each notification and the transaction inside it against Apple Root CA - G3 and refuses one for another bundle ID than the app's, with a `422` so Apple sends it again: once you fix the app's bundle ID, the next attempt is recorded. A recorded purchase is also sent to your webhooks as `event.conversion` with `source: "store"`.

| Notification | Recorded as |
|---|---|
| `SUBSCRIBED`, `DID_RENEW`, `ONE_TIME_CHARGE`, `OFFER_REDEEMED`, `DID_CHANGE_RENEWAL_PREF` with `UPGRADE` | a purchase, at Apple's price |
| `REFUND` | a refund of that transaction |
| `REFUND_REVERSED` | the refund is removed; the purchase counts again |
| `DID_CHANGE_RENEWAL_STATUS` with `AUTO_RENEW_DISABLED` | a cancel (counts nothing) |
| `DID_CHANGE_RENEWAL_STATUS` with `AUTO_RENEW_ENABLED` | the subscription's latest cancel is removed |
| `TEST` | logged only |
| anything else | logged and ignored |

The first one from production also shows AdTo that the app is yours, which [Apple ad reports](/guides/apple-ad-reports/) need.

### Google Play

Play publishes real-time developer notifications to a Pub/Sub topic (Play Console → **Monetization setup**). In Google Cloud, create a **push** subscription on that topic with the Play URL as the endpoint, turn on authentication, and pick a service account. Enter that account's email under **Pub/Sub account** and select **Save**. AdTo refuses pushes signed for another account or URL and notifications for another package.

Play's notifications carry no price and, for renewals, no order id. So:

| Notification | Recorded as |
|---|---|
| a voided purchase (refund or chargeback) | a refund of the order the app reported, at that order's amount |
| subscription `REVOKED` | a refund of the latest purchase the app reported for that token |
| subscription `CANCELED` | a cancel of that purchase |
| subscription `RESTARTED` (a cancelled subscription restored before it expired) | the latest cancel for that token is removed |
| subscription or one-time `PURCHASED` | the purchase the app reported for that token is marked as store-confirmed |
| renewals and everything else | logged only; report renewals from the app |

AdTo matches a purchase token against `originalTransactionId`. If the app omitted that field, AdTo checks `transactionId` instead. The product ID can be shared by many subscribers, so it cannot identify a subscription. If a notification needs a purchase the app never reported, the result is `unmatched`.

Play's notifications don't say whether a purchase was made by a license tester. A test purchase the app reports with your live key counts as a live one, so report test purchases with the [test environment](/dashboard/settings/#test-environment)'s key.

### Counted once

Store rows and the app's reports are the same rows: one per store, transaction id and type. A transaction the app already reported is confirmed by the store's notification (the store's amount wins, and the row is marked store-verified) instead of being counted again. A transaction the store reported first takes the link and install of the app's report when it arrives. A renewal or refund is credited to the link of the subscription's first purchase. AdTo keeps notification IDs for 90 days and skips repeat deliveries of a notification it already accepted. If you correct a bundle ID or package name after a rejection, AdTo processes the next delivery.

Changes to auto-renew can arrive out of order. AdTo uses the provider's event time for App Store, Play and RevenueCat. A restore removes the latest cancel for that subscription if it was still in effect at the time. A restore with no matching cancel is logged as `unmatched`. While the restore is in the log, a late cancel with the same or an earlier timestamp is `ignored`. A newer cancel still counts.

Select **Deliveries** to see the last 20 notifications for the app and their results (`recorded`, `updated`, `duplicate`, `ignored`, `unmatched`, `test`, `rejected`, `sandbox`).

## RevenueCat

If the app sells through [RevenueCat](https://www.revenuecat.com/), RevenueCat can report purchases, renewals, cancellations and refunds instead of the stores. Prices then arrive for Google Play too, and the app doesn't need to call `trackConversion`. It also reports what customers buy on the web ([web purchases](#web-purchases)). RevenueCat's webhooks come with its Pro plan.

Use one source per app to avoid counting the same Play purchase twice under different IDs. In **Integrations → RevenueCat**, select **Use RevenueCat**. If store notifications are already on, confirm the switch to disable both store URLs. Copy the webhook URL and authorization value into RevenueCat. The dashboard shows the value only once. **New URL and value** replaces both and disables the old ones. The App Store notification URL below the webhook URL is for [Apple ad reports](/guides/apple-ad-reports/#send-apples-app-store-notifications-to-adto) only: it records no purchases.

In RevenueCat, open **Integrations → Webhooks**, add a webhook with the URL, paste the value as the **authorization header value**, and send it production events. Use **Send test event** to check it: the dashboard lists it as `test`. A request without the value is refused with `401`. Sandbox events are logged as `sandbox` and never count as revenue.

### Which link gets the credit

RevenueCat sends the subscriber's **app user ID**, the ID the app logs in to RevenueCat with. Pass the same ID to [`identify`](/sdk/events/) as the customer ID, and AdTo knows which installs belong to the subscriber:

1. A renewal, cancel or refund goes to the link of its subscription's first purchase, as with store notifications.
2. A new subscription goes to the subscriber's newest install from before it started. A reinstall, or a second phone, that came later never takes the credit. If that install came from no link, the link of an earlier install on the same phone keeps it, unless the phone came back [after a long absence](/start/how-attribution-works/#a-reinstall-after-a-long-absence-counts-as-a-new-install) in between and counted as a new install.
3. A subscriber AdTo doesn't know as a customer yet, such as one still on an app version without the SDK, is recorded under their app user ID, without an install. Once the app identifies them, their earlier rows take the install and link that rule 2 gives, and their next renewals follow. If the app reports the same transaction with `trackConversion`, the row takes the app's link and install.

RevenueCat's anonymous IDs (`$RCAnonymousID:…`) are never matched. A purchase made before the app logs the user in to RevenueCat is matched once RevenueCat has linked the two IDs, from its next event on.

| RevenueCat event | Recorded as |
|---|---|
| `INITIAL_PURCHASE`, `RENEWAL`, `NON_RENEWING_PURCHASE` | a purchase, at the price in the customer's currency (a free trial is 0). A web `RENEWAL` with `period_type` `TRIAL` is not stored; see [Web purchases](#web-purchases) |
| `CANCELLATION` with `cancel_reason` `CUSTOMER_SUPPORT` | a refund of that transaction, when AdTo counted its purchase; otherwise logged as `unmatched` |
| any other `CANCELLATION` | a cancel (counts nothing) |
| `UNCANCELLATION` | the subscription's cancel is removed |
| `REFUND_REVERSED` | the refund is removed; the purchase counts again |
| `TEST` | logged only |
| anything else, and stores other than the App Store, Google Play, Stripe, Web Billing and Paddle | logged and ignored |

Open **Deliveries** under the webhook URL to see the app's last 20 notifications. When available, the store appears under RevenueCat, including for ignored events such as `STRIPE`, `RC_BILLING`, `AMAZON` or `PROMOTIONAL`. The store is blank when RevenueCat omits it or the event predates store logging.

A RevenueCat purchase can add a trial mark to a store-verified purchase and fills in the amount of a purchase the app reported first. When RevenueCat supplies the first report of a purchase, the `event.conversion` webhook carries `source: "revenuecat"`. RevenueCat retries an event it couldn't deliver for about 80 minutes; a resend changes nothing.

### Web purchases

Purchases, renewals, cancellations and refunds that RevenueCat reports from Stripe, its Web Billing or Paddle are recorded with `store: "web"` and count in revenue like app store purchases. Each payment of a subscription is stored. For a Stripe subscription, RevenueCat sends the same `transaction_id` (`si_…`) every time. AdTo keeps that id for the first purchase, which is the trial start if there was a free trial. Each later payment gets that id, a colon and 16 hex digits. To join payments to Stripe, use `original_transaction_id`: it is the `si_…` id RevenueCat sent as the subscription's original. After a plan change it can differ from the start of `transaction_id`. A refund has the `transaction_id` of the payment it takes back. One-time web purchases have their own id. AdTo records them from the day it started accepting these stores: earlier web purchases are not added later, and loading subscription history does not add them.

`web` purchases are **not sent to Meta**: the checkout page's own pixel usually reports them. A web trial or first subscription still counts as the install's first one, so a later App Store or Google Play trial or subscription of that install is not sent to Meta as `StartTrial` or `Subscribe` either.

**Count each checkout once.** If your website or server also reports the checkout, with [`adto.track('purchase')`](/sdk/web/) or [`POST /api/v1/events`](/api/events-and-attribution/) (no `store`, or `web`), pass it the same `transaction_id` that RevenueCat sends for that purchase:

```js
adto.track('purchase', { revenue: 49.9, currency: 'EUR', order_id: 'A-1001', transaction_id: storeTransactionId });
```

With the same ID, the purchase counts once, as RevenueCat's row at RevenueCat's amount, whichever report arrives first, and a refund takes that amount back once. A report with another ID, or without one, counts a second time. Reports from installs of different apps are counted separately.

RevenueCat documents this ID only as the store's transaction identifier. Before you rely on it, make a test purchase and compare the ID your code sends with the one listed for RevenueCat's event in **Integrations → RevenueCat**.

A `RENEWAL` of a web subscription with `period_type` `TRIAL` is free time, not a new trial. If the subscriber is on a trial, the trial's end moves to the new date, and the first payment after it is the conversion. If the subscriber has already paid, the free time changes nothing, and the next payment is an ordinary renewal.

## Free trials

A purchase that starts a free trial is marked as a **trial start** and recorded at revenue 0. The first paid purchase after it in the same subscription is marked as a **trial conversion** and keeps its price. Reports and the Overview count them as **Trials** and **Trial conversions**, and **Purchases** counts purchases with positive revenue. A payment that converts a trial counts under both **Purchases** and **Trial conversions**. **Trial conversion rate** is the percent of trials that ended in the period and turned into a paid purchase. Trials still running are left out. A cancelled trial still ends on its end date. A late payment counts too, so the rate of a past period can still rise.

A trial ends on the date RevenueCat or Apple sent, or earlier if the subscriber paid or changed plan before it. Without a date, AdTo estimates how long the trial lasts: the most common length of your paid trials of that product, else of all your paid trials, else 7 days. A length is used once at least three paid trials had it.

The source determines how AdTo recognises a trial.

| Source | Trial start | Trial conversion |
|---|---|---|
| [RevenueCat](#revenuecat): App Store, Google Play and web | `period_type` `TRIAL` | `is_trial_conversion: true`, or the rule below |
| [App Store notifications](#app-store) and [store-verified purchases](#store-verified-app-store-purchases) | an offer whose `offerDiscountType` is `FREE_TRIAL` (on older payloads without it, an introductory offer at price 0) | the rule below |
| [Google Play notifications](#google-play) | not available: Play's notifications name no offer, so use RevenueCat to see Play trials | not available |
| `trackConversion` without a store-verified transaction | not available | the rule below when the store and subscription match |

A paid purchase converts a trial when the previous purchase in the same store and subscription was a trial start. Refunds and cancellations do not interrupt that sequence. A refund of a free trial start also counts 0, even if the refund arrived before AdTo learned about the trial. A later trial starts a new sequence. RevenueCat can also identify a paid conversion when AdTo never saw its start.

AdTo orders purchases by the provider's purchase time when available, including signed StoreKit transactions restored across requests. Otherwise it uses the time AdTo received the purchase. A late payment can move an inferred conversion to the earlier payment. Reports still date app submissions by receipt time and notifications by the purchase time the provider supplied.

[Apple’s price documentation](https://developer.apple.com/documentation/appstoreserverapi/price) says the price includes the offer discount and any consumable quantity. It makes no promise about the price field for a free trial. AdTo records a free trial at 0 whatever price Apple sends. When Apple supplies the original event, its metadata includes the offer type and payment mode, when available, as `offer_type` and `offer_discount_type`.

When both the store and RevenueCat report the same purchase, the trial mark either one gives is kept. For earlier purchases, AdTo reads retained RevenueCat metadata and applies the same previous-purchase rule. A trial start cannot be recovered from metadata already cleared by retention.

## One currency

Every total in the dashboard is in your account's revenue currency. A new account starts in the currency of the country it was opened from (EGP from Egypt), or EUR when that country is not known, and an owner can change it in [Settings](/dashboard/settings/#revenue-currency). Each amount is converted with the euro rate of its day: the European Central Bank's reference rate for the 30 currencies it publishes, and the [exchange-api](https://github.com/fawazahmed0/exchange-api) feed's for every other current ISO 4217 currency but one, 124 of them, such as the Egyptian pound (EGP) or the Saudi riyal (SAR). The rate is the one published on that day, or the last one before it (the ECB skips weekends and holidays). The event keeps the amount and currency you sent; only the totals are converted.

The server fetches the rates once a day. An amount in a currency whose rate it does not have yet counts as 0 until the next daily run converts it. A currency with no rate at all never converts: the Syrian pound (SYP), left out because the feed's rate for it is about a hundred times other sources', and codes that are no longer currencies, such as BGN since Bulgaria adopted the euro. Changing the revenue currency converts every stored amount again.

## What the server stores

| Field | From |
|---|---|
| `transaction_id`, `original_transaction_id` | `transactionId`, `originalTransactionId`, up to 128 characters each. Send the full Play token as `originalTransactionId`. |
| `product_id` | `productId` |
| `store` | `app_store`, `play` or `web` |
| `purchase_type` | `one_time` or `subscription` |
| `quantity` | 1 to 10000 |
| `transaction_type` | `purchase`, `refund` or `cancel` |
| `revenue_base` | The amount in the revenue currency, filled by the server |
| `source` | `store` when a verified StoreKit 2 transaction or a store notification vouches for the row |

The wire format is on [Events and attribution](/api/events-and-attribution/).
