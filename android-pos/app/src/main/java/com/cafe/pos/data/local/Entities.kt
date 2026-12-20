package com.cafe.pos.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "cached_menus")
data class CachedMenuEntity(
    @PrimaryKey val id: String,
    val categoryId: String?,
    val name: String,
    val description: String?,
    val price: Double,
    val active: Boolean,
)

@Entity(tableName = "cached_tables")
data class CachedTableEntity(
    @PrimaryKey val id: String,
    val number: Int,
    val area: String?,
    val capacity: Int,
    val status: String,
)

@Entity(tableName = "pending_sync")
data class PendingSyncEntity(
    @PrimaryKey val idempotencyKey: String,
    val entity: String,
    val payloadJson: String,
    val createdAtMillis: Long = System.currentTimeMillis(),
)
