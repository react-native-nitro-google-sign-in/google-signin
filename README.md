[![npm version](https://img.shields.io/npm/v/react-native-nitro-google-signin.svg)](https://www.npmjs.com/package/react-native-nitro-google-signin)
[![Downloads](https://img.shields.io/npm/dm/react-native-nitro-google-signin.svg)](https://www.npmjs.com/package/react-native-nitro-google-signin)
[![GitHub stars](https://img.shields.io/github/stars/react-native-nitro-google-sign-in/google-signin?style=social)](https://github.com/react-native-nitro-google-sign-in/google-signin)
[![License](https://img.shields.io/npm/l/react-native-nitro-google-signin.svg)](https://github.com/react-native-nitro-google-sign-in/google-signin/blob/main/LICENSE)

# react-native-nitro-google-signin

High-performance [Universal (One Tap) Google Sign-In](https://react-native-nitro-google-sign-in.github.io/docs/guide/usage) for React Native, powered by [Nitro Modules](https://nitro.margelo.com).

📘 **Documentation:** [react-native-nitro-google-sign-in.github.io](https://react-native-nitro-google-sign-in.github.io/) (source: [`docs/`](docs/) submodule → [docs repo](https://github.com/react-native-nitro-google-sign-in/react-native-nitro-google-sign-in.github.io))


| Guide                         | Link                                                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| **npm package**               | [react-native-nitro-google-signin](https://www.npmjs.com/package/react-native-nitro-google-signin) |
| Installation & native linking | [Installation](https://react-native-nitro-google-sign-in.github.io/docs/getting-started/installation) |
| Quick start                   | [Quick Start](https://react-native-nitro-google-sign-in.github.io/docs/getting-started/quick-start)   |
| Google Cloud & config files   | [Setup](https://react-native-nitro-google-sign-in.github.io/docs/setup/google-cloud)                  |
| API reference                 | [API reference](https://react-native-nitro-google-sign-in.github.io/docs/guide/api-reference)         |
| Troubleshooting               | [Troubleshooting](https://react-native-nitro-google-sign-in.github.io/docs/guide/troubleshooting)     |


🤖 **AI agents:** install the skill — `npx skills add react-native-nitro-google-sign-in/google-signin -g -y` · [docs](https://react-native-nitro-google-sign-in.github.io/docs/agents/skill) · [list on skills.sh](https://react-native-nitro-google-sign-in.github.io/docs/agents/skills-sh)

- **Android**: [Credential Manager](https://developer.android.com/identity/sign-in/credential-manager-siwg-implementation) + Google ID (`GetGoogleIdOption` / `GetSignInWithGoogleOption`)
- **iOS**: [Google Sign-In SDK for iOS](https://developers.google.com/identity/sign-in/ios) (`restorePreviousSignIn`, interactive `signIn`)

## Requirements

- React Native **≥ 0.76**
- [`react-native-nitro-modules`](https://nitro.margelo.com) **≥ 0.36** (**0.37.x** recommended with 2.0.x). The error `code` is read from the error text Nitro passes on (Android: fbjni renders `Throwable.toString()` plus the stack trace; iOS: Nitro uses `String(describing:)`). If a Nitro or fbjni change alters that text, errors arrive without a `code`; nothing crashes.

See the [compatibility guide](https://react-native-nitro-google-sign-in.github.io/docs/getting-started/compatibility) for the full version matrix.

## Installation

Install **both** this package and `react-native-nitro-modules`:

**Bun**

```bash
bun add react-native-nitro-google-signin react-native-nitro-modules
```

**Yarn**

```bash
yarn add react-native-nitro-google-signin react-native-nitro-modules
```

**npm**

```bash
npm install react-native-nitro-google-signin react-native-nitro-modules
```

Autolinking handles Android and iOS. From your **app project root**, install CocoaPods dependencies:

```bash
bundle exec pod install --project-directory="ios"
```

Run `bundle install` once first if your app has a `Gemfile`. Rebuild the native app after install — Metro alone is not enough.

Full steps: [Installation guide](https://react-native-nitro-google-sign-in.github.io/docs/getting-started/installation).

## Expo

This library uses native code (Nitro + Google Sign-In SDK). It does **not** run in Expo Go; use a [development build](https://docs.expo.dev/develop/development-builds/introduction/).

### Config plugin

Add the plugin to `app.json` or `app.config.js`, then run `npx expo prebuild`.

**With Firebase / Google Services files** (recommended for `webClientId: 'autoDetect'`):

```json
{
  "expo": {
    "plugins": ["react-native-nitro-google-signin"],
    "android": {
      "googleServicesFile": "./google-services.json"
    },
    "ios": {
      "googleServicesFile": "./GoogleService-Info.plist"
    }
  }
}
```

The plugin applies the Google Services Gradle plugin on Android (generates `default_web_client_id`), copies `GoogleService-Info.plist` into the iOS target, and adds the **reversed client ID** URL scheme from `REVERSED_CLIENT_ID` in the plist.

You can also pass file paths via plugin options instead of top-level `expo.android` / `expo.ios`:

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-nitro-google-signin",
        {
          "iosGoogleServicesFile": "./GoogleService-Info.plist",
          "androidGoogleServicesFile": "./google-services.json"
        }
      ]
    ]
  }
}
```

**Without Firebase** (manual iOS URL scheme only):

```json
{
  "expo": {
    "plugins": [
      [
        "react-native-nitro-google-signin",
        {
          "iosUrlScheme": "com.googleusercontent.apps.YOUR_IOS_CLIENT_ID"
        }
      ]
    ]
  }
}
```

Use the `REVERSED_CLIENT_ID` value from the Google Cloud Console iOS OAuth client (or from `GoogleService-Info.plist`). On Android without `google-services.json`, pass an explicit `webClientId` in `configure()` instead of `'autoDetect'`.

```bash
npx expo prebuild --clean
npx expo run:ios
npx expo run:android
```

See [Expo setup](https://react-native-nitro-google-sign-in.github.io/docs/setup/expo) for the full guide.

## Google Cloud setup

1. Create OAuth clients in [Google Cloud Console](https://console.cloud.google.com/): **Web**, **Android**, and **iOS**.
2. **Android**: add your app SHA-1 and package name; apply the Google Services plugin so `default_web_client_id` is generated, or pass `webClientId` explicitly.
3. **iOS**: add `GoogleService-Info.plist` and URL scheme (`REVERSED_CLIENT_ID`). `WEB_CLIENT_ID` in the plist is only required when using `webClientId: 'autoDetect'` with `offlineAccess: true`.

Step-by-step: [Google Cloud & config files](https://react-native-nitro-google-sign-in.github.io/docs/setup/google-cloud) · [Android](https://react-native-nitro-google-sign-in.github.io/docs/setup/android) · [iOS](https://react-native-nitro-google-sign-in.github.io/docs/setup/ios).

## Usage

Same flow as the [Usage guide](https://react-native-nitro-google-sign-in.github.io/docs/guide/usage) and [Quick Start](https://react-native-nitro-google-sign-in.github.io/docs/getting-started/quick-start):

```ts
import {
  GoogleOneTapSignIn,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
} from 'react-native-nitro-google-signin'

GoogleOneTapSignIn.configure({ webClientId: 'autoDetect' })

const startSignInFlow = async () => {
  await GoogleOneTapSignIn.checkPlayServices()
  let response = await GoogleOneTapSignIn.signIn()

  if (isNoSavedCredentialFoundResponse(response)) {
    response = await GoogleOneTapSignIn.createAccount()
  }
  if (isNoSavedCredentialFoundResponse(response)) {
    response = await GoogleOneTapSignIn.presentExplicitSignIn()
  }

  if (isSuccessResponse(response)) {
    const { user, idToken } = response.data
    // send idToken to your backend
  }
}
```

### Request more access (OAuth scopes)

You can request Google API access in two ways. Use **full scope URLs** (not short names like `calendar`).


| Approach                    | When to use                                                                                                |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **`configure({ scopes })`** | You know which scopes you need **before** the user signs in (consent may appear during sign-in). |
| **`requestScopes()`** | You need **extra** permissions **after** sign-in (e.g. user taps “Connect calendar” on a settings screen). |


#### Option A — scopes at configure time (first sign-in)

Request scopes up front. **`offlineAccess: true` is required** when your backend needs a `serverAuthCode` to exchange for refresh tokens:

```ts
import {
  GoogleOneTapSignIn,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
} from 'react-native-nitro-google-signin'

const CALENDAR_READONLY = 'https://www.googleapis.com/auth/calendar.readonly'

GoogleOneTapSignIn.configure({
  webClientId: 'autoDetect',
  scopes: [CALENDAR_READONLY],
  offlineAccess: true,
})

const signInWithScopesUpFront = async () => {
  await GoogleOneTapSignIn.checkPlayServices()
  let response = await GoogleOneTapSignIn.signIn()

  if (isNoSavedCredentialFoundResponse(response)) {
    response = await GoogleOneTapSignIn.createAccount()
  }

  if (isSuccessResponse(response)) {
    const { user, idToken, serverAuthCode } = response.data
    // idToken — authenticate the user
    // serverAuthCode — send to your backend when offlineAccess is true
    console.log(user.email, idToken, serverAuthCode)
  }
}
```

#### Option B — scopes after sign-in (`requestScopes`)

Start with basic sign-in, then request more access when the user needs a feature.

**`offlineAccess: true` in `configure()` is required** for a non-null `serverAuthCode` from `requestScopes()`:

```ts
import {
  GoogleOneTapSignIn,
  isSuccessResponse,
} from 'react-native-nitro-google-signin'

const CALENDAR_READONLY = 'https://www.googleapis.com/auth/calendar.readonly'

GoogleOneTapSignIn.configure({
  webClientId: 'autoDetect',
  offlineAccess: true,
})

// 1) Sign in first (basic profile / idToken only)
const signInThenRequestScopes = async () => {
  await GoogleOneTapSignIn.checkPlayServices()
  const response = await GoogleOneTapSignIn.signIn()

  if (!isSuccessResponse(response)) return

  const { user, idToken } = response.data
  // user is signed in — app works without calendar access

  // 2) Later: user taps “Enable calendar” (or similar)
  await enableCalendarAccess()
}

const enableCalendarAccess = async () => {
  const { serverAuthCode } = await GoogleOneTapSignIn.requestScopes([
    CALENDAR_READONLY,
  ])
  // User may see a consent screen; exchange serverAuthCode on your backend
  if (serverAuthCode) {
    await fetch('/api/google/exchange-code', {
      method: 'POST',
      body: JSON.stringify({ serverAuthCode }),
    })
  }
}
```

`requestScopes()` requires an active signed-in session. See [Usage — OAuth scopes](https://react-native-nitro-google-sign-in.github.io/docs/guide/usage#oauth-scopes-more-access) · [API reference — `requestScopes`](https://react-native-nitro-google-sign-in.github.io/docs/guide/api-reference#requestscopesscopes-string-promiseonetapauthorizationresult).

Live demos: [`example/App.tsx`](example/App.tsx) and [`example-expo/App.tsx`](example-expo/App.tsx) (`requestAdditionalScopes`, `getTokens`).

### Access tokens (`getTokens`)

For migration from `@react-native-google-signin/google-signin` or when your app calls Google APIs from the device:

```ts
const response = await GoogleOneTapSignIn.signIn()
if (isSuccessResponse(response)) {
  const { idToken, accessToken } = await GoogleOneTapSignIn.getTokens()
}
```

If a Google API returns **401**, clear the stale token and fetch again:

```ts
await GoogleOneTapSignIn.clearCachedAccessToken(accessToken)
const { accessToken: freshToken } = await GoogleOneTapSignIn.getTokens()
```

On **Android**, after scopes are granted in the foreground, `getTokens()` and `clearCachedAccessToken()` work from a background task without an Activity. If Google needs consent and there is no Activity, `getTokens()` throws `IN_PROGRESS`.

See [Usage — Access tokens](https://react-native-nitro-google-sign-in.github.io/docs/guide/usage#access-tokens-gettokens).

### API


| Method                    | Description                                                                                                                                      |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `configure(params)`       | Required before other calls. `webClientId` or `'autoDetect'`; optional `scopes`, `offlineAccess` (**required for `serverAuthCode`**), `hostedDomain`, `nonce`, `autoSelectOnSignIn`. |
| `checkPlayServices()`     | Android: validates Play Services. iOS: no-op resolve.                                                                                            |
| `signIn()`                | Silent / restore previous sign-in. With `offlineAccess: true`, iOS silent restore does not return `serverAuthCode` — use `createAccount()` for the initial offline grant. |
| `createAccount()`         | Interactive account picker (sign-up).                                                                                                            |
| `presentExplicitSignIn()` | Explicit Sign in with Google UI. On Android, when `hostedDomain` is set, JWT `hd` is validated after sign-in (Credential Manager flows filter at request time). |
| `requestScopes(scopes)`   | Request **additional** OAuth access after sign-in; returns `{ serverAuthCode }`. Requires `offlineAccess: true` in `configure()` for a non-null code. |
| `getCurrentUser()`        | Sync: returns current user + granted `scopes`, or `null`. Check scopes before `requestScopes()` for existing users. |
| `getTokens()`             | Returns `{ idToken, accessToken }` for the signed-in user. Throws `SIGN_IN_REQUIRED` if not signed in. Android: works without an Activity (background tasks) while scopes are granted; consent needed then → `IN_PROGRESS`. |
| `clearCachedAccessToken(token)` | Clears stale access token cache (Android, no Activity needed) or marks session for refresh (iOS). Call before `getTokens()` after a 401. |
| `signOut()`               | Clears local Google session (iOS SDK); disable auto sign-in on Android.                                                                          |
| `revokeAccess(id)`        | Disconnect app (revokes OAuth grant). Android resolves account by email/id; iOS only revokes the current session (throws if `id` does not match). |


Also exported: native [`GoogleSignInButton`](https://react-native-nitro-google-sign-in.github.io/docs/guide/google-sign-in-button), `useGoogleSignInFromButton`, response helpers (`isSuccessResponse`, `isNoSavedCredentialFoundResponse`, `isCancelledResponse`, `isErrorWithCode`), and `statusCodes`.

Full types and parameters: [API reference](https://react-native-nitro-google-sign-in.github.io/docs/guide/api-reference).

## Web

On web (Expo web, react-native-web, or any bundler that resolves `.web` extensions) the same API runs on [Google Identity Services](https://developers.google.com/identity/gsi/web). No native code or Nitro is loaded; the GIS script is injected on first use.

```ts
GoogleOneTapSignIn.configure({ webClientId: 'XXX.apps.googleusercontent.com' }) // "autoDetect" is native-only
```

- Add your site origin under **Authorized JavaScript origins** for that web client in Google Cloud.
- `signIn()` / `createAccount()` / `presentExplicitSignIn()` show One Tap and resolve `noSavedCredentialFound` when the browser can't show it. For a guaranteed UI, render `<GoogleSignInButton onSignInSuccess={...} />` (Google's official button).
- `requestScopes()` opens a popup, so call it from a click handler. With `offlineAccess: true` it returns a `serverAuthCode` (and `accessToken: null`); otherwise an `accessToken`.
- The signed-in user is kept in `localStorage`, so `getCurrentUser()` works after a reload until the ID token expires (about an hour). Access tokens are never stored. `signOut()` and `revokeAccess()` clear it.
- Calling `signIn()` again while One Tap is still open replaces the open prompt, so it never gets stuck.
- Two more buttons work on every platform: `GoogleLogoButton` (custom-drawn, logo with no background box; `theme` light/dark/neutral, `variant` standard/icon, `shape` rectangular/circular, `label`, `textStyle`; wire `onPress` yourself) and `WebGoogleSigninButton` (Google's web button; renders nothing on iOS/Android). Docs: [Buttons](https://react-native-nitro-google-sign-in.github.io/docs/guide/buttons).
- Customize the button with `webOptions` (`theme`, `text`, `shape`, `size`, `width`, `locale`, `logoAlignment`, `type`); it is ignored on iOS and Android:

  ![GoogleSignInButton on web with different webOptions](example-web/screenshots/web-buttons.png)

  ![GoogleLogoButton and WebGoogleSigninButton on web](example-web/screenshots/example-screen-web.png)
- `iosClientId` is ignored.
- One component set on every platform: `GoogleOneTapSignIn`, `GoogleSignInButton`, `GoogleSignInButtonHost` and `useGoogleSignInFromButton` are exported on iOS, Android and web (`GoogleSignInButton` renders the native button or Google's web button). Web-only button tuning goes in `webOptions` (`type`, `theme`, `size`, `text`, `shape`, `width`, `locale`, `logoAlignment`) and is ignored natively. `onSignInError` reports a failed script load.
- `checkPlayServices()` resolves once Google's client library has loaded and rejects with `PLAY_SERVICES_NOT_AVAILABLE` if it can't (offline, blocked by an extension).
- Try it: [`example-web`](./example-web) runs the Expo example screen in the browser (`cd example-web && bun install && bun run web`).

## Example apps


| App | Description |
|-----|-------------|
| [`example/`](example/) | Bare React Native app (includes `requestScopes` and `getTokens` demos) |
| [`example-expo/`](example-expo/) | Expo dev-client app (config plugin + `autoDetect`) |

Configure Firebase / `GoogleService-Info.plist` and `google-services.json` before testing on device. See [`example-expo/README.md`](example-expo/README.md) for Expo prebuild steps.

## Contributing & community

- [Contributing](./CONTRIBUTING.md) — development setup and PR guidelines ([docs site](https://react-native-nitro-google-sign-in.github.io/docs/community/contributing))
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [Security policy](./SECURITY.md)
- [Support](./SUPPORT.md)
- [Documentation — Community](https://react-native-nitro-google-sign-in.github.io/docs/community/overview)

Contributors: keep sign-in flows and API docs aligned with the [Usage guide](https://react-native-nitro-google-sign-in.github.io/docs/guide/usage) and [API reference](https://react-native-nitro-google-sign-in.github.io/docs/guide/api-reference).

## License

MIT