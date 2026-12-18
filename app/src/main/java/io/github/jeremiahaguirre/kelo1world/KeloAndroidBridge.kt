package io.github.jeremiahaguirre.kelo1world

import android.webkit.JavascriptInterface

/**
 * Native bridge exposed to WebView as `window.KeloAndroid`.
 * Provides synchronous file-backed memory, Keystore-encrypted API keys, safe-area insets,
 * live system telemetry (connectivity, Battery Saver, thermal state), splash readiness,
 * orientation lock, immersive fullscreen, typed haptics, Photo Mode sharing, SAF downloads,
 * and external URL launching.
 */
class KeloAndroidBridge(
    private val memoryStore: KeloMemoryStore,
    private val secureStorage: KeloSecureStorage,
    private val onGetSafeAreaInsetsJson: () -> String,
    private val onGetSystemStateJson: () -> String,
    private val onNotifyFirstFrameRendered: () -> Unit,
    private val onSetKeepAwake: (Boolean) -> Unit,
    private val onSetOrientationLock: (String) -> Unit,
    private val onSetImmersiveMode: (Boolean) -> Unit,
    private val onHapticFeedback: (String) -> Unit,
    private val onSharePhotoDataUrl: (dataUrl: String, caption: String) -> Boolean,
    private val onSaveDownload: (filename: String, content: String) -> Unit,
    private val onOpenExternalUrl: (url: String) -> Unit
) {

    @JavascriptInterface
    fun memoryGetItem(key: String): String? = memoryStore.getItem(key)

    @JavascriptInterface
    fun memorySetItem(key: String, value: String) {
        memoryStore.setItem(key, value)
    }

    @JavascriptInterface
    fun memoryRemoveItem(key: String) {
        memoryStore.removeItem(key)
    }

    @JavascriptInterface
    fun memoryKeysJson(): String = memoryStore.keysJson()

    @JavascriptInterface
    fun memoryUsageBytes(): Long = memoryStore.usageBytes()

    @JavascriptInterface
    fun getKeysJson(): String = secureStorage.getKeysJson()

    @JavascriptInterface
    fun setKeysJson(json: String): Boolean = secureStorage.setKeysJson(json)

    @JavascriptInterface
    fun getSafeAreaInsetsJson(): String = onGetSafeAreaInsetsJson()

    @JavascriptInterface
    fun getSystemStateJson(): String = onGetSystemStateJson()

    @JavascriptInterface
    fun notifyFirstFrameRendered() {
        onNotifyFirstFrameRendered()
    }

    @JavascriptInterface
    fun setKeepAwake(enabled: Boolean) {
        onSetKeepAwake(enabled)
    }

    @JavascriptInterface
    fun setOrientationLock(mode: String) {
        onSetOrientationLock(mode)
    }

    @JavascriptInterface
    fun setImmersiveMode(enabled: Boolean) {
        onSetImmersiveMode(enabled)
    }

    @JavascriptInterface
    fun hapticTick() {
        onHapticFeedback("tick")
    }

    @JavascriptInterface
    fun hapticFeedback(kind: String) {
        onHapticFeedback(kind)
    }

    @JavascriptInterface
    fun sharePhotoDataUrl(dataUrl: String, caption: String): Boolean =
        onSharePhotoDataUrl(dataUrl, caption)

    @JavascriptInterface
    fun saveDownload(filename: String, content: String) {
        onSaveDownload(filename, content)
    }

    @JavascriptInterface
    fun openExternalUrl(url: String) {
        onOpenExternalUrl(url)
    }
}
