package com.cafe.pos.data.remote

import io.socket.client.IO
import io.socket.client.Socket

class RealtimeSocketClient(
    private val wsUrl: String,
    private val onOrderEvent: () -> Unit,
    private val onStockLow: (String) -> Unit = {},
) {
    private var socket: Socket? = null

    fun connect() {
        try {
            val opts = IO.Options().apply {
                reconnection = true
                reconnectionDelay = 3000
            }
            socket = IO.socket(wsUrl, opts).apply {
                on("order.created") { onOrderEvent() }
                on("order.status.changed") { onOrderEvent() }
                on("stock.low") { args ->
                    val msg = args.firstOrNull()?.toString() ?: "Stok bahan kritis"
                    onStockLow(msg)
                }
                connect()
            }
        } catch (_: Exception) {
            // Fallback to polling / offline mode when socket cannot connect
        }
    }

    fun disconnect() {
        socket?.disconnect()
        socket?.off()
        socket = null
    }
}
