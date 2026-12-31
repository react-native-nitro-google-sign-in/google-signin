import React, { useEffect, useRef } from 'react'
import { View } from 'react-native'
import type { GoogleSignInButtonWebOptions } from './GoogleSignInButtonWebOptions'
import type { GisButtonOptions } from './web/gis'
import * as web from './web/core'

export type WebGoogleSigninButtonProps = GoogleSignInButtonWebOptions & {
  /** Called when the button is rendered before Google's script has loaded. */
  onError?: (error: Error) => void
}

/**
 * Google's official sign-in button for **web** (Google Identity Services).
 * A successful click resolves through `GoogleOneTapSignIn` and the
 * `GoogleSignInButton` credential listeners. Call
 * `GoogleOneTapSignIn.configure()` first.
 */
export function WebGoogleSigninButton({
  onError,
  logoAlignment,
  ...options
}: WebGoogleSigninButtonProps) {
  const target = useRef<HTMLDivElement | null>(null)
  const key = JSON.stringify({ ...options, logoAlignment })
  const onErrorRef = useRef(onError)
  onErrorRef.current = onError

  useEffect(() => {
    const el = target.current
    if (!el) return
    const { logoAlignment: align, ...rest } = JSON.parse(
      key
    ) as GoogleSignInButtonWebOptions
    const gisOptions: GisButtonOptions = {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      ...rest,
      ...(align ? { logo_alignment: align } : {}),
    }
    let active = true
    web
      .renderButton(el, gisOptions)
      .catch((e: unknown) => {
        if (active) onErrorRef.current?.(e instanceof Error ? e : new Error(String(e)))
      })
    return () => {
      active = false
    }
  }, [key])

  return (
    <View>
      <div ref={target} />
    </View>
  )
}
