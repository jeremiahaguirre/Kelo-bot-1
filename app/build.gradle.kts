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
    fun secretValue(name: String): String? {
        val raw = System.getenv(name)?.takeIf { it.isNotBlank() }
            ?: project.findProperty(name)?.toString()?.takeIf { it.isNotBlank() }
            ?: dotEnvValues[name]?.takeIf { it.isNotBlank() }
            ?: return null
        if (raw.startsWith("YOUR_") && raw.endsWith("_HERE")) return null
        return raw
    }

    val releaseProps = Properties().apply {
        val propsFile = rootProject.file("release-signing.properties")
        if (propsFile.exists()) {
            propsFile.inputStream().use { load(it) }
        }
    }
    val releaseStorePath = System.getenv("KELO_KEYSTORE_FILE")
        ?: releaseProps.getProperty("storeFile")
    val explicitReleaseStoreFile = releaseStorePath?.takeIf { it.isNotBlank() }?.let { rootProject.file(it) }

    val secretKeystoreB64 = secretValue("ANDROID_KEYSTORE_BASE64")
    val secretStorePassword = secretValue("ANDROID_KEYSTORE_PASSWORD")
    var secretKeyAlias = secretValue("ANDROID_KEY_ALIAS")
    val secretKeyPassword = secretValue("ANDROID_KEY_PASSWORD") ?: secretStorePassword

    val decodedSecretStoreFile = if (
        explicitReleaseStoreFile?.exists() != true &&
        !secretKeystoreB64.isNullOrBlank() &&
        !secretStorePassword.isNullOrBlank()
    ) {
        val cleanedB64 = secretKeystoreB64
            .replace("\\r", "")
            .replace("\\n", "")
            .replace(Regex("\\s+"), "")
        val decodedBytes = try {
            Base64.getMimeDecoder().decode(cleanedB64)
        } catch (e: IllegalArgumentException) {
            throw GradleException("ANDROID_KEYSTORE_BASE64 is not valid Base64: ${e.message}", e)
        }
        if (decodedBytes.isEmpty()) {
            throw GradleException("ANDROID_KEYSTORE_BASE64 decoded to an empty file.")
        }
        val outFile = layout.buildDirectory.file("tmp/release-upload.keystore").get().asFile
        outFile.parentFile?.mkdirs()
        outFile.writeBytes(decodedBytes)
        if (secretKeyAlias.isNullOrBlank()) {
            secretKeyAlias = try {
                val ks = KeyStore.getInstance(outFile, secretStorePassword.toCharArray())
                ks.aliases().toList().firstOrNull { ks.isKeyEntry(it) }
                    ?: ks.aliases().toList().firstOrNull()
            } catch (e: Exception) {
                throw GradleException(
                    "Could not open decoded ANDROID_KEYSTORE_BASE64 with ANDROID_KEYSTORE_PASSWORD: ${e.message}",
                    e
                )
            }
        }
        if (secretKeyAlias.isNullOrBlank()) {
            throw GradleException("Could not find a signing key alias inside ANDROID_KEYSTORE_BASE64.")
        }
        outFile
    } else {
        null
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
            when {
                explicitReleaseStoreFile?.exists() == true -> {
                    storeFile = explicitReleaseStoreFile
                    storePassword = System.getenv("KELO_KEYSTORE_PASSWORD")
                        ?: releaseProps.getProperty("storePassword")
                    keyAlias = System.getenv("KELO_KEY_ALIAS")
                        ?: releaseProps.getProperty("keyAlias")
                    keyPassword = System.getenv("KELO_KEY_PASSWORD")
                        ?: releaseProps.getProperty("keyPassword")
                }
                decodedSecretStoreFile != null -> {
                    storeFile = decodedSecretStoreFile
                    storePassword = secretStorePassword
                    keyAlias = secretKeyAlias
                    keyPassword = secretKeyPassword
                }
                else -> {
                    storeFile = file("${rootDir}/debug.keystore")
                    storePassword = "android"
                    keyAlias = "androiddebugkey"
                    keyPassword = "android"
                }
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
