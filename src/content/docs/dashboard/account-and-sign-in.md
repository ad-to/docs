---
title: Account and sign-in
description: Creating an account, joining a team from an invite, signing in with a password or with Google, resetting a password, the owner role, and the account changes the dashboard does not offer.
sidebar:
  order: 7
---

Sign-in lives at [dashboard.adto.app/login](https://dashboard.adto.app/login?utm_source=docs&utm_medium=page). The page is titled **Dashboard Access** ("Sign in — or create an account — to manage your deep links") and has two tabs, **Log in** and **Sign up**. `https://dashboard.adto.app/login?tab=signup` opens the Sign up tab directly. A browser that already holds a valid session is sent straight to the dashboard.

## Sign up

| Field | Rules |
|---|---|
| **Email** | A valid address. Stored trimmed and lower-cased. |
| **Your link address** | Suggested from the domain of a company email address: `jo@acme.com` suggests `acme`. A free mail address such as `gmail.com` suggests nothing. The suggestion follows the email until you type in the field, and what you type stays. The box ends with a fixed `.adto.app` on the hosted service, so you type the name only; a whole address pasted in, such as `https://acme.adto.app/`, is cut to its name. 3 to 32 characters: lowercase letters, digits and hyphens, starting and ending with a letter or digit. Reserved names are refused: about 150 service and infrastructure names, such as `app`, `api`, `dashboard`, `www`, `admin`, `mail`, `docs`, `status`, `blog`, `billing`, `login`, `staging` and `demo`, and any name starting with `t-`, the prefix of [test environments](/dashboard/settings/#test-environment). The hint under the field reads "Use your app or company name, not your own name. People see it in every link. You can change it later in Settings.", and under it an example: "Example link: acme.adto.app/welcome". The link address is the first part of every link you create; an owner can change it later under Settings → [Link address](/dashboard/settings/#link-address), and the old one keeps working next to the new one. The API and the SDKs call it `username`. |
| **Password** | 8 to 72 characters with at least one lowercase letter, one uppercase letter and one digit. Hint: "At least 8 characters, with upper and lowercase letters and a number". |

**Create Account** submits. [Cloudflare Turnstile](/api/admin-api/#turnstile) checks the browser first: the button waits until the check has passed, which usually takes under a second with nothing to see, and shows a small challenge box above the button when Cloudflare wants an interaction. The same check sits in front of **Log in**, **Send reset link**, joining from an invite and the site's contact form. Errors: `Please enter a valid email address`; the password rule that failed, such as `Password must include an uppercase letter`; `Choose a link address of at least 3 characters (letters, numbers, hyphens)`; `Your link address must be 3 to 32 letters, numbers or hyphens, and start and end with a letter or number.`; `{name}.adto.app is reserved. Try another link address.`; `An account with this email or link address already exists.`; and `Signup is currently closed` when the deployment has closed signups, in which case the Sign up tab is hidden as well.

On success you are signed in and see **Account created — you are signed in.** with two keys: **SDK key, for your app** (listed again under Settings → [SDK keys](/dashboard/settings/#sdk-keys)) and **Account key, for servers and scripts**, which this screen shows once: "Copy it now: it is not shown again (Settings can replace it)." Then **Go to dashboard**.

A footer line reads "Your account gets its own link subdomain and API key." Its revenue currency starts as the currency of the country you signed up from, EGP from Egypt for example, or EUR when the country is not known; an owner changes it under Settings → [Revenue currency](/dashboard/settings/#revenue-currency).

## Log in

| Field | Behavior |
|---|---|
| **Email**, **Password** | Checked locally first: `Please enter a valid email address`, `Password is required`. |
| **Remember me for 30 days** | Checked: the browser keeps the session cookie for 30 days. Unchecked: the cookie is deleted when the browser closes. |
| **Sign In** | Errors: `Invalid email or password` for a wrong pair, `Verification failed. Please try again.` when the Turnstile check did not pass (the page asks for a new check at once), `An unexpected error occurred` for anything else. More than 10 attempts in a minute from one network show `Too many sign-in attempts. Wait a minute and try again.` until the minute ends. There is no per-account lockout. |
| **Forgot password?** | Opens the reset form described below. |
| **Sign in with Google** | Shown when the deployment has Google sign-in configured. |

The session is a cookie named `adto_session` holding a signed token that expires 30 days after sign-in whatever the checkbox; the checkbox only decides whether the browser keeps the cookie across restarts. **Log out**, in the account menu at the top right of every page (the round button with your initial, which also shows the email you are signed in as), deletes the cookie and returns to the login page; sessions open in other browsers keep running until their token expires. Two things end every session at once, in every browser: [resetting the password](#forgot-and-reset-password) and [connecting Google](#connect-google).

Local development builds also show "Demo account: demo@adto.local · demo1234" under the form; the hosted service does not.

## Sign in with Google

**Sign in with Google** (or **Sign up with Google** on the Sign up tab) sends you to Google's account chooser and back, through a server-side OAuth authorization-code flow with PKCE. What happens next depends on the Google account and its verified email:

| Situation | Result |
|---|---|
| The Google account is connected to an AdTo account. | You are signed in, whatever its email is now. |
| An AdTo account uses the same email and has no Google account connected. | Error: `An AdTo account already uses that email. Sign in with its password, then connect Google in Settings → Account.` Nothing is linked. |
| An AdTo account uses the same email but is connected to a different Google account. | Error: `That email is already linked to a different Google account.` |
| No account uses the email and signups are open. | One more step: **Signed in with Google as {email}. One last step:** with the same **Your link address** field as the [sign-up form](#sign-up). **Create Account** creates the account and shows the API key screen; **Cancel** abandons it. You have 15 minutes to finish, after which the page reports `Google sign-in expired — try again`. |
| No account uses the email and signups are closed. | Error: `No AdTo account uses that Google email, and signup is currently closed.` |

Other errors shown on return: `Google sign-in was cancelled.`; `Google sign-in timed out — please try again.` (the handshake must complete within 10 minutes); `Couldn't verify your Google account — please try again.`; `Google sign-in is not available right now.`. Link address errors on the last step: `That link address is taken. Try another one.` and `An account with this Google email already exists — sign in instead`.

An account created through Google has no usable password: the server stores a random one. To sign in with a password later, use **Forgot password?** to set one.

### Connect Google

A matching email is not enough to link an existing account: sign-up does not check that the address belongs to whoever signs up, so an account with your email might not be yours. To add Google sign-in to an account you have, sign in with its password, open Settings → **Account**, and select **Connect Google** next to **Sign in with Google** (shown when the deployment has Google sign-in configured). Choose the Google account; back in Settings, "Google is connected" confirms it, and the row reads **Connected**. Any Google account works, whatever its email. Connecting signs out every other session of the account; this browser stays signed in.

Errors shown in Settings: `That Google account already signs in to another AdTo account.`, `Your sign-in is already connected to a different Google account.`, `Connecting Google was cancelled.`, `Connecting Google timed out. Please try again.`, `Couldn't verify your Google account. Please try again.`. Connecting cannot be undone from the dashboard.

If an account with your email exists that you did not create, use **Forgot password?**: the reset link goes to your address, and the new password signs out every session of whoever made it.

## Forgot and reset password

**Forgot password?** shows **Reset Password** ("Enter your email to receive a reset link") with an **Email** box and **Send Reset Link**. The reply is "If that email exists, a reset link is on its way.", whether or not an account exists. More than 5 requests a minute from one network, or 3 a minute for one address, show `Too many reset requests. Wait a minute and try again.`

The email, with the subject "Reset your AdTo password", carries a link to `https://dashboard.adto.app/reset-password?token=…`. The token:

- is valid for 1 hour;
- can be used once; the server marks it used in the same step that changes the password, so a second submit fails;
- is cancelled by any newer request: only the most recent link works.

The reset page ("Choose a new password for your account") has **New password** and **Confirm new password** boxes and an **Update Password** button. Errors: `This reset link is missing its token — open the link from your email.`, the password rules, `Passwords do not match`, `This reset link is invalid or has expired`, `This reset link has already been used`. Success: "Password updated — sign in with your new password." The reset does not sign you in, and it ends every session of the account, in every browser.

## Teams

Each person signs in with their own email. An owner invites them from [Settings → Team](/dashboard/settings/#team). Open **Compare roles** there to see what each role can do.

| Action | Viewer | Member | Owner |
|---|---|---|---|
| Read the numbers | Yes | Yes | Yes |
| Create and edit links | No | Yes | Yes |
| Delete a link permanently | No | No | Yes |
| Create and edit apps and webhooks | No | Yes | Yes |
| Delete an app | No | No | Yes |
| Connect Meta and other ad networks | No | Yes | Yes |
| See customers and personal data | No | Yes | Yes |
| Export data and read the audit log | No | Yes | Yes |
| See SDK keys | No | Yes | Yes |
| Create or revoke SDK keys and replace the account key | No | No | Yes |
| Erase a listed test device | No | Yes | Yes |
| Erase any device or customer | No | Test only | Yes |
| Add or remove test devices | No | Test only | Yes |
| Add or remove websites, create the test environment and change the QR style | No | No | Yes |
| Manage the team and invites | No | No | Yes |
| Manage billing | No | No | Yes |
| Change the custom domain, link address, currency or retention | No | No | Yes |

**Test only** means the separate [test environment](/dashboard/settings/#test-environment). On Live, an owner can mark a tester’s phone as a [test device](/dashboard/settings/#test-devices). A member can then erase that phone to test another install. Removing it from the list ends that permission.

Members can delete a link and restore it. Only owners can delete its history permanently. Everyone can see the plan where billing is available.

Viewers see reports without customer or device IDs, app metadata or the city, region and network of a tap. They see only the start of a webhook URL, such as `https://hooks.example.com`, because its path can work as a password.

The person who owns an account is always its owner, and cannot be removed or demoted. Owners can make others owners too.

### Joining by invite

An invite email links to `{WEB_URL}/invite?token=…`; an owner can also copy the same link from Settings → [Team](/dashboard/settings/#team) and send it another way. A new invite replaces the earlier invite for that address, and removing a member or leaving revokes that person's open invite. The link works for 7 days, once, and only for the invited address. The **Join a team** page names the account, your role and the address, then offers what fits:

| Situation | The page shows |
|---|---|
| The address has no AdTo sign-in yet. | **Choose a password** (the [sign-up password rules](#sign-up)) and **Join {account}**, and **Join with Google** when the deployment has Google sign-in. No link address needed: you sign in as that address and work in the account that invited you. |
| The address already signs in. | **Sign in to join** (the login page, with the address filled in), and **Sign in with Google**. Back on the invite, select **Join {account}**. |
| You are signed in with that address. | **Join {account}**. |
| You are signed in with another address. | "You are signed in as {address}. Sign out, then open this link again to join with {invited address}." |

Joining with a password or with Google signs you in and opens the dashboard on the account you joined. If you already belong to that account, accepting another invite keeps your existing role. **Join with Google** only accepts the Google account whose verified email is the invited address; another one returns to the invite with "That Google account is not {address}. Choose the Google account for {address}, or join with a password." If the address already signs in with a password, it returns with "{address} already signs in with a password: sign in with it to join."

Joining from an invite works even when the deployment has closed sign-ups: the invite is an owner letting you in.

#### No account of your own

Someone who joins from an invite has no account of their own: no link address, no keys. They work only in the accounts they joined. The sidebar shows the **Account** menu with the account they are in, and an **Open your own account** link to `/dashboard/own-account`. The card is titled **Open an account of your own** and says "You work in the accounts you were invited to. Your own account gets its own link address, apps and keys; you stay in the others." Under it, the same **Your link address** field as the [sign-up form](#sign-up), with a suggestion from your email filled in: select **Open my account**, and copy the two keys it shows once, as after sign-up. **Go to {link address}** opens the dashboard on the new account; the accounts you joined stay in the **Account** menu. Opening an account follows the deployment's sign-up setting: it is refused while sign-ups are closed.

Signing up on the login page, with a password or with Google, always creates an account of your own; only joining from an invite skips it.

After joining, an **Account** menu at the top of the sidebar lists your own account (if you have one) and every account you belong to, each with your role there; choosing one reloads the dashboard on it, on its live data. **Leave** at the bottom of the Team card leaves the account shown; an owner has to invite you again. When an owner removes you, your next request lands on your own account, or on the next account you joined. Someone left in no account at all sees **No account yet**, with the same **Open my account** form and **Log out**; opening another invite link joins that account.

## What the dashboard does not offer

- **Changing the email.**
- **Transferring an account.** Owners can add owners, but the account's own login stays its owner.
- **Deleting the account.** Links can be deleted one by one, which removes their data; the account itself cannot. Contact the operator of the deployment.
- **Changing the password while signed in.** Use **Forgot password?** and the emailed link.
- **Ending other sessions.** A session ends when its token expires, 30 days after sign-in.

