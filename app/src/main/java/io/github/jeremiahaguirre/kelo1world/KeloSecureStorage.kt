package io.github.jeremiahaguirre.kelo1world

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.util.Log
import org.json.JSONObject
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Encrypts optional AI and photo-source API keys with an Android Keystore AES-256-GCM key
 * before storing them in private SharedPreferences.
 */
class KeloSecureStorage(context: Context) {

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    @Synchronized
    fun getKeysJson(): String {
        val encoded = prefs.getString(PREF_KEY_BLOB, null) ?: return emptyKeysJson()
        return try {
            val raw = Base64.decode(encoded, Base64.NO_WRAP)
            if (raw.size <= GCM_IV_LENGTH) return emptyKeysJson()
            val iv = raw.copyOfRange(0, GCM_IV_LENGTH)
            val cipherText = raw.copyOfRange(GCM_IV_LENGTH, raw.size)
            val cipher = Cipher.getInstance(TRANSFORMATION)
            cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), GCMParameterSpec(GCM_TAG_BITS, iv))
            val plain = String(cipher.doFinal(cipherText), Charsets.UTF_8)
            sanitizeKeysJson(plain).toString()
        } catch (e: Exception) {
            Log.w(TAG, "Unable to decrypt stored keys; returning empty set", e)
            emptyKeysJson()
        }
    }

    @Synchronized
    fun setKeysJson(json: String): Boolean {
        return try {
            val clean = sanitizeKeysJson(json)
            val hasAny = ALLOWED_KEYS.any { clean.optString(it, "").isNotEmpty() }
            if (!hasAny) {
                prefs.edit().remove(PREF_KEY_BLOB).apply()
                return true
            }
            val cipher = Cipher.getInstance(TRANSFORMATION)
            cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey())
            val iv = cipher.iv
            val cipherText = cipher.doFinal(clean.toString().toByteArray(Charsets.UTF_8))
            val combined = ByteArray(iv.size + cipherText.size)
            System.arraycopy(iv, 0, combined, 0, iv.size)
            System.arraycopy(cipherText, 0, combined, iv.size, cipherText.size)
            val encoded = Base64.encodeToString(combined, Base64.NO_WRAP)
            prefs.edit().putString(PREF_KEY_BLOB, encoded).apply()
            true
        } catch (e: Exception) {
            Log.w(TAG, "Unable to encrypt and store keys", e)
            false
        }
    }

    private fun sanitizeKeysJson(raw: String): JSONObject {
        val parsed = try {
            JSONObject(raw)
        } catch (_: Exception) {
            JSONObject()
        }
        val clean = JSONObject()
        for (key in ALLOWED_KEYS) {
            val value = parsed.optString(key, "").trim().take(MAX_KEY_LENGTH)
            clean.put(key, value)
        }
        return clean
    }

    private fun emptyKeysJson(): String {
        val obj = JSONObject()
        for (key in ALLOWED_KEYS) obj.put(key, "")
        return obj.toString()
    }

    private fun getOrCreateKey(): SecretKey {
        val keyStore = KeyStore.getInstance(ANDROID_KEYSTORE).apply { load(null) }
        val existing = keyStore.getKey(KEY_ALIAS, null) as? SecretKey
        if (existing != null) return existing

        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, ANDROID_KEYSTORE)
        val spec = KeyGenParameterSpec.Builder(
            KEY_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build()
        generator.init(spec)
        return generator.generateKey()
    }

    companion object {
        private const val TAG = "KeloSecureStorage"
        private const val ANDROID_KEYSTORE = "AndroidKeyStore"
        private const val KEY_ALIAS = "kelo1_api_keys_v1"
        private const val PREFS_NAME = "kelo1_secure_prefs"
        private const val PREF_KEY_BLOB = "keys_blob"
        private const val TRANSFORMATION = "AES/GCM/NoPadding"
        private const val GCM_IV_LENGTH = 12
        private const val GCM_TAG_BITS = 128
        private const val MAX_KEY_LENGTH = 300

        private val ALLOWED_KEYS = listOf(
            "gemini",
            "anthropic",
            "pexels",
            "unsplash",
            "pixabay",
            "flickr",
            "smithsonian",
            "europeana",
            "rijksmuseum"
        )
    }
}
