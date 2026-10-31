import { Android, Apple, type HybridView } from 'react-native-nitro-modules'

export type GoogleSignInButtonColorScheme = 'light' | 'dark'

export type GoogleSignInButtonNativeSize = 'standard' | 'wide' | 'icon'

/** Positions the SDK button inside the view bounds (e.g. when the parent is wider than the button). */
export type GoogleSignInButtonContentAlignment = 'center' | 'leading' | 'trailing'

@Apple({ language: 'swift', implementation: { className: 'HybridGoogleSignInButton' } })
@Android({ language: 'kotlin', implementation: { className: 'HybridGoogleSignInButton' } })
export declare class GoogleSignInButton extends HybridView {
  colorScheme: GoogleSignInButtonColorScheme
  size: GoogleSignInButtonNativeSize
  disabled: boolean
  contentAlignment?: GoogleSignInButtonContentAlignment
  onPress: () => void
}

export * from '#nitro/GoogleSignInButton'
