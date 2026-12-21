package com.cafe.pos.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.CoroutineWorker
import androidx.work.Data
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.cafe.pos.data.remote.ShiftDto
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.util.concurrent.TimeUnit

const val SHIFT_REMINDER_CHANNEL_ID = "cafe_shift_reminders"
private const val REMINDER_WORK_PREFIX = "shift_reminder_"

class ShiftReminderWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val title = inputData.getString("title") ?: "Pengingat Shift Cafe"
        val message = inputData.getString("message") ?: "Cek jadwal shift Anda hari ini."
        val notifId = inputData.getInt("notifId", 1001)

        ShiftReminderScheduler.ensureChannel(applicationContext)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                applicationContext,
                Manifest.permission.POST_NOTIFICATIONS,
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                return Result.success()
            }
        }

        val notification = NotificationCompat.Builder(applicationContext, SHIFT_REMINDER_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(title)
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .build()

        NotificationManagerCompat.from(applicationContext).notify(notifId, notification)
        return Result.success()
    }
}

object ShiftReminderScheduler {
    fun ensureChannel(context: Context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            if (manager.getNotificationChannel(SHIFT_REMINDER_CHANNEL_ID) == null) {
                val channel = NotificationChannel(
                    SHIFT_REMINDER_CHANNEL_ID,
                    "Pengingat Shift Barista",
                    NotificationManager.IMPORTANCE_HIGH,
                ).apply {
                    description = "Pengingat otomatis H-1 dan 2 jam sebelum jadwal shift."
                }
                manager.createNotificationChannel(channel)
            }
        }
    }

    fun scheduleForShifts(
        context: Context,
        shifts: List<ShiftDto>,
        enableH1: Boolean,
        enable2h: Boolean,
    ) {
        ensureChannel(context)
        val wm = WorkManager.getInstance(context)
        wm.cancelAllWorkByTag("shift_reminder")

        if (!enableH1 && !enable2h) return

        val now = LocalDateTime.now()
        shifts.forEach { shift ->
            val shiftDate = runCatching { LocalDate.parse(shift.date.take(10)) }.getOrNull() ?: return@forEach
            val startRaw = shift.startTime.take(5)
            val startTime = runCatching { LocalTime.parse(startRaw) }.getOrNull() ?: return@forEach
            val shiftStart = LocalDateTime.of(shiftDate, startTime)
            val shiftLabel = if (shift.type == "pagi") "Pagi" else "Malam"

            if (enableH1) {
                val h1Time = LocalDateTime.of(shiftDate.minusDays(1), LocalTime.of(19, 0))
                val delayMs = Duration.between(now, h1Time).toMillis()
                if (delayMs > 0) {
                    enqueue(
                        wm = wm,
                        uniqueName = "${REMINDER_WORK_PREFIX}${shift.id}_h1",
                        delayMs = delayMs,
                        title = "Besok Ada Shift $shiftLabel",
                        message = "Jangan lupa jadwal shift $shiftLabel besok (${shift.date}) jam ${startRaw}–${shift.endTime.take(5)}.",
                        notifId = "${shift.id}_h1".hashCode(),
                    )
                }
            }

            if (enable2h) {
                val twoHTime = shiftStart.minusHours(2)
                val delayMs = Duration.between(now, twoHTime).toMillis()
                if (delayMs > 0) {
                    enqueue(
                        wm = wm,
                        uniqueName = "${REMINDER_WORK_PREFIX}${shift.id}_2h",
                        delayMs = delayMs,
                        title = "Shift $shiftLabel 2 Jam Lagi",
                        message = "Siapkan diri! Shift $shiftLabel dimulai pukul $startRaw (${shift.date}).",
                        notifId = "${shift.id}_2h".hashCode(),
                    )
                }
            }
        }
    }

    private fun enqueue(
        wm: WorkManager,
        uniqueName: String,
        delayMs: Long,
        title: String,
        message: String,
        notifId: Int,
    ) {
        val data = Data.Builder()
            .putString("title", title)
            .putString("message", message)
            .putInt("notifId", notifId)
            .build()

        val req = OneTimeWorkRequestBuilder<ShiftReminderWorker>()
            .setInitialDelay(delayMs, TimeUnit.MILLISECONDS)
            .setInputData(data)
            .addTag("shift_reminder")
            .build()

        wm.enqueueUniqueWork(uniqueName, ExistingWorkPolicy.REPLACE, req)
    }
}
