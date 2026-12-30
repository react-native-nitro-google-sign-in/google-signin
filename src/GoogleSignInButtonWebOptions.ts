/**
 * Fine-tuning for the Google button on **web** (Google Identity Services `renderButton`).
 * Ignored on iOS and Android.
 *
 * @see https://developers.google.com/identity/gsi/web/reference/js-reference#GsiButtonConfiguration
 */
export interface GoogleSignInButtonWebOptions {
  /** `icon` renders the logo only. Defaults to `icon` when `size="icon"`, else `standard`. */
  type?: 'standard' | 'icon'
  /** Defaults from `colorScheme`: Always `outline` (plain logo, no box). `filled_blue` and `filled_black` are opt-in and show Google's white logo box. */
  theme?: 'outline' | 'filled_blue' | 'filled_black'
  /** Button height. Defaults to `large` (the 40px-tall GIS button). */
  size?: 'large' | 'medium' | 'small'
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
  /** `circle` and `square` only apply to `type="icon"`. */
  shape?: 'rectangular' | 'pill' | 'circle' | 'square'
  /** Pixel width. Defaults from the `size` prop (standard 230, wide 312). */
  width?: number
  /** BCP-47 locale such as `fr`. Defaults to the browser language. */
  locale?: string
  logoAlignment?: 'left' | 'center'
}
