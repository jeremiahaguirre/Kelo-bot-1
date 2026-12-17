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

    androidResources {
        noCompress += listOf("glb", "hdr", "webp", "png", "jpg", "jpeg")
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
    implementation("androidx.webkit:webkit:1.14.0")
    implementation("androidx.core:core-splashscreen:1.2.0")
}
