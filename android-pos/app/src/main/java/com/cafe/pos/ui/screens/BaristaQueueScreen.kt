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
import kotlinx.coroutines.launch

@Composable
fun BaristaQueueScreen(
    repository: PosRepository,
    refreshSignal: Int,
) {
    val scope = rememberCoroutineScope()
    var queue by remember { mutableStateOf<List<OrderDto>>(emptyList()) }
    var error by remember { mutableStateOf<String?>(null) }

    suspend fun load() {
        try {
            queue = repository.getBaristaQueue()
            error = null
        } catch (e: Exception) {
            error = e.message ?: "Gagal memuat antrian barista"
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
                text = "Antrian Barista (${queue.size})",
                fontWeight = FontWeight.Bold,
                fontSize = 18.sp,
            )
            OutlinedButton(onClick = { scope.launch { load() } }) {
                Text("Refresh", fontSize = 12.sp)
            }
        }

        AnimatedVisibility(
            visible = error != null,
            enter = fadeIn(tween(200)) + expandVertically(tween(200, easing = FastOutSlowInEasing)),
            exit = fadeOut(tween(160)) + shrinkVertically(tween(160, easing = FastOutSlowInEasing)),
        ) {
            Text(error.orEmpty(), fontSize = 12.sp, color = ZincMuted)
        }

        LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            items(queue, key = { it.id }) { order ->
                val shortCode = "#${order.id.replace("-", "").take(6).uppercase()}"
                LiquidGlassCard(
                    modifier = Modifier.animateContentSize(
                        animationSpec = tween(220, easing = FastOutSlowInEasing),
                    ),
                ) {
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
                                text = "$shortCode · Meja ${order.tableNumber ?: "-"} · ${order.customerName ?: "Guest"}",
                                fontWeight = FontWeight.Bold,
                                fontSize = 14.sp,
                            )
                            Text(
                                text = order.status.uppercase(),
                                fontWeight = FontWeight.Bold,
                                fontSize = 11.sp,
                                color = ObsidianBlack,
                            )
                        }

                        order.items.forEach { item ->
                            val noteText = if (!item.note.isNullOrBlank()) " (${item.note})" else ""
                            Text(
                                text = "${item.qty}× ${item.menuName ?: "Menu"}$noteText",
                                fontSize = 13.sp,
                            )
                        }

                        val nextAction: Pair<String, String>? = when (order.status) {
                            "dibayar", "antrian" -> "diproses" to "MULAI PROSES"
                            "diproses" -> "siap" to "TANDAI SIAP"
                            "siap" -> "selesai" to "SELESAI"
                            else -> null
                        }

                        if (nextAction != null) {
                            Button(
                                onClick = {
                                    scope.launch {
                                        repository.updateBaristaStatus(order.id, nextAction.first)
                                        load()
                                    }
                                },
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = ObsidianBlack,
                                    contentColor = Color.White,
                                ),
                            ) {
                                Text(nextAction.second, fontWeight = FontWeight.Bold, fontSize = 12.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}
