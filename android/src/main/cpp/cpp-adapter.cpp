#include <jni.h>
#include <fbjni/fbjni.h>
#include <NitroGoogleSignin/private/NitroGoogleSigninOnLoad.hpp>

JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* vm, void*) {
  return facebook::jni::initialize(vm, []() {
    margelo::nitro::nitrogooglesignin::registerAllNatives();
  });
}