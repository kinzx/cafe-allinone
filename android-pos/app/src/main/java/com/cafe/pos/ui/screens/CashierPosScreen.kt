package com.cafe.pos.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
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
import com.cafe.pos.data.remote.MenuDto
import com.cafe.pos.data.remote.TableDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.printer.EscPosThermalPrinter
import com.cafe.pos.printer.ReceiptData
import com.cafe.pos.printer.ReceiptLineItem
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.formatRupiah
import com.cafe.pos.ui.theme.monochromeFilterChipColors
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
fun CashierPosScreen(
    repository: PosRepository,
    printer: EscPosThermalPrinter,
) {
    val scope = rememberCoroutineScope()
    var menus by remember { mutableStateOf<List<MenuDto>>(emptyList()) }
    var tables by remember { mutableStateOf<List<TableDto>>(emptyList()) }
    var isOffline by remember { mutableStateOf(false) }
    var pendingSyncCount by remember { mutableStateOf(0) }

    var selectedTable by remember { mutableStateOf<TableDto?>(null) }
    var customerName by remember { mutableStateOf("") }
    var paymentMethod by remember { mutableStateOf("cash") }
    var statusMessage by remember { mutableStateOf<String?>(null) }
    var submitting by remember { mutableStateOf(false) }

    val cart = remember { mutableStateMapOf<String, Int>() }

    suspend fun refreshCatalog() {
        val (loadedMenus, menuOffline) = repository.loadMenus()
        val (loadedTables, tableOffline) = repository.loadTables()
        menus = loadedMenus
        tables = loadedTables
        isOffline = menuOffline || tableOffline
        pendingSyncCount = repository.getPendingSyncCount()
    }

    LaunchedEffect(Unit) {
        refreshCatalog()
    }

    val cartItems = menus.mapNotNull { menu ->
        val qty = cart[menu.id] ?: 0
        if (qty > 0) menu to qty else null
    }
    val total = cartItems.sumOf { (menu, qty) -> menu.price * qty }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        // Status Bar (Online / Offline + Pending Sync)
        LiquidGlassCard(dark = isOffline) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column {
                    Text(
                        text = if (isOffline) "Mode Offline (Room Lokal)" else "Online · Terhubung Backend",
                        fontWeight = FontWeight.Bold,
                        fontSize = 13.sp,
                    )
                    Text(
                        text = "Antrian sync tertunda: $pendingSyncCount transaksi",
                        fontSize = 11.sp,
                        color = if (isOffline) Color(0xFFD4D4D8) else ZincMuted,
                    )
                }
                OutlinedButton(
                    onClick = {
                        scope.launch {
                            repository.triggerSyncNow()
                            refreshCatalog()
                        }
                    },
                    shape = RoundedCornerShape(12.dp),
                ) {
                    Text("Sync", fontSize = 12.sp)
                }
            }
        }

        // Table Picker (22 Meja)
        Text("Pilih Meja (opsional / takeaway)", fontSize = 12.sp, fontWeight = FontWeight.SemiBold, color = ZincMuted)
        LazyRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            contentPadding = PaddingValues(end = 8.dp),
        ) {
            item {
                FilterChip(
                    selected = selectedTable == null,
                    onClick = { selectedTable = null },
                    colors = monochromeFilterChipColors(),
                    label = { Text("Takeaway") },
                )
            }
            items(tables, key = { it.id }) { table ->
                FilterChip(
                    selected = selectedTable?.id == table.id,
                    onClick = { selectedTable = table },
                    colors = monochromeFilterChipColors(),
                    label = { Text("Meja ${table.number}") },
                )
            }
        }

        // Menu List
        LazyColumn(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            items(menus, key = { it.id }) { menu ->
                val qty = cart[menu.id] ?: 0
                LiquidGlassCard {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(menu.name, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                            Text(formatRupiah(menu.price), fontSize = 12.sp, color = ZincMuted)
                        }
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            if (qty > 0) {
                                OutlinedButton(
                                    onClick = {
                                        if (qty <= 1) cart.remove(menu.id) else cart[menu.id] = qty - 1
                                    },
                                    shape = RoundedCornerShape(10.dp),
                                ) { Text("-") }
                                Text("$qty", fontWeight = FontWeight.Bold)
                            }
                            Button(
                                onClick = { cart[menu.id] = qty + 1 },
                                shape = RoundedCornerShape(10.dp),
                                colors = ButtonDefaults.buttonColors(containerColor = ObsidianBlack),
                            ) { Text("+") }
                        }
                    }
                }
            }
        }

        // Checkout & Print Card
        LiquidGlassCard(dark = true) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = "${cartItems.sumOf { it.second }} item · ${selectedTable?.let { "Meja ${it.number}" } ?: "Takeaway"}",
                        fontSize = 12.sp,
                        color = Color(0xFFD4D4D8),
                    )
                    Text(
                        text = formatRupiah(total),
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                    )
                }

                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(listOf("cash", "qris", "debit", "ewallet")) { method ->
                        FilterChip(
                            selected = paymentMethod == method,
                            onClick = { paymentMethod = method },
                            colors = monochromeFilterChipColors(dark = true),
                            label = { Text(method.uppercase(), fontSize = 11.sp) },
                        )
                    }
                }

                OutlinedTextField(
                    value = customerName,
                    onValueChange = { customerName = it },
                    placeholder = { Text("Nama pelanggan (opsional)") },
                    singleLine = true,
                    colors = monochromeTextFieldColors(dark = true),
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(12.dp),
                )

                if (statusMessage != null) {
                    Text(statusMessage!!, fontSize = 12.sp, color = Color(0xFFE4E4E7))
                }

                Button(
                    onClick = {
                        if (cartItems.isEmpty()) return@Button
                        scope.launch {
                            submitting = true
                            statusMessage = null
                            try {
                                val res = repository.createPosOrder(
                                    tableId = selectedTable?.id,
                                    customerName = customerName,
                                    paymentMethod = paymentMethod,
                                    items = cartItems,
                                )
                                val receipt = ReceiptData(
                                    orderCode = res.orderCode,
                                    tableLabel = selectedTable?.let { "Meja ${it.number}" },
                                    cashierName = repository.sessionStore.userName ?: "Kasir",
                                    paymentMethod = paymentMethod,
                                    items = cartItems.map { (m, q) ->
                                        ReceiptLineItem(m.name, q, m.price)
                                    },
                                    total = res.total,
                                    timestampText = SimpleDateFormat("dd/MM/yyyy HH:mm", Locale.getDefault()).format(Date()),
                                )
                                val mac = repository.sessionStore.printerMac
                                val printMsg = if (mac.isNotBlank()) {
                                    val printRes = printer.printBluetooth(mac, receipt)
                                    if (printRes.isSuccess) " · Struk tercetak" else " · Printer belum terhubung"
                                } else {
                                    ""
                                }
                                statusMessage = if (res.syncedOnline) {
                                    "Order ${res.orderCode} berhasil dibayar$printMsg"
                                } else {
                                    "Order ${res.orderCode} tersimpan OFFLINE (akan sync otomatis)$printMsg"
                                }
                                cart.clear()
                                customerName = ""
                                pendingSyncCount = repository.getPendingSyncCount()
                            } finally {
                                submitting = false
                            }
                        }
                    },
                    enabled = cartItems.isNotEmpty() && !submitting,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                    shape = RoundedCornerShape(14.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color.White,
                        contentColor = ObsidianBlack,
                    ),
                ) {
                    Text(
                        text = if (submitting) "Memproses..." else "BAYAR · ${formatRupiah(total)}",
                        fontWeight = FontWeight.Bold,
                    )
                }
            }
        }
        Spacer(modifier = Modifier.height(2.dp))
    }
}
