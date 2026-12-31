import type {
  GetTokensResponse,
  OneTapAuthorizationResult,
  OneTapConfigureParams,
  OneTapResponse,
  OneTapSuccessData,
} from '../specs/nitro-google-signin.nitro'
import { GoogleSignInError, type StatusCode } from '../types'
import {
  loadGis,
  type Gis,
  type GisButtonOptions,
  type GisClientError,
  type GisCredentialResponse,
} from './gis'

const DEFAULT_SCOPES = ['openid', 'email', 'profile']
const EXPIRY_SKEW_MS = 30_000

interface CachedToken {
  token: string
  expiresAt: number
}

let config: OneTapConfigureParams | null = null
let initializedKey: string | null = null
let user: OneTapSuccessData | null = null
let accessToken: CachedToken | null = null
let pending: {
  resolve: (response: OneTapResponse) => void
  reject: (error: unknown) => void
} | null = null
const listeners = new Set<(data: OneTapSuccessData) => void>()

const STORAGE_KEY = 'nitro-google-signin:user'

/** Mirrors native persistence: the user survives a reload until the ID token expires. */
function persist(): void {
  try {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage unavailable (SSR, private mode): session stays in memory only.
  }
}

function restore(): OneTapSuccessData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const stored = JSON.parse(raw) as OneTapSuccessData
    const claims = decodeJwt(stored.idToken)
    const expired =
      typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()
    const otherClient = config != null && claims.aud !== config.webClientId
    if (expired || otherClient) {
      localStorage.removeItem(STORAGE_KEY)
      return null
    }
    return stored
  } catch {
    return null
  }
}

const fail = (code: StatusCode, message: string) =>
  new GoogleSignInError(code, message)

const loadError = (error: unknown) =>
  error instanceof GoogleSignInError
    ? error
    : fail(
        'ONE_TAP_START_FAILED',
        error instanceof Error ? error.message : String(error)
      )

function requireConfig(): OneTapConfigureParams {
  if (config == null) {
    throw fail('IN_PROGRESS', 'Call GoogleOneTapSignIn.configure() first.')
  }
  if (!config.webClientId || config.webClientId === 'autoDetect') {
    throw fail(
      'DEVELOPER_ERROR',
      'On web, configure({ webClientId }) needs the real OAuth web client ID ("autoDetect" is native-only).'
    )
  }
  return config
}

async function gis(): Promise<Gis> {
  try {
    return await loadGis()
  } catch (error) {
    throw loadError(error)
  }
}

