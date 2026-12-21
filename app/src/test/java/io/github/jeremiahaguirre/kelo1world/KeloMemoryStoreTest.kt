package io.github.jeremiahaguirre.kelo1world

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import java.io.File

class KeloMemoryStoreTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    @Test
    fun isOwnKey_allowsValidKeloKeysAndRejectsSecretsOrTraversal() {
        val store = KeloMemoryStore(tempFolder.newFolder("keys"))
        try {
            assertTrue(store.isOwnKey("kelo1_brain_state"))
            assertTrue(store.isOwnKey("kelo1_diary_2026"))

            assertFalse(store.isOwnKey("kelo1_gemini_api_key"))
            assertFalse(store.isOwnKey("kelo1_API_KEY_test"))
            assertFalse(store.isOwnKey("../kelo1_escape"))
            assertFalse(store.isOwnKey("other_key"))
            assertFalse(store.isOwnKey(""))
            assertFalse(store.isOwnKey(null))
        } finally {
            store.shutdown()
        }
    }

    @Test
    fun setGetRemove_persistsAcrossRestartsAndTracksUsage() {
        val dir = tempFolder.newFolder("persist")
        val first = KeloMemoryStore(dir)
        first.setItem("kelo1_state", """{"day":12}""")
        first.setItem("kelo1_diary", "Sunny morning in Kelowna")
        first.setItem("kelo1_gemini_api_key", "should-not-save")
        first.shutdown()

        assertFalse(File(dir, "kelo1_gemini_api_key.json").exists())

        val reloaded = KeloMemoryStore(dir)
        try {
            assertEquals("""{"day":12}""", reloaded.getItem("kelo1_state"))
            assertEquals("Sunny morning in Kelowna", reloaded.getItem("kelo1_diary"))
            assertNull(reloaded.getItem("kelo1_gemini_api_key"))
            assertEquals("""["kelo1_diary","kelo1_state"]""", reloaded.keysJson())
            assertEquals(("""{"day":12}""".length + "Sunny morning in Kelowna".length).toLong(), reloaded.usageBytes())

            reloaded.removeItem("kelo1_diary")
            reloaded.flushSync()
            assertNull(reloaded.getItem("kelo1_diary"))
            assertFalse(File(dir, "kelo1_diary.json").exists())
        } finally {
            reloaded.shutdown()
        }
    }

    @Test
    fun loadFromDisk_recoversFromOrphanedTmpFileWhenFinalMissing() {
        val dir = tempFolder.newFolder("recovery")
        File(dir, "kelo1_recovered.json.tmp").writeText("""{"ok":true}""", Charsets.UTF_8)
        File(dir, "kelo1_prefer_final.json").writeText("final-data", Charsets.UTF_8)
        File(dir, "kelo1_prefer_final.json.tmp").writeText("stale-tmp", Charsets.UTF_8)

        val store = KeloMemoryStore(dir)
        try {
            assertEquals("""{"ok":true}""", store.getItem("kelo1_recovered"))
            assertEquals("final-data", store.getItem("kelo1_prefer_final"))
        } finally {
            store.shutdown()
        }
    }
}
