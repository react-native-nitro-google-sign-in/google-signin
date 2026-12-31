import type { GoogleSignInButtonWebOptions } from './GoogleSignInButtonWebOptions'

export type WebGoogleSigninButtonProps = GoogleSignInButtonWebOptions & {
  /** Called when the button is rendered before Google's script has loaded. */
  onError?: (error: Error) => void
}

/**
 * Google's official sign-in button for **web**. Renders nothing on iOS and
 * Android: use {@link GoogleSignInButton} (works everywhere) or
 * {@link GoogleLogoButton} there.
 */
export function WebGoogleSigninButton(_props: WebGoogleSigninButtonProps) {
  return null
}
