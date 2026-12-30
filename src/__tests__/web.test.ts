import { beforeEach, describe, expect, test } from 'bun:test'
import * as web from '../web/core'

const b64 = (o: object) =>
  Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (claims: object) => `${b64({ alg: 'none' })}.${b64(claims)}.sig`

let callback: (r: { credential: string }) => void = () => {}
let moment: 'none' | 'skipped' = 'none'

beforeEach(() => {
  web.__resetForTests()
  moment = 'none'
  ;(globalThis as any).document = {}
  ;(globalThis as any).window = {
    google: {
      accounts: {
        id: {
          initialize: (c: any) => (callback = c.callback),
          prompt: (l: any) =>
            moment === 'skipped'
              ? l({ isNotDisplayed: () => false, isSkippedMoment: () => true, isDismissedMoment: () => false })
              : callback({
                  credential: jwt({ sub: '42', email: 'a@b.c', name: 'Zoë', picture: 'p' }),
                }),
          disableAutoSelect: () => {},
          renderButton: () => {},
          revoke: (_h: string, done: any) => done({ successful: true }),
          cancel: () => {},
        },
        oauth2: {
          initTokenClient: (c: any) => ({
            requestAccessToken: () =>
              c.callback({ access_token: 'tok', expires_in: 3600, scope: c.scope }),
          }),
          initCodeClient: (c: any) => ({
            requestCode: () => c.callback({ code: 'code123', scope: c.scope }),
          }),
          revoke: (_t: string, done: any) => done(),
        },
      },
    },
  }
})

describe('web core', () => {
  test('signIn parses the ID token into a user', async () => {
    web.configure({ webClientId: 'id.apps.googleusercontent.com' })
    const res = await web.prompt()
    expect(res.type).toBe('success')
    expect(res.data?.user).toMatchObject({ id: '42', email: 'a@b.c', name: 'Zoë' })
    expect(web.getCurrentUser()?.idToken).toContain('.')
  })

  test('skipped prompt resolves noSavedCredentialFound', async () => {
    web.configure({ webClientId: 'x' })
    moment = 'skipped'
    expect((await web.prompt()).type).toBe('noSavedCredentialFound')
  })

  test('requires configure and a real client id', async () => {
    await expect(web.prompt()).rejects.toMatchObject({ code: 'IN_PROGRESS' })
    web.configure({ webClientId: 'autoDetect' })
    await expect(web.prompt()).rejects.toMatchObject({ code: 'DEVELOPER_ERROR' })
  })

  test('requestScopes needs a user, then returns a token and grants scopes', async () => {
    web.configure({ webClientId: 'x' })
    await expect(web.requestScopes(['s1'])).rejects.toMatchObject({ code: 'SIGN_IN_REQUIRED' })
    await web.prompt()
    expect(await web.requestScopes(['s1'])).toEqual({ accessToken: 'tok', serverAuthCode: null })
    expect(web.getCurrentUser()?.scopes).toContain('s1')
    expect((await web.getTokens()).accessToken).toBe('tok')
  })

  test('offlineAccess returns a server auth code', async () => {
    web.configure({ webClientId: 'x', offlineAccess: true })
    await web.prompt()
    expect(await web.requestScopes(['s1'])).toEqual({ accessToken: null, serverAuthCode: 'code123' })
  })

  test('signOut clears the session', async () => {
    web.configure({ webClientId: 'x' })
    await web.prompt()
    await web.signOut()
    expect(web.getCurrentUser()).toBeNull()
    await expect(web.getTokens()).rejects.toMatchObject({ code: 'SIGN_IN_REQUIRED' })
  })
})
