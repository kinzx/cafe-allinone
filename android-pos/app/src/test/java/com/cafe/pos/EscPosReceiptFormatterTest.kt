package com.cafe.pos

import com.cafe.pos.printer.EscPosReceiptFormatter
import com.cafe.pos.printer.ReceiptData
import com.cafe.pos.printer.ReceiptLineItem
import org.junit.Assert.assertTrue
import org.junit.Test

class EscPosReceiptFormatterTest {
    @Test
    fun buildBytesIncludesStoreOrderAndTotal() {
        val bytes = EscPosReceiptFormatter.buildBytes(
            ReceiptData(
                orderCode = "#A1B2C3",
                tableLabel = "Meja 1",
                cashierName = "Kasir 1",
                paymentMethod = "cash",
                items = listOf(
                    ReceiptLineItem(name = "Americano", qty = 2, unitPrice = 22000.0),
                ),
                total = 44000.0,
                timestampText = "20/12/2026 12:00",
            ),
        )

        val text = String(bytes)
        assertTrue(text.contains("CAFE ALL-IN-ONE"))
        assertTrue(text.contains("#A1B2C3"))
        assertTrue(text.contains("Americano"))
        assertTrue(text.contains("TOTAL"))
    }
}
