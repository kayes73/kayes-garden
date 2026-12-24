plugins { id("com.android.application") }

android {
    namespace = "de.kayes73.kayesgarten"
    compileSdk = 35
    // Fester Schlüssel, damit Updates über die installierte App passen
    signingConfigs {
        getByName("debug") {
            storeFile = file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }
    defaultConfig {
        applicationId = "de.kayes73.kayesgarten"
        minSdk = 24
        targetSdk = 34
        versionCode = 14
        versionName = "3.1"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
