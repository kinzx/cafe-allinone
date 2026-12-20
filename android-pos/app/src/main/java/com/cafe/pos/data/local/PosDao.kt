package com.cafe.pos.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query

@Dao
interface PosDao {
    @Query("SELECT * FROM cached_menus WHERE active = 1 ORDER BY name ASC")
    suspend fun getMenus(): List<CachedMenuEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertMenus(menus: List<CachedMenuEntity>)

    @Query("SELECT * FROM cached_tables ORDER BY number ASC")
    suspend fun getTables(): List<CachedTableEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertTables(tables: List<CachedTableEntity>)

    @Query("SELECT * FROM pending_sync ORDER BY createdAtMillis ASC")
    suspend fun getPendingSync(): List<PendingSyncEntity>

    @Query("SELECT COUNT(*) FROM pending_sync")
    suspend fun countPendingSync(): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun enqueueSync(item: PendingSyncEntity)

    @Query("DELETE FROM pending_sync WHERE idempotencyKey IN (:keys)")
    suspend fun deleteSynced(keys: List<String>)
}
