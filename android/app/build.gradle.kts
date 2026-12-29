import java.util.Properties

plugins { id("com.android.application") }

// İmza anahtarı depoya girmez: IMZA_KLASORU (GitHub Actions) ya da bilgisayarda depo dışındaki "CRRH DOC IMZA".
// Anahtar yoksa yalnız assembleDebug derlenir.
val imzaKlasoru = listOfNotNull(System.getenv("IMZA_KLASORU")?.takeIf { it.isNotBlank() }?.let { File(it) }, rootProject.file("../../CRRH DOC IMZA")).firstOrNull { File(it, "imza.properties").exists() }
val imza = Properties().apply { imzaKlasoru?.let { File(it, "imza.properties").inputStream().use { a -> load(a) } } }

android {
    namespace = "tr.com.sflife.crrhdoc"
    compileSdk = 35
    defaultConfig { applicationId = "tr.com.sflife.crrhdoc"; minSdk = 26; targetSdk = 35; versionCode = 1; versionName = "1.0.0" }
    signingConfigs { if (imzaKlasoru != null) create("yayin") { storeFile = File(imzaKlasoru, "crrhdoc.jks"); storePassword = imza.getProperty("sifre"); keyAlias = "crrhdoc"; keyPassword = imza.getProperty("sifre") } }
    buildTypes { release { isMinifyEnabled = false; signingConfig = signingConfigs.findByName("yayin") } }
    compileOptions { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
}
