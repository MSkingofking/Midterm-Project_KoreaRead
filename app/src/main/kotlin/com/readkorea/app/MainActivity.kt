package com.readkorea.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.lifecycle.ViewModelProvider
import androidx.room.Room
import com.readkorea.app.data.*
import com.readkorea.app.ui.AppController
import com.readkorea.app.ui.OfflineAudio
import com.readkorea.app.ui.ReadKoreaApp

class MainActivity : ComponentActivity() {
    private var controller: AppController? = null
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val appController = ViewModelProvider(this, object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST")
            override fun <T : androidx.lifecycle.ViewModel> create(modelClass: Class<T>): T {
                val db = Room.databaseBuilder(applicationContext, AppDatabase::class.java, "read-korea.db")
                    .addMigrations(AppDatabase.MIGRATION_1_2).build()
                return AppController(application, Catalog(applicationContext), RoomStudyStore(db),
                    RoomWallet(db), AppPreferences(applicationContext), OfflineAudio(applicationContext),
                    LocalCatalog(applicationContext), DataStoreLocalSession(applicationContext)) as T
            }
        })[AppController::class.java]
        controller = appController
        setContent {
            ReadKoreaApp(appController)
        }
    }
    override fun onStop() { controller?.stopAudio(); super.onStop() }
}
