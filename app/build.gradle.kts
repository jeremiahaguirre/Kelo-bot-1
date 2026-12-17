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

        val indexHtml = target.resolve("index.html")
        if (indexHtml.exists()) {
            var html = indexHtml.readText(Charsets.UTF_8)
            val styleTag = """<link rel="stylesheet" href="./css/style.css" />"""
            if (html.contains(styleTag) && !html.contains("./css/native.css")) {
                html = html.replace(
                    styleTag,
                    "$styleTag\n  <link rel=\"stylesheet\" href=\"./css/native.css\" />"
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
            indexHtml.writeText(html, Charsets.UTF_8)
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
        versionCode = 1
        versionName = "1.1.4"
    }

    signingConfigs {
        val releaseProps = Properties().apply {
            val propsFile = rootProject.file("release-signing.properties")
            if (propsFile.exists()) {
                propsFile.inputStream().use { load(it) }
            }
        }
        val releaseStorePath = System.getenv("KELO_KEYSTORE_FILE")
            ?: releaseProps.getProperty("storeFile")
        create("release") {
            if (!releaseStorePath.isNullOrBlank()) {
                storeFile = rootProject.file(releaseStorePath)
                storePassword = System.getenv("KELO_KEYSTORE_PASSWORD")
                    ?: releaseProps.getProperty("storePassword")
                keyAlias = System.getenv("KELO_KEY_ALIAS")
                    ?: releaseProps.getProperty("keyAlias")
                keyPassword = System.getenv("KELO_KEY_PASSWORD")
                    ?: releaseProps.getProperty("keyPassword")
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

    sourceSets {
        getByName("main") {
            res.directories.add("../android/app/src/main/res")
        }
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
