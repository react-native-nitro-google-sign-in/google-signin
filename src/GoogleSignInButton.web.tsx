import React, { useEffect, useRef } from 'react'
import { View, type ViewProps } from 'react-native'
import type { OneTapSuccessData } from './specs/nitro-google-signin.nitro'
import type {
  GoogleSignInButtonColorScheme,
  GoogleSignInButtonContentAlignment,
  GoogleSignInButtonNativeSize,
} from './specs/GoogleSignInButton.nitro'
import type { GoogleSignInButtonWebOptions } from './GoogleSignInButtonWebOptions'
import * as web from './web/core'

export type {
  GoogleSignInButtonColorScheme,
  GoogleSignInButtonContentAlignment,
  GoogleSignInButtonNativeSize,
  GoogleSignInButtonViewMethods,
} from './specs/GoogleSignInButton.nitro'
export type { GoogleSignInButtonWebOptions } from './GoogleSignInButtonWebOptions'
export type { GoogleSignInButtonRef } from './GoogleSignInButtonHost'
export type { GoogleSignInButtonSignInBehavior } from './hooks/useGoogleSignInFromButton'

export const GOOGLE_SIGN_IN_BUTTON_HEIGHT = 48

export const GOOGLE_SIGN_IN_BUTTON_WIDTH = {
  standard: 230,
  wide: 312,
  icon: GOOGLE_SIGN_IN_BUTTON_HEIGHT,
} as const

export function getGoogleSignInButtonIntrinsicStyle(
  size: GoogleSignInButtonNativeSize = 'standard'
): { width: number; height: number } {
  return {
    width: GOOGLE_SIGN_IN_BUTTON_WIDTH[size],
    height: GOOGLE_SIGN_IN_BUTTON_HEIGHT,
  }
}

export type GoogleSignInButtonViewProps = {
  colorScheme: GoogleSignInButtonColorScheme
  size: GoogleSignInButtonNativeSize
  disabled: boolean
  contentAlignment?: GoogleSignInButtonContentAlignment
  onPress: () => void
}

type HostProps = Partial<GoogleSignInButtonViewProps> &
  Pick<ViewProps, 'style' | 'testID' | 'nativeID'> & {
    onCredential?: (data: OneTapSuccessData) => void
    onError?: (error: unknown) => void
    webOptions?: GoogleSignInButtonWebOptions
  }

const ALIGN = {
  center: 'center',
  leading: 'flex-start',
  trailing: 'flex-end',
} as const

/** Low-level web button: Google's official rendered button (use {@link GoogleSignInButton}). */
export function GoogleSignInButtonHost({
  colorScheme = 'light',
  size = 'standard',
  disabled = false,
  contentAlignment = 'center',
  onPress,
  onCredential,
  onError,
  webOptions,
  style,
  ...rest
}: HostProps): React.JSX.Element {
  const target = useRef<HTMLDivElement>(null)
  const latest = useRef({ onCredential, onError })
  latest.current = { onCredential, onError }

  const optionsKey = JSON.stringify(webOptions ?? {})

  useEffect(() => {
    const options = JSON.parse(optionsKey) as GoogleSignInButtonWebOptions
    const el = target.current
    if (!el) return
    let active = true
    web
      .renderButton(el, {
        type: size === 'icon' ? 'icon' : 'standard',
        theme: colorScheme === 'dark' ? 'filled_black' : 'outline',
        size: 'large',
        text: 'signin_with',
        logo_alignment: contentAlignment === 'leading' ? 'left' : 'center',
        ...(size === 'icon' ? {} : { width: GOOGLE_SIGN_IN_BUTTON_WIDTH[size] }),
        ...(options.type ? { type: options.type } : {}),
        ...(options.theme ? { theme: options.theme } : {}),
        ...(options.size ? { size: options.size } : {}),
        ...(options.text ? { text: options.text } : {}),
        ...(options.shape ? { shape: options.shape } : {}),
        ...(options.width ? { width: options.width } : {}),
        ...(options.locale ? { locale: options.locale } : {}),
        ...(options.logoAlignment ? { logo_alignment: options.logoAlignment } : {}),
      })
      .catch((error: unknown) => {
        if (active) latest.current.onError?.(error)
      })
    const unsubscribe = web.subscribe((data) => latest.current.onCredential?.(data))
    return () => {
      active = false
      unsubscribe()
    }
  }, [colorScheme, size, contentAlignment, optionsKey])

  return (
    <View
      {...rest}
      style={[
        getGoogleSignInButtonIntrinsicStyle(size),
        { flexDirection: 'row', justifyContent: ALIGN[contentAlignment] },
        disabled ? { opacity: 0.5, pointerEvents: 'none' } : null,
        style,
      ]}
    >
      <div ref={target} onClickCapture={() => onPress?.()} />
    </View>
  )
}

export type GoogleSignInButtonProps = Partial<
  Pick<
    GoogleSignInButtonViewProps,
    'colorScheme' | 'size' | 'disabled' | 'contentAlignment'
  >
> & {
  /** Ignored on web: the Google button always runs its own sign-in. */
  signInBehavior?: import('./hooks/useGoogleSignInFromButton').GoogleSignInButtonSignInBehavior
  onSignInSuccess?: (data: OneTapSuccessData) => void
  onSignInError?: (error: unknown) => void
  onPress?: () => void | Promise<void>
  /** Ignored on web. */
  loading?: boolean
  /** Google button options for web: type, theme, size, text, shape, width, locale, logoAlignment. */
  webOptions?: GoogleSignInButtonWebOptions
  hybridRef?: unknown
} & Pick<ViewProps, 'style' | 'testID' | 'nativeID'>

/**
 * Official Google Identity Services button. Call `GoogleOneTapSignIn.configure()` first;
 * `onSignInSuccess` receives the signed-in user (also available via `getCurrentUser()`).
 */
export function GoogleSignInButton({
  onPress,
  onSignInSuccess,
  onSignInError,
  signInBehavior: _signInBehavior,
  loading,
  hybridRef: _hybridRef,
  disabled,
  ...rest
}: GoogleSignInButtonProps): React.JSX.Element {
  return (
    <GoogleSignInButtonHost
      {...rest}
      disabled={(disabled ?? false) || (loading ?? false)}
      onPress={() => void onPress?.()}
      onCredential={onSignInSuccess}
      onError={onSignInError}
    />
  )
}
