---
title: API reference
description: Every public type, method, property and case of AdtoSDK, the iOS SDK for apps written in Swift.
sidebar:
  order: 10
---

This is the public API of `AdtoSDK` `1.0.0-beta.2`. It is a beta, so it can still change. The guide is on [iOS (Swift)](/ios/).

`import AdtoSDK` gives everything below. All public types are `Sendable`. The model structs are also `Equatable`, apart from `AdtoConfig`. The enums are `Equatable`, and all of them except `AdtoValue` are `Hashable`. You cannot create the structs that the SDK gives back: only `AdtoConfig` and `AdtoLinkRequest` have a public `init`.

## Adto

`final class Adto`. Use the one instance, `Adto.shared`. It is not available in app extensions. Every method can be called from any thread, and calls take effect in the order in which they were made.

```swift
static let shared: Adto
```

Calls marked `throws` fail with an [`AdtoError`](#adtoerror), also before `initialize`. Calls that give nothing back and are not `throws` are dropped before `initialize`, with one warning in the console.

### Start

```swift
func initialize(_ config: AdtoConfig)
```

Call once, when the app starts. Returns at once and never throws. Problems show in `diagnostics()`.

### Consent

```swift
func setEnabled(_ enabled: Bool) async throws
func isEnabled() async -> Bool
```

`setEnabled` turns collection on or off and saves the choice. It throws if an opt-out could not be saved or finished, or if a yes could not delete the events from before it. The SDK tries that again when the user comes back to the running app. A yes also fails while an earlier opt-out is not finished: call `setEnabled(true)` again later. The choice counts also when the caller's task is cancelled.

### Customers and events

```swift
func identify(
  customerId: String, name: String? = nil, email: String? = nil, phone: String? = nil,
  gender: AdtoGender? = nil, signInMethod: AdtoSignInMethod? = nil)
func logout() async
func trackEvent(_ name: String, data: [String: AdtoValue] = [:])
func trackConversion(
  revenue: Double, currency: String? = nil, eventName: String? = nil, productId: String? = nil,
  transactionId: String? = nil, originalTransactionId: String? = nil, store: AdtoStore? = nil,
  purchaseType: AdtoPurchaseType? = nil, quantity: Int? = nil, appStoreJWS: String? = nil,
  transactionType: AdtoTransactionType = .purchase, metadata: [String: AdtoValue] = [:])
func trackScreenView(_ name: String, params: [String: AdtoValue] = [:])
func flush() async
```

- `identify` names the signed-in customer. A repeat with the same values sends nothing, except the first one after `setEnabled(true)` turned collection on.
- `logout` forgets the customer, then sends what is queued. It returns when that send has ended.
- `trackConversion` records a purchase, renewal, refund or cancel. With `transactionId` and `store`, the same purchase counts once. `originalTransactionId` names the first purchase of a renewal or refund. `appStoreJWS` is a StoreKit 2 `jwsRepresentation`, which the server checks.
- `flush` sends queued events now.

### Links

```swift
var linkClicks: AsyncStream<AdtoLinkClick> { get }
func receive(_ url: URL)
@MainActor func receive(_ connectionOptions: UIScene.ConnectionOptions)
@MainActor func receive(_ userActivity: NSUserActivity)
@MainActor func receive(_ urlContexts: Set<UIOpenURLContext>)
func getInitialLink() async -> AdtoLinkClick?
func handleUrl(_ url: URL) async -> AdtoLinkClick?
```

| Member | Notes |
|---|---|
| `linkClicks` | Links that open the app. Each read gives a new stream. Read each one in one loop until its task is cancelled: a stream you keep but no longer read is still a listener. |
| `receive(_ url:)` | Call from SwiftUI's `onOpenURL`. |
| `receive(_ connectionOptions:)` | Call from `scene(_:willConnectTo:options:)`. |
| `receive(_ userActivity:)` | Call from `scene(_:continue:)`. |
| `receive(_ urlContexts:)` | Call from `scene(_:openURLContexts:)`. |
| `getInitialLink` | The link that started the app, or `nil`. It does not return in a process that never shows a screen, unless the caller's task is cancelled. |
| `handleUrl` | A link tapped inside the app, counted as an open and not as a click. `nil` if it is not an AdTo link. An open `linkClicks` stream gets it too, with `inApp` set. It waits for the first screen. At most 50 links wait, then the oldest one is dropped and its call gets `nil`. |

### Install

```swift
var installs: AsyncStream<AdtoInstall> { get }
var currentInstall: AdtoInstall? { get async }
func getAttributionData() async throws -> AdtoInstall?
```

| Member | Notes |
|---|---|
| `installs` | The server's answer about this install, with the deferred link if there is one. A new stream first gets the current answer. |
| `currentInstall` | The last answer of `installs` in this launch, or `nil` when there was none yet. |
| `getAttributionData` | From memory or the server. `nil` if the server knows no install. While collection is off the server is not asked. It does not wait for the registration: until the install is registered it gives `nil`, or the answer about an earlier install on this phone. Throws `AdtoError`, or `CancellationError` when the caller's task is cancelled. |

### Link management

```swift
func createLink(_ request: AdtoLinkRequest) async throws -> AdtoLink
func createReferralLink(customerId: String, campaign: String? = nil) async throws -> AdtoLink
func resolveLink(username: String, slug: String) async throws -> AdtoLinkResolution
```

`createLink` needs an SDK key with links:write, else it throws with `statusCode` 403. `createReferralLink` gives the customer's link for inviting others. Each customer has one: `campaign` is used only when the first call makes it. `resolveLink` reads where a link leads, without counting a click. All three throw `AdtoError`, or `CancellationError` when the caller's task is cancelled. A cancelled `createLink` can still have made the link.

### Diagnostics

```swift
func diagnostics() async -> AdtoDiagnostics
```

What is set up wrongly: start errors, key, bundle ID, URL scheme, link domains. It sends nothing, so it works while collection is off. It compares the app with the settings that the SDK last got from the server, and says so when there are none. If they are on their way it waits up to 2.5 seconds.

## AdtoConfig

`struct AdtoConfig`

```swift
init(apiKey: String, enabled: Bool = true)

var apiKey: String
var enabled: Bool
var baseUrl: String?
var linkRootDomain: String?
var linkDomains: [String]
var collect: Set<AdtoCollection>?
var persistDeviceId: Bool
var environment: AdtoEnvironment?
var debugLogging: Bool
```

| Property | Default | Meaning |
|---|---|---|
| `apiKey` | required | An SDK key (`adto_pub_…`). Never ship the account key (`adto_…`): it can delete links. |
| `enabled` | `true` | Whether collection starts on. A choice made with `setEnabled` wins on later launches. |
| `baseUrl` | `nil` | The API's address. `nil` is `https://api.adto.app`. With `http://` the SDK starts only for a server on your own computer. |
| `linkRootDomain` | `nil` | The domain under which each account has its links. `nil` is `adto.app`, or the host of `baseUrl` when that is set. |
| `linkDomains` | `[]` | Your own link domains, such as `go.example.com`. |
| `collect` | `nil` | What this app collects. A set is exact: what it leaves out is never collected. |
| `persistDeviceId` | `true` | Keeps the device id in the Keychain, so it is the same after a reinstall. Only counts when `.deviceTier` is collected. |
| `environment` | `nil` | The environment the key should belong to. Only a check: `diagnostics()` warns. |
| `debugLogging` | `false` | Prints what the SDK does. Warnings are printed in any case. |

## AdtoCollection

`enum AdtoCollection`

```swift
case deviceTier            // Device id, model, screen, network type, display settings.
case pasteboard            // A copied AdTo link, read until the install is registered.
case appleSearchAdsToken   // The Apple Ads attribution token.
```

With `collect` left `nil`: the device tier is on, the pasteboard follows the dashboard (else on), and [Apple Ads](/dashboard/apps/#apple-ads) follows the dashboard (else on), for new installs only. `1.0.0-beta.1` and builds that set `collect` require `.appleSearchAdsToken` in the list. AdTo ignores the token when the switch is off.

## AdtoEnvironment

`enum AdtoEnvironment`

```swift
case live   // The account itself.
case test   // Its test environment, which stays out of the live numbers.
```

## AdtoLinkClick

`struct AdtoLinkClick`: a link that opened the app, or that the app passed to `handleUrl`.

```swift
let originalUrl: String
let slug: String
let username: String
let receivedAt: Date
let error: AdtoError?
let linkResolution: AdtoLinkResolution?
let inApp: Bool
var isResolved: Bool { get }
var clickParams: AdtoClickParams? { get }
```

`username` is empty when a link on your own domain came before the SDK knew the account. `linkResolution` is `nil` when the server did not answer in time, or while collection is off. `isResolved` is true when it is there and `error` is `nil`. `clickParams` is `nil` when the address has none.

## AdtoClickParams

`struct AdtoClickParams`: what the address of a tapped link carried.

```swift
let deepLink: String?    // adto_deeplink: a place in the app, such as voucher?code=X
let label: String?       // adto_label
let campaign: String?    // adto_campaign
let adgroup: String?     // adto_adgroup
let creative: String?    // adto_creative
let tracker: String?     // adto_tracker
let query: [String: String]?
```

`query` holds the link's other parameters, which survive the install. It leaves out `utm_*`, keeps at most 20 of them and 2 KB, and drops a value over 256 characters. Links should not carry personal data. See [URL parameters](/links/url-parameters/#your-own-parameters).

## AdtoLinkResolution

`struct AdtoLinkResolution`: where a link leads.

```swift
let id: String
let slug: String
let target: String?        // The link's own web address. nil: the app's.
let url: String            // The link itself.
let type: String           // permanent or temporary
let createdAt: Date
let clickCount: Int?       // Permanent links only.
let expiresAt: Date?
let ttlSeconds: Int?       // Temporary links only.
let metadata: [String: AdtoValue]?
let iosDeepLinkPath: String?
let androidDeepLinkPath: String?
var deepLinkPath: String? { get }   // The iOS one, else the Android one.
```

## AdtoInstall

`struct AdtoInstall`: what the server says about this install.

```swift
let matched: Bool
let type: String
let matchSource: String?
let referrerSource: String?
let matchConfidence: String?
let fraudFlags: [String]
let username: String?
let slug: String?
let installId: String?
let clickedAt: Date?
let link: AdtoInstallLink?
let customParameters: [String: AdtoValue]?
let clickParams: AdtoClickParams?
let deepLink: String?
let routing: AdtoDeferredRoute?
let replayed: Bool
let isReinstall: Bool
let installState: String?
let countedAs: String?
let claim: String?
let claimReason: String?
let appleSearchAds: AdtoAppleSearchAds?
let network: AdtoAdNetwork?
let lastOpen: AdtoAppOpen?
```

| Property | Meaning |
|---|---|
| `matched` | A link brought the install, sure enough to count. `matchConfidence` is then `guaranteed` or `high`. |
| `type` | `organic` or `non-organic`. |
| `matchSource` | `referrer`, `clipboard` or `fingerprint`. |
| `referrerSource` | Which store or network named the link, when `matchSource` is `referrer`. |
| `matchConfidence` | `guaranteed`, `high`, `medium` or `low`. |
| `fraudFlags` | The [fraud rules](/start/fraud-rules/) the install broke. Usually empty. |
| `username`, `slug` | The credited link. |
| `installId` | AdTo's id of the install. |
| `clickedAt` | When the link was tapped. |
| `link` | The link that brought the install. |
| `customParameters` | The data saved with the link. |
| `clickParams`, `deepLink` | What the tapped address carried, and the place in the app it named. |
| `routing` | Where to take a new user. Also there when the match is too unsure to count, so `matched` can be `false`. |
| `replayed` | The server had this install already and repeats its answer. |
| `isReinstall` | The device had the app before. |
| `installState` | What the SDK reported: `install`, `reinstall` or `update`. |
| `countedAs` | What it counts as in the reports. A reinstall after a long time counts as `install`, while `isReinstall` stays `true`. |
| `claim`, `claimReason` | After a late signal: `upgraded`, `unchanged` or `rejected`, and why it changed nothing. |
| `appleSearchAds` | Apple's answer, when the app collects the Apple Ads token. |
| `network` | Which ad network has the install. `nil` when none was asked. |
| `lastOpen` | The last link that opened the app after the install. |

## AdtoInstallLink

`struct AdtoInstallLink`

```swift
let slug: String
let target: String?
let url: String
let createdAt: Date
let metadata: [String: AdtoValue]?
let referrerCustomerId: String?
```

`referrerCustomerId` is the customer who invited this user. Show it on a screen, and give rewards from your server with the `referral.converted` [webhook](/api/webhooks/).

## AdtoDeferredRoute

`struct AdtoDeferredRoute`: where to take a new user.

```swift
let username: String?
let slug: String?
let deepLink: String?
let clickParams: AdtoClickParams?
let confidence: String?     // guaranteed, high or medium
let clickedAt: Date?
```

## AdtoAppOpen

`struct AdtoAppOpen`: a link that opened the installed app.

```swift
let username: String
let slug: String
let clickId: String?
let openedAt: Date
```

## AdtoAppleSearchAds

`struct AdtoAppleSearchAds`: Apple's answer about an install. The ids are those of the Apple Ads reports.

```swift
let status: String          // pending, resolved, no_attribution, invalid or expired
let attribution: Bool?      // nil until Apple has answered
let resolvedAt: Date?
let orgId: Int?
let campaignId: Int?
let adGroupId: Int?
let keywordId: Int?
let adId: Int?
let conversionType: String?   // Download, Redownload or PreOrder
let claimType: String?        // Click or Impression
let clickDate: String?        // As Apple writes it.
let impressionDate: String?
let countryOrRegion: String?
let supplyPlacement: String?
```

## AdtoAdNetwork

`struct AdtoAdNetwork`: which ad network has the install.

```swift
let status: String                 // pending until every network has answered, then resolved
let touch: AdtoAdNetworkTouch?     // nil when a link has the install, or nobody does
```

## AdtoAdNetworkTouch

`struct AdtoAdNetworkTouch`: the ad that led to an install. The ids are those of the network's reports.

```swift
let network: String          // such as apple_ads or meta
let kind: String             // click or view
let touchedAt: Date?
let campaignId: String?
let campaignName: String?
let adGroupId: String?
let adGroupName: String?
let adId: String?
let adName: String?
let publisher: String?       // The app the ad was in, when the network says it.
let placement: String?       // The place in that app.
let claimId: String?         // The network's own id for this.
```

## AdtoGender

`enum AdtoGender`

```swift
case female
case male
```

## AdtoSignInMethod

`enum AdtoSignInMethod`: how a customer signed up or signed in.

```swift
case email      // Email and password.
case google
case apple
case facebook
case github
case phone      // A phone number.
case guest      // A guest or anonymous account.
case other
```

## AdtoStore

`enum AdtoStore`

```swift
case appStore
case play
```

## AdtoPurchaseType

`enum AdtoPurchaseType`

```swift
case oneTime
case subscription
```

## AdtoTransactionType

`enum AdtoTransactionType`

```swift
case purchase
case refund    // Takes its revenue off the link's revenue.
case cancel    // A subscription that will not renew. Counts nothing.
```

## AdtoValue

`enum AdtoValue`: a value in the data of an event or a link.

```swift
case string(String)
case int(Int)
case double(Double)
case bool(Bool)
case date(Date)                  // Sent as text, such as 2026-12-25T10:11:12.123Z
case array([AdtoValue])
case object([String: AdtoValue])
case null
```

It conforms to `ExpressibleByStringLiteral`, `ExpressibleByUnicodeScalarLiteral`, `ExpressibleByExtendedGraphemeClusterLiteral`, `ExpressibleByIntegerLiteral`, `ExpressibleByFloatLiteral`, `ExpressibleByBooleanLiteral`, `ExpressibleByNilLiteral`, `ExpressibleByArrayLiteral` and `ExpressibleByDictionaryLiteral`, so literals work as they are:

```swift
Adto.shared.trackEvent("signup", data: ["plan": "pro", "seats": 3, "trial": true, "price": .double(price)])
```

The initialisers behind that are `init(stringLiteral:)`, `init(integerLiteral:)`, `init(floatLiteral:)`, `init(booleanLiteral:)`, `init(nilLiteral:)`, `init(arrayLiteral:)` and `init(dictionaryLiteral:)`. Of a key that is there twice, the last value counts.

## AdtoLinkRequest

`struct AdtoLinkRequest`: a link to make with `createLink`. What stays `nil` is up to the app's settings.

```swift
init(slug: String)

var slug: String                 // The last part of the link. It must be free.
var target: String?              // The link's own web address. nil: the app's.
var metadata: [String: AdtoValue]?
var appId: String?               // nil: this app, or the account's first one when AdTo does not know it.
var iosDeepLinkPath: String?     // The place in the app, such as products/42
var androidDeepLinkPath: String?
var iosRedirectUrl: String?      // Where an iPhone without the app goes. nil: the App Store.
var androidRedirectUrl: String?  // Where an Android phone without the app goes.
var fallbackUrl: String?         // Where a computer goes.
var ogTitle: String?             // The title of the preview in chats.
var ogDescription: String?
var ogImageUrl: String?
var label: String?               // Your own names for reports.
var campaign: String?
var adgroup: String?
var creative: String?
```

## AdtoLink

`struct AdtoLink`: a link of the account.

```swift
let id: String
let slug: String
let target: String?
let url: String
let appId: String?
let clickCount: Int
let createdAt: Date
let updatedAt: Date?
let metadata: [String: AdtoValue]?
let ogTitle: String?
let ogDescription: String?
let ogImageUrl: String?
let iosDeepLinkPath: String?
let androidDeepLinkPath: String?
let iosRedirectUrl: String?
let androidRedirectUrl: String?
let fallbackUrl: String?
let label: String?
let campaign: String?
let adgroup: String?
let creative: String?
let referrerCustomerId: String?
let iosTapToStore: Bool?
let mobileInterstitial: Bool?
let appendClickId: Bool?
let forwardQuery: Bool?
let createdVia: String?
let templateId: String?
let utmSource: String?
let utmMedium: String?
let utmCampaign: String?
let utmTerm: String?
let utmContent: String?
let externalId: String?
let expiresAt: Date?
let expiredUrl: String?
let disabledAt: Date?
let disabledReason: String?
let archivedAt: Date?
let deletedAt: Date?
```

| Property | Meaning |
|---|---|
| `url` | The link itself, for sharing. |
| `appId` | The app it belongs to. `nil`: the account's first one. |
| `referrerCustomerId` | Of a referral link: the customer it belongs to. |
| `iosTapToStore`, `mobileInterstitial`, `appendClickId`, `forwardQuery` | The link's own settings. `iosTapToStore` shows a page with a button to the App Store, `mobileInterstitial` a page before the store, `appendClickId` adds `adto_click` to the web address, and `forwardQuery` copies the parameters of a tapped link there. `nil` follows the app. |
| `createdVia` | `dashboard`, `api`, `sdk` or `mcp`. |
| `expiresAt`, `expiredUrl` | After this time the link leads to `expiredUrl`, or to a page that says so. |
| `disabledAt`, `disabledReason` | Paused since, and why. |
| `archivedAt` | Put away in the dashboard. The link still works. |

The other properties have the meaning of the same [link field](/api/links/).

## AdtoDiagnostics

`struct AdtoDiagnostics`

```swift
let startErrors: [String]    // Problems of initialize, or that it was not called yet.
let warnings: [String]       // Where the app and the dashboard do not match.
var isOK: Bool { get }       // Nothing was found.
```

## AdtoError

`struct AdtoError`, an `Error` and `LocalizedError`.

```swift
let type: AdtoError.Kind
let message: String          // In English, for developers. It holds no URL and no id.
let statusCode: Int?         // nil when the server did not answer.
let code: String?            // The server's reason, such as conflict or rate_limited.
let requestId: String?       // Quote it when you report a problem.
let details: [String: AdtoValue]   // Everything else the server said, and retry_after_ms.
var errorDescription: String? { get }   // The message, so localizedDescription says what happened.
```

### AdtoError.Kind

`struct Kind`, `Hashable` and `CustomStringConvertible`. It is not an enum, so a `switch` over it needs a `default`.

```swift
static let api: AdtoError.Kind             // The server refused the call.
static let network: AdtoError.Kind         // No answer from the server.
static let configuration: AdtoError.Kind   // The SDK was used or set up wrongly, or could not save a choice.
static let linkResolution: AdtoError.Kind  // A link could not be read.
static let unknown: AdtoError.Kind         // Something else.
var description: String { get }
```
