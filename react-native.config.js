const path = require('path')

/**
 * @type {import('@react-native-community/cli-types').Config}
 */
module.exports = {
  dependency: {
    platforms: {
      ios: {
        // The CLI's default podspec search globs the library root and would follow the
        // example app's SPM build folder, which links back to the root, forever.
        podspecPath: path.join(__dirname, 'NitroGoogleSignin.podspec'),
      },
      android: {
        // Same reason: the default component descriptor search globs the library root.
        componentDescriptors: [],
      },
    },
  },
}
