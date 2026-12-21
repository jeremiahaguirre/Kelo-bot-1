import org.gradle.api.DefaultTask
import org.gradle.api.file.ConfigurableFileCollection
import org.gradle.api.file.DirectoryProperty
import org.gradle.api.file.FileSystemOperations
import org.gradle.api.tasks.InputFiles
import org.gradle.api.tasks.Internal
import org.gradle.api.tasks.OutputDirectory
import org.gradle.api.tasks.PathSensitive
import org.gradle.api.tasks.PathSensitivity
import org.gradle.api.tasks.TaskAction
import java.io.File
import java.security.KeyStore
import java.util.Base64
import java.util.Properties
import javax.inject.Inject

plugins {
    id("com.android.application")
}

abstract class SyncWebAssetsTask @Inject constructor(
    private val fileSystemOperations: FileSystemOperations
) : DefaultTask() {

    @get:InputFiles
    @get:PathSensitive(PathSensitivity.RELATIVE)
    abstract val sourceFiles: ConfigurableFileCollection

    @get:Internal
    abstract val sourceRoot: DirectoryProperty

    @get:OutputDirectory
    abstract val outputDir: DirectoryProperty

    @TaskAction
    fun syncAssets() {
        val target = outputDir.dir("www").get().asFile
        fileSystemOperations.sync {
            from(sourceRoot.get().asFile) {
                include(
                    "index.html",
                    "shop.html",
                    "privacy.html",
                    "css/**",
                    "js/**",
                    "assets/**",
                    "brain/**"
                )
            }
            into(target)
        }

        val styleCss = target.resolve("css/style.css")
        if (styleCss.exists()) {
            val cssText = styleCss.readText(Charsets.UTF_8)
            val cleanedCss = cssText.replace(
                Regex("""@import\s+url\(['"]https://fonts\.googleapis\.com[^'"]*['"]\);\r?\n?"""),
                ""
            )
            if (cleanedCss != cssText) {
                styleCss.writeText(cleanedCss, Charsets.UTF_8)
            }
        }

        val appCsp = listOf(
            "default-src 'self'",
            "script-src 'self'",
            "style-src 'self' 'unsafe-inline'",
            "font-src 'self' data:",
            "img-src 'self' data: blob:",
            "media-src 'self' data: blob:",
            "connect-src 'self' blob: https://generativelanguage.googleapis.com https://api.anthropic.com https://en.wikipedia.org https://en.wiktionary.org https://api.duckduckgo.com https://duckduckgo.com https://commons.wikimedia.org https://upload.wikimedia.org https://api.openverse.org https://collectionapi.metmuseum.org https://images.metmuseum.org https://api.artic.edu https://www.artic.edu https://openaccess-api.clevelandart.org https://openaccess-cdn.clevelandart.org https://images-api.nasa.gov https://images-assets.nasa.gov https://www.loc.gov https://tile.loc.gov https://api.pexels.com https://images.pexels.com https://api.unsplash.com https://images.unsplash.com https://pixabay.com https://cdn.pixabay.com https://api.flickr.com https://live.staticflickr.com https://api.si.edu https://ids.si.edu https://api.europeana.eu https://www.rijksmuseum.nl https://lh3.googleusercontent.com https://jeremiahaguirre.github.io",
            "object-src 'none'",
            "base-uri 'self'",
            "form-action 'self'",
            "frame-src 'none'",
            "worker-src 'self' blob:"
        ).joinToString("; ")
        val cspMetaRegex = Regex("""<meta\s+http-equiv="Content-Security-Policy"\s+content="[^"]*"\s*/>""")
        val tailwindCdnRegex = Regex("""<script\s+src="https://cdn\.tailwindcss\.com/[^"]*"></script>""")
        val phosphorCdnRegex = Regex("""<script\s+src="https://unpkg\.com/@phosphor-icons/web@[^"]*"></script>""")
        val localAppStyles =
            "<link rel=\"stylesheet\" href=\"./css/tailwind.css\" />\n  <link rel=\"stylesheet\" href=\"./css/vendor/fonts/fonts.css\" />"

        val indexHtml = target.resolve("index.html")
        if (indexHtml.exists()) {
            var html = indexHtml.readText(Charsets.UTF_8)
            html = html.replace(
                cspMetaRegex,
                "<meta http-equiv=\"Content-Security-Policy\" content=\"$appCsp\" />"
            )
            html = html.replace(tailwindCdnRegex, localAppStyles)
            html = html.replace(
                phosphorCdnRegex,
                "<link rel=\"stylesheet\" href=\"./css/vendor/phosphor/phosphor.css\" />"
            )
            val styleTag = """<link rel="stylesheet" href="./css/style.css" />"""
            if (html.contains(styleTag) && !html.contains("./css/native.css")) {
                html = html.replace(
                    styleTag,
                    "$styleTag\n  <link rel=\"stylesheet\" href=\"./css/native.css\" />\n  <link rel=\"stylesheet\" href=\"./css/kelo-android.css\" />"
                )
            } else if (html.contains("./css/native.css") && !html.contains("./css/kelo-android.css")) {
                val nativeStyleTag = """<link rel="stylesheet" href="./css/native.css" />"""
                html = html.replace(
                    nativeStyleTag,
                    "$nativeStyleTag\n  <link rel=\"stylesheet\" href=\"./css/kelo-android.css\" />"
                )
            }
            val agentTag = """<script src="./js/agent.js"></script>"""
            if (html.contains(agentTag) && !html.contains("./js/kelo-android-bridge.js")) {
                html = html.replace(
                    agentTag,
                    "<script src=\"./js/kelo-android-bridge.js\"></script>\n  $agentTag"
                )
            }
            val perfTag = """<script src="./js/perf.js"></script>"""
            if (html.contains(perfTag) && !html.contains("./js/kelo-android-graphics.js")) {
                html = html.replace(
                    perfTag,
                    "$perfTag\n  <script src=\"./js/kelo-android-graphics.js\"></script>"
                )
            }
            val worldSfxTag = """<script src="./js/worldsfx.js"></script>"""
            if (html.contains(worldSfxTag) && !html.contains("./js/kelo-android-logic.js")) {
                html = html.replace(
                    worldSfxTag,
                    "$worldSfxTag\n  <script src=\"./js/kelo-android-logic.js\"></script>"
                )
            }
            indexHtml.writeText(html, Charsets.UTF_8)
        }

        val shopHtml = target.resolve("shop.html")
        if (shopHtml.exists()) {
            val shopCsp =
                "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'; frame-src 'none'"
            var html = shopHtml.readText(Charsets.UTF_8)
            html = html.replace(
                cspMetaRegex,
                "<meta http-equiv=\"Content-Security-Policy\" content=\"$shopCsp\" />"
            )
            html = html.replace(tailwindCdnRegex, localAppStyles)
            html = html.replace(Regex("""\s*<link\s+rel="preconnect"\s+href="https://fonts\.googleapis\.com"\s*/>"""), "")
            html = html.replace(Regex("""\s*<link\s+rel="stylesheet"\s+href="https://fonts\.googleapis\.com[^"]*"\s*/>"""), "")
            shopHtml.writeText(html, Charsets.UTF_8)
        }
    }
}

