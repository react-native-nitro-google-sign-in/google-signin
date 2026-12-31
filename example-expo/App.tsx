import { StatusBar } from 'expo-status-bar'
import React, { Fragment, useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import {
  GoogleOneTapSignIn,
  GoogleLogoButton,
  GoogleSignInButton,
  WebGoogleSigninButton,
  isCancelledResponse,
  isErrorWithCode,
  isNoSavedCredentialFoundResponse,
  isSuccessResponse,
  statusCodes,
  type OneTapSuccessData,
} from 'react-native-nitro-google-signin'

const DRIVE_FULL_SCOPE = 'https://www.googleapis.com/auth/drive'

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_WEB_CLIENT_ID ?? ''

/** Prefix for Metro / logcat filtering while verifying getCurrentUser + scopes. */
const LOG_TAG = '[GoogleSignIn:getCurrentUser]'

console.log('WEB_CLIENT_ID', WEB_CLIENT_ID)

function logCurrentUser(label: string, data: OneTapSuccessData | null): void {
  if (!data) {
    console.log(LOG_TAG, label, '→ null')
    return
  }
  console.log(LOG_TAG, label, {
    id: data.user.id,
    email: data.user.email,
    name: data.user.name,
    scopes: data.scopes,
    scopesCount: data.scopes.length,
    hasIdToken: Boolean(data.idToken),
    serverAuthCode: data.serverAuthCode,
  })
}

function formatGoogleSignInError(error: unknown, fallback: string): string {
  if (isErrorWithCode(error)) {
    return `${error.code}: ${error.message}`
  }
  if (error instanceof Error) {
    return error.message
  }
  return fallback
}

function formatSignInResponse(
  response: Awaited<ReturnType<typeof GoogleOneTapSignIn.createAccount>>
): string {
  if (isCancelledResponse(response)) {
    return `${statusCodes.SIGN_IN_CANCELLED}: Sign-in cancelled`
  }
  if (isNoSavedCredentialFoundResponse(response)) {
    return 'No saved Google account found'
  }
  return 'Sign-in did not complete'
}

export default function App() {
  const [status, setStatus] = useState('Sign in below (Expo dev build)')
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<OneTapSuccessData | null>(null)
  const [extraScopesStatus, setExtraScopesStatus] = useState<string | null>(
    null
  )
  const [tokensStatus, setTokensStatus] = useState<string | null>(null)
  const [lastAccessToken, setLastAccessToken] = useState<string | null>(null)
  const [currentUserStatus, setCurrentUserStatus] = useState<string | null>(
    null
  )

  useEffect(() => {
    GoogleOneTapSignIn.configure({
      webClientId: WEB_CLIENT_ID,
      offlineAccess: false,
    })
    logCurrentUser(
      'getCurrentUser() on mount (after configure)',
      GoogleOneTapSignIn.getCurrentUser()
    )
  }, [])

  const onSignInSuccess = (data: OneTapSuccessData) => {
    logCurrentUser('onSignInSuccess (response.data)', data)
    logCurrentUser(
      'getCurrentUser() right after sign-in',
      GoogleOneTapSignIn.getCurrentUser()
    )
    setUser(data)
    setTokensStatus(null)
    setLastAccessToken(null)
    setCurrentUserStatus(null)
    setStatus(`Signed in as ${data.user.email ?? data.user.id}`)
  }

  const onSignInError = (e: unknown) => {
    setStatus(formatGoogleSignInError(e, 'Sign-in failed'))
  }

  const chooseAnotherAccount = async () => {
    setLoading(true)
    setExtraScopesStatus(null)
    setStatus('Choose a Google account…')
    try {
      await GoogleOneTapSignIn.checkPlayServices()
      let response = await GoogleOneTapSignIn.createAccount()
      if (isNoSavedCredentialFoundResponse(response)) {
        response = await GoogleOneTapSignIn.presentExplicitSignIn()
      }
      if (isSuccessResponse(response)) {
        onSignInSuccess(response.data)
      } else {
        setStatus(formatSignInResponse(response))
      }
    } catch (e) {
      setStatus(formatGoogleSignInError(e, 'Account selection failed'))
    } finally {
      setLoading(false)
    }
  }

  const requestAdditionalScopes = async () => {
    if (!user) {
      setExtraScopesStatus('Sign in first, then request additional scopes.')
      return
    }

    setLoading(true)
    setExtraScopesStatus('Requesting Drive full access…')
    logCurrentUser(
      'getCurrentUser() before requestScopes',
      GoogleOneTapSignIn.getCurrentUser()
    )
    try {
      const result = await GoogleOneTapSignIn.requestScopes([DRIVE_FULL_SCOPE])
      console.log(LOG_TAG, 'requestScopes result', {
        hasAccessToken: Boolean(result.accessToken),
        serverAuthCode: result.serverAuthCode,
      })
      logCurrentUser(
        'getCurrentUser() after requestScopes (expect Drive scope)',
        GoogleOneTapSignIn.getCurrentUser()
      )
      if (result.accessToken) {
        const authHint = result.serverAuthCode
          ? `access token + server auth code (${result.serverAuthCode.slice(0, 12)}…)`
          : 'access token (no server auth code — enable offlineAccess for that)'
        setExtraScopesStatus(`Scope granted with ${authHint}.`)
      } else if (result.serverAuthCode) {
        setExtraScopesStatus(
          `Scope granted. Server auth code received (${result.serverAuthCode.slice(0, 12)}…).`
        )
      } else {
        setExtraScopesStatus(
          'Authorization finished without an access token or server auth code.'
        )
      }
    } catch (e) {
      setExtraScopesStatus(
        formatGoogleSignInError(e, 'Failed to request scopes')
      )
      console.log(LOG_TAG, 'requestAdditionalScopes error', e)
    } finally {
      setLoading(false)
    }
  }

  const getCurrentUser = () => {
    const current = GoogleOneTapSignIn.getCurrentUser()
    logCurrentUser('Get current user button', current)
    if (!current) {
      setCurrentUserStatus('getCurrentUser() → null (not signed in)')
      return
    }
    setCurrentUserStatus(
      `getCurrentUser() → ${current.user.email ?? current.user.id}; scopes: ${current.scopes.join(', ') || '(none)'}`
    )
  }

  const getTokens = async () => {
    if (!user) {
      setTokensStatus('Sign in first, then call getTokens().')
      return
    }

    setLoading(true)
    setTokensStatus('Fetching tokens…')
    try {
      const { idToken, accessToken } = await GoogleOneTapSignIn.getTokens()
      setLastAccessToken(accessToken)
      setTokensStatus(
        `getTokens() OK — idToken: ${idToken.slice(0, 16)}…, accessToken: ${accessToken.slice(0, 16)}…`
      )
    } catch (e) {
      setLastAccessToken(null)
      setTokensStatus(formatGoogleSignInError(e, 'getTokens() failed'))
    } finally {
      setLoading(false)
    }
  }

  const clearCachedAccessToken = async () => {
    if (!lastAccessToken) {
      setTokensStatus('Call getTokens() first to obtain an access token.')
      return
    }

    setLoading(true)
    setTokensStatus('Clearing cached access token…')
    try {
      await GoogleOneTapSignIn.clearCachedAccessToken(lastAccessToken)
      setTokensStatus(
        'clearCachedAccessToken() OK. Call getTokens() again to fetch a fresh token.'
      )
      setLastAccessToken(null)
    } catch (e) {
      setTokensStatus(
        formatGoogleSignInError(e, 'clearCachedAccessToken() failed')
      )
    } finally {
      setLoading(false)
    }
  }

  const signOut = async () => {
    try {
      setLoading(true)
      setStatus('Signing out…')
      await GoogleOneTapSignIn.signOut()
      logCurrentUser(
        'getCurrentUser() after signOut (expect null)',
        GoogleOneTapSignIn.getCurrentUser()
      )
      setUser(null)
      setExtraScopesStatus(null)
      setTokensStatus(null)
      setLastAccessToken(null)
      setCurrentUserStatus(null)
      setStatus('Signed out')
    } catch (e) {
      setStatus(formatGoogleSignInError(e, 'Sign out failed'))
    } finally {
      setLoading(false)
    }
  }

  const revokeAccess = async () => {
    try {
      setLoading(true)
      setStatus('Revoking access…')
      await GoogleOneTapSignIn.revokeAccess(user?.user.id ?? '')
      logCurrentUser(
        'getCurrentUser() after revokeAccess (expect null)',
        GoogleOneTapSignIn.getCurrentUser()
      )
      setUser(null)
      setExtraScopesStatus(null)
      setTokensStatus(null)
      setLastAccessToken(null)
      setCurrentUserStatus(null)
      setStatus('Access revoked')
    } catch (e) {
      setStatus(formatGoogleSignInError(e, 'Revoke access failed'))
    } finally {
      setLoading(false)
    }
  }

  const isSignedIn = user != null

  return (
    <View style={styles.root}>
      <StatusBar style="auto" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {loading ? <ActivityIndicator size="large" /> : null}
        <Text style={styles.status}>{status}</Text>

        {user ? (
          <Fragment>
            <Text style={styles.status}>{`Name: ${user.user.name}`}</Text>
            <Text style={styles.status}>{`Email: ${user.user.email}`}</Text>
            <Image
              source={user.user.photo ? { uri: user.user.photo } : undefined}
              style={styles.photo}
            />
          </Fragment>
        ) : null}

        {extraScopesStatus ? (
          <Text style={styles.hint}>{extraScopesStatus}</Text>
        ) : null}

        {tokensStatus ? <Text style={styles.hint}>{tokensStatus}</Text> : null}

        {currentUserStatus ? (
          <Text style={styles.hint}>{currentUserStatus}</Text>
        ) : null}

        {!isSignedIn ? (
          <View style={styles.signInButtonContainer} collapsable={false}>
            <GoogleSignInButton
              colorScheme="dark"
              size="wide"
              contentAlignment="center"
              disabled={loading}
              onSignInSuccess={onSignInSuccess}
              onSignInError={onSignInError}
              style={styles.signInButton}
            />
          </View>
        ) : null}

        {!isSignedIn ? (
          <View style={styles.logoButtons}>
            <GoogleLogoButton
              theme="light"
              disabled={loading}
              onPress={chooseAnotherAccount}
            />
            <GoogleLogoButton
              theme="dark"
              shape="circular"
              label="Continue with Google"
              disabled={loading}
              onPress={chooseAnotherAccount}
            />
            <GoogleLogoButton
              theme="neutral"
              disabled={loading}
              onPress={chooseAnotherAccount}
            />
            <View style={styles.logoRow}>
              <GoogleLogoButton
                variant="icon"
                theme="light"
                disabled={loading}
                onPress={chooseAnotherAccount}
              />
              <GoogleLogoButton
                variant="icon"
                shape="circular"
                theme="dark"
                disabled={loading}
                onPress={chooseAnotherAccount}
              />
            </View>
            <WebGoogleSigninButton
              theme="filled_blue"
              text="continue_with"
              shape="pill"
              onError={(e) => setStatus(e.message)}
            />
          </View>
        ) : (
          <View style={styles.actions}>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : chooseAnotherAccount}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Choose another account
            </Text>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : requestAdditionalScopes}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Request drive full access
            </Text>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : getTokens}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Get tokens
            </Text>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : getCurrentUser}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Get current user
            </Text>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : clearCachedAccessToken}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Clear cached access token
            </Text>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : signOut}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Sign out
            </Text>
            <Text
              accessibilityRole="button"
              onPress={loading ? undefined : revokeAccess}
              style={[styles.action, loading && styles.actionDisabled]}
            >
              Revoke access
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    gap: 16,
  },
  status: {
    fontSize: 16,
    textAlign: 'center',
  },
  hint: {
    fontSize: 14,
    textAlign: 'center',
    color: '#555',
    paddingHorizontal: 8,
  },
  signInButtonContainer: {
    width: 312,
    height: 48,
    alignSelf: 'center',
  },
  signInButton: {
    width: 312,
    height: 48,
    flexShrink: 0,
  },
  logoButtons: {
    gap: 12,
    alignItems: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actions: {
    gap: 12,
    alignItems: 'center',
  },
  action: {
    color: '#1A73E8',
    fontSize: 16,
    fontWeight: '500',
    paddingVertical: 8,
  },
  actionDisabled: {
    opacity: 0.5,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
})
