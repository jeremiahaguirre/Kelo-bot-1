package io.github.jeremiahaguirre.kelo1world

import android.annotation.SuppressLint
import android.content.ComponentCallbacks2
import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.util.Log
import android.view.HapticFeedbackConstants
import android.view.ViewGroup
import android.view.WindowManager
import android.webkit.ConsoleMessage
import android.webkit.RenderProcessGoneDetail
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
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
import java.io.ByteArrayInputStream
import java.io.IOException
import java.util.Locale

class MainActivity : AppCompatActivity() {

    private var webView: WebView? = null
    private var rootContainerView: FrameLayout? = null
    private var isActivityPaused: Boolean = false
    @Volatile
    private var safeAreaInsetsDp: IntArray = intArrayOf(0, 0, 0, 0)
    @Volatile
    private var isImeVisible: Boolean = false
    private lateinit var memoryStore: KeloMemoryStore
    private lateinit var secureStorage: KeloSecureStorage
    private lateinit var localServer: KeloLocalAssetServer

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
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.isNavigationBarContrastEnforced = false
            window.isStatusBarContrastEnforced = false
        }

        memoryStore = KeloMemoryStore(applicationContext)
        secureStorage = KeloSecureStorage(applicationContext)
        localServer = KeloLocalAssetServer(applicationContext.assets, "www").apply { start() }

        val bgColor = Color.parseColor("#020617")
        val rootContainer = FrameLayout(this).apply {
            setBackgroundColor(bgColor)
            layoutParams = ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
            )
        }
        rootContainerView = rootContainer

        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
            )
            val ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime())
            val imeOpen = windowInsets.isVisible(WindowInsetsCompat.Type.ime()) && ime.bottom > 0
            val density = resources.displayMetrics.density.coerceAtLeast(1f)
            val topDp = (bars.top / density + 0.5f).toInt().coerceAtLeast(0)
            val rightDp = (bars.right / density + 0.5f).toInt().coerceAtLeast(0)
            val bottomDp = if (imeOpen) 0 else (bars.bottom / density + 0.5f).toInt().coerceAtLeast(0)
            val leftDp = (bars.left / density + 0.5f).toInt().coerceAtLeast(0)
            safeAreaInsetsDp = intArrayOf(topDp, rightDp, bottomDp, leftDp)
            isImeVisible = imeOpen

            // Keep 3D WebGL full-bleed behind status/nav bars & display cutouts (no dark bars);
            // only apply bottom padding while the soft keyboard is visible so inputs stay clear.
            view.setPadding(0, 0, 0, if (imeOpen) ime.bottom else 0)
            pushSafeAreaInsetsToWeb()
            WindowInsetsCompat.CONSUMED
        }

        setContentView(rootContainer)
        ViewCompat.requestApplyInsets(rootContainer)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                val activeWebView = webView
                if (activeWebView == null) {
                    moveTaskToBack(true)
                    return
                }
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

                activeWebView.evaluateJavascript(closeOverlayJs) { result ->
                    if (result != "\"handled\"") {
                        moveTaskToBack(true)
                    }
                }
            }
        })

        // Defer Chromium WebView inflation & page load until after the first window surface
        // commits, avoiding 1000ms SurfaceSyncGroup timeouts on cold start.
        rootContainer.post {
            if (!isFinishing && !isDestroyed && webView == null) {
                attachAndLoadWebView(rootContainer, bgColor)
            }
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun attachAndLoadWebView(rootContainer: FrameLayout, bgColor: Int) {
        val createdWebView = WebView(this).apply {
            setBackgroundColor(bgColor)
            overScrollMode = android.view.View.OVER_SCROLL_NEVER
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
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
                textZoom = clampedWebTextZoom()
            }

            addJavascriptInterface(
                KeloAndroidBridge(
                    memoryStore = memoryStore,
                    secureStorage = secureStorage,
                    onGetSafeAreaInsetsJson = { safeAreaInsetsJson() },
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
                    val uri = request.url
                    if (uri.host == "127.0.0.1" && uri.port == localServer.port) {
                        return serveBundledAsset(uri.path)
                    }
                    val urlString = uri.toString()
                    if (KeloRefImageProxy.shouldIntercept(
                            method = request.method,
                            rawUrl = urlString,
                            requestHeaders = request.requestHeaders,
                            allowedOrigin = localServer.baseUrl
                        )
                    ) {
                        return KeloRefImageProxy.fetchImage(urlString, localServer.baseUrl)
                    }
                    return super.shouldInterceptRequest(view, request)
                }

                override fun shouldOverrideUrlLoading(
                    view: WebView,
                    request: WebResourceRequest
                ): Boolean {
                    val uri = request.url
                    if (uri.host == "127.0.0.1" && uri.port == localServer.port) {
                        return false
                    }
                    return openInExternalBrowser(uri)
                }

                override fun onPageFinished(view: WebView, url: String?) {
                    super.onPageFinished(view, url)
                    pushSafeAreaInsetsToWeb()
                }

                override fun onReceivedError(
                    view: WebView,
                    request: WebResourceRequest,
                    error: WebResourceError
                ) {
                    if (request.isForMainFrame) {
                        Log.e(TAG, "Main frame load error ${error.errorCode}: ${error.description} (${request.url})")
                    }
                }

                override fun onRenderProcessGone(
                    view: WebView,
                    detail: RenderProcessGoneDetail
                ): Boolean {
                    val didCrash = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        detail.didCrash()
                    } else {
                        true
                    }
                    Log.e(TAG, "WebView render process gone (didCrash=$didCrash); reloading activity")
                    recreate()
                    return true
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

        webView = createdWebView
        rootContainer.addView(createdWebView)
        if (isActivityPaused) {
            createdWebView.onPause()
            createdWebView.pauseTimers()
        }
        createdWebView.loadUrl("${localServer.baseUrl}/index.html")
    }

    private fun serveBundledAsset(rawPath: String?): WebResourceResponse {
        val decoded = (rawPath ?: "").substringBefore('?').substringBefore('#')
        if (decoded.contains("..") || decoded.contains('\\') || decoded.contains('\u0000')) {
            return WebResourceResponse(
                "text/plain",
                "UTF-8",
                400,
                "Bad Request",
                mapOf("Cache-Control" to "no-cache"),
                ByteArrayInputStream("400 Bad Request".toByteArray(Charsets.UTF_8))
            )
        }
        val cleanPath = decoded.trimStart('/').ifEmpty { "index.html" }
        return try {
            val stream = applicationContext.assets.open("www/$cleanPath")
            val (mime, encoding) = KeloLocalAssetServer.guessMimeAndEncoding(cleanPath)
            val cacheControl = KeloLocalAssetServer.cacheControlForPath(cleanPath)
            WebResourceResponse(
                mime,
                encoding,
                200,
                "OK",
                mapOf(
                    "Access-Control-Allow-Origin" to "*",
                    "Cache-Control" to cacheControl
                ),
                stream
            )
        } catch (_: IOException) {
            WebResourceResponse(
                "text/plain",
                "UTF-8",
                404,
                "Not Found",
                mapOf("Cache-Control" to "no-cache"),
                ByteArrayInputStream("404 Not Found".toByteArray(Charsets.UTF_8))
            )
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

    override fun onPause() {
        isActivityPaused = true
        webView?.evaluateJavascript(
            "if (typeof savePersistentBrainStateNow === 'function') { savePersistentBrainStateNow(); }" +
                "if (window.keloAndroidLifecycle && typeof window.keloAndroidLifecycle.onPause === 'function') { window.keloAndroidLifecycle.onPause(); }",
            null
        )
        memoryStore.flushSync()
        webView?.onPause()
        webView?.pauseTimers()
        super.onPause()
    }

    private fun clampedWebTextZoom(): Int =
        (resources.configuration.fontScale * 100f).toInt().coerceIn(95, 112)

    private fun safeAreaInsetsJson(): String {
        val insets = safeAreaInsetsDp
        return "{\"top\":${insets[0]},\"right\":${insets[1]},\"bottom\":${insets[2]},\"left\":${insets[3]},\"ime\":$isImeVisible}"
    }

    private fun pushSafeAreaInsetsToWeb() {
        val activeWebView = webView ?: return
        val insets = safeAreaInsetsDp
        val ime = isImeVisible
        val js =
            "if (window.keloAndroidInsets && typeof window.keloAndroidInsets.apply === 'function') { " +
                "window.keloAndroidInsets.apply(${insets[0]}, ${insets[1]}, ${insets[2]}, ${insets[3]}, $ime); }"
        activeWebView.post {
            activeWebView.evaluateJavascript(js, null)
        }
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        webView?.settings?.textZoom = clampedWebTextZoom()
        rootContainerView?.let { ViewCompat.requestApplyInsets(it) }
        pushSafeAreaInsetsToWeb()
    }

    override fun onResume() {
        super.onResume()
        isActivityPaused = false
        webView?.resumeTimers()
        webView?.onResume()
        rootContainerView?.let { ViewCompat.requestApplyInsets(it) }
        pushSafeAreaInsetsToWeb()
        webView?.evaluateJavascript(
            "if (window.keloAndroidLifecycle && typeof window.keloAndroidLifecycle.onResume === 'function') { window.keloAndroidLifecycle.onResume(); }",
            null
        )
    }

    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN && webView != null) {
            runOnUiThread {
                try {
                    webView?.clearCache(false)
                } catch (e: Exception) {
                    Log.d(TAG, "WebView memory cache trim skipped: ${e.message}")
                }
            }
        }
    }

    override fun onDestroy() {
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        pendingDownloadContent = null
        memoryStore.shutdown()
        localServer.stop()
        webView?.let { wv ->
            (wv.parent as? ViewGroup)?.removeView(wv)
            wv.stopLoading()
            wv.destroy()
        }
        webView = null
        super.onDestroy()
    }

    companion object {
        private const val TAG = "Kelo1World"
    }
}