android {
    namespace = "io.github.jeremiahaguirre.kelo1world"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.jeremiahaguirre.kelo1world"
        minSdk = 24
        targetSdk = 36
        versionCode = System.getenv("KELO_VERSION_CODE")?.toIntOrNull() ?: 2
        versionName = System.getenv("KELO_VERSION_NAME")?.takeIf { it.isNotBlank() } ?: "1.1.4"
    }

    val dotEnvValues = buildMap<String, String> {
        listOf(rootProject.file(".env"), project.file(".env")).forEach { envFile ->
            if (!envFile.exists()) return@forEach
            envFile.readLines(Charsets.UTF_8).forEach { rawLine ->
                val trimmed = rawLine.trim()
                if (trimmed.isEmpty() || trimmed.startsWith("#")) return@forEach
                val withoutExport = if (trimmed.startsWith("export ")) trimmed.removePrefix("export ").trim() else trimmed
                val eq = withoutExport.indexOf('=')
                if (eq <= 0) return@forEach
                val key = withoutExport.substring(0, eq).trim()
                var value = withoutExport.substring(eq + 1).trim()
                if (value.length >= 2 &&
                    ((value.startsWith("\"") && value.endsWith("\"")) ||
                        (value.startsWith("'") && value.endsWith("'")))
                ) {
                    value = value.substring(1, value.length - 1)
                }
                if (!containsKey(key) || get(key).isNullOrBlank()) {
                    put(key, value)
                }
            }
        }
    }

    val signingProps = Properties().apply {
        listOf(
            rootProject.file("release-signing.properties"),
            rootProject.file("keystore.properties"),
            rootProject.file("key.properties"),
            rootProject.file("signing.properties"),
            rootProject.file("release.properties"),
            project.file("keystore.properties"),
            project.file("key.properties")
        ).forEach { propsFile ->
            if (propsFile.exists()) {
                val p = Properties()
                propsFile.inputStream().use { p.load(it) }
                p.stringPropertyNames().forEach { k ->
                    if (getProperty(k).isNullOrBlank()) {
                        setProperty(k, p.getProperty(k))
                    }
                }
            }
        }
    }

    fun lookupSetting(vararg names: String): String? {
        for (name in names) {
            val raw = System.getenv(name)?.takeIf { it.isNotBlank() }
                ?: project.findProperty(name)?.toString()?.takeIf { it.isNotBlank() }
                ?: signingProps.getProperty(name)?.takeIf { it.isNotBlank() }
                ?: dotEnvValues[name]?.takeIf { it.isNotBlank() }
            if (!raw.isNullOrBlank() && !(raw.startsWith("YOUR_") && raw.endsWith("_HERE"))) {
                return raw
            }
        }
        return null
    }

    fun resolveExistingKeystore(path: String?): File? {
        if (path.isNullOrBlank()) return null
        val candidates = listOf(
            File(path),
            rootProject.file(path),
            project.file(path)
        )
        return candidates.firstOrNull { it.isFile && it.length() > 0L }
    }

    fun firstEnvOrPropKeystoreFile(): File? {
        val explicitPath = lookupSetting(
            "KELO_KEYSTORE_FILE",
            "RELEASE_KEYSTORE_FILE",
            "RELEASE_KEYSTORE_PATH",
            "RELEASE_STORE_FILE",
            "RELEASE_STORE_PATH",
            "KEYSTORE_FILE",
            "KEYSTORE_PATH",
            "STORE_FILE",
            "STORE_PATH",
            "ANDROID_KEYSTORE_FILE",
            "ANDROID_KEYSTORE_PATH",
            "SIGNING_KEYSTORE_FILE",
            "SIGNING_KEYSTORE_PATH",
            "SIGNING_STORE_FILE",
            "UPLOAD_KEYSTORE_FILE",
            "UPLOAD_KEYSTORE_PATH",
            "RELEASE_KEYSTORE",
            "KEYSTORE",
            "storeFile",
            "keystoreFile",
            "keystorePath",
            "releaseStoreFile"
        )
        resolveExistingKeystore(explicitPath)?.let { return it }

        // Check any env var or Gradle property mentioning KEYSTORE / STORE_FILE pointing to a non-debug file
        val dynamicCandidates = System.getenv().entries
            .filter { (k, _) ->
                val u = k.uppercase()
                (u.contains("KEYSTORE") || u.contains("STORE_FILE")) && !u.contains("BASE64") && !u.contains("DEBUG")
            }
            .map { it.value } +
            project.properties.entries
                .filter { (k, _) ->
                    val u = k.uppercase()
                    (u.contains("KEYSTORE") || u.contains("STOREFILE") || u.contains("STORE_FILE")) &&
                        !u.contains("BASE64") && !u.contains("DEBUG")
                }
                .mapNotNull { it.value?.toString() }

        for (candidate in dynamicCandidates) {
            val f = resolveExistingKeystore(candidate)
            if (f != null && f.name != "debug.keystore") return f
        }
        return null
    }

    var resolvedReleaseStoreFile: File? = firstEnvOrPropKeystoreFile()
    var resolvedReleaseStorePassword: String? = lookupSetting(
        "KELO_KEYSTORE_PASSWORD",
        "RELEASE_KEYSTORE_PASSWORD",
        "RELEASE_STORE_PASSWORD",
        "KEYSTORE_PASSWORD",
        "STORE_PASSWORD",
        "ANDROID_KEYSTORE_PASSWORD",
        "SIGNING_KEYSTORE_PASSWORD",
        "SIGNING_STORE_PASSWORD",
        "UPLOAD_KEYSTORE_PASSWORD",
        "storePassword",
        "keystorePassword",
        "releaseStorePassword"
    )
    var resolvedReleaseKeyAlias: String? = lookupSetting(
        "KELO_KEY_ALIAS",
        "RELEASE_KEY_ALIAS",
        "KEY_ALIAS",
        "ANDROID_KEY_ALIAS",
        "SIGNING_KEY_ALIAS",
        "UPLOAD_KEY_ALIAS",
        "ALIAS",
        "keyAlias",
        "releaseKeyAlias"
    )
    var resolvedReleaseKeyPassword: String? = lookupSetting(
        "KELO_KEY_PASSWORD",
        "RELEASE_KEY_PASSWORD",
        "KEY_PASSWORD",
        "ANDROID_KEY_PASSWORD",
        "SIGNING_KEY_PASSWORD",
        "UPLOAD_KEY_PASSWORD",
        "keyPassword",
        "releaseKeyPassword"
    ) ?: resolvedReleaseStorePassword

    // Check Base64 release keystore (from env/props/.env or release.keystore.base64)
    if (resolvedReleaseStoreFile == null) {
        val b64Content = lookupSetting(
            "RELEASE_KEYSTORE_BASE64",
            "KEYSTORE_BASE64",
            "ANDROID_KEYSTORE_BASE64",
            "UPLOAD_KEYSTORE_BASE64",
            "SIGNING_KEYSTORE_BASE64"
        ) ?: listOf(
            rootProject.file("release.keystore.base64"),
            rootProject.file("upload.keystore.base64"),
            project.file("release.keystore.base64")
        ).firstOrNull { it.isFile && it.length() > 0L }?.readText(Charsets.UTF_8)

        if (!b64Content.isNullOrBlank()) {
            val cleanedB64 = b64Content
                .replace("\\r", "")
                .replace("\\n", "")
                .replace(Regex("\\s+"), "")
            val decodedBytes = try {
                Base64.getMimeDecoder().decode(cleanedB64)
            } catch (_: IllegalArgumentException) {
                ByteArray(0)
            }
            if (decodedBytes.isNotEmpty()) {
                val outFile = layout.buildDirectory.file("tmp/release-upload.keystore").get().asFile
                outFile.parentFile?.mkdirs()
                outFile.writeBytes(decodedBytes)
                resolvedReleaseStoreFile = outFile
            }
        }
    }

    // Check any non-debug keystore file dropped directly into rootDir or app/
    if (resolvedReleaseStoreFile == null) {
        val namedKeystores = listOf(
            rootProject.file("release.keystore"),
            project.file("release.keystore"),
            rootProject.file("upload.keystore"),
            project.file("upload.keystore"),
            rootProject.file("release.jks"),
            project.file("release.jks"),
            rootProject.file("keystore.jks"),
            project.file("keystore.jks"),
            rootProject.file("signing.keystore"),
            project.file("signing.keystore")
        )
        resolvedReleaseStoreFile = namedKeystores.firstOrNull { it.isFile && it.length() > 0L }
            ?: listOf(rootProject.projectDir, project.projectDir)
                .flatMap { dir -> dir.listFiles()?.toList().orEmpty() }
                .firstOrNull { f ->
                    f.isFile &&
                        f.length() > 0L &&
                        f.name != "debug.keystore" &&
                        (f.name.endsWith(".keystore") || f.name.endsWith(".jks"))
                }
    }

    // Auto-discover alias (and default password if omitted) when a non-debug release keystore was found
    if (resolvedReleaseStoreFile != null) {
        if (resolvedReleaseStorePassword.isNullOrBlank()) {
            val candidatePasswords = listOf("android", "release", "password", "")
            for (pw in candidatePasswords) {
                try {
                    val ks = KeyStore.getInstance(resolvedReleaseStoreFile!!, pw.toCharArray())
                    resolvedReleaseStorePassword = pw
                    if (resolvedReleaseKeyPassword.isNullOrBlank()) {
                        resolvedReleaseKeyPassword = pw
                    }
                    if (resolvedReleaseKeyAlias.isNullOrBlank()) {
                        resolvedReleaseKeyAlias = ks.aliases().toList().firstOrNull { ks.isKeyEntry(it) }
                            ?: ks.aliases().toList().firstOrNull()
                    }
                    break
                } catch (_: Exception) {
                }
            }
        } else if (resolvedReleaseKeyAlias.isNullOrBlank()) {
            try {
                val ks = KeyStore.getInstance(
                    resolvedReleaseStoreFile!!,
                    resolvedReleaseStorePassword!!.toCharArray()
                )
                resolvedReleaseKeyAlias = ks.aliases().toList().firstOrNull { ks.isKeyEntry(it) }
                    ?: ks.aliases().toList().firstOrNull()
            } catch (_: Exception) {
            }
        }
    }

    val rootDebugKeystore = rootProject.file("debug.keystore")
    val rootDebugKeystoreB64 = rootProject.file("debug.keystore.base64")
    if (!rootDebugKeystore.exists() && rootDebugKeystoreB64.exists()) {
        val cleanedDebugB64 = rootDebugKeystoreB64.readText(Charsets.UTF_8).replace(Regex("\\s+"), "")
        if (cleanedDebugB64.isNotEmpty()) {
            rootDebugKeystore.writeBytes(Base64.getMimeDecoder().decode(cleanedDebugB64))
        }
    }

    signingConfigs {
        create("release") {
            if (
                resolvedReleaseStoreFile != null &&
                !resolvedReleaseStorePassword.isNullOrBlank() &&
                !resolvedReleaseKeyAlias.isNullOrBlank()
            ) {
                storeFile = resolvedReleaseStoreFile
                storePassword = resolvedReleaseStorePassword
                keyAlias = resolvedReleaseKeyAlias
                keyPassword = resolvedReleaseKeyPassword ?: resolvedReleaseStorePassword
            } else {
                storeFile = file("${rootDir}/debug.keystore")
                storePassword = "android"
                keyAlias = "androiddebugkey"
                keyPassword = "android"
            }
        }
        create("debugConfig") {
            storeFile = file("${rootDir}/debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    buildTypes {
        debug {
            signingConfig = signingConfigs.getByName("debugConfig")
        }
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("release")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_21
        targetCompatibility = JavaVersion.VERSION_21
    }

    testOptions {
        unitTests.isReturnDefaultValues = true
    }
}

androidComponents {
    onVariants { variant ->
        val taskName = "sync${variant.name.replaceFirstChar { it.uppercase() }}WebAssets"
        val syncTask = tasks.register<SyncWebAssetsTask>(taskName) {
            sourceRoot.set(rootProject.layout.projectDirectory)
            sourceFiles.from(
                rootProject.fileTree(rootProject.projectDir) {
                    include(
                        "index.html",
                        "shop.html",
                        "privacy.html",
                        "css/**",
                        "js/**",
                        "assets/**",
                        "brain/**"
                    )
                }
            )
        }
        variant.sources.assets?.addGeneratedSourceDirectory(
            syncTask,
            SyncWebAssetsTask::outputDir
        )
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("androidx.activity:activity-ktx:1.11.0")
    // implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.core:core-splashscreen:1.2.0")
    testImplementation("junit:junit:4.13.2")
}
