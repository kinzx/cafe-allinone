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
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccessTime
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.data.remote.AttendanceDto
import com.cafe.pos.data.remote.ShiftDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlinx.coroutines.launch

private fun formatClockTime(iso: String?): String {
    if (iso.isNullOrBlank()) return "-"
    return runCatching {
        val dt = OffsetDateTime.parse(iso).atZoneSameInstant(ZoneId.systemDefault())
        dt.format(DateTimeFormatter.ofPattern("HH:mm"))
    }.getOrElse {
        if (iso.length >= 16) iso.substring(11, 16) else iso
    }
}

private fun formatClockDate(iso: String?): String {
    if (iso.isNullOrBlank()) return "-"
    return runCatching {
        val dt = OffsetDateTime.parse(iso).atZoneSameInstant(ZoneId.systemDefault())
        dt.format(DateTimeFormatter.ofPattern("dd MMM yyyy"))
    }.getOrElse {
        iso.take(10)
    }
}

@Composable
fun BaristaAttendanceScreen(
    repository: PosRepository,
    refreshSignal: Int,
) {
    val scope = rememberCoroutineScope()
    val currentMonth = remember { YearMonth.now().toString() }
    val todayStr = remember { LocalDate.now().toString() }

    var loading by remember { mutableStateOf(true) }
    var busy by remember { mutableStateOf(false) }
    var currentAttendance by remember { mutableStateOf<AttendanceDto?>(null) }
    var todayShift by remember { mutableStateOf<ShiftDto?>(null) }
    var history by remember { mutableStateOf<List<AttendanceDto>>(emptyList()) }
    var note by remember { mutableStateOf("") }
    var message by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    suspend fun loadData() {
        loading = true
        try {
            val current = runCatching { repository.getCurrentAttendance() }.getOrNull()
            val shifts = runCatching { repository.getMyShifts(currentMonth) }.getOrDefault(emptyList())
            val allMonth = runCatching { repository.getAttendance(currentMonth) }.getOrDefault(emptyList())

            val myId = repository.sessionStore.userId
            val myName = repository.sessionStore.userName
            val myHistory = allMonth.filter { row ->
                when {
                    !myId.isNullOrBlank() -> row.userId == myId
                    !myName.isNullOrBlank() -> row.userName.equals(myName, ignoreCase = true)
                    else -> true
                }
            }

            currentAttendance = current
            todayShift = shifts.firstOrNull { it.date.take(10) == todayStr }
            history = myHistory
            error = null
        } catch (e: Exception) {
            error = e.message ?: "Gagal memuat data absensi"
        } finally {
            loading = false
        }
    }

    LaunchedEffect(refreshSignal) {
        loadData()
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = "Absensi Shift",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = ObsidianBlack,
                    )
                    Text(
                        text = "Riwayat kehadiran bulan $currentMonth",
                        fontSize = 12.sp,
                        color = ZincMuted,
                    )
                }
                IconButton(onClick = { scope.launch { loadData() } }) {
                    Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = ObsidianBlack)
                }
            }
        }

        item {
            LiquidGlassCard(
                modifier = Modifier
                    .fillMaxWidth()
                    .animateContentSize(animationSpec = tween(220, easing = FastOutSlowInEasing)),
                dark = true,
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = if (currentAttendance != null) Icons.Default.CheckCircle else Icons.Default.AccessTime,
                            contentDescription = null,
                            tint = Color.White,
                        )
                        Column {
                            Text(
                                text = if (currentAttendance != null) "Sedang Bertugas" else "Belum Clock-In",
                                fontSize = 16.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                            )
                            val shiftInfo = todayShift?.let {
                                val label = if (it.type == "pagi") "Shift Pagi" else "Shift Malam"
                                "$label · ${it.startTime.take(5)}–${it.endTime.take(5)}"
                            } ?: "Tidak ada shift terjadwal hari ini"
                            Text(
                                text = shiftInfo,
                                fontSize = 12.sp,
                                color = Color(0xFFA1A1AA),
                            )
                        }
                    }

                    if (currentAttendance != null) {
                        Text(
                            text = "Clock-In tercatat pukul ${formatClockTime(currentAttendance?.clockIn)} (${formatClockDate(currentAttendance?.clockIn)})",
                            fontSize = 12.sp,
                            color = Color(0xFFD4D4D8),
                        )
                    }

                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text("Catatan absensi (opsional)") },
                        singleLine = true,
                        colors = monochromeTextFieldColors(dark = true),
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth(),
                    )

                    Button(
                        onClick = {
                            scope.launch {
                                busy = true
                                message = null
                                error = null
                                try {
                                    if (currentAttendance != null) {
                                        repository.clockOut(note = note.trim())
                                        message = "Clock-Out berhasil dicatat."
                                    } else {
                                        repository.clockIn(
                                            shiftId = todayShift?.id,
                                            note = note.trim(),
                                        )
                                        message = "Clock-In berhasil dicatat."
                                    }
                                    note = ""
                                    loadData()
                                } catch (e: Exception) {
                                    error = e.message ?: "Gagal menyimpan absensi"
                                } finally {
                                    busy = false
                                }
                            }
                        },
                        enabled = !busy,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color.White,
                            contentColor = ObsidianBlack,
                        ),
                    ) {
                        Text(
                            text = if (busy) {
                                "MENYIMPAN..."
                            } else if (currentAttendance != null) {
                                "CLOCK-OUT SEKARANG"
                            } else {
                                "CLOCK-IN SEKARANG"
                            },
                            fontWeight = FontWeight.Bold,
                            fontSize = 12.sp,
                        )
                    }
                }
            }
        }

        item {
            AnimatedVisibility(
                visible = message != null || error != null,
                enter = fadeIn(tween(180)) + expandVertically(tween(180)),
                exit = fadeOut(tween(150)) + shrinkVertically(tween(150)),
            ) {
                LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = error ?: message.orEmpty(),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium,
                        color = ObsidianBlack,
                        modifier = Modifier.padding(14.dp),
                    )
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                LiquidGlassCard(modifier = Modifier.weight(1f)) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text("Total Hadir", fontSize = 11.sp, color = ZincMuted)
                        Text(
                            text = "${history.size} kali",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = ObsidianBlack,
                        )
                    }
                }
                LiquidGlassCard(modifier = Modifier.weight(1f)) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text("Selesai Shift", fontSize = 11.sp, color = ZincMuted)
                        Text(
                            text = "${history.count { !it.clockOut.isNullOrBlank() }} kali",
                            fontSize = 18.sp,
                            fontWeight = FontWeight.Bold,
                            color = ObsidianBlack,
                        )
                    }
                }
            }
        }

        item {
            Text(
                text = "Riwayat Absensi Saya",
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                color = ObsidianBlack,
                modifier = Modifier.padding(top = 4.dp),
            )
        }

        if (loading && history.isEmpty()) {
            item {
                LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.padding(16.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        CircularProgressIndicator(strokeWidth = 2.dp, color = ObsidianBlack)
                        Text("Memuat riwayat...", fontSize = 12.sp, color = ZincMuted)
                    }
                }
            }
        } else if (history.isEmpty()) {
            item {
                LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                    Text(
                        text = "Belum ada riwayat absensi bulan ini.",
                        fontSize = 12.sp,
                        color = ZincMuted,
                        modifier = Modifier.padding(16.dp),
                    )
                }
            }
        } else {
            items(history, key = { it.id }) { row ->
                LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = row.shiftDate ?: formatClockDate(row.clockIn),
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                                color = ObsidianBlack,
                            )
                            Text(
                                text = if (row.clockOut.isNullOrBlank()) "AKTIF" else "SELESAI",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Bold,
                                color = if (row.clockOut.isNullOrBlank()) ObsidianBlack else ZincMuted,
                            )
                        }
                        Text(
                            text = "Masuk ${formatClockTime(row.clockIn)} · Keluar ${formatClockTime(row.clockOut)}" +
                                (row.shiftType?.let { " · ${it.replaceFirstChar(Char::uppercase)}" } ?: ""),
                            fontSize = 12.sp,
                            color = ZincMuted,
                        )
                        if (!row.note.isNullOrBlank()) {
                            Text(
                                text = "Catatan: ${row.note}",
                                fontSize = 11.sp,
                                color = ObsidianBlack,
                            )
                        }
                    }
                }
            }
        }
    }
}
