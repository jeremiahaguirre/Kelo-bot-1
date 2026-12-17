package io.github.jeremiahaguirre.kelo1world

import android.webkit.JavascriptInterface

/**
 * Native bridge exposed to WebView as `window.KeloAndroid`.
 * Provides synchronous file-backed memory, Keystore-encrypted API keys, keep-awake,
 * haptics, SAF downloads, and external URL launching.
 */
class KeloAndroidBridge(
    private val memoryStore: KeloMemoryStore,
    private val secureStorage: KeloSecureStorage,
    private val onGetSafeAreaInsetsJson: () -> String,
    private val onSetKeepAwake: (Boolean) -> Unit,
    private val onHapticTick: () -> Unit,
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
    fun setKeepAwake(enabled: Boolean) {
        onSetKeepAwake(enabled)
    }

    @JavascriptInterface
    fun hapticTick() {
        onHapticTick()
    }

    @JavascriptInterface
    fun saveDownload(filename: String, content: String) {
        onSaveDownload(filename, content)
    }

    @JavascriptInterface
    fun openExternalUrl(url: String) {
        onOpenExternalUrl(url)
    }
}
