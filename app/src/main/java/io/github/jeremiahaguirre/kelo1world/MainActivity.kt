package io.github.jeremiahaguirre.kelo1world

import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.os.Message
import android.util.Log
import android.view.HapticFeedbackConstants
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import java.io.IOException
import java.net.URLConnection
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var memoryStore: KeloMemoryStore
    private lateinit var secureStorage: KeloSecureStorage

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingDownloadContent: String? = null
    private var pendingDownloadName: String = "kelo1-backup.json"

    private val fileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val callback = filePathCallback ?: return@registerForActivityResult
        filePathCallback = null

        val data = result.data
        val uris: Array<Uri>? = when {
            result.resultCode != RESULT_OK || data == null -> null
            data.clipData != null -> {
                val clip = data.clipData!!
                Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
            }
            data.data != null -> arrayOf(data.data!!)
            else -> null
        }
        callback.onReceiveValue(uris)
    }

    private val saveDocumentLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val content = pendingDownloadContent
        val name = pendingDownloadName
        pendingDownloadContent = null

        val uri = result.data?.data
        if (result.resultCode != RESULT_OK || uri == null || content == null) return@registerForActivityResult

        try {
            contentResolver.openOutputStream(uri)?.use { out ->
                out.write(content.toByteArray(Charsets.UTF_8))
                out.flush()
            }
            Toast.makeText(this, "Saved $name", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Log.w(TAG, "Failed saving exported file $name", e)
            Toast.makeText(this, "Could not save $name", Toast.LENGTH_SHORT).show()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(Color.TRANSPARENT)
        )

        memoryStore = KeloMemoryStore(applicationContext)
        secureStorage = KeloSecureStorage(applicationContext)

        val bgColor = Color.parseColor("#020617")
        val rootContainer = FrameLayout(this).apply {
            setBackgroundColor(bgColor)
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            windowInsets
        }

        val assetLoader = WebViewAssetLoader.Builder()
            .setDomain(APP_ASSET_DOMAIN)
            .addPathHandler("/assets/", KeloAssetsPathHandler())
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(bgColor)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                useWideViewPort = true
                loadWithOverviewMode = true
                setSupportZoom(false)
                builtInZoomControls = false
                displayZoomControls = false
                allowFileAccess = false
                allowContentAccess = true
                setSupportMultipleWindows(true)
                mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
                cacheMode = WebSettings.LOAD_DEFAULT
            }

            addJavascriptInterface(
                KeloAndroidBridge(
                    memoryStore = memoryStore,
                    secureStorage = secureStorage,
                    onSetKeepAwake = { enabled ->
                        runOnUiThread {
                            if (enabled) {
                                window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                            } else {
                                window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                            }
                        }
                    },
                    onHapticTick = {
                        runOnUiThread {
                            rootContainer.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
                        }
                    },
                    onSaveDownload = { filename, content ->
                        runOnUiThread {
                            launchSaveDocument(filename, content)
                        }
                    },
                    onOpenExternalUrl = { url ->
                        runOnUiThread {
                            openInExternalBrowser(Uri.parse(url))
                        }
                    }
                ),
                "KeloAndroid"
            )

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val uri = request.url
                    if (uri.host == APP_ASSET_DOMAIN) {
                        return false
                    }
                    return openInExternalBrowser(uri)
                }
            }

            webChromeClient = object : WebChromeClient() {
                override fun onCreateWindow(
                    view: WebView,
                    isDialog: Boolean,
                    isUserGesture: Boolean,
                    resultMsg: Message?
                ): Boolean {
                    val href = view.hitTestResult.extra
                    if (!href.isNullOrBlank()) {
                        openInExternalBrowser(Uri.parse(href))
                    }
                    return false
                }

                override fun onShowFileChooser(
                    webView: WebView,
                    filePathCallback: ValueCallback<Array<Uri>>,
                    fileChooserParams: FileChooserParams
                ): Boolean {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback

                    val allowMultiple =
                        fileChooserParams.mode == FileChooserParams.MODE_OPEN_MULTIPLE
                    val acceptTypes = fileChooserParams.acceptTypes
                        ?.filter { it.isNotBlank() }
                        ?.map { type ->
                            when {
                                type.equals(".json", ignoreCase = true) -> "application/json"
                                type.startsWith(".") -> "*/*"
                                else -> type
                            }
                        }
                        .orEmpty()

                    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = if (acceptTypes.size == 1) acceptTypes.first() else "*/*"
                        if (acceptTypes.size > 1) {
                            putExtra(Intent.EXTRA_MIME_TYPES, acceptTypes.toTypedArray())
                        }
                        if (allowMultiple) {
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
                        }
                    }

                    return try {
                        fileChooserLauncher.launch(intent)
                        true
                    } catch (e: Exception) {
                        Log.w(TAG, "Unable to launch file chooser", e)
                        this@MainActivity.filePathCallback = null
                        false
                    }
                }

                override fun onConsoleMessage(consoleMessage: ConsoleMessage): Boolean {
                    val msg =
                        "${consoleMessage.message()} (${consoleMessage.sourceId()}:${consoleMessage.lineNumber()})"
                    when (consoleMessage.messageLevel()) {
                        ConsoleMessage.MessageLevel.ERROR -> Log.e(TAG, msg)
                        ConsoleMessage.MessageLevel.WARNING -> Log.w(TAG, msg)
                        else -> Log.d(TAG, msg)
                    }
                    return true
                }
            }
        }

        rootContainer.addView(webView)
        setContentView(rootContainer)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val closeOverlayJs = """
                    (function() {
                        var shown = function(id) {
                            var el = document.getElementById(id);
                            return el && !el.classList.contains('hidden');
                        };
                        var click = function(id) {
                            var el = document.getElementById(id);
                            if (el) el.click();
                        };
                        if (document.getElementById('keloViewer') && typeof closeViewer === 'function') {
                            closeViewer();
                            return 'handled';
                        }
                        if (shown('aiConfigModal')) { click('btnCloseAIConfigModal'); return 'handled'; }
                        if (shown('codeViewerModal')) { click('btnCloseCodeModal'); return 'handled'; }
                        if (shown('skinBuyDialog')) { click('btnSkinBuyNo'); return 'handled'; }
                        if (shown('skinPreviewDialog')) { click('btnCloseSkinPreview'); return 'handled'; }
                        if (document.body.classList.contains('menu-open')) { click('btnCloseMenu'); return 'handled'; }
                        if (shown('exploreHelp') || shown('explorePlaces') || shown('svChooser') ||
                            (typeof state !== 'undefined' && state && state.cameraMode === 'visit')) {
                            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
                            return 'handled';
                        }
                        return 'exit';
                    })();
                """.trimIndent()

                webView.evaluateJavascript(closeOverlayJs) { result ->
                    if (result != "\"handled\"") {
                        moveTaskToBack(true)
                    }
                }
            }
        })

        if (savedInstanceState == null) {
            webView.loadUrl("https://$APP_ASSET_DOMAIN/assets/www/index.html")
        } else {
            webView.restoreState(savedInstanceState)
        }
    }

    private fun launchSaveDocument(filename: String, content: String) {
        pendingDownloadName = filename.ifBlank { "kelo1-backup.json" }
        pendingDownloadContent = content
        val mime = when {
            pendingDownloadName.endsWith(".json", ignoreCase = true) -> "application/json"
            pendingDownloadName.endsWith(".html", ignoreCase = true) -> "text/html"
            pendingDownloadName.endsWith(".txt", ignoreCase = true) -> "text/plain"
            else -> "application/octet-stream"
        }
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = mime
            putExtra(Intent.EXTRA_TITLE, pendingDownloadName)
        }
        try {
            saveDocumentLauncher.launch(intent)
        } catch (e: Exception) {
            pendingDownloadContent = null
            Log.w(TAG, "Unable to launch Save dialog for $pendingDownloadName", e)
            Toast.makeText(this, "Could not open save dialog", Toast.LENGTH_SHORT).show()
        }
    }

    private fun openInExternalBrowser(uri: Uri): Boolean {
        val scheme = uri.scheme?.lowercase(Locale.US)
        if (scheme == "http" || scheme == "https") {
            return try {
                startActivity(Intent(Intent.ACTION_VIEW, uri))
                true
            } catch (e: Exception) {
                Log.w(TAG, "Unable to open external URL: $uri", e)
                false
            }
        }
        return false
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onPause() {
        webView.evaluateJavascript(
            "if (typeof savePersistentBrainStateNow === 'function') { savePersistentBrainStateNow(); }",
            null
        )
        memoryStore.flushSync()
        webView.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onDestroy() {
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        pendingDownloadContent = null
        memoryStore.shutdown()
        (webView.parent as? ViewGroup)?.removeView(webView)
        webView.stopLoading()
        webView.destroy()
        super.onDestroy()
    }

    private inner class KeloAssetsPathHandler : WebViewAssetLoader.PathHandler {
        override fun handle(path: String): WebResourceResponse? {
            val cleanPath = path
                .substringBefore('?')
                .substringBefore('#')
                .trimStart('/')

            if (cleanPath.isEmpty() || cleanPath.contains("..")) {
                return null
            }

            return try {
                val inputStream = applicationContext.assets.open(cleanPath)
                val (mimeType, encoding) = guessMimeAndEncoding(cleanPath)
                WebResourceResponse(
                    mimeType,
                    encoding,
                    200,
                    "OK",
                    mapOf("Access-Control-Allow-Origin" to "https://$APP_ASSET_DOMAIN"),
                    inputStream
                )
            } catch (e: IOException) {
                Log.w(TAG, "Asset not found: $cleanPath")
                null
            }
        }

        private fun guessMimeAndEncoding(path: String): Pair<String, String?> {
            val ext = path.substringAfterLast('.', "").lowercase(Locale.US)
            return when (ext) {
                "html", "htm" -> "text/html" to "UTF-8"
                "js", "mjs" -> "application/javascript" to "UTF-8"
                "css" -> "text/css" to "UTF-8"
                "json" -> "application/json" to "UTF-8"
                "svg" -> "image/svg+xml" to "UTF-8"
                "png" -> "image/png" to null
                "jpg", "jpeg" -> "image/jpeg" to null
                "webp" -> "image/webp" to null
                "gif" -> "image/gif" to null
                "ico" -> "image/x-icon" to null
                "glb" -> "model/gltf-binary" to null
                "gltf" -> "model/gltf+json" to "UTF-8"
                "hdr" -> "application/octet-stream" to null
                "wasm" -> "application/wasm" to null
                "woff2" -> "font/woff2" to null
                "woff" -> "font/woff" to null
                "ttf" -> "font/ttf" to null
                "mp3" -> "audio/mpeg" to null
                "ogg" -> "audio/ogg" to null
                "wav" -> "audio/wav" to null
                else -> (URLConnection.guessContentTypeFromName(path) ?: "application/octet-stream") to null
            }
        }
    }

    companion object {
        private const val TAG = "Kelo1World"
        private const val APP_ASSET_DOMAIN = "appassets.androidplatform.net"
    }
}
