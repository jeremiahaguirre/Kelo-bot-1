package io.github.jeremiahaguirre.kelo1world

import android.content.Context
import android.util.Log
import java.io.File
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import java.util.concurrent.TimeUnit

/**
 * File-backed key-value storage for Kelo-1's persistent memory in app-private storage.
 * Uses an in-memory cache for synchronous WebView reads and atomic temp-file renames
 * on a dedicated background thread so crashes never corrupt a save.
 */
class KeloMemoryStore internal constructor(private val memoryDir: File) {

    constructor(context: Context) : this(File(context.filesDir, MEMORY_DIR_NAME))

    private val cache = ConcurrentHashMap<String, String>()
    private val ioExecutor = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, "kelo-memory-io").apply { isDaemon = true }
    }

    init {
        loadFromDisk()
    }

    fun isOwnKey(key: String?): Boolean {
        if (key == null) return false
        return OWN_KEY_REGEX.matches(key) && !API_KEY_REGEX.containsMatchIn(key)
    }

    fun getItem(key: String): String? {
        if (!isOwnKey(key)) return null
        return cache[key]
    }

    fun setItem(key: String, value: String) {
        if (!isOwnKey(key)) return
        cache[key] = value
        ioExecutor.execute { writeFileAtomic(key, value) }
    }

    fun removeItem(key: String) {
        if (!isOwnKey(key)) return
        cache.remove(key)
        ioExecutor.execute { deleteFileSafe(key) }
    }

    fun keysJson(): String {
        return cache.keys.sorted().joinToString(separator = ",", prefix = "[", postfix = "]") { "\"$it\"" }
    }

    fun usageBytes(): Long {
        var total = 0L
        for (value in cache.values) total += value.length.toLong()
        return total
    }

    fun flushSync(timeoutMs: Long = 1500L) {
        try {
            ioExecutor.submit {}.get(timeoutMs, TimeUnit.MILLISECONDS)
        } catch (e: Exception) {
            Log.w(TAG, "Timed out waiting for memory flush", e)
        }
    }

    fun shutdown() {
        flushSync()
        ioExecutor.shutdown()
    }

    private fun loadFromDisk() {
        try {
            if (!memoryDir.exists()) {
                memoryDir.mkdirs()
                return
            }
            val files = memoryDir.listFiles() ?: return
            val names = files.map { it.name }.toSet()
            val keys = names
                .map { it.removeSuffix(".tmp").removeSuffix(".json") }
                .filter { isOwnKey(it) }
                .toSet()

            for (key in keys) {
                val primary = "$key.json"
                val temp = "$key.json.tmp"
                val pick = if (primary in names) primary else temp
                try {
                    val text = File(memoryDir, pick).readText(Charsets.UTF_8)
                    cache[key] = text
                } catch (e: Exception) {
                    Log.w(TAG, "Failed reading memory file $pick", e)
                }
            }
        } catch (e: Exception) {
            Log.w(TAG, "Failed initializing memory directory", e)
        }
    }

    private fun writeFileAtomic(key: String, value: String) {
        try {
            if (!memoryDir.exists()) memoryDir.mkdirs()
            val finalFile = File(memoryDir, "$key.json")
            val tmpFile = File(memoryDir, "$key.json.tmp")
            tmpFile.writeText(value, Charsets.UTF_8)
            if (finalFile.exists()) finalFile.delete()
            if (!tmpFile.renameTo(finalFile)) {
                finalFile.writeText(value, Charsets.UTF_8)
                tmpFile.delete()
            }
        } catch (e: Exception) {
            Log.w(TAG, "Failed saving memory key $key", e)
        }
    }

    private fun deleteFileSafe(key: String) {
        try {
            File(memoryDir, "$key.json").delete()
            File(memoryDir, "$key.json.tmp").delete()
        } catch (e: Exception) {
            Log.w(TAG, "Failed deleting memory key $key", e)
        }
    }

    companion object {
        private const val TAG = "KeloMemoryStore"
        private const val MEMORY_DIR_NAME = "kelo-memory"
        private val OWN_KEY_REGEX = Regex("^kelo1_[a-zA-Z0-9_]{1,80}$")
        private val API_KEY_REGEX = Regex("api_key", RegexOption.IGNORE_CASE)
    }
}
