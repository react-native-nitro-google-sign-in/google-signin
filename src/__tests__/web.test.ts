import { beforeEach, describe, expect, test } from 'bun:test'
import * as web from '../web/core'

const b64 = (o: object) =>
  Buffer.from(JSON.stringify(o)).toString('base64url')
const jwt = (claims: object) => `${b64({ alg: 'none' })}.${b64(claims)}.sig`

let callback: (r: { credential: string }) => void = () => {}
let moment: 'none' | 'skipped' | 'open' = 'none'
let cancelled = 0

const store = new Map<string, string>()
beforeEach(() => {
  store.clear()
  ;(globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  }
  web.__resetForTests()
  moment = 'none'
  cancelled = 0
  ;(globalThis as any).document = {}
  ;(globalThis as any).window = {
    google: {
      accounts: {
        id: {
          initialize: (c: any) => (callback = c.callback),
          prompt: (l: any) =>
            moment === 'open'
              ? undefined
              : moment === 'skipped'
              ? l({ isNotDisplayed: () => false, isSkippedMoment: () => true, isDismissedMoment: () => false })
              : callback({
                  credential: jwt({ sub: '42', email: 'a@b.c', name: 'Zoë', picture: 'p', aud: 'x', exp: Math.floor(Date.now() / 1000) + 3600 }),
                }),
          disableAutoSelect: () => {},
          renderButton: () => {},
          revoke: (_h: string, done: any) => done({ successful: true }),
          cancel: () => void cancelled++,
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

  test('session survives a reload and is dropped on signOut', async () => {
    web.configure({ webClientId: 'x' })
    await web.prompt()
    web.__simulateReload()
    expect(web.getCurrentUser()?.user.email).toBe('a@b.c')
    web.__simulateReload()
    await web.signOut()
    web.__simulateReload()
    expect(web.getCurrentUser()).toBeNull()
  })

  test('a stored session for another client is ignored', async () => {
    web.configure({ webClientId: 'x' })
    await web.prompt()
    web.__simulateReload()
    web.configure({ webClientId: 'other' })
    expect(web.getCurrentUser()).toBeNull()
  })

  test('an unanswered prompt is replaced by the next one', async () => {
    web.configure({ webClientId: 'x' })
    moment = 'open'
    const first = web.prompt()
    await new Promise((r) => setTimeout(r, 0))
    moment = 'none'
    const second = web.prompt()
    expect((await first).type).toBe('cancelled')
    expect((await second).type).toBe('success')
    expect(cancelled).toBe(1)
  })

  test('a button rendered before configure() waits for it', async () => {
    let rendered = 0
    ;(globalThis as any).window.google.accounts.id.renderButton = () => void rendered++
    const el = { replaceChildren: () => {} } as any
    const pendingRender = web.renderButton(el, {})
    await new Promise((r) => setTimeout(r, 0))
    expect(rendered).toBe(0)
    web.configure({ webClientId: 'x' })
    await pendingRender
    expect(rendered).toBe(1)
  })

  test('checkClientLibrary resolves when GIS is loaded', async () => {
    await web.checkClientLibrary()
  })

  test('checkClientLibrary rejects PLAY_SERVICES_NOT_AVAILABLE, then recovers', async () => {
    const google = (globalThis as any).window.google
    ;(globalThis as any).window.google = undefined
    await expect(web.checkClientLibrary()).rejects.toMatchObject({
      code: 'PLAY_SERVICES_NOT_AVAILABLE',
    })
    ;(globalThis as any).window.google = google
    await web.checkClientLibrary()
  })
})
