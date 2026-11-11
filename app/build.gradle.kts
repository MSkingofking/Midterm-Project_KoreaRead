import java.security.MessageDigest

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.readkorea.app"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.readkorea.app"
        minSdk = 26
        targetSdk = 37
        versionCode = 1
        versionName = "0.1.0-demo"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        compose = true
    }
    sourceSets.getByName("androidTest").assets.srcDirs("$projectDir/schemas")

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation(project(":core"))
    implementation(platform("androidx.compose:compose-bom:2026.09.00"))
    implementation("androidx.activity:activity-compose:1.13.0")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.11.0")
    implementation("androidx.room:room-runtime:2.8.5")
    implementation("androidx.room:room-ktx:2.8.5")
    ksp("androidx.room:room-compiler:2.8.5")
    implementation("androidx.datastore:datastore-preferences:1.2.1")

    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    androidTestImplementation(platform("androidx.compose:compose-bom:2026.09.00"))
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test:runner:1.7.0")
}

ksp { arg("room.schemaLocation", "$projectDir/schemas") }

val verifyOfflineContent = tasks.register("verifyOfflineContent") {
    group = "verification"
    description = "Reject missing or damaged offline signs and Typecast audio"
    doLast {
        val assets = project.file("src/main/assets")
        val catalog = assets.resolve("catalog.json").readText(Charsets.UTF_8)
        val ids = Regex("\\\"id\\\"\\s*:\\s*\\\"([a-z_]+)\\\"").findAll(catalog).map { it.groupValues[1] }.toList()
        require(ids.size == 66 && ids.toSet().size == 66) { "Expected 6 unique decks and 60 unique signs" }
        require(Regex("\\\"jaMeaning\\\"").findAll(catalog).count() == 60)
        require(Regex("\\\"enMeaning\\\"").findAll(catalog).count() == 60)
        listOf("enMeaning", "jaMeaning", "enTip", "jaTip", "enAlt", "jaAlt", "enReading", "jaReading").forEach { field ->
            require(!Regex("\\\"$field\\\"\\s*:\\s*\\\"\\\"").containsMatchIn(catalog)) { "Empty localized field: $field" }
        }
        ids.drop(6).forEach { id ->
            val image = assets.resolve("signs/$id.png")
            require(image.isFile && image.length() > 100 && image.inputStream().use { it.read() } == 137) { "Missing PNG: $id" }
            listOf("male", "female").forEach { gender ->
                val audio = assets.resolve("audio/$gender/$id.mp3")
                require(audio.isFile && audio.length() > 1000) { "Missing MP3: $gender/$id" }
            }
        }
        require(assets.resolve("audio/result.wav").isFile)
        val hashes = project.file("../docs/CP-007-asset-hashes.json").readText(Charsets.UTF_8)
        val entries = Regex("\\\"([^\\\"]+)\\\"\\s*:\\s*\\\"([0-9a-f]{64})\\\"")
            .findAll(hashes).associate { it.groupValues[1] to it.groupValues[2] }
        require(entries.size == 188) { "Offline asset hash manifest is incomplete" }
        val digest = MessageDigest.getInstance("SHA-256")
        entries.forEach { (path, expected) ->
            val actual = digest.digest(assets.resolve(path).readBytes()).joinToString("") { "%02x".format(it) }
            require(actual == expected) { "Damaged offline asset: $path" }
        }
        val localCatalog = assets.resolve("local/catalog.json").readText(Charsets.UTF_8)
        val localIds = Regex("\\\"id\\\"\\s*:\\s*\\\"(sign_[0-9]{3})\\\"")
            .findAll(localCatalog).map { it.groupValues[1] }.toList()
        require(localIds.size == 25 && localIds.toSet().size == 25) { "Expected 25 distinct Local signs" }
        listOf("enAnswer", "jaAnswer", "enSummary", "jaSummary", "roman", "mapSearchUrl")
            .forEach { field -> require(Regex("\\\"$field\\\"\\s*:\\s*\\\"[^\\\"]+\\\"").findAll(localCatalog).count() == 25) {
                "Missing Local field: $field"
            } }
        val localHashes = project.file("../docs/CP-010-local-asset-hashes.json").readText(Charsets.UTF_8)
        val localEntries = Regex("\\\"([^\\\"]+)\\\"\\s*:\\s*\\\"([0-9a-f]{64})\\\"")
            .findAll(localHashes).associate { it.groupValues[1] to it.groupValues[2] }
        require(localEntries.size == 77) { "Local asset hash manifest is incomplete" }
        localEntries.forEach { (path, expected) ->
            val actual = digest.digest(assets.resolve(path).readBytes()).joinToString("") { "%02x".format(it) }
            require(actual == expected) { "Damaged Local asset: $path" }
        }
    }
}
tasks.named("preBuild") { dependsOn(verifyOfflineContent) }

val verifyApprovedContent = tasks.register("verifyApprovedContent") {
    group = "verification"
    dependsOn(verifyOfflineContent)
    doLast {
        val copy = project.file("src/main/assets/catalog.json").readText(Charsets.UTF_8)
        listOf("enReviewStatus", "jaReviewStatus").forEach { field ->
            val approved = Regex("\\\"$field\\\"\\s*:\\s*\\\"approved\\\"").findAll(copy).count()
            require(approved == 66) { "$field: $approved/66 approved. Release requires independent locale review." }
        }
    }
}
tasks.configureEach { if (name == "preReleaseBuild") dependsOn(verifyApprovedContent) }
