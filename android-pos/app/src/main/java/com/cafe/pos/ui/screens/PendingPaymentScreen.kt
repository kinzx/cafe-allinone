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
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.OutlinedButton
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
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.data.remote.OrderDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.formatRupiah
import kotlinx.coroutines.launch

@Composable
fun PendingPaymentScreen(
    repository: PosRepository,
    refreshSignal: Int,
) {
    val scope = rememberCoroutineScope()
    var orders by remember { mutableStateOf<List<OrderDto>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }

    suspend fun load() {
        try {
            orders = repository.getPendingPayments()
            error = null
        } catch (e: Exception) {
            error = e.message ?: "Tidak dapat memuat pembayaran tertunda (offline)"
        }
    }

    LaunchedEffect(refreshSignal) { load() }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                text = "Pembayaran QR Tertunda (${orders.size})",
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            OutlinedButton(onClick = { scope.launch { load() } }) {
                Text("Refresh", fontSize = 12.sp)
            }
        }

        if (error != null) {
            Text(error!!, fontSize = 12.sp, color = ZincMuted)
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(orders, key = { it.id }) { order ->
                LiquidGlassCard {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                text = "Meja ${order.tableNumber ?: "-"} · ${order.customerName ?: "Guest"}",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                            Text(
                                text = formatRupiah(order.total),
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                        }
                        order.items.forEach { item ->
                            Text(
                                text = "${item.qty}× ${item.menuName ?: "Menu"}",
                                fontSize = 12.sp,
                                color = ZincMuted,
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(
                                onClick = {
                                    scope.launch {
                                        repository.confirmPayment(order.id, "cash")
                                        load()
                                    }
                                },
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = ObsidianBlack,
                                    contentColor = Color.White,
                                ),
                            ) {
                                Text("Konfirmasi Cash", fontSize = 12.sp)
                            }
                            OutlinedButton(
                                onClick = {
                                    scope.launch {
                                        repository.voidOrder(order.id)
                                        load()
                                    }
                                },
                                shape = RoundedCornerShape(12.dp),
                            ) {
                                Text("Batal", fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}
