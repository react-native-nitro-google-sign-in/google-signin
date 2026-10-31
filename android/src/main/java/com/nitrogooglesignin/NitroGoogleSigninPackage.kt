package com.nitrogooglesignin

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.ViewManager
import com.margelo.nitro.nitrogooglesignin.NitroGoogleSigninOnLoad
import com.margelo.nitro.nitrogooglesignin.views.HybridGoogleSignInButtonManager

class NitroGoogleSigninPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? = null

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = listOf(HybridGoogleSignInButtonManager())

  override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
    ReactModuleInfoProvider { emptyMap() }

  companion object {
    init {
      NitroGoogleSigninOnLoad.initializeNative()
    }
  }
}
