package com.cafe.pos.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [CachedMenuEntity::class, CachedTableEntity::class, PendingSyncEntity::class],
    version = 1,
    exportSchema = false,
)
abstract class PosDatabase : RoomDatabase() {
    abstract fun posDao(): PosDao

    companion object {
        @Volatile
        private var instance: PosDatabase? = null

        fun getInstance(context: Context): PosDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    PosDatabase::class.java,
                    "cafe_pos_offline.db",
                ).build().also { instance = it }
            }
        }
    }
}
