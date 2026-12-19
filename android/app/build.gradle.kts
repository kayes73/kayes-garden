plugins { id("com.android.application") }

android {
    namespace = "de.kayes73.kayesgarten"
    compileSdk = 35
    defaultConfig {
        applicationId = "de.kayes73.kayesgarten"
        minSdk = 24
        targetSdk = 34
        versionCode = 3
        versionName = "1.2"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}
