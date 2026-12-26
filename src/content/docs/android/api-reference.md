---
title: API reference
description: Every public class, function, property and enum value of app.adto:adto-android, the Android SDK for apps written in Kotlin or Java.
sidebar:
  order: 10
---

This is the public API of `app.adto:adto-android` `1.0.0-beta.1`. It is a beta, so it can still change. The guide is on [Android (Kotlin and Java)](/android/).

Everything is in the package `app.adto`. Signatures are in Kotlin. In Java, read a property `name` with `getName()`, or `isName()` when the name starts with `is`, and use the callback forms in place of `suspend` functions. Every enum has `values()` and `valueOf(String)`, and in Kotlin `entries`. The classes that the SDK gives back have no public constructor to use: `AdtoConfig`, `AdtoUser`, `AdtoConversion` and `AdtoLinkRequest` are made with their `Builder`.

## Adto

`object Adto`. In Java its functions are static. Every function can be called from any thread, returns at once or suspends, and works in the order of the calls. `setEnabled`, `getAttributionData`, `createLink`, `createReferralLink` and `resolveLink` can fail with an [`AdtoError`](#adtoerror), and always do before `initialize`. The other calls never fail. Before `initialize`, `isEnabled` gives `false`, `getInitialLink` and `handleUrl` give `null`, `diagnostics` says that the SDK is not started, and the rest do nothing.

### Start

```kotlin
fun initialize(context: Context, config: AdtoConfig)
```

Call once, in `Application.onCreate`. Returns at once and never throws. Problems show in `diagnostics`.

### Consent

```kotlin
suspend fun setEnabled(enabled: Boolean)
fun setEnabled(enabled: Boolean, completion: AdtoCompletion?)
suspend fun isEnabled(): Boolean
fun isEnabled(callback: AdtoCallback<Boolean>)
```

`setEnabled` turns collection on or off and saves the choice. It fails with an `AdtoError` if an opt-out could not be saved or finished, or if a yes could not delete the events from before it. The SDK tries that again when the user comes back to the running app. A yes also fails while an earlier opt-out is not finished: call `setEnabled(true)` again later. Cancelling the caller does not take the choice back.

### Customers and events

```kotlin
fun identify(user: AdtoUser)
suspend fun logout()
fun logout(completion: AdtoCompletion?)
fun trackEvent(name: String, data: Map<String, Any?>? = null)
fun trackConversion(conversion: AdtoConversion)
fun trackScreenView(name: String, params: Map<String, Any?>? = null)
suspend fun flush()
fun flush(completion: AdtoCompletion?)
```

- `identify` names the signed-in customer. A repeat with the same values sends nothing, except the first one after `setEnabled(true)` turned collection on.
- `logout` forgets the customer, then sends what is queued. It ends when that send has ended, and never with an error.
- `trackEvent` data may hold strings, numbers, booleans, dates, enums, lists and maps. Anything else is left out. It is copied before the call returns. An event with data that is too large is not sent.
- `trackScreenView` params may hold strings, numbers and booleans.
- `flush` sends queued events now.

In Java the `data` and `params` arguments can be left out.

### Links

```kotlin
val linkClicks: Flow<AdtoLinkClick>
fun addLinkClickListener(listener: AdtoListener<AdtoLinkClick>): AdtoCancellable
fun onNewIntent(intent: Intent?)
suspend fun getInitialLink(): AdtoLinkClick?
fun getInitialLink(callback: AdtoCallback<AdtoLinkClick?>)
suspend fun handleUrl(url: String): AdtoLinkClick?
fun handleUrl(url: String, callback: AdtoCallback<AdtoLinkClick?>)
```

| Member | Notes |
|---|---|
| `linkClicks` | Links that open the app. A link that arrived up to 60 seconds before the first collector goes to that collector only. |
| `addLinkClickListener` | The same links, on the main thread. Cancel it when its screen is destroyed. |
| `onNewIntent` | Call from `Activity.onNewIntent`. Launch links need no call. |
| `getInitialLink` | The link that started the app, or `null`. The answer can take until the app has shown its first screen. |
| `handleUrl` | A link tapped inside the app, counted as an open and not as a click. `null` if it is not an AdTo link. Your link listeners get it too, with `inApp` set. It can wait for the first screen. At most 50 links wait, then the oldest one is dropped and answered with `null`. |

### Install

```kotlin
val installs: Flow<AdtoInstall>
fun addInstallListener(listener: AdtoListener<AdtoInstall>): AdtoCancellable
val currentInstall: AdtoInstall?
suspend fun getAttributionData(): AdtoInstall?
fun getAttributionData(callback: AdtoCallback<AdtoInstall?>)
```

| Member | Notes |
|---|---|
| `installs` | The server's answer about this install, with the deferred link if there is one. A new collector first gets the current answer. |
| `addInstallListener` | The same answers, on the main thread. |
| `currentInstall` | The last answer of `installs` in this process. |
| `getAttributionData` | From memory or the server. `null` if the server knows no install. While collection is off the server is not asked. It needs no screen and does not wait for the registration: until the install is registered it gives `null`, or the answer about an earlier install on this phone. It fails when the server cannot be reached, refuses, or gives an answer that cannot be read, and when the SDK has not started. |

### Link management

```kotlin
suspend fun createLink(request: AdtoLinkRequest): AdtoLink
fun createLink(request: AdtoLinkRequest, callback: AdtoCallback<AdtoLink>)
suspend fun createReferralLink(customerId: String, campaign: String? = null): AdtoLink
fun createReferralLink(customerId: String, campaign: String?, callback: AdtoCallback<AdtoLink>)
suspend fun resolveLink(username: String, slug: String): AdtoLinkResolution
fun resolveLink(username: String, slug: String, callback: AdtoCallback<AdtoLinkResolution>)
```

`createLink` needs an SDK key with links:write, else it fails with `statusCode` 403. `createReferralLink` gives the customer's link for inviting others. Each customer has one: `campaign` is used only when the first call makes it. `resolveLink` reads what AdTo knows about a link.

### Diagnostics

```kotlin
suspend fun diagnostics(): AdtoDiagnostics
fun diagnostics(callback: AdtoCallback<AdtoDiagnostics>)
```

What is set up wrongly: start errors, key, package, link domains. It never fails and sends nothing, so it works while collection is off. It compares the app with the settings that the SDK last got from the server, and says so when there are none.

## Callbacks and listeners

`AdtoCallback<T>` gets the answer of one call on the main thread. One of the two functions is called, once.

```kotlin
interface AdtoCallback<in T> {
    fun onSuccess(value: T)
    fun onError(error: AdtoError)
}
```

`AdtoCompletion` is the same for calls that give nothing back.

```kotlin
interface AdtoCompletion {
    fun onComplete()
    fun onError(error: AdtoError)
}
```

`AdtoListener<T>` gets every value of its kind, on the main thread. `AdtoCancellable` stops it.

```kotlin
fun interface AdtoListener<T> {
    fun onEvent(value: T)
}

fun interface AdtoCancellable {
    fun cancel()
}
```

## AdtoConfig

`class AdtoConfig`. Make it with `AdtoConfig.Builder(apiKey)`, set what you need and call `build()`. Each builder function returns the builder.

| Property | Builder function | Default | Meaning |
|---|---|---|---|
| `apiKey: String` | `Builder(apiKey: String)` | required | An SDK key (`adto_pub_…`). Spaces and line ends are trimmed. Never ship the account key (`adto_…`): it can delete links. |
| `enabled: Boolean` | `enabled(value: Boolean)` | `true` | Whether collection is on until the app calls `setEnabled`. A choice saved there wins from then on. |
| `baseUrl: String?` | `baseUrl(value: String?)` | `null` | The API's address, when it is not AdTo's own. With `http://` the SDK starts only for a server on your own computer. |
| `linkRootDomain: String?` | `linkRootDomain(value: String?)` | `null` | The domain that links are under. `null` is `adto.app`, or the host of `baseUrl` when that is set. |
| `linkDomains: List<String>` | `linkDomains(value: List<String>)` | empty | Your own link domains, such as `go.example.com`. |
| `collect: Set<AdtoCollection>?` | `collect(value: Set<AdtoCollection>?)` | `null` | Exactly what this build collects, whatever the dashboard says. |
| `persistDeviceId: Boolean` | `persistDeviceId(value: Boolean)` | `true` | No effect on Android, where the device id survives a reinstall by itself. |
| `installReferrerTimeoutMs: Long` | `installReferrerTimeoutMs(value: Long)` | `5000` | How long the first registration waits for the stores' install referrers. One that comes later is still sent. |
| `fbAppId: String?` | `fbAppId(value: String?)` | `null` | Your Facebook App ID, for Meta's install referrer. `null` is the one saved in the dashboard. |
| `environment: AdtoEnvironment?` | `environment(value: AdtoEnvironment?)` | `null` | Which environment the key should belong to. Only a check: `diagnostics` warns. |
| `debugLogging: Boolean` | `debugLogging(value: Boolean)` | `false` | Prints what the SDK does to the log. |

`toString()` shows only the start of the key.

## AdtoCollection

`enum class AdtoCollection`

| Value | What the SDK may collect |
|---|---|
| `DEVICE_TIER` | The device id (`ANDROID_ID`), model, manufacturer, processor, system build, screen, connection type and carrier, and whether dark mode and reduced motion are on. |
| `OEM_REFERRERS` | The install referrers of the Huawei, Samsung, Xiaomi and vivo stores. Google Play's is always read. |

With `collect` left `null`: the device tier, and the store referrers unless the dashboard turns them off.

## AdtoEnvironment

`enum class AdtoEnvironment`: `LIVE` (what release builds report to) and `TEST` (for debug builds; its installs, events and links stay out of the live numbers).

## AdtoUser

`class AdtoUser`. Make it with `AdtoUser.Builder(customerId: String)`, your own id of the user, then `build()`. `toString()` leaves out who it is.

| Property | Builder function |
|---|---|
| `customerId: String` | `Builder(customerId: String)` |
| `name: String?` | `name(value: String?)` |
| `email: String?` | `email(value: String?)` |
| `phone: String?` | `phone(value: String?)` |
| `gender: AdtoGender?` | `gender(value: AdtoGender?)` |
| `signInMethod: AdtoSignInMethod?` | `signInMethod(value: AdtoSignInMethod?)` |

## AdtoGender

`enum class AdtoGender`: `FEMALE`, `MALE`.

## AdtoSignInMethod

`enum class AdtoSignInMethod`: how a customer signed up or signed in: `EMAIL` (email and password), `GOOGLE`, `APPLE`, `FACEBOOK`, `GITHUB`, `PHONE`, `GUEST` (a guest or anonymous account), `OTHER`.

## AdtoConversion

`class AdtoConversion`: a purchase, renewal, refund or cancellation, for `trackConversion`. Make it with `AdtoConversion.Builder(revenue: Double)`, then `build()`. For a refund, `revenue` is the amount that was given back.

| Property | Builder function | Notes |
|---|---|---|
| `revenue: Double` | `Builder(revenue: Double)` | The amount in `currency`. |
| `currency: String?` | `currency(value: String?)` | An ISO 4217 code, such as `EUR`. |
| `eventName: String?` | `eventName(value: String?)` | Default: `purchase`, or the transaction type. |
| `productId: String?` | `productId(value: String?)` | |
| `transactionId: String?` | `transactionId(value: String?)` | The store's id. With it, a purchase reported twice counts once. |
| `originalTransactionId: String?` | `originalTransactionId(value: String?)` | On Google Play: the whole purchase token (`purchase.purchaseToken`). It stays the same across renewals, and AdTo finds the purchase by it. |
| `store: AdtoStore?` | `store(value: AdtoStore?)` | |
| `purchaseType: AdtoPurchaseType?` | `purchaseType(value: AdtoPurchaseType?)` | |
| `quantity: Int?` | `quantity(value: Int?)` | |
| `transactionType: AdtoTransactionType` | `transactionType(value: AdtoTransactionType)` | Default: `PURCHASE`. |
| `metadata: Map<String, Any?>?` | `metadata(value: Map<String, Any?>?)` | What `trackEvent` takes, copied like it. |

## AdtoStore

`enum class AdtoStore`: `APP_STORE`, `PLAY` (Google Play).

## AdtoPurchaseType

`enum class AdtoPurchaseType`: `ONE_TIME`, `SUBSCRIPTION`.

## AdtoTransactionType

`enum class AdtoTransactionType`: `PURCHASE`, `REFUND` (its revenue is subtracted), `CANCEL` (a subscription that will not renew; counts no revenue).

## AdtoLinkClick

`class AdtoLinkClick`: a link that opened the app, or that the app passed to `handleUrl`.

```kotlin
val originalUrl: String
val slug: String
val username: String
val receivedAt: Date
val error: AdtoError?
val linkResolution: AdtoLinkResolution?
val inApp: Boolean
val isResolved: Boolean
val targetUrl: String?
val linkType: String?
val clickParams: AdtoClickParams?
```

`username` is empty when a link on your own domain came before the SDK knew the account. `linkResolution` is `null` while collection is off, or when no answer came in time. `isResolved` is true when it is there and `error` is `null`. `targetUrl` and `linkType` are the `target` and `type` of the resolution. `clickParams` is `null` when the address has none.

## AdtoClickParams

`class AdtoClickParams`: what the address of a tapped link carried.

```kotlin
val deepLink: String?    // adto_deeplink: the route to open
val label: String?       // adto_label
val campaign: String?    // adto_campaign
val adgroup: String?     // adto_adgroup
val creative: String?    // adto_creative
val tracker: String?     // adto_tracker
val query: Map<String, String>?
```

`query` holds the address's other parameters: at most 20, of at most 256 characters each. Links should not carry personal data. See [URL parameters](/links/url-parameters/#your-own-parameters).

## AdtoLinkResolution

`class AdtoLinkResolution`: what AdTo knows about a link.

```kotlin
val id: String
val slug: String
val target: String?          // Where the link leads without the app; null: the app's fallback.
val url: String              // The full address of the link.
val type: String             // permanent or temporary
val createdAt: Date
val clickCount: Long?        // Permanent links only.
val expiresAt: Date?
val ttlSeconds: Long?        // Temporary links only.
val metadata: Map<String, Any?>?   // Whole numbers are Long, others Double.
val iosDeepLinkPath: String?
val androidDeepLinkPath: String?
val deepLinkPath: String?    // The Android one, else the iOS one.
val isPermanent: Boolean
val isTemporary: Boolean
```

## AdtoInstall

`class AdtoInstall`: AdTo's answer about this install.

```kotlin
val matched: Boolean
val type: String
val matchSource: String?
val referrerSource: String?
val matchConfidence: String?
val fraudFlags: List<String>
val username: String?
val slug: String?
val installId: String?
val clickedAt: Date?
val link: AdtoInstallLink?
val customParameters: Map<String, Any?>?
val clickParams: AdtoClickParams?
val deepLink: String?
val routing: AdtoDeferredRoute?
val replayed: Boolean
val isReinstall: Boolean
val installState: String?
val countedAs: String?
val claim: String?
val claimReason: String?
val lastOpen: AdtoAppOpen?
val appleSearchAds: AdtoAppleSearchAds?
val network: AdtoAdNetwork?
```

| Property | Meaning |
|---|---|
| `matched` | A link gets the credit for the install. `matchConfidence` is then `guaranteed` or `high`. |
| `type` | `organic` or `non-organic`. |
| `matchSource` | `referrer`, `clipboard` or `fingerprint`. `null` for an organic install. |
| `referrerSource` | Whose referrer it was: `google_play`, `huawei`, `samsung`, `xiaomi`, `vivo` or `meta`. |
| `matchConfidence` | `guaranteed`, `high`, `medium` or `low`. |
| `fraudFlags` | The [fraud rules](/start/fraud-rules/) the install hit. Empty when clean. |
| `username`, `slug` | The credited link. |
| `installId` | AdTo's id of the install. |
| `link` | The link that brought the install. |
| `customParameters` | The link's own data. Whole numbers are `Long`, others `Double`. |
| `clickParams`, `deepLink` | What the tapped address carried, and the route it named. |
| `routing` | Where to take the user. Can be there without credit, when `matched` is `false`. |
| `replayed` | The server had registered this install before. |
| `isReinstall` | The app was on this phone before. |
| `installState` | What the SDK saw: `install`, `reinstall` or `update`. |
| `countedAs` | What AdTo's reports count it as. |
| `claim`, `claimReason` | For a referrer that came after the registration: `upgraded`, `unchanged` or `rejected`, and why. |
| `lastOpen` | The last link that opened the installed app. |
| `appleSearchAds` | Only for an install on iOS. |
| `network` | The ad network that has the install. `null` when none was asked. |

## AdtoInstallLink

`class AdtoInstallLink`

```kotlin
val slug: String
val target: String?
val url: String
val createdAt: Date
val metadata: Map<String, Any?>?
val referrerCustomerId: String?
```

`referrerCustomerId` is the customer who invited this user. Use it for a screen, and pay rewards from your server.

## AdtoDeferredRoute

`class AdtoDeferredRoute`: where to take a new user.

```kotlin
val username: String?
val slug: String?
val deepLink: String?
val clickParams: AdtoClickParams?
val confidence: String?     // guaranteed, high or medium
val clickedAt: Date?
```

## AdtoAppOpen

`class AdtoAppOpen`: a link that opened the installed app.

```kotlin
val username: String
val slug: String
val clickId: String?
val openedAt: Date
```

## AdtoAppleSearchAds

`class AdtoAppleSearchAds`: Apple Ads' record of an install.

```kotlin
val status: String          // pending, resolved, no_attribution, invalid or expired
val attribution: Boolean?   // null while Apple has not answered
val resolvedAt: Date?
val orgId: Long?
val campaignId: Long?
val adGroupId: Long?
val keywordId: Long?
val adId: Long?
val conversionType: String?   // Download, Redownload or PreOrder
val claimType: String?        // Click or Impression
val clickDate: String?        // As Apple writes it.
val impressionDate: String?
val countryOrRegion: String?
val supplyPlacement: String?
```

## AdtoAdNetwork

`class AdtoAdNetwork`: which ad network has an install.

```kotlin
val status: String                 // pending until every network has answered, then resolved
val touch: AdtoAdNetworkTouch?     // null when a link has the install, or nobody does
```

## AdtoAdNetworkTouch

`class AdtoAdNetworkTouch`: the ad that a network says led to an install. The ids are the network's own.

```kotlin
val network: String          // apple_ads or meta
val kind: String             // click or view
val touchedAt: Date?
val campaignId: String?
val campaignName: String?
val adGroupId: String?
val adGroupName: String?
val adId: String?
val adName: String?
val publisher: String?       // The app the ad ran in, such as instagram.
val placement: String?       // The place in it, such as instagram_reels.
val claimId: String?
```

## AdtoLinkRequest

`class AdtoLinkRequest`: a link to create, for `createLink`. Make it with `AdtoLinkRequest.Builder(slug: String)`, then `build()`.

| Property | Builder function | Notes |
|---|---|---|
| `slug: String` | `Builder(slug: String)` | The last part of the link's address. |
| `target: String?` | `target(value: String?)` | Where a visitor without the app goes when nothing else says more. Default: the app's fallback address. |
| `metadata: Map<String, Any?>?` | `metadata(value: Map<String, Any?>?)` | Your own data, given to the app with the install or the opened link. |
| `appId: String?` | `appId(value: String?)` | Default: this app, or the account's first one when AdTo does not know this app. |
| `iosDeepLinkPath: String?` | `iosDeepLinkPath(value: String?)` | The route in the iOS app, such as `products/42`. |
| `androidDeepLinkPath: String?` | `androidDeepLinkPath(value: String?)` | The route in the Android app. |
| `iosRedirectUrl: String?` | `iosRedirectUrl(value: String?)` | Where an iPhone or iPad without the app goes. |
| `androidRedirectUrl: String?` | `androidRedirectUrl(value: String?)` | Where an Android phone without the app goes. |
| `fallbackUrl: String?` | `fallbackUrl(value: String?)` | Where a computer goes. |
| `ogTitle: String?` | `ogTitle(value: String?)` | The title of the link's preview. |
| `ogDescription: String?` | `ogDescription(value: String?)` | The text of the preview. |
| `ogImageUrl: String?` | `ogImageUrl(value: String?)` | The image of the preview. |
| `label: String?` | `label(value: String?)` | Your own names for reports. |
| `campaign: String?` | `campaign(value: String?)` | |
| `adgroup: String?` | `adgroup(value: String?)` | |
| `creative: String?` | `creative(value: String?)` | |

`createLink` fails when the whole link is larger than 1 MB, or when the metadata is nested too deep.

## AdtoLink

`class AdtoLink`: a link that `createLink` or `createReferralLink` gave.

```kotlin
val id: String
val slug: String
val target: String?
val url: String
val appId: String?
val clickCount: Long
val createdAt: Date
val updatedAt: Date?
val metadata: Map<String, Any?>?
val ogTitle: String?
val ogDescription: String?
val ogImageUrl: String?
val iosDeepLinkPath: String?
val androidDeepLinkPath: String?
val iosRedirectUrl: String?
val androidRedirectUrl: String?
val fallbackUrl: String?
val label: String?
val campaign: String?
val adgroup: String?
val creative: String?
val referrerCustomerId: String?
val iosTapToStore: Boolean?
val mobileInterstitial: Boolean?
val appendClickId: Boolean?
val forwardQuery: Boolean?
val createdVia: String?
val templateId: String?
val utmSource: String?
val utmMedium: String?
val utmCampaign: String?
val utmTerm: String?
val utmContent: String?
val externalId: String?
val expiresAt: Date?
val expiredUrl: String?
val disabledAt: Date?
val disabledReason: String?
val archivedAt: Date?
val deletedAt: Date?
```

| Property | Meaning |
|---|---|
| `url` | The full address, ready to share. |
| `appId` | The app it belongs to. `null` for the account's first app. |
| `referrerCustomerId` | For a referral link: the customer it belongs to. |
| `iosTapToStore`, `mobileInterstitial`, `appendClickId`, `forwardQuery` | The link's own settings. `null` follows the app's setting. |
| `createdVia` | `dashboard`, `api`, `sdk` or `mcp`. |
| `expiredUrl` | Where the link leads once it has expired. |
| `disabledAt`, `disabledReason` | Paused since then, and why. |
| `archivedAt` | Filed away in the dashboard. The link still works. |

The other properties have the meaning of the same [link field](/api/links/).

## AdtoDiagnostics

`class AdtoDiagnostics`

```kotlin
val startErrors: List<String>   // Why the SDK did not start, or not as it should.
val warnings: List<String>      // Where the app's set-up does not match the dashboard.
val isOk: Boolean               // Both are empty.
```

## AdtoError

`class AdtoError : Exception`.

```kotlin
val type: AdtoError.Type
val message: String
val statusCode: Int?        // The HTTP status, when the server answered.
val code: String?           // The server's name for the reason, such as rate_limited.
val requestId: String?      // Quote it when you report a problem.
val details: Map<String, Any?>?   // The server's error fields, and retry_after_ms.
```

`toString()` gives the message with the status, the code and the request id.

### AdtoError.Type

`enum class Type`. Later versions may add values, so have an `else` in a `when`, and a `default` in a `switch`.

| Value | Meaning |
|---|---|
| `API` | The server refused the request. |
| `NETWORK` | The server could not be reached, or did not answer in time. |
| `CONFIGURATION` | The SDK has not started, could not save a choice, or was given a link whose data it cannot send. |
| `LINK_RESOLUTION` | A link could not be read. |
| `UNKNOWN` | Something else. |
