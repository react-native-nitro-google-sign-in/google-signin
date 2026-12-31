const { getDefaultConfig } = require('expo/metro-config')
const path = require('path')

const projectRoot = __dirname
const repoRoot = path.resolve(projectRoot, '..')

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(projectRoot)

// Shared sources: the library (`src`) and the Expo example screen.
config.watchFolders = [
  path.resolve(repoRoot, 'src'),
  path.resolve(repoRoot, 'example-expo'),
]

// Resolve every dependency from this app only, so the library and the shared
// example screen use this app's React / React Native (Web) and not the repo
// root's native-oriented install.
config.resolver.nodeModulesPaths = [path.resolve(projectRoot, 'node_modules')]
config.resolver.disableHierarchicalLookup = true

// Use the library from source, so web uses `src/*.web.ts(x)` and never loads Nitro.
const LIBRARY = 'react-native-nitro-google-signin'
const upstream = config.resolver.resolveRequest
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolve = upstream ?? context.resolveRequest
  if (moduleName === LIBRARY) {
    return resolve(context, path.resolve(repoRoot, 'src/index'), platform)
  }
  return resolve(context, moduleName, platform)
}

module.exports = config
