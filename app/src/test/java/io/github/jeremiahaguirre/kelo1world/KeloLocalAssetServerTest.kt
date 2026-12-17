package io.github.jeremiahaguirre.kelo1world

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.FileNotFoundException
import java.net.HttpURLConnection
import java.net.URL

class KeloLocalAssetServerTest {

    @Test
    fun servesHtmlJsAndGlbWithCorrectMimeTypesAndHandlesErrors() {
        val glbBytes = byteArrayOf(0x67, 0x6C, 0x54, 0x46, 0x02, 0x00, 0x00, 0x00)
        val fakeAssets = mapOf(
            "index.html" to "<!doctype html><title>Kelo-1</title>".toByteArray(),
            "js/agent.js" to "console.log('kelo');".toByteArray(),
            "assets/models/kelo/kelo.glb" to glbBytes
        )

        val server = KeloLocalAssetServer { path ->
            val data = fakeAssets[path] ?: throw FileNotFoundException(path)
            ByteArrayInputStream(data)
        }
        server.start()
        try {
            assertTrue(server.port > 0)

            // 1. HTML document at root
            val htmlConn = URL("${server.baseUrl}/index.html?v=1").openConnection() as HttpURLConnection
            assertEquals(200, htmlConn.responseCode)
            assertEquals("text/html; charset=utf-8", htmlConn.contentType)
            assertEquals("no-cache", htmlConn.getHeaderField("Cache-Control"))
            assertEquals("<!doctype html><title>Kelo-1</title>", htmlConn.inputStream.bufferedReader().readText())
            htmlConn.disconnect()

            // 2. JavaScript module
            val jsConn = URL("${server.baseUrl}/js/agent.js").openConnection() as HttpURLConnection
            assertEquals(200, jsConn.responseCode)
            assertEquals("application/javascript; charset=utf-8", jsConn.contentType)
            assertEquals("no-cache", jsConn.getHeaderField("Cache-Control"))
            assertEquals("console.log('kelo');", jsConn.inputStream.bufferedReader().readText())
            jsConn.disconnect()

            // 3. Binary GLB model
            val glbConn = URL("${server.baseUrl}/assets/models/kelo/kelo.glb").openConnection() as HttpURLConnection
            assertEquals(200, glbConn.responseCode)
            assertEquals("model/gltf-binary", glbConn.contentType)
            assertEquals("public, max-age=604800, immutable", glbConn.getHeaderField("Cache-Control"))
            assertArrayEquals(glbBytes, glbConn.inputStream.readBytes())
            glbConn.disconnect()

            // 4. Missing asset returns 404
            val missingConn = URL("${server.baseUrl}/does-not-exist.js").openConnection() as HttpURLConnection
            assertEquals(404, missingConn.responseCode)
            missingConn.disconnect()

            // 5. Path traversal returns 400
            val traversalConn = URL("${server.baseUrl}/..%2Fsecret.txt").openConnection() as HttpURLConnection
            assertEquals(400, traversalConn.responseCode)
            traversalConn.disconnect()
        } finally {
            server.stop()
        }
    }
}
