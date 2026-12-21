package com.cafe.pos.ui.screens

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
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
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
import com.cafe.pos.data.remote.ShiftDto
import com.cafe.pos.data.remote.ShiftRequestDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.notifications.ShiftReminderScheduler
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.monochromeFilterChipColors
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.launch

@Composable
fun BaristaScheduleScreen(repository: PosRepository) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val currentMonth = remember { YearMonth.now().toString() }

    var subTab by remember { mutableIntStateOf(0) } // 0 = Jadwal Saya, 1 = Isi Ketersediaan
    var myShifts by remember { mutableStateOf<List<ShiftDto>>(emptyList()) }
    var myRequests by remember { mutableStateOf<List<ShiftRequestDto>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }
    var feedback by remember { mutableStateOf<String?>(null) }

    var enableH1 by remember { mutableStateOf(repository.sessionStore.reminderH1Enabled) }
    var enable2h by remember { mutableStateOf(repository.sessionStore.reminder2hEnabled) }

    var reqDate by remember { mutableStateOf(LocalDate.now().plusDays(1).toString()) }
    var reqType by remember { mutableStateOf("pagi") }
    var reqNote by remember { mutableStateOf("") }
    var submitting by remember { mutableStateOf(false) }

    suspend fun loadAll() {
        try {
            val shifts = repository.getMyShifts(currentMonth)
            val requests = repository.getShiftRequests(currentMonth)
            myShifts = shifts
            myRequests = requests
            ShiftReminderScheduler.scheduleForShifts(
                context = context,
                shifts = shifts,
                enableH1 = enableH1,
                enable2h = enable2h,
            )
            error = null
        } catch (e: Exception) {
            error = e.message ?: "Gagal memuat jadwal"
        }
    }

    LaunchedEffect(Unit) {
        loadAll()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Column {
            Text(
                text = "Jadwal Saya · $currentMonth",
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold,
                color = ObsidianBlack,
            )
            Text(
                text = "Jadwal berbeda per akun. Isi ketersediaan untuk pengajuan shift.",
                fontSize = 12.sp,
                color = ZincMuted,
            )
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = subTab == 0,
                onClick = { subTab = 0 },
                colors = monochromeFilterChipColors(),
                label = { Text("Kalender Saya (${myShifts.size})") },
            )
            FilterChip(
                selected = subTab == 1,
                onClick = { subTab = 1 },
                colors = monochromeFilterChipColors(),
                label = { Text("Isi Ketersediaan (${myRequests.size})") },
            )
        }

        if (error != null) {
            Text(error!!, fontSize = 12.sp, color = ObsidianBlack, fontWeight = FontWeight.Medium)
        }
        if (feedback != null) {
            Text(feedback!!, fontSize = 12.sp, color = ZincMuted)
        }

        if (subTab == 0) {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f),
            ) {
                item {
                    LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Text("Pengingat Shift Otomatis", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("H-1 (jam 19:00)", fontSize = 13.sp)
                                Switch(
                                    checked = enableH1,
                                    onCheckedChange = { checked ->
                                        enableH1 = checked
                                        repository.sessionStore.reminderH1Enabled = checked
                                        ShiftReminderScheduler.scheduleForShifts(
                                            context,
                                            myShifts,
                                            enableH1,
                                            enable2h,
                                        )
                                    },
                                )
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text("2 jam sebelum shift", fontSize = 13.sp)
                                Switch(
                                    checked = enable2h,
                                    onCheckedChange = { checked ->
                                        enable2h = checked
                                        repository.sessionStore.reminder2hEnabled = checked
                                        ShiftReminderScheduler.scheduleForShifts(
                                            context,
                                            myShifts,
                                            enableH1,
                                            enable2h,
                                        )
                                    },
                                )
                            }
                        }
                    }
                }

                if (myShifts.isEmpty()) {
                    item {
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = "Belum ada jadwal shift yang ditetapkan untuk akun Anda bulan ini.",
                                fontSize = 13.sp,
                                color = ZincMuted,
                                modifier = Modifier.padding(16.dp),
                            )
                        }
                    }
                } else {
                    items(myShifts, key = { it.id }) { shift ->
                        val label = if (shift.type == "pagi") "Shift Pagi" else "Shift Malam"
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(16.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column {
                                    Text(
                                        text = "${shift.date} · $label",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = ObsidianBlack,
                                    )
                                    Text(
                                        text = "Jam ${shift.startTime.take(5)} – ${shift.endTime.take(5)}",
                                        fontSize = 12.sp,
                                        color = ZincMuted,
                                    )
                                }
                                Text(
                                    text = if (enableH1 || enable2h) "BELL ON" else "MUTE",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = ObsidianBlack,
                                )
                            }
                        }
                    }
                }
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f),
            ) {
                item {
                    LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Text("Ajukan / Isi Ketersediaan", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                            OutlinedTextField(
                                value = reqDate,
                                onValueChange = { reqDate = it },
                                label = { Text("Tanggal (YYYY-MM-DD)") },
                                singleLine = true,
                                colors = monochromeTextFieldColors(),
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                            )

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                listOf("pagi" to "Pagi", "malam" to "Malam", "libur" to "Libur").forEach { (key, label) ->
                                    FilterChip(
                                        selected = reqType == key,
                                        onClick = { reqType = key },
                                        colors = monochromeFilterChipColors(),
                                        label = { Text(label) },
                                    )
                                }
                            }

                            OutlinedTextField(
                                value = reqNote,
                                onValueChange = { reqNote = it },
                                label = { Text("Catatan (opsional)") },
                                singleLine = true,
                                colors = monochromeTextFieldColors(),
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                            )

                            Button(
                                onClick = {
                                    scope.launch {
                                        submitting = true
                                        feedback = null
                                        try {
                                            repository.createShiftRequest(
                                                date = reqDate.trim(),
                                                shiftType = reqType,
                                                note = reqNote.trim(),
                                            )
                                            reqNote = ""
                                            feedback = "Pengajuan jadwal berhasil dikirim."
                                            loadAll()
                                        } catch (e: Exception) {
                                            error = e.message ?: "Gagal mengirim pengajuan"
                                        } finally {
                                            submitting = false
                                        }
                                    }
                                },
                                enabled = !submitting,
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = ObsidianBlack,
                                    contentColor = Color.White,
                                ),
                            ) {
                                Text(
                                    text = if (submitting) "Mengirim..." else "SIMPAN PENGAJUAN",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                    }
                }

                items(myRequests, key = { it.id }) { req ->
                    LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = "${req.date} · ${req.shiftType.uppercase()}",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp,
                                )
                                Text(
                                    text = "Status: ${req.status.uppercase()}${if (!req.note.isNullOrBlank()) " · ${req.note}" else ""}",
                                    fontSize = 12.sp,
                                    color = ZincMuted,
                                )
                            }
                            if (req.status == "pending") {
                                IconButton(
                                    onClick = {
                                        scope.launch {
                                            runCatching { repository.deleteShiftRequest(req.id) }
                                            loadAll()
                                        }
                                    },
                                ) {
                                    Icon(Icons.Default.Delete, contentDescription = "Hapus", tint = ObsidianBlack)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
