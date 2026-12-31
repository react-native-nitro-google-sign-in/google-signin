import React from 'react'
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import { GOOGLE_LOGO_URI } from './googleLogo'

export type GoogleLogoButtonVariant = 'standard' | 'icon'
export type GoogleLogoButtonShape = 'rectangular' | 'circular'
export type GoogleLogoButtonTheme = 'light' | 'dark' | 'neutral'

export interface GoogleLogoButtonProps {
  /** Button text. Ignored for `variant="icon"` (used as the accessibility label). */
  label?: string
  /** `standard` shows the logo and label, `icon` shows the logo only. */
  variant?: GoogleLogoButtonVariant
  /** `circular` gives a pill (or a circle for `variant="icon"`). */
  shape?: GoogleLogoButtonShape
  theme?: GoogleLogoButtonTheme
  /**
   * Style for the label. Google's guidelines ask for Roboto, weight 500: pass
   * `{ fontFamily: 'Roboto' }` once the font is bundled in your app.
   */
  textStyle?: StyleProp<TextStyle>
}

const THEMES = {
  light: { background: '#FFFFFF', border: '#747775', text: '#1F1F1F' },
  dark: { background: '#131314', border: '#8E918F', text: '#E3E3E3' },
  neutral: { background: '#F2F2F2', border: 'transparent', text: '#1F1F1F' },
} as const

const HEIGHT = 40

/**
 * Custom-drawn "Sign in with Google" button that follows Google's branding
 * guidelines. The Google logo sits directly on the button with **no background
 * box**, in light, dark and neutral themes.
 *
 * Pure React Native, so it renders the same on iOS, Android and web. It is only
 * a button: wire `onPress` to `GoogleOneTapSignIn.signIn()` (or
 * `createAccount()` / `presentExplicitSignIn()`).
 */
export function GoogleLogoButton({
  label = 'Sign in with Google',
  variant = 'standard',
  shape = 'rectangular',
  theme = 'light',
  textStyle,
  style,
  disabled,
  ...pressableProps
}: PressableProps & GoogleLogoButtonProps) {
  const colors = THEMES[theme]
  const isIcon = variant === 'icon'
  const radius = shape === 'circular' ? HEIGHT / 2 : 4

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      {...pressableProps}
      style={(state) => {
        const user =
          typeof style === 'function' ? style(state) : (style as StyleProp<ViewStyle>)
        return [
          styles.base,
          {
            backgroundColor: colors.background,
            borderColor: colors.border,
            borderRadius: radius,
            height: HEIGHT,
            ...(isIcon ? { width: HEIGHT, paddingHorizontal: 0 } : null),
            opacity: disabled ? 0.38 : state.pressed ? 0.88 : 1,
          },
          user,
        ]
      }}
    >
      <Image source={{ uri: GOOGLE_LOGO_URI }} style={styles.logo} accessible={false} />
      {isIcon ? null : (
        <Text
          numberOfLines={1}
          style={[styles.label, { color: colors.text }, textStyle]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  logo: { width: 20, height: 20 },
  label: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '500',
  },
})
