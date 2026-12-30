package com.cafe.pos.ui.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.LockOpen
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
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.data.remote.ShiftDto
import com.cafe.pos.data.remote.ShiftRequestDto
import com.cafe.pos.data.remote.ShiftWindowDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.notifications.ShiftReminderScheduler
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.monochromeFilterChipColors
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.TextStyle
import java.util.Locale
import kotlinx.coroutines.launch

@Composable
fun BaristaScheduleScreen(repository: PosRepository) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val today = remember { LocalDate.now() }

    var selectedMonth by remember { mutableStateOf(YearMonth.now().plusMonths(1)) }
    val monthKey = selectedMonth.toString()
    val monthLabel = remember(selectedMonth) {
        val idLocale = Locale("id", "ID")
        "${selectedMonth.month.getDisplayName(TextStyle.FULL, idLocale)} ${selectedMonth.year}"
    }

    var subTab by remember { mutableIntStateOf(0) } // 0 = Kalender Bulanan, 1 = Daftar & Pengingat
    var myShifts by remember { mutableStateOf<List<ShiftDto>>(emptyList()) }
    var allShifts by remember { mutableStateOf<List<ShiftDto>>(emptyList()) }
    var myRequests by remember { mutableStateOf<List<ShiftRequestDto>>(emptyList()) }
    var shiftWindow by remember { mutableStateOf<ShiftWindowDto?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var feedback by remember { mutableStateOf<String?>(null) }

    var enableH1 by remember { mutableStateOf(repository.sessionStore.reminderH1Enabled) }
    var enable2h by remember { mutableStateOf(repository.sessionStore.reminder2hEnabled) }

    var selectedDate by remember { mutableStateOf(YearMonth.now().plusMonths(1).atDay(1)) }
    var reqType by remember { mutableStateOf("pagi") }
    var reqNote by remember { mutableStateOf("") }
    var submitting by remember { mutableStateOf(false) }

    suspend fun loadAll() {
        try {
            val shifts = repository.getMyShifts(monthKey)
            val all = runCatching { repository.getAllShifts(monthKey) }.getOrDefault(emptyList())
            val requests = repository.getShiftRequests(monthKey)
            val window = repository.getShiftWindow(monthKey)
            myShifts = shifts
            allShifts = all
            myRequests = requests
            shiftWindow = window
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

    LaunchedEffect(monthKey) {
        loadAll()
        if (YearMonth.from(selectedDate) != selectedMonth) {
            selectedDate = selectedMonth.atDay(1)
        }
    }

    // Build quick lookup map: "YYYY-MM-DD" -> shiftType ("pagi" | "malam" | "libur")
    val dayStatusMap = remember(myShifts, myRequests) {
        val map = mutableMapOf<String, String>()
        myRequests.forEach { req ->
            if (req.status != "rejected") {
                map[req.date.take(10)] = req.shiftType
            }
        }
        myShifts.forEach { shift ->
            map[shift.date.take(10)] = shift.type
        }
        map
    }

    val pagiCount = dayStatusMap.values.count { it == "pagi" }
    val malamCount = dayStatusMap.values.count { it == "malam" }
    val liburCount = dayStatusMap.values.count { it == "libur" }
    val isWindowOpen = shiftWindow?.isOpen == true

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(start = 16.dp, end = 16.dp, top = 88.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        // Month Switcher Header
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column {
                Text(
                    text = "Jadwal Shift",
                    fontSize = 18.sp,
                    fontWeight = FontWeight.Bold,
                    color = ObsidianBlack,
                )
                Text(
                    text = "Pagi $pagiCount · Malam $malamCount · Libur $liburCount",
                    fontSize = 12.sp,
                    color = ZincMuted,
                )
            }

            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(onClick = { selectedMonth = selectedMonth.minusMonths(1) }) {
                    Icon(Icons.Default.ChevronLeft, contentDescription = "Bulan sebelumnya", tint = ObsidianBlack)
                }
                Text(
                    text = monthLabel,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Bold,
                    color = ObsidianBlack,
                )
                IconButton(onClick = { selectedMonth = selectedMonth.plusMonths(1) }) {
                    Icon(Icons.Default.ChevronRight, contentDescription = "Bulan berikutnya", tint = ObsidianBlack)
                }
            }
        }

        // Owner Window Status Banner
        LiquidGlassCard(
            modifier = Modifier
                .fillMaxWidth()
                .animateContentSize(animationSpec = tween(220, easing = FastOutSlowInEasing)),
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(12.dp),
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Icon(
                    imageVector = if (isWindowOpen) Icons.Default.LockOpen else Icons.Default.Lock,
                    contentDescription = null,
                    tint = if (isWindowOpen) Color(0xFF059669) else ObsidianBlack,
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = if (isWindowOpen) "PENGISIAN TERBUKA" else "PENGISIAN DITUTUP",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (isWindowOpen) Color(0xFF059669) else ObsidianBlack,
                    )
                    Text(
                        text = shiftWindow?.reason ?: "Memeriksa status pengisian dari owner...",
                        fontSize = 11.sp,
                        color = ZincMuted,
                    )
                }
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = subTab == 0,
                onClick = { subTab = 0 },
                colors = monochromeFilterChipColors(),
                label = { Text("Kalender Bulan") },
            )
            FilterChip(
                selected = subTab == 1,
                onClick = { subTab = 1 },
                colors = monochromeFilterChipColors(),
                label = { Text("Daftar & Pengingat (${myShifts.size})") },
            )
        }

        AnimatedVisibility(
            visible = error != null,
            enter = fadeIn(tween(200)) + expandVertically(tween(200, easing = FastOutSlowInEasing)),
            exit = fadeOut(tween(160)) + shrinkVertically(tween(160, easing = FastOutSlowInEasing)),
        ) {
            Text(
                text = error.orEmpty(),
                fontSize = 12.sp,
                color = ObsidianBlack,
                fontWeight = FontWeight.Medium,
            )
        }
        AnimatedVisibility(
            visible = feedback != null,
            enter = fadeIn(tween(200)) + expandVertically(tween(200, easing = FastOutSlowInEasing)),
            exit = fadeOut(tween(160)) + shrinkVertically(tween(160, easing = FastOutSlowInEasing)),
        ) {
            Text(
                text = feedback.orEmpty(),
                fontSize = 12.sp,
                color = Color(0xFF059669),
                fontWeight = FontWeight.SemiBold,
            )
        }

        AnimatedContent(
            targetState = subTab,
            transitionSpec = {
                val dir = if (targetState > initialState) 1 else -1
                (fadeIn(tween(220, easing = FastOutSlowInEasing)) +
                    slideInHorizontally(tween(220, easing = FastOutSlowInEasing)) { dir * it / 8 }) togetherWith
                    (fadeOut(tween(180, easing = FastOutSlowInEasing)) +
                        slideOutHorizontally(tween(180, easing = FastOutSlowInEasing)) { -dir * it / 8 })
            },
            modifier = Modifier.weight(1f),
            label = "schedule_subtab_transition",
        ) { activeSubTab ->
        if (activeSubTab == 0) {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize(),
            ) {
                // Interactive Monthly Calendar Grid (When I Work / Deputy style)
                item {
                    val daysInMonth = selectedMonth.lengthOfMonth()
                    val firstDayOfWeek = selectedMonth.atDay(1).dayOfWeek.value // 1=Mon .. 7=Sun
                    val leadingEmpty = firstDayOfWeek - 1
                    val totalCells = leadingEmpty + daysInMonth
                    val rows = (totalCells + 6) / 7

                    LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            // Day headers
                            Row(modifier = Modifier.fillMaxWidth()) {
                                listOf("Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min").forEach { d ->
                                    Text(
                                        text = d,
                                        modifier = Modifier.weight(1f),
                                        textAlign = TextAlign.Center,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                        color = ZincMuted,
                                    )
                                }
                            }

                            for (r in 0 until rows) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    for (c in 0 until 7) {
                                        val cellIndex = r * 7 + c
                                        val dayNum = cellIndex - leadingEmpty + 1
                                        if (dayNum < 1 || dayNum > daysInMonth) {
                                            Spacer(modifier = Modifier.weight(1f))
                                        } else {
                                            val cellDate = selectedMonth.atDay(dayNum)
                                            val key = cellDate.toString()
                                            val status = dayStatusMap[key]
                                            val isSelected = cellDate == selectedDate
                                            val isToday = cellDate == today
                                            val isPast = cellDate.isBefore(today)

                                            val targetBgColor = when (status) {
                                                "pagi" -> ObsidianBlack
                                                "malam" -> Color(0xFF52525B)
                                                "libur" -> Color(0xFFE4E4E7)
                                                else -> Color.White.copy(alpha = 0.65f)
                                            }
                                            val targetFgColor = when (status) {
                                                "pagi", "malam" -> Color.White
                                                else -> ObsidianBlack
                                            }
                                            val targetBorderColor = if (isSelected) {
                                                Color(0xFF059669)
                                            } else if (isToday) {
                                                ObsidianBlack
                                            } else {
                                                Color.Black.copy(alpha = 0.08f)
                                            }
                                            val targetBorderWidth = if (isSelected) 2.dp else if (isToday) 1.5.dp else 0.7.dp

                                            val bgColor by animateColorAsState(
                                                targetValue = targetBgColor,
                                                animationSpec = tween(220, easing = FastOutSlowInEasing),
                                                label = "calendar_cell_bg",
                                            )
                                            val fgColor by animateColorAsState(
                                                targetValue = targetFgColor,
                                                animationSpec = tween(220, easing = FastOutSlowInEasing),
                                                label = "calendar_cell_fg",
                                            )
                                            val borderColor by animateColorAsState(
                                                targetValue = targetBorderColor,
                                                animationSpec = tween(180, easing = FastOutSlowInEasing),
                                                label = "calendar_cell_border_color",
                                            )
                                            val borderWidth by animateDpAsState(
                                                targetValue = targetBorderWidth,
                                                animationSpec = tween(180, easing = FastOutSlowInEasing),
                                                label = "calendar_cell_border_width",
                                            )

                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .aspectRatio(1f)
                                                    .alpha(if (isPast && status == null) 0.45f else 1f)
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(bgColor)
                                                    .border(
                                                        width = borderWidth,
                                                        color = borderColor,
                                                        shape = RoundedCornerShape(10.dp),
                                                    )
                                                    .clickable {
                                                        selectedDate = cellDate
                                                        status?.let { reqType = it }
                                                    },
                                                contentAlignment = Alignment.Center,
                                            ) {
                                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                                    Text(
                                                        text = "$dayNum",
                                                        fontSize = 12.sp,
                                                        fontWeight = if (isToday || isSelected) FontWeight.Bold else FontWeight.Medium,
                                                        color = fgColor,
                                                    )
                                                    if (status != null) {
                                                        Text(
                                                            text = when (status) {
                                                                "pagi" -> "P"
                                                                "malam" -> "M"
                                                                else -> "L"
                                                            },
                                                            fontSize = 9.sp,
                                                            fontWeight = FontWeight.Bold,
                                                            color = fgColor.copy(alpha = 0.9f),
                                                        )
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }

                            Spacer(modifier = Modifier.height(2.dp))
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                LegendDot(ObsidianBlack, "P = Pagi")
                                LegendDot(Color(0xFF52525B), "M = Malam")
                                LegendDot(Color(0xFFD4D4D8), "L = Libur")
                            }
                        }
                    }
                }

                // Quick-edit drawer card for selected date
                item {
                    val selectedDateStr = selectedDate.toString()
                    val isSelectedPast = selectedDate.isBefore(today)
                    val existingForDay = myRequests.firstOrNull { it.date.take(10) == selectedDateStr }

                    val pagiShift = allShifts.firstOrNull { it.date.take(10) == selectedDateStr && it.type == "pagi" }
                    val malamShift = allShifts.firstOrNull { it.date.take(10) == selectedDateStr && it.type == "malam" }
                    val iHavePagi = myShifts.any { it.date.take(10) == selectedDateStr && it.type == "pagi" }
                    val iHaveMalam = myShifts.any { it.date.take(10) == selectedDateStr && it.type == "malam" }
                    val otherPagiCount = ((pagiShift?.assignments?.size ?: 0) - if (iHavePagi) 1 else 0).coerceAtLeast(0)
                    val otherMalamCount = ((malamShift?.assignments?.size ?: 0) - if (iHaveMalam) 1 else 0).coerceAtLeast(0)
                    val isPagiFull = otherPagiCount >= 1
                    val isMalamFull = otherMalamCount >= 2
                    val isSlotFull = (reqType == "pagi" && isPagiFull) || (reqType == "malam" && isMalamFull)
                    val canEditDay = isWindowOpen && !isSelectedPast

                    LiquidGlassCard(
                        modifier = Modifier
                            .fillMaxWidth()
                            .animateContentSize(animationSpec = tween(220, easing = FastOutSlowInEasing)),
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(14.dp),
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column {
                                    Text(
                                        text = "Tanggal $selectedDate",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = ObsidianBlack,
                                    )
                                    Text(
                                        text = "Pagi maks 1 orang · Malam maks 2 orang",
                                        fontSize = 11.sp,
                                        color = ZincMuted,
                                    )
                                }
                                AnimatedVisibility(
                                    visible = canEditDay && existingForDay != null,
                                    enter = fadeIn(tween(180)),
                                    exit = fadeOut(tween(140)),
                                ) {
                                    IconButton(
                                        onClick = {
                                            existingForDay?.let { req ->
                                                scope.launch {
                                                    runCatching { repository.deleteShiftRequest(req.id) }
                                                    feedback = "Jadwal $selectedDate dihapus."
                                                    loadAll()
                                                }
                                            }
                                        },
                                    ) {
                                        Icon(Icons.Default.Delete, contentDescription = "Hapus", tint = ObsidianBlack)
                                    }
                                }
                            }

                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                val options = listOf(
                                    Triple("pagi", if (isPagiFull) "Pagi (Penuh)" else "Pagi (08-16)", !isPagiFull),
                                    Triple("malam", if (isMalamFull) "Malam (Penuh)" else "Malam (${2 - otherMalamCount}/2)", !isMalamFull),
                                    Triple("libur", "Libur", true),
                                )
                                options.forEach { (key, label, slotAvailable) ->
                                    FilterChip(
                                        selected = reqType == key,
                                        enabled = canEditDay && !submitting && slotAvailable,
                                        onClick = { reqType = key },
                                        colors = monochromeFilterChipColors(),
                                        label = { Text(label, fontSize = 11.sp) },
                                    )
                                }
                            }

                            OutlinedTextField(
                                value = reqNote,
                                onValueChange = { reqNote = it },
                                label = { Text("Catatan (opsional)") },
                                singleLine = true,
                                enabled = canEditDay && !submitting,
                                colors = monochromeTextFieldColors(),
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                            )

                            Button(
                                onClick = {
                                    scope.launch {
                                        submitting = true
                                        feedback = null
                                        error = null
                                        try {
                                            repository.createShiftRequest(
                                                date = selectedDateStr,
                                                shiftType = reqType,
                                                note = reqNote.trim(),
                                            )
                                            reqNote = ""
                                            feedback = "Tersimpan: $selectedDate (${reqType.uppercase()}). Langsung masuk Shift & Absen."
                                            loadAll()
                                        } catch (e: Exception) {
                                            error = e.message ?: "Gagal menyimpan jadwal"
                                        } finally {
                                            submitting = false
                                        }
                                    }
                                },
                                enabled = canEditDay && !submitting && !isSlotFull,
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(14.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = ObsidianBlack,
                                    contentColor = Color.White,
                                ),
                            ) {
                                Text(
                                    text = when {
                                        submitting -> "Menyimpan..."
                                        !isWindowOpen -> "DITUTUP OLEH OWNER"
                                        isSelectedPast -> "TANGGAL SUDAH LEWAT"
                                        isSlotFull -> "SLOT SUDAH PENUH"
                                        else -> "SIMPAN JADWAL $selectedDate"
                                    },
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                )
                            }
                        }
                    }
                }
            }
        } else {
            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.fillMaxSize(),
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
                                text = "Belum ada jadwal shift pada bulan $monthLabel.",
                                fontSize = 13.sp,
                                color = ZincMuted,
                                modifier = Modifier.padding(16.dp),
                            )
                        }
                    }
                } else {
                    items(myShifts, key = { it.id }) { shift ->
                        val label = if (shift.type == "pagi") "Shift Pagi" else "Shift Malam"
                        val isTodayShift = shift.date.take(10) == today.toString()
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth(), dark = isTodayShift) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(16.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column {
                                    Text(
                                        text = "${shift.date} · $label${if (isTodayShift) " (HARI INI)" else ""}",
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = if (isTodayShift) Color.White else ObsidianBlack,
                                    )
                                    Text(
                                        text = "Jam ${shift.startTime.take(5)} – ${shift.endTime.take(5)}",
                                        fontSize = 12.sp,
                                        color = if (isTodayShift) Color(0xFFD4D4D8) else ZincMuted,
                                    )
                                }
                                Text(
                                    text = if (enableH1 || enable2h) "BELL ON" else "MUTE",
                                    fontSize = 10.sp,
                                    fontWeight = FontWeight.Bold,
                                    color = if (isTodayShift) Color.White else ObsidianBlack,
                                )
                            }
                        }
                    }
                }
            }
        }
        }
    }
}

@Composable
private fun LegendDot(color: Color, label: String) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Box(
            modifier = Modifier
                .clip(CircleShape)
                .background(color)
                .padding(5.dp),
        )
        Text(text = label, fontSize = 10.sp, color = ZincMuted)
    }
}
