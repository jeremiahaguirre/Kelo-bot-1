package io.github.jeremiahaguirre.kelo1world

import android.content.res.AssetManager
import android.util.Log
import java.io.BufferedReader
import java.io.IOException
import java.io.InputStream
import java.io.InputStreamReader
import java.io.OutputStream
import java.net.InetAddress
import java.net.ServerSocket
import java.net.Socket
import java.net.URLConnection
import java.net.URLDecoder
import java.util.Locale
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

/**
 * Lightweight loopback-only HTTP server bound to 127.0.0.1 on an ephemeral port.
 * Serves Kelo-1's bundled web and 3D assets directly from the APK without relying
 * on synthetic DNS domains (avoiding ERR_NAME_NOT_RESOLVED / "server IP not found"
 * errors on restricted or proxied WebView environments).
 */
class KeloLocalAssetServer internal constructor(
    private val openAsset: (String) -> InputStream
) {

    constructor(assetManager: AssetManager, rootPrefix: String = "www") : this(
        openAsset = { relativePath ->
            val clean = relativePath.trimStart('/')
            assetManager.open("$rootPrefix/$clean")
        }
    )

    private val running = AtomicBoolean(false)
    private var serverSocket: ServerSocket? = null
    private var acceptThread: Thread? = null
    private var workerPool: ExecutorService? = null

    @Volatile
    var port: Int = 0
        private set

    val baseUrl: String
        get() = "http://127.0.0.1:$port"

    fun start() {
        if (!running.compareAndSet(false, true)) return
        val ipv4Loopback = InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1))
        val socket = ServerSocket(0, 50, ipv4Loopback)
        serverSocket = socket
        port = socket.localPort
        val pool = Executors.newCachedThreadPool { r ->
            Thread(r, "kelo-http-worker").apply { isDaemon = true }
        }
        workerPool = pool

        acceptThread = Thread({
            while (running.get()) {
                try {
                    val client = socket.accept()
                    pool.execute { handleClient(client) }
                } catch (e: IOException) {
                    if (running.get()) {
                        Log.w(TAG, "Accept error on local asset server", e)
                    }
                }
            }
        }, "kelo-http-accept").apply {
            isDaemon = true
            start()
        }
    }

    fun stop() {
        if (!running.compareAndSet(true, false)) return
        try {
            serverSocket?.close()
        } catch (_: IOException) {
        }
        serverSocket = null
        workerPool?.shutdownNow()
        workerPool = null
        acceptThread = null
    }

    private fun handleClient(client: Socket) {
        client.use { socket ->
            try {
                socket.soTimeout = 30_000
                val reader = BufferedReader(InputStreamReader(socket.getInputStream(), Charsets.ISO_8859_1))
                val out = socket.getOutputStream()

                val requestLine = reader.readLine() ?: return
                while (true) {
                    val headerLine = reader.readLine()
                    if (headerLine.isNullOrEmpty()) break
                }

                val parts = requestLine.split(' ')
                if (parts.size < 2) {
                    sendStatus(out, 400, "Bad Request")
                    return
                }
                val method = parts[0].uppercase(Locale.US)
                if (method != "GET" && method != "HEAD") {
                    sendStatus(out, 405, "Method Not Allowed")
                    return
                }

                val rawTarget = parts[1].substringBefore('?').substringBefore('#')
                val decoded = try {
                    URLDecoder.decode(rawTarget, "UTF-8")
                } catch (_: Exception) {
                    sendStatus(out, 400, "Bad Request")
                    return
                }

                if (decoded.contains("..") || decoded.contains('\\') || decoded.contains('\u0000')) {
                    sendStatus(out, 400, "Bad Request")
                    return
                }

                val cleanPath = decoded.trimStart('/').ifEmpty { "index.html" }
                val stream = try {
                    openAsset(cleanPath)
                } catch (_: IOException) {
                    sendStatus(out, 404, "Not Found")
                    return
                }

                stream.use { input ->
                    val contentType = guessContentType(cleanPath)
                    val cacheControl = cacheControlForPath(cleanPath)
                    val header = buildString {
                        append("HTTP/1.1 200 OK\r\n")
                        append("Content-Type: ").append(contentType).append("\r\n")
                        append("Cache-Control: ").append(cacheControl).append("\r\n")
                        append("Access-Control-Allow-Origin: *\r\n")
                        append("Connection: close\r\n")
                        append("\r\n")
                    }
                    out.write(header.toByteArray(Charsets.US_ASCII))
                    if (method != "HEAD") {
                        input.copyTo(out, bufferSize = 16 * 1024)
                    }
                    out.flush()
                }
            } catch (e: IOException) {
                Log.d(TAG, "Client connection closed: ${e.message}")
            }
        }
    }

    private fun sendStatus(out: OutputStream, code: Int, reason: String) {
        val body = "$code $reason".toByteArray(Charsets.US_ASCII)
        val header = buildString {
            append("HTTP/1.1 ").append(code).append(' ').append(reason).append("\r\n")
            append("Content-Type: text/plain; charset=utf-8\r\n")
            append("Content-Length: ").append(body.size).append("\r\n")
            append("Connection: close\r\n")
            append("\r\n")
        }
        out.write(header.toByteArray(Charsets.US_ASCII))
        out.write(body)
        out.flush()
    }

    private fun guessContentType(path: String): String {
        val (mime, encoding) = guessMimeAndEncoding(path)
        return if (encoding != null) "$mime; charset=utf-8" else mime
    }

    companion object {
        private const val TAG = "KeloLocalAssetServer"

        fun guessMimeAndEncoding(path: String): Pair<String, String?> {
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

        fun cacheControlForPath(path: String): String {
            val ext = path.substringAfterLast('.', "").lowercase(Locale.US)
            return when (ext) {
                "glb", "hdr", "png", "jpg", "jpeg", "webp", "gif", "ico",
                "woff2", "woff", "ttf", "mp3", "ogg", "wav" -> "public, max-age=604800, immutable"
                else -> "no-cache"
            }
        }
    }
}
