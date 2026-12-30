package com.cafe.pos.ui.screens

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.Location
import android.location.LocationManager
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.foundation.layout.PaddingValues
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
import androidx.compose.material.icons.filled.GpsFixed
import androidx.compose.material.icons.filled.GpsOff
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import com.cafe.pos.data.remote.AttendanceDto
import com.cafe.pos.data.remote.ShiftDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import java.time.LocalDate
import java.time.OffsetDateTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlin.coroutines.resume
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine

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

private fun isGpsEnabled(context: Context): Boolean {
    val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return false
    return runCatching {
        lm.isProviderEnabled(LocationManager.GPS_PROVIDER) ||
            lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)
    }.getOrDefault(false)
}

@SuppressLint("MissingPermission")
private suspend fun fetchBestLocation(context: Context): Location? {
    val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
    val hasFine = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_FINE_LOCATION,
    ) == PackageManager.PERMISSION_GRANTED
    val hasCoarse = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_COARSE_LOCATION,
    ) == PackageManager.PERMISSION_GRANTED
    if (!hasFine && !hasCoarse) return null

    val lastKnown = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
        .mapNotNull { provider -> runCatching { lm.getLastKnownLocation(provider) }.getOrNull() }
        .maxByOrNull { it.time }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        val provider = when {
            lm.isProviderEnabled(LocationManager.GPS_PROVIDER) -> LocationManager.GPS_PROVIDER
            lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER) -> LocationManager.NETWORK_PROVIDER
            else -> return lastKnown
        }
        val fresh = runCatching {
            suspendCancellableCoroutine<Location?> { cont ->
                lm.getCurrentLocation(
                    provider,
                    null,
                    context.mainExecutor,
                ) { location ->
                    if (cont.isActive) cont.resume(location)
                }
            }
        }.getOrNull()
        if (fresh != null) return fresh
    }

    return lastKnown
}

