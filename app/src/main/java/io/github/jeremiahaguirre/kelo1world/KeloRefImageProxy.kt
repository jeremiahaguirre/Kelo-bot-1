package io.github.jeremiahaguirre.kelo1world

import android.util.Log
import android.webkit.WebResourceResponse
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.net.InetAddress
import java.net.URI
import java.net.URL
import java.util.Locale
import javax.net.ssl.HttpsURLConnection

/**
 * Android-only CORS-safe proxy for public reference photo hosts used by Kelo-1's NetNode cafe
 * painting feature (e.g., images-assets.nasa.gov). Strictly validates HTTPS scheme, exact
 * allowlisted hosts, public IP resolution, image MIME types, and maximum byte size.
 */
object KeloRefImageProxy {

    private const val TAG = "KeloRefImageProxy"
    private const val CONNECT_TIMEOUT_MS = 10_000
    private const val READ_TIMEOUT_MS = 15_000
    private const val MAX_REDIRECTS = 3
    internal const val MAX_IMAGE_BYTES = 6 * 1024 * 1024

    // Exact image hosts matching REFS_SOURCES in js/refsources.js
    internal val ALLOWED_IMAGE_HOSTS: Set<String> = setOf(
        "duckduckgo.com",
        "upload.wikimedia.org",
        "api.openverse.org",
        "images.metmuseum.org",
        "www.artic.edu",
        "openaccess-cdn.clevelandart.org",
        "images-assets.nasa.gov",
        "tile.loc.gov",
        "images.pexels.com",
        "images.unsplash.com",
        "pixabay.com",
        "cdn.pixabay.com",
        "live.staticflickr.com",
        "ids.si.edu",
        "api.europeana.eu",
        "lh3.googleusercontent.com"
    )

    internal val ALLOWED_IMAGE_MIMES: Set<String> = setOf(
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    )

    fun shouldIntercept(
        method: String?,
        rawUrl: String?,
        requestHeaders: Map<String, String>?,
        allowedOrigin: String
    ): Boolean {
        if (!method.equals("GET", ignoreCase = true)) return false
        val origin = requestHeaders
            ?.entries
            ?.firstOrNull { it.key.equals("Origin", ignoreCase = true) }
            ?.value
            ?: return false
        if (origin != allowedOrigin) return false
        return isAllowedReferenceImageUrl(rawUrl)
    }

    fun isAllowedReferenceImageUrl(rawUrl: String?): Boolean {
        if (rawUrl.isNullOrBlank()) return false
        val uri = try {
            URI(rawUrl)
        } catch (_: Exception) {
            return false
        }
        if (!uri.scheme.equals("https", ignoreCase = true)) return false
        if (uri.userInfo != null) return false
        if (uri.port != -1 && uri.port != 443) return false
        val host = uri.host?.lowercase(Locale.US) ?: return false
        return host in ALLOWED_IMAGE_HOSTS
    }

    internal fun isAllowedImageMime(rawContentType: String?): String? {
        val base = rawContentType
            ?.substringBefore(';')
            ?.trim()
            ?.lowercase(Locale.US)
            ?: return null
        val normalized = if (base == "image/jpg") "image/jpeg" else base
        return if (normalized in ALLOWED_IMAGE_MIMES) normalized else null
    }

    internal fun isPublicAddress(address: InetAddress): Boolean {
        if (address.isAnyLocalAddress ||
            address.isLoopbackAddress ||
            address.isLinkLocalAddress ||
            address.isSiteLocalAddress ||
            address.isMulticastAddress
        ) {
            return false
        }
        val bytes = address.address
        // Block RFC 6598 Carrier-Grade NAT (100.64.0.0/10)
        if (bytes.size == 4) {
            val b0 = bytes[0].toInt() and 0xFF
            val b1 = bytes[1].toInt() and 0xFF
            if (b0 == 100 && (b1 and 0xC0) == 64) return false
        }
        // Block IPv6 unique local addresses (fc00::/7)
        if (bytes.size == 16) {
            val b0 = bytes[0].toInt() and 0xFE
            if (b0 == 0xFC) return false
        }
        return true
    }

