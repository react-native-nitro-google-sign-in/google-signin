// Reads `.env` and writes the values the example needs:
// - ios/tmp.xcconfig (included by ios/Config.xcconfig, used by Info.plist)
// - env.generated.ts (imported by App.tsx)
const fs = require('node:fs')
const path = require('node:path')

const root = path.join(__dirname, '..')
const env = Object.fromEntries(
  fs
    .readFileSync(path.join(root, '.env'), 'utf8')
    .split('\n')
    .filter((line) => line.includes('=') && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=')
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()]
    })
)

fs.writeFileSync(
  path.join(root, 'ios/tmp.xcconfig'),
  `WEB_CLIENT_ID=${env.WEB_CLIENT_ID}\nREVERSED_CLIENT_ID=${env.REVERSED_CLIENT_ID}\n`
)
fs.writeFileSync(
  path.join(root, 'env.generated.ts'),
  `export const WEB_CLIENT_ID = ${JSON.stringify(env.WEB_CLIENT_ID)}\n`
)
