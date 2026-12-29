package com.cafe.pos.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccessTime
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.NotificationsActive
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.data.remote.AttendanceDto
import com.cafe.pos.data.remote.ShiftDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.notifications.ShiftReminderScheduler
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.launch

@Composable
fun BaristaHomeScreen(
    repository: PosRepository,
    refreshSignal: Int,
    onOpenAttendance: () -> Unit,
    onOpenSchedule: () -> Unit,
    onOpenSop: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var loading by remember { mutableStateOf(true) }
    var actionBusy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var nextShift by remember { mutableStateOf<ShiftDto?>(null) }
    var attendance by remember { mutableStateOf<AttendanceDto?>(null) }
    var lowStockCount by remember { mutableIntStateOf(0) }

    suspend fun loadHome() {
        loading = true
        try {
            val currentMonth = YearMonth.now().toString()
            val shifts = runCatching { repository.getMyShifts(currentMonth) }.getOrDefault(emptyList())
            val today = LocalDate.now()
            nextShift = shifts.firstOrNull { shift ->
                val d = runCatching { LocalDate.parse(shift.date.take(10)) }.getOrNull()
                d != null && !d.isBefore(today)
            }
            ShiftReminderScheduler.scheduleForShifts(
                context = context,
                shifts = shifts,
                enableH1 = repository.sessionStore.reminderH1Enabled,
                enable2h = repository.sessionStore.reminder2hEnabled,
            )

            attendance = runCatching { repository.getCurrentAttendance() }.getOrNull()
            lowStockCount = runCatching { repository.getStockAlerts().size }.getOrDefault(0)
        } finally {
            loading = false
        }
    }

    LaunchedEffect(refreshSignal) {
        loadHome()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Column {
            Text(
                text = "Halo, ${repository.sessionStore.userName ?: "Barista"}",
                fontSize = 22.sp,
                fontWeight = FontWeight.Bold,
                color = ObsidianBlack,
            )
            Text(
                text = "Menu khusus ${repository.sessionStore.userRole ?: "barista"} · ${LocalDate.now()}",
                fontSize = 12.sp,
                color = ZincMuted,
            )
        }

        AnimatedVisibility(
            visible = loading,
            enter = fadeIn(tween(200)) + expandVertically(tween(220, easing = FastOutSlowInEasing)),
            exit = fadeOut(tween(180)) + shrinkVertically(tween(200, easing = FastOutSlowInEasing)),
        ) {
            LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(20.dp),
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CircularProgressIndicator(strokeWidth = 2.dp, color = ObsidianBlack)
                    Text("Memuat ringkasan shift...", fontSize = 13.sp, color = ZincMuted)
                }
            }
        }

        // Next Shift Dark Liquid Glass Card
        LiquidGlassCard(
            modifier = Modifier
                .fillMaxWidth()
                .animateContentSize(animationSpec = tween(240, easing = FastOutSlowInEasing)),
            dark = true,
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = Icons.Default.NotificationsActive,
                        contentDescription = null,
                        tint = Color.White,
                    )
                    val todayShift = nextShift
                    val isTodayShift = todayShift?.date?.take(10) == LocalDate.now().toString()
                    val todayShiftLabel = if (todayShift?.type == "pagi") "PAGI" else "MALAM"
                    Text(
                        text = if (isTodayShift) "HARI INI · SHIFT $todayShiftLabel" else "SHIFT BERIKUTNYA",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isTodayShift) Color(0xFF6EE7B7) else Color(0xFFD4D4D8),
                    )
                }

                val shift = nextShift
                if (shift != null) {
                    val shiftLabel = if (shift.type == "pagi") "Shift Pagi" else "Shift Malam"
                    Text(
                        text = "${shift.date} · $shiftLabel",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                    )
                    Text(
                        text = "Jam ${shift.startTime.take(5)} – ${shift.endTime.take(5)} · Pengingat H-1 & 2 jam aktif",
                        fontSize = 12.sp,
                        color = Color(0xFFA1A1AA),
                    )
                } else {
                    Text(
                        text = "Belum ada shift terjadwal",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                    )
                    Text(
                        text = "Isi ketersediaan jadwal Anda di tab Jadwal agar Manager bisa menjadwalkan.",
                        fontSize = 12.sp,
                        color = Color(0xFFA1A1AA),
                    )
                }

                Spacer(modifier = Modifier.height(2.dp))
                OutlinedButton(
                    onClick = onOpenSchedule,
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Text("Lihat / Isi Jadwal", color = Color.White, fontSize = 12.sp)
                }
            }
        }

        // Clock-In / Clock-Out Card
        LiquidGlassCard(
            modifier = Modifier
                .fillMaxWidth()
                .animateContentSize(animationSpec = tween(240, easing = FastOutSlowInEasing)),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(Icons.Default.AccessTime, contentDescription = null, tint = ObsidianBlack)
                    Text(
                        text = if (attendance != null) "Status: Sedang Bertugas" else "Absensi Shift",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                        color = ObsidianBlack,
                    )
                }
                Text(
                    text = if (attendance != null) {
                        "Anda sudah Clock-In. Jangan lupa Clock-Out & isi handover saat shift berakhir."
                    } else {
                        "Tekan tombol di bawah untuk mencatat kehadiran mulai shift."
                    },
                    fontSize = 12.sp,
                    color = ZincMuted,
                )

                Button(
                    onClick = {
                        scope.launch {
                            actionBusy = true
                            message = null
                            try {
                                if (attendance != null) {
                                    repository.clockOut()
                                    attendance = null
                                    message = "Clock-Out berhasil dicatat."
                                } else {
                                    attendance = repository.clockIn(shiftId = nextShift?.id)
                                    message = "Clock-In berhasil dicatat."
                                }
                            } catch (e: Exception) {
                                message = e.message ?: "Gagal memperbarui absensi"
                            } finally {
                                actionBusy = false
                            }
                        }
                    },
                    enabled = !actionBusy,
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = ObsidianBlack,
                        contentColor = Color.White,
                    ),
                ) {
                    Text(
                        text = if (attendance != null) "CLOCK-OUT SEKARANG" else "CLOCK-IN SEKARANG",
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp,
                    )
                }

                AnimatedVisibility(
                    visible = message != null,
                    enter = fadeIn(tween(200)) + expandVertically(tween(200, easing = FastOutSlowInEasing)),
                    exit = fadeOut(tween(160)) + shrinkVertically(tween(160, easing = FastOutSlowInEasing)),
                ) {
                    Text(
                        text = message.orEmpty(),
                        fontSize = 12.sp,
                        color = ObsidianBlack,
                        fontWeight = FontWeight.Medium,
                    )
                }
            }
        }

        // Quick Metrics Row
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            LiquidGlassCard(modifier = Modifier.weight(1f)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Default.Fingerprint, contentDescription = null, tint = ObsidianBlack)
                    Text("Absensi", fontSize = 12.sp, color = ZincMuted)
                    Text(
                        text = if (attendance != null) "Bertugas" else "Belum In",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = ObsidianBlack,
                    )
                    OutlinedButton(
                        onClick = onOpenAttendance,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text("Buka Absensi", fontSize = 11.sp, color = ObsidianBlack)
                    }
                }
            }

            LiquidGlassCard(modifier = Modifier.weight(1f)) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Default.WarningAmber, contentDescription = null, tint = ObsidianBlack)
                    Text("Stok Kritis", fontSize = 12.sp, color = ZincMuted)
                    Text(
                        text = "$lowStockCount bahan",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = ObsidianBlack,
                    )
                    OutlinedButton(
                        onClick = onOpenSop,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(12.dp),
                    ) {
                        Text("Bar & SOP", fontSize = 11.sp, color = ObsidianBlack)
                    }
                }
            }
        }
    }
}