@Composable
fun BaristaAttendanceScreen(
    repository: PosRepository,
    refreshSignal: Int,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val currentMonth = remember { YearMonth.now().toString() }
    val todayStr = remember { LocalDate.now().toString() }

    var loading by remember { mutableStateOf(true) }
    var busy by remember { mutableStateOf(false) }
    var gpsActive by remember { mutableStateOf(isGpsEnabled(context)) }
    var currentAttendance by remember { mutableStateOf<AttendanceDto?>(null) }
    var todayShift by remember { mutableStateOf<ShiftDto?>(null) }
    var history by remember { mutableStateOf<List<AttendanceDto>>(emptyList()) }
    var note by remember { mutableStateOf("") }
    var message by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    suspend fun loadData() {
        loading = true
        gpsActive = isGpsEnabled(context)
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

    val qrLauncher = rememberLauncherForActivityResult(ScanContract()) { result ->
        val raw = result.contents?.trim()
        if (raw.isNullOrEmpty()) {
            message = "Scan QR dibatalkan."
            return@rememberLauncherForActivityResult
        }
        val token = raw.removePrefix("CAFE_ATTENDANCE:").trim()

        scope.launch {
            busy = true
            message = null
            error = null
            try {
                gpsActive = isGpsEnabled(context)
                if (!gpsActive) {
                    error = "GPS belum aktif. Aktifkan GPS terlebih dahulu."
                    return@launch
                }
                val location = fetchBestLocation(context)
                if (location == null) {
                    error = "Tidak bisa mendapatkan lokasi GPS. Pastikan berada di area terbuka & izin lokasi aktif."
                    return@launch
                }

                val saved = if (currentAttendance != null) {
                    repository.clockOut(
                        note = note.trim(),
                        qrToken = token,
                        latitude = location.latitude,
                        longitude = location.longitude,
                    )
                } else {
                    repository.clockIn(
                        shiftId = todayShift?.id,
                        note = note.trim(),
                        qrToken = token,
                        latitude = location.latitude,
                        longitude = location.longitude,
                    )
                }
                val distPart = saved.distanceMeters?.let { " ($it m dari cafe)" } ?: ""
                message = if (currentAttendance != null) {
                    "Clock-Out QR berhasil$distPart."
                } else {
                    "Clock-In QR berhasil$distPart."
                }
                note = ""
                loadData()
            } catch (e: Exception) {
                error = e.message ?: "Presensi QR gagal diverifikasi."
            } finally {
                busy = false
            }
        }
    }

    fun startQrScan() {
        val options = ScanOptions().apply {
            setDesiredBarcodeFormats(ScanOptions.QR_CODE)
            setPrompt("Arahkan kamera ke QR Presensi Cafe")
            setBeepEnabled(true)
            setOrientationLocked(true)
        }
        qrLauncher.launch(options)
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { grants ->
        val camOk = grants[Manifest.permission.CAMERA] == true ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED
        val locOk = grants[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
            grants[Manifest.permission.ACCESS_COARSE_LOCATION] == true ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED

        if (!camOk) {
            error = "Izin kamera diperlukan untuk memindai QR presensi."
            return@rememberLauncherForActivityResult
        }
        if (!locOk) {
            error = "Izin lokasi GPS diperlukan untuk presensi."
            return@rememberLauncherForActivityResult
        }
        gpsActive = isGpsEnabled(context)
        if (!gpsActive) {
            error = "GPS perangkat belum aktif. Tekan 'Aktifkan GPS' lalu coba lagi."
            return@rememberLauncherForActivityResult
        }
        startQrScan()
    }

    fun triggerAttendanceFlow() {
        error = null
        message = null
        gpsActive = isGpsEnabled(context)
        val needed = mutableListOf<String>()
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.CAMERA)
        }
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.ACCESS_FINE_LOCATION)
        }
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.ACCESS_COARSE_LOCATION)
        }

        if (needed.isNotEmpty()) {
            permissionLauncher.launch(needed.toTypedArray())
            return
        }
        if (!gpsActive) {
            error = "GPS perangkat belum aktif. Tekan 'Aktifkan GPS' terlebih dahulu."
            return
        }
        startQrScan()
    }

    LaunchedEffect(refreshSignal) {
        loadData()
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 88.dp, bottom = 112.dp),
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
                        text = "Absensi Shift (QR + GPS)",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = ObsidianBlack,
                    )
                    Text(
                        text = "Wajib aktifkan GPS & scan QR di area cafe · $currentMonth",
                        fontSize = 12.sp,
                        color = ZincMuted,
                    )
                }
                IconButton(onClick = { scope.launch { loadData() } }) {
                    Icon(Icons.Default.Refresh, contentDescription = "Refresh", tint = ObsidianBlack)
                }
            }
        }

        // GPS Status Card
        item {
            LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(
                            imageVector = if (gpsActive) Icons.Default.GpsFixed else Icons.Default.GpsOff,
                            contentDescription = null,
                            tint = ObsidianBlack,
                        )
                        Column {
                            Text(
                                text = if (gpsActive) "GPS Aktif" else "GPS Belum Aktif",
                                fontWeight = FontWeight.Bold,
                                fontSize = 13.sp,
                                color = ObsidianBlack,
                            )
                            Text(
                                text = if (gpsActive) {
                                    "Siap memverifikasi lokasi saat scan QR."
                                } else {
                                    "Nyalakan lokasi agar presensi bisa diverifikasi."
                                },
                                fontSize = 11.sp,
                                color = ZincMuted,
                            )
                        }
                    }

                    if (!gpsActive) {
                        OutlinedButton(
                            onClick = {
                                runCatching {
                                    context.startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
                                }
                            },
                            shape = RoundedCornerShape(12.dp),
                        ) {
                            Text("Aktifkan", fontSize = 11.sp, color = ObsidianBlack)
                        }
                    }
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
                        onClick = { triggerAttendanceFlow() },
                        enabled = !busy,
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = Color.White,
                            contentColor = ObsidianBlack,
                        ),
                    ) {
                        Icon(
                            imageVector = Icons.Default.QrCodeScanner,
                            contentDescription = null,
                            modifier = Modifier.padding(end = 6.dp),
                        )
                        Text(
                            text = if (busy) {
                                "MEMVERIFIKASI..."
                            } else if (currentAttendance != null) {
                                "SCAN QR & CLOCK-OUT"
                            } else {
                                "SCAN QR & CLOCK-IN"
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
                                text = buildString {
                                    append(if (row.clockOut.isNullOrBlank()) "AKTIF" else "SELESAI")
                                    if (row.qrVerified) append(" · QR ✓")
                                },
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
