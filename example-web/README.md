# Web example

Runs the Expo example screen (`../example-expo/App.tsx`) in the browser, backed by the
library's Google Identity Services implementation (`src/*.web.ts(x)`).

```bash
cd example-web
cp .env.example .env        # set EXPO_PUBLIC_WEB_CLIENT_ID
bun install                 # or npm install; this app is standalone, not a root workspace
bun run web                 # http://localhost:8083
```

In Google Cloud, use a **Web application** OAuth client and add `http://localhost:8083`
to its **Authorized JavaScript origins**. If the consent screen is in Testing mode, add
your account as a test user.

Why standalone: the repo root pins a native-oriented React Native version, so this app
resolves React, React Native and `react-native-web` from its own `node_modules`
(see `metro.config.js`).
