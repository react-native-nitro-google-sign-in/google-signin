/**
 * Minimal typings and loader for Google Identity Services (GIS), the browser SDK
 * behind the web implementation.
 *
 * @see https://developers.google.com/identity/gsi/web/reference/js-reference
 */

export interface GisCredentialResponse {
  credential: string
  select_by?: string
}

export interface GisPromptNotification {
  isNotDisplayed(): boolean
  isSkippedMoment(): boolean
  isDismissedMoment(): boolean
  getDismissedReason?(): string
}

export interface GisTokenResponse {
  access_token?: string
  expires_in?: number
  scope?: string
  error?: string
  error_description?: string
}

export interface GisCodeResponse {
  code?: string
  scope?: string
  error?: string
  error_description?: string
}

export interface GisClientError {
  type: 'popup_closed' | 'popup_failed_to_open' | 'unknown'
  message?: string
}

export interface GisButtonOptions {
  type?: 'standard' | 'icon'
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  locale?: string
  logo_alignment?: 'left' | 'center'
  width?: number
}

export interface GisIdConfiguration {
  client_id: string
  callback: (response: GisCredentialResponse) => void
  auto_select?: boolean
  hd?: string
  nonce?: string
  use_fedcm_for_prompt?: boolean
  use_fedcm_for_button?: boolean
  cancel_on_tap_outside?: boolean
}

export interface Gis {
  accounts: {
    id: {
      initialize(config: GisIdConfiguration): void
      prompt(listener?: (notification: GisPromptNotification) => void): void
      cancel(): void
      renderButton(parent: HTMLElement, options: GisButtonOptions): void
      disableAutoSelect(): void
      revoke(hint: string, done?: (response: { successful: boolean; error?: string }) => void): void
    }
    oauth2: {
      initTokenClient(config: {
        client_id: string
        scope: string
        hint?: string
        prompt?: string
        callback: (response: GisTokenResponse) => void
        error_callback?: (error: GisClientError) => void
      }): { requestAccessToken(overrides?: { prompt?: string; scope?: string }): void }
      initCodeClient(config: {
        client_id: string
        scope: string
        ux_mode?: 'popup' | 'redirect'
        hint?: string
        callback: (response: GisCodeResponse) => void
        error_callback?: (error: GisClientError) => void
      }): { requestCode(): void }
      revoke(token: string, done?: () => void): void
    }
  }
}

declare global {
  interface Window {
    google?: Partial<Gis>
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client'

let loading: Promise<Gis> | null = null

const ready = (): Gis | null => {
  const g = typeof window === 'undefined' ? undefined : window.google
  return g?.accounts?.id && g.accounts.oauth2 ? (g as Gis) : null
}

/** Loads the GIS script once (or reuses one the app already added) and resolves the SDK. */
export function loadGis(): Promise<Gis> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(
      new Error('Google Sign-In on web requires a browser environment.')
    )
  }
  const existing = ready()
  if (existing) return Promise.resolve(existing)
  if (loading) return loading

  loading = new Promise<Gis>((resolve, reject) => {
    const fail = () => {
      loading = null
      reject(new Error(`Failed to load Google Identity Services (${GIS_SRC}).`))
    }
    const done = () => {
      const gis = ready()
      if (gis) resolve(gis)
      else fail()
    }
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SRC}"]`
    )
    if (!script) {
      script = document.createElement('script')
      script.src = GIS_SRC
      script.async = true
      script.defer = true
      document.head.appendChild(script)
    }
    script.addEventListener('load', done)
    script.addEventListener('error', fail)
  })
  // A failed load must not be cached: allow a later retry (e.g. after going back online).
  loading.catch(() => {
    loading = null
  })
  return loading
}
