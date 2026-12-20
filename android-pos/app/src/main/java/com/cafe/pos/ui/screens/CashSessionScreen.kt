package com.cafe.pos.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.data.remote.CashSessionDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.printer.EscPosThermalPrinter
import com.cafe.pos.printer.ReceiptData
import com.cafe.pos.printer.ReceiptLineItem
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.formatRupiah
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun CashSessionScreen(
    repository: PosRepository,
    printer: EscPosThermalPrinter,
) {
    val scope = rememberCoroutineScope()
    var activeSession by remember { mutableStateOf<CashSessionDto?>(null) }
    var openingCashInput by remember { mutableStateOf("500000") }
    var closingCashInput by remember { mutableStateOf("") }
    var lastClosedSummary by remember { mutableStateOf<String?>(null) }
    var sessionError by remember { mutableStateOf<String?>(null) }
    var printerMac by remember { mutableStateOf(repository.sessionStore.printerMac) }
    var printerStatus by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        try {
            activeSession = repository.getCurrentCashSession()
        } catch (_: Exception) {
            // offline
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Text(
            text = "Kasir & Pengaturan Printer",
            fontWeight = FontWeight.Bold,
            fontSize = 18.sp,
            color = ObsidianBlack,
        )

        // Cash Session Card
        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = "Sesi Kasir (Buka / Tutup Shift)",
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                    color = ObsidianBlack,
                )

                if (activeSession == null) {
                    Text(
                        text = "Belum ada sesi kasir aktif.",
                        fontSize = 12.sp,
                        color = ZincMuted,
                    )
                    OutlinedTextField(
                        value = openingCashInput,
                        onValueChange = { openingCashInput = it },
                        label = { Text("Kas Awal (Rp)") },
                        singleLine = true,
                        colors = monochromeTextFieldColors(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                    )
                    Button(
                        onClick = {
                            val amount = openingCashInput.toDoubleOrNull() ?: return@Button
                            scope.launch {
                                sessionError = null
                                try {
                                    activeSession = repository.openCashSession(amount)
                                    lastClosedSummary = null
                                } catch (e: Exception) {
                                    sessionError = e.message ?: "Gagal membuka shift"
                                }
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = ObsidianBlack,
                            contentColor = Color.White,
                        ),
                    ) {
                        Text("Buka Shift Kasir", fontWeight = FontWeight.SemiBold)
                    }
                } else {
                    Text(
                        text = "Shift Aktif · Kas Awal: ${formatRupiah(activeSession!!.openingCash)}",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = ObsidianBlack,
                    )
                    OutlinedTextField(
                        value = closingCashInput,
                        onValueChange = { closingCashInput = it },
                        label = { Text("Uang Fisik Kas Akhir (Rp)") },
                        singleLine = true,
                        colors = monochromeTextFieldColors(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                        shape = RoundedCornerShape(14.dp),
                    )
                    Button(
                        onClick = {
                            val amount = closingCashInput.toDoubleOrNull() ?: return@Button
                            val sessionId = activeSession?.id ?: return@Button
                            scope.launch {
                                sessionError = null
                                try {
                                    val closed = repository.closeCashSession(sessionId, amount)
                                    lastClosedSummary =
                                        "Expected: ${formatRupiah(closed.expected ?: closed.expectedCash)}\n" +
                                            "Aktual: ${formatRupiah(closed.actual ?: closed.closingCash)}\n" +
                                            "Selisih: ${formatRupiah(closed.diff)}"
                                    activeSession = null
                                    closingCashInput = ""
                                } catch (e: Exception) {
                                    sessionError = e.message ?: "Gagal menutup shift"
                                }
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = ObsidianBlack,
                            contentColor = Color.White,
                        ),
                    ) {
                        Text("Tutup Shift & Hitung Selisih", fontWeight = FontWeight.SemiBold)
                    }
                }

                if (sessionError != null) {
                    Text(sessionError!!, fontSize = 12.sp, color = ObsidianBlack, fontWeight = FontWeight.Medium)
                }
                if (lastClosedSummary != null) {
                    Text(lastClosedSummary!!, fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = ObsidianBlack)
                }
            }
        }

        // Thermal Printer Card
        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(18.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = "Printer Thermal Bluetooth (58mm)",
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.sp,
                    color = ObsidianBlack,
                )
                OutlinedTextField(
                    value = printerMac,
                    onValueChange = { printerMac = it },
                    label = { Text("MAC Address Printer") },
                    placeholder = { Text("00:11:22:33:44:55") },
                    singleLine = true,
                    colors = monochromeTextFieldColors(),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(14.dp),
                )
                OutlinedButton(
                    onClick = {
                        repository.sessionStore.printerMac = printerMac
                        scope.launch {
                            val res = printer.printBluetooth(
                                printerMac,
                                ReceiptData(
                                    orderCode = "#TEST01",
                                    tableLabel = "Meja 1",
                                    cashierName = repository.sessionStore.userName ?: "Kasir",
                                    paymentMethod = "cash",
                                    items = listOf(ReceiptLineItem("Tes Struk Thermal", 1, 0.0)),
                                    total = 0.0,
                                    timestampText = SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault()).format(Date()),
                                ),
                            )
                            printerStatus = if (res.isSuccess) {
                                "Tes cetak berhasil dikirim!"
                            } else {
                                "Gagal cetak: ${res.exceptionOrNull()?.message}"
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp),
                ) {
                    Text("Simpan & Tes Cetak Struk", fontWeight = FontWeight.SemiBold, color = ObsidianBlack)
                }
                if (printerStatus != null) {
                    Text(printerStatus!!, fontSize = 12.sp, color = ZincMuted)
                }
            }
        }
    }
}
