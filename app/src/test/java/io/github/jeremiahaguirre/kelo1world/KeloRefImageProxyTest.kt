package io.github.jeremiahaguirre.kelo1world

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress

class KeloRefImageProxyTest {

    private val localOrigin = "http://127.0.0.1:39435"

    @Test
    fun allowsExpectedReferenceImageUrlsAndCorsOrigin() {
        val nasaUrl = "https://images-assets.nasa.gov/image/NHQ201812110018/NHQ201812110018~medium.jpg"
        assertTrue(KeloRefImageProxy.isAllowedReferenceImageUrl(nasaUrl))
        assertTrue(
            KeloRefImageProxy.shouldIntercept(
                method = "GET",
                rawUrl = nasaUrl,
                requestHeaders = mapOf("Origin" to localOrigin),
                allowedOrigin = localOrigin
            )
        )
        assertTrue(
            KeloRefImageProxy.shouldIntercept(
                method = "get",
                rawUrl = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Example.jpg",
                requestHeaders = mapOf("origin" to localOrigin),
                allowedOrigin = localOrigin
            )
        )
    }

    @Test
    fun rejectsNonHttpsUntrustedHostsAndCredentials() {
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("http://images-assets.nasa.gov/test.jpg"))
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("https://images-assets.nasa.gov.evil.example/test.jpg"))
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("https://user:pass@images-assets.nasa.gov/test.jpg"))
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("https://images-assets.nasa.gov:8443/test.jpg"))
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("https://127.0.0.1/test.jpg"))
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("file:///etc/passwd"))
        assertFalse(KeloRefImageProxy.isAllowedReferenceImageUrl("javascript:alert(1)"))
    }

    @Test
    fun rejectsNonGetMethodsAndMismatchedOrigins() {
        val nasaUrl = "https://images-assets.nasa.gov/image/NHQ201812110018/NHQ201812110018~medium.jpg"
        assertFalse(
            KeloRefImageProxy.shouldIntercept(
                method = "POST",
                rawUrl = nasaUrl,
                requestHeaders = mapOf("Origin" to localOrigin),
                allowedOrigin = localOrigin
            )
        )
        assertFalse(
            KeloRefImageProxy.shouldIntercept(
                method = "GET",
                rawUrl = nasaUrl,
                requestHeaders = mapOf("Origin" to "https://evil.example"),
                allowedOrigin = localOrigin
            )
        )
        assertFalse(
            KeloRefImageProxy.shouldIntercept(
                method = "GET",
                rawUrl = nasaUrl,
                requestHeaders = emptyMap(),
                allowedOrigin = localOrigin
            )
        )
    }

    @Test
    fun rejectsPrivateLoopbackAndMetadataAddresses() {
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("127.0.0.1")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("10.0.0.1")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("172.16.0.1")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("192.168.1.1")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("169.254.169.254")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("100.64.0.1")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("::1")))
        assertFalse(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("fc00::1")))
        assertTrue(KeloRefImageProxy.isPublicAddress(InetAddress.getByName("93.184.216.34")))
    }

    @Test
    fun validatesAllowedImageMimeTypesOnly() {
        assertEquals("image/jpeg", KeloRefImageProxy.isAllowedImageMime("image/jpeg; charset=binary"))
        assertEquals("image/jpeg", KeloRefImageProxy.isAllowedImageMime("image/jpg"))
        assertEquals("image/png", KeloRefImageProxy.isAllowedImageMime("IMAGE/PNG"))
        assertEquals("image/webp", KeloRefImageProxy.isAllowedImageMime("image/webp"))
        assertEquals("image/gif", KeloRefImageProxy.isAllowedImageMime("image/gif"))
        assertNull(KeloRefImageProxy.isAllowedImageMime("image/svg+xml"))
        assertNull(KeloRefImageProxy.isAllowedImageMime("text/html"))
        assertNull(KeloRefImageProxy.isAllowedImageMime("application/javascript"))
    }
}