    private fun hostResolvesToPublicOnly(host: String): Boolean {
        return try {
            val addresses = InetAddress.getAllByName(host)
            addresses.isNotEmpty() && addresses.all { isPublicAddress(it) }
        } catch (_: Exception) {
            false
        }
    }

    fun fetchImage(rawUrl: String, allowedOrigin: String): WebResourceResponse {
        var currentUrl = rawUrl
        for (hop in 0..MAX_REDIRECTS) {
            if (!isAllowedReferenceImageUrl(currentUrl)) {
                return emptyErrorResponse(403, "Forbidden", allowedOrigin)
            }
            val uri = URI(currentUrl)
            val host = uri.host?.lowercase(Locale.US) ?: return emptyErrorResponse(403, "Forbidden", allowedOrigin)
            if (!hostResolvesToPublicOnly(host)) {
                return emptyErrorResponse(403, "Forbidden", allowedOrigin)
            }

            var conn: HttpsURLConnection? = null
            try {
                conn = (URL(currentUrl).openConnection() as? HttpsURLConnection)
                    ?: return emptyErrorResponse(502, "Bad Gateway", allowedOrigin)
                conn.instanceFollowRedirects = false
                conn.requestMethod = "GET"
                conn.connectTimeout = CONNECT_TIMEOUT_MS
                conn.readTimeout = READ_TIMEOUT_MS
                conn.useCaches = true
                conn.setRequestProperty("Accept", "image/webp,image/png,image/jpeg,image/gif,*/*;q=0.5")
                conn.setRequestProperty("User-Agent", "Kelo1World-Android")

                val status = conn.responseCode
                if (status in 300..399) {
                    val location = conn.getHeaderField("Location")
                        ?: return emptyErrorResponse(502, "Bad Gateway", allowedOrigin)
                    currentUrl = uri.resolve(location).toString()
                    continue
                }

                if (status !in 200..299) {
                    return emptyErrorResponse(status, "Upstream Error", allowedOrigin)
                }

                val mime = isAllowedImageMime(conn.contentType)
                    ?: return emptyErrorResponse(415, "Unsupported Media Type", allowedOrigin)

                val declaredLength = conn.contentLengthLong
                if (declaredLength > MAX_IMAGE_BYTES) {
                    return emptyErrorResponse(413, "Payload Too Large", allowedOrigin)
                }

                val buffer = ByteArrayOutputStream(
                    if (declaredLength in 1..MAX_IMAGE_BYTES) declaredLength.toInt() else 16 * 1024
                )
                conn.inputStream.use { input ->
                    val chunk = ByteArray(16 * 1024)
                    var total = 0
                    while (true) {
                        val read = input.read(chunk)
                        if (read == -1) break
                        total += read
                        if (total > MAX_IMAGE_BYTES) {
                            return emptyErrorResponse(413, "Payload Too Large", allowedOrigin)
                        }
                        buffer.write(chunk, 0, read)
                    }
                }

                val bytes = buffer.toByteArray()
                if (bytes.size < 64) {
                    return emptyErrorResponse(502, "Bad Gateway", allowedOrigin)
                }

                return WebResourceResponse(
                    mime,
                    null,
                    200,
                    "OK",
                    mapOf(
                        "Access-Control-Allow-Origin" to allowedOrigin,
                        "Vary" to "Origin",
                        "X-Content-Type-Options" to "nosniff",
                        "Cache-Control" to "public, max-age=3600"
                    ),
                    ByteArrayInputStream(bytes)
                )
            } catch (e: Exception) {
                Log.d(TAG, "Reference image fetch failed for host $host: ${e.message}")
                return emptyErrorResponse(502, "Bad Gateway", allowedOrigin)
            } finally {
                conn?.disconnect()
            }
        }
        return emptyErrorResponse(502, "Too Many Redirects", allowedOrigin)
    }

    private fun emptyErrorResponse(
        statusCode: Int,
        reason: String,
        allowedOrigin: String
    ): WebResourceResponse {
        return WebResourceResponse(
            "text/plain",
            "UTF-8",
            statusCode,
            reason,
            mapOf(
                "Access-Control-Allow-Origin" to allowedOrigin,
                "Vary" to "Origin",
                "Cache-Control" to "no-store"
            ),
            ByteArrayInputStream(ByteArray(0))
        )
    }
}