function decodeJwt(token: string): Record<string, unknown> {
  const payload = token.split('.')[1]
  if (!payload) throw fail('ONE_TAP_START_FAILED', 'Malformed ID token.')
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='))
  const json = decodeURIComponent(
    Array.from(
      binary,
      (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')
    ).join('')
  )
  return JSON.parse(json) as Record<string, unknown>
}

const str = (value: unknown): string | null =>
  typeof value === 'string' ? value : null

/** Builds the success payload from a GIS ID token (JWT). */
export function successFromIdToken(idToken: string): OneTapSuccessData {
  const claims = decodeJwt(idToken)
  return {
    user: {
      id: str(claims.sub) ?? '',
      email: str(claims.email),
      name: str(claims.name),
      givenName: str(claims.given_name),
      familyName: str(claims.family_name),
      photo: str(claims.picture),
    },
    scopes: [...DEFAULT_SCOPES],
    idToken,
    serverAuthCode: null,
  }
}

function onCredential(response: GisCredentialResponse): void {
  let data: OneTapSuccessData
  try {
    data = successFromIdToken(response.credential)
  } catch (error) {
    pending?.reject(error)
    pending = null
    return
  }
  user = data
  accessToken = null
  persist()
  pending?.resolve({ type: 'success', data })
  pending = null
  listeners.forEach((listener) => listener(data))
}

function ensureInitialized(sdk: Gis, cfg: OneTapConfigureParams): void {
  const key = JSON.stringify([
    cfg.webClientId,
    cfg.hostedDomain,
    cfg.nonce,
    cfg.autoSelectOnSignIn,
  ])
  if (initializedKey === key) return
  sdk.accounts.id.initialize({
    client_id: cfg.webClientId,
    callback: onCredential,
    auto_select: cfg.autoSelectOnSignIn ?? false,
    ...(cfg.hostedDomain ? { hd: cfg.hostedDomain } : {}),
    ...(cfg.nonce ? { nonce: cfg.nonce } : {}),
    use_fedcm_for_prompt: true,
    use_fedcm_for_button: true,
    cancel_on_tap_outside: false,
  })
  initializedKey = key
}

const clientError = (error: GisClientError) =>
  error.type === 'popup_closed'
    ? fail('SIGN_IN_CANCELLED', 'The Google popup was closed.')
    : fail(
        'ONE_TAP_START_FAILED',
        error.type === 'popup_failed_to_open'
          ? 'The browser blocked the Google popup. Call this from a user gesture (e.g. a click handler).'
          : (error.message ?? 'Google authorization failed.')
      )

const configWaiters: Array<() => void> = []

/** Resolves once `configure()` has run, so a button mounted first (children's effects run before the parent's) still renders. */
function whenConfigured(): Promise<void> {
  return config
    ? Promise.resolve()
    : new Promise((resolve) => configWaiters.push(resolve))
}

/** Resolves once Google's client library has loaded; rejects with `PLAY_SERVICES_NOT_AVAILABLE` otherwise. */
export async function checkClientLibrary(): Promise<void> {
  try {
    await loadGis()
  } catch (error) {
    throw fail(
      'PLAY_SERVICES_NOT_AVAILABLE',
      error instanceof Error ? error.message : String(error)
    )
  }
}

export function configure(params: OneTapConfigureParams): void {
  config = params
  initializedKey = null
  configWaiters.splice(0).forEach((resolve) => resolve())
}

export async function prompt(): Promise<OneTapResponse> {
  const cfg = requireConfig()
  const sdk = await gis()
  if (pending) {
    // A prompt the user never answered must not block the next call: replace it.
    const previous = pending
    pending = null
    sdk.accounts.id.cancel()
    previous.resolve({ type: 'cancelled', data: null })
  }
  ensureInitialized(sdk, cfg)
  return new Promise<OneTapResponse>((resolve, reject) => {
    const finish = (response: OneTapResponse) => {
      if (pending?.resolve === wrappedResolve) {
        pending = null
        resolve(response)
      }
    }
    const wrappedResolve = (response: OneTapResponse) => resolve(response)
    pending = { resolve: wrappedResolve, reject }
    sdk.accounts.id.prompt((n) => {
      if (n.isNotDisplayed() || n.isSkippedMoment()) {
        finish({ type: 'noSavedCredentialFound', data: null })
      } else if (
        n.isDismissedMoment() &&
        n.getDismissedReason?.() !== 'credential_returned'
      ) {
        finish({ type: 'cancelled', data: null })
      }
    })
  })
}

function requestToken(
  sdk: Gis,
  cfg: OneTapConfigureParams,
  scopes: string[],
  promptMode?: string
): Promise<CachedToken & { scopes: string[] }> {
  return new Promise((resolve, reject) => {
    const client = sdk.accounts.oauth2.initTokenClient({
      client_id: cfg.webClientId,
      scope: scopes.join(' '),
      ...(user?.user.email ? { hint: user.user.email } : {}),
      ...(promptMode !== undefined ? { prompt: promptMode } : {}),
      callback: (response) => {
        if (response.error || !response.access_token) {
          reject(
            fail(
              response.error === 'access_denied'
                ? 'SIGN_IN_CANCELLED'
                : 'ONE_TAP_START_FAILED',
              response.error_description ??
                response.error ??
                'No access token returned.'
            )
          )
          return
        }
        resolve({
          token: response.access_token,
          expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
          scopes: response.scope?.split(' ') ?? scopes,
        })
      },
      error_callback: (error) => reject(clientError(error)),
    })
    client.requestAccessToken()
  })
}

function mergeScopes(granted: string[]): void {
  if (user) {
    user = { ...user, scopes: [...new Set([...user.scopes, ...granted])] }
    persist()
  }
}

export async function requestScopes(
  scopes: string[]
): Promise<OneTapAuthorizationResult> {
  const cfg = requireConfig()
  getCurrentUser()
  if (!user) throw fail('SIGN_IN_REQUIRED', 'Sign in before requesting scopes.')
  const sdk = await gis()
  const wanted = [...new Set([...DEFAULT_SCOPES, ...scopes])]

  if (cfg.offlineAccess) {
    // Authorization-code popup. The browser cannot hand back both a code and an access token.
    const code = await new Promise<{ code: string; scopes: string[] }>(
      (resolve, reject) => {
        sdk.accounts.oauth2
          .initCodeClient({
            client_id: cfg.webClientId,
            scope: wanted.join(' '),
            ux_mode: 'popup',
            ...(user?.user.email ? { hint: user.user.email } : {}),
            callback: (response) =>
              response.code
                ? resolve({
                    code: response.code,
                    scopes: response.scope?.split(' ') ?? wanted,
                  })
                : reject(
                    fail(
                      response.error === 'access_denied'
                        ? 'SIGN_IN_CANCELLED'
                        : 'ONE_TAP_START_FAILED',
                      response.error_description ??
                        response.error ??
                        'No authorization code returned.'
                    )
                  ),
            error_callback: (error) => reject(clientError(error)),
          })
          .requestCode()
      }
    )
    mergeScopes(code.scopes)
    return { accessToken: null, serverAuthCode: code.code }
  }

  const token = await requestToken(sdk, cfg, wanted)
  accessToken = { token: token.token, expiresAt: token.expiresAt }
  mergeScopes(token.scopes)
  return { accessToken: token.token, serverAuthCode: null }
}

export function getCurrentUser(): OneTapSuccessData | null {
  if (!user) user = restore()
  return user
}

export async function getTokens(): Promise<GetTokensResponse> {
  const cfg = requireConfig()
  getCurrentUser()
  if (!user) throw fail('SIGN_IN_REQUIRED', 'No user is signed in.')
  if (accessToken && accessToken.expiresAt - EXPIRY_SKEW_MS > Date.now()) {
    return { idToken: user.idToken, accessToken: accessToken.token }
  }
  const sdk = await gis()
  const token = await requestToken(
    sdk,
    cfg,
    [...new Set([...DEFAULT_SCOPES, ...user.scopes, ...(cfg.scopes ?? [])])],
    ''
  )
  accessToken = { token: token.token, expiresAt: token.expiresAt }
  return { idToken: user.idToken, accessToken: token.token }
}

export async function clearCachedAccessToken(token: string): Promise<void> {
  if (accessToken?.token === token) accessToken = null
}

export async function signOut(): Promise<void> {
  try {
    ;(await gis()).accounts.id.disableAutoSelect()
  } catch {
    // Nothing to clear if GIS never loaded.
  }
  user = null
  accessToken = null
  persist()
}

export async function revokeAccess(emailOrUniqueId: string): Promise<void> {
  const sdk = await gis()
  getCurrentUser()
  const matches =
    user != null &&
    (user.user.email === emailOrUniqueId || user.user.id === emailOrUniqueId)
  await new Promise<void>((resolve, reject) => {
    const done = () => {
      if (matches) {
        user = null
        accessToken = null
        persist()
      }
      resolve()
    }
    if (matches && accessToken) {
      sdk.accounts.oauth2.revoke(accessToken.token, done)
    } else {
      sdk.accounts.id.revoke(emailOrUniqueId, (response) =>
        response.successful
          ? done()
          : reject(
              fail(
                'REVOKE_ACCESS_FAILED',
                response.error ?? 'Could not revoke access.'
              )
            )
      )
    }
  })
}

/** Subscribes to credentials delivered by a rendered GIS button. */
export function subscribe(listener: (data: OneTapSuccessData) => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Renders the official GIS button into `parent`. */
export async function renderButton(
  parent: HTMLElement,
  options: GisButtonOptions
): Promise<void> {
  await whenConfigured()
  const cfg = requireConfig()
  const sdk = await gis()
  ensureInitialized(sdk, cfg)
  parent.replaceChildren()
  sdk.accounts.id.renderButton(parent, options)
}

/** @internal test helper */
export function __resetForTests(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // no storage in this environment
  }
  config = null
  configWaiters.length = 0
  initializedKey = null
  user = null
  accessToken = null
  pending = null
  listeners.clear()
}

/** @internal test helper: drops in-memory state but keeps storage, like a page reload. */
export function __simulateReload(): void {
  user = null
  accessToken = null
  pending = null
  initializedKey = null
}
