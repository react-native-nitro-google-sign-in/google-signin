import type {
  GetTokensResponse,
  OneTapAuthorizationResult,
  OneTapConfigureParams,
  OneTapResponse,
  OneTapSuccessData,
} from './specs/nitro-google-signin.nitro'
import * as web from './web/core'

/**
 * Web implementation of {@link GoogleOneTapSignIn}, backed by Google Identity Services.
 *
 * Bundlers that honour the `.web` extension (Expo, react-native-web, webpack, Vite with
 * the right aliases) pick this file instead of the native Nitro one. Same API, with the
 * browser differences noted on each method. The user is persisted in `localStorage` until
 * the ID token expires; access tokens stay in memory.
 */
export const GoogleOneTapSignIn = {
  /** `webClientId` must be the real OAuth web client ID; `iosClientId` is ignored. */
  configure(params: OneTapConfigureParams): void {
    web.configure(params)
  },

  /**
   * Resolves once Google's client library (GIS) has loaded. Rejects with
   * `PLAY_SERVICES_NOT_AVAILABLE` when it can't be loaded (offline, blocked by an extension).
   */
  checkPlayServices(_showErrorResolutionDialog = true): Promise<void> {
    return web.checkClientLibrary()
  },

  /**
   * Google One Tap prompt. Resolves `noSavedCredentialFound` when the browser has no
   * Google session or the prompt is suppressed (e.g. dismissed recently).
   */
  signIn(): Promise<OneTapResponse> {
    return web.prompt()
  },

  /**
   * One Tap prompt, like {@link signIn}. Browsers cannot force the account picker; for a
   * guaranteed sign-in UI render `GoogleSignInButton`.
   */
  createAccount(): Promise<OneTapResponse> {
    return web.prompt()
  },

  /** Same as {@link createAccount} on web. Use `GoogleSignInButton` for an explicit flow. */
  presentExplicitSignIn(): Promise<OneTapResponse> {
    return web.prompt()
  },

  /**
   * Opens Google's consent popup (call from a click handler). With
   * `configure({ offlineAccess: true })` it returns a `serverAuthCode` and a `null`
   * `accessToken`; otherwise it returns an `accessToken`.
   */
  requestScopes(scopes: string[]): Promise<OneTapAuthorizationResult> {
    return web.requestScopes(scopes)
  },

  /** Restored from `localStorage` after a reload while the ID token is valid; `serverAuthCode` is always `null`. */
  getCurrentUser(): OneTapSuccessData | null {
    return web.getCurrentUser()
  },

  /** Returns the cached access token, or opens the token popup when it has expired. */
  getTokens(): Promise<GetTokensResponse> {
    return web.getTokens()
  },

  clearCachedAccessToken(accessTokenString: string): Promise<void> {
    return web.clearCachedAccessToken(accessTokenString)
  },

  signOut(): Promise<void> {
    return web.signOut()
  },

  revokeAccess(emailOrUniqueId: string): Promise<void> {
    return web.revokeAccess(emailOrUniqueId)
  },
}
