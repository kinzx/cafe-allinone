package com.cafe.pos.printer

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.text.NumberFormat
import java.util.Locale
import java.util.UUID

data class ReceiptLineItem(
    val name: String,
    val qty: Int,
    val unitPrice: Double,
)

data class ReceiptData(
    val storeName: String = "CAFE ALL-IN-ONE",
    val orderCode: String,
    val tableLabel: String?,
    val cashierName: String,
    val paymentMethod: String,
    val items: List<ReceiptLineItem>,
    val total: Double,
    val timestampText: String,
)

object EscPosReceiptFormatter {
    private val ESC_INIT = byteArrayOf(0x1B, 0x40)
    private val ALIGN_LEFT = byteArrayOf(0x1B, 0x61, 0x00)
    private val ALIGN_CENTER = byteArrayOf(0x1B, 0x61, 0x01)
    private val BOLD_ON = byteArrayOf(0x1B, 0x45, 0x01)
    private val BOLD_OFF = byteArrayOf(0x1B, 0x45, 0x00)
    private val FEED_AND_CUT = byteArrayOf(0x0A, 0x0A, 0x0A, 0x1D, 0x56, 0x41, 0x10)

    private const val LINE_WIDTH = 32

    private fun formatRupiah(amount: Double): String {
        val nf = NumberFormat.getNumberInstance(Locale("in", "ID"))
        nf.maximumFractionDigits = 0
        return "Rp ${nf.format(amount)}"
    }

    private fun leftRight(left: String, right: String): String {
        val spaceCount = (LINE_WIDTH - left.length - right.length).coerceAtLeast(1)
        return left.take(LINE_WIDTH - right.length - 1) + " ".repeat(spaceCount) + right
    }

    fun buildBytes(data: ReceiptData): ByteArray {
        val out = ByteArrayOutputStream()
        out.write(ESC_INIT)
        out.write(ALIGN_CENTER)
        out.write(BOLD_ON)
        out.write("${data.storeName}\n".toByteArray())
        out.write(BOLD_OFF)
        out.write("${data.timestampText}\n".toByteArray())
        out.write("--------------------------------\n".toByteArray())

        out.write(ALIGN_LEFT)
        out.write(leftRight("Order: ${data.orderCode}", data.tableLabel ?: "Takeaway").toByteArray())
        out.write("\n".toByteArray())
        out.write(leftRight("Kasir: ${data.cashierName}", data.paymentMethod.uppercase()).toByteArray())
        out.write("\n".toByteArray())
        out.write("--------------------------------\n".toByteArray())

        for (item in data.items) {
            val lineTotal = formatRupiah(item.unitPrice * item.qty)
            out.write("${item.name}\n".toByteArray())
            out.write(leftRight("  ${item.qty} x ${formatRupiah(item.unitPrice)}", lineTotal).toByteArray())
            out.write("\n".toByteArray())
        }

        out.write("--------------------------------\n".toByteArray())
        out.write(BOLD_ON)
        out.write(leftRight("TOTAL", formatRupiah(data.total)).toByteArray())
        out.write("\n".toByteArray())
        out.write(BOLD_OFF)
        out.write("--------------------------------\n".toByteArray())
        out.write(ALIGN_CENTER)
        out.write("Terima kasih atas kunjungan Anda\n".toByteArray())
        out.write(FEED_AND_CUT)
        return out.toByteArray()
    }
}

class EscPosThermalPrinter(private val context: Context) {
    private val sppUuid: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")

    @SuppressLint("MissingPermission")
    suspend fun printBluetooth(macAddress: String, receipt: ReceiptData): Result<Unit> =
        withContext(Dispatchers.IO) {
            if (macAddress.isBlank()) {
                return@withContext Result.failure(
                    IllegalArgumentException("MAC Address printer belum diisi di pengaturan"),
                )
            }
            val manager = context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
            val adapter: BluetoothAdapter = manager?.adapter
                ?: return@withContext Result.failure(IllegalStateException("Bluetooth tidak tersedia"))

            if (!adapter.isEnabled) {
                return@withContext Result.failure(IllegalStateException("Bluetooth belum dinyalakan"))
            }

            try {
                val device = adapter.getRemoteDevice(macAddress)
                device.createRfcommSocketToServiceRecord(sppUuid).use { socket ->
                    socket.connect()
                    val bytes = EscPosReceiptFormatter.buildBytes(receipt)
                    socket.outputStream.write(bytes)
                    socket.outputStream.flush()
                }
                Result.success(Unit)
            } catch (e: Exception) {
                Result.failure(e)
            }
        }
}
