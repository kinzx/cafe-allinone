package com.cafe.pos.data.sync

import android.content.Context
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.cafe.pos.data.SessionStore
import com.cafe.pos.data.local.PosDatabase
import com.cafe.pos.data.remote.ApiClient
import com.cafe.pos.data.remote.SyncBatchRequest
import com.cafe.pos.data.remote.SyncItemRequest
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

class OfflineSyncWorker(
    appContext: Context,
    workerParams: WorkerParameters,
) : CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        val sessionStore = SessionStore(applicationContext)
        if (sessionStore.token.isNullOrBlank()) {
            return Result.success()
        }

        val dao = PosDatabase.getInstance(applicationContext).posDao()
        val pending = dao.getPendingSync()
        if (pending.isEmpty()) {
            return Result.success()
        }

        val gson = Gson()
        val mapType = object : TypeToken<Map<String, Any?>>() {}.type

        return try {
            val api = ApiClient.create(sessionStore)
            val request = SyncBatchRequest(
                deviceId = sessionStore.deviceId,
                items = pending.map {
                    SyncItemRequest(
                        entity = it.entity,
                        payload = gson.fromJson(it.payloadJson, mapType),
                        idempotencyKey = it.idempotencyKey,
                    )
                },
            )
            api.syncBatch(request)
            dao.deleteSynced(pending.map { it.idempotencyKey })
            Result.success()
        } catch (_: Exception) {
            Result.retry()
        }
    }

    companion object {
        private const val WORK_NAME = "cafe_pos_offline_sync"

        fun schedule(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val request = OneTimeWorkRequestBuilder<OfflineSyncWorker>()
                .setConstraints(constraints)
                .build()

            WorkManager.getInstance(context).enqueueUniqueWork(
                WORK_NAME,
                ExistingWorkPolicy.APPEND_OR_REPLACE,
                request,
            )
        }
    }
}
