import java.util.Properties

plugins { id("com.android.application") }

// İmza: IMZA_KLASORU içinde oyun.jks ve imza.properties (sifre=...). Depoya konmaz.
val imzaKlasoru = System.getenv("IMZA_KLASORU")

android {
    namespace = "com.zehra.oyun"
    compileSdk = 35
    defaultConfig {
        applicationId = "tr.com.sflife.oyun"
        minSdk = 18
        targetSdk = 35
        versionCode = 4
        versionName = "1.3"
    }
    if (imzaKlasoru != null) signingConfigs {
        create("oyun") {
            val sifre = Properties().apply { file("$imzaKlasoru/imza.properties").inputStream().use { load(it) } }.getProperty("sifre")
            storeFile = file("$imzaKlasoru/oyun.jks")
            storePassword = sifre
            keyAlias = "oyun"
            keyPassword = sifre
            enableV1Signing = true
        }
    }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.findByName("oyun") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_1_8; targetCompatibility = JavaVersion.VERSION_1_8 }
    testOptions {
        unitTests.isIncludeAndroidResources = true
        // Maven'e ulaşılamıyorsa: ROBO_KLASORU içine android-all-instrumented jar'ı konur.
        unitTests.all { t -> System.getenv("ROBO_KLASORU")?.let { t.systemProperty("robolectric.offline", "true"); t.systemProperty("robolectric.dependency.dir", it) } }
    }
    lint { checkReleaseBuilds = false }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.14.1")
}
