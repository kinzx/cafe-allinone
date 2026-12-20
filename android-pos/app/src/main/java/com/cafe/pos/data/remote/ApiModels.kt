package com.cafe.pos.data.remote

data class LoginRequest(
    val phone: String,
    val pin: String,
)

data class UserDto(
    val id: String,
    val name: String,
    val role: String,
    val phone: String?,
    val active: Boolean,
)

data class LoginResponse(
    val token: String,
    val user: UserDto,
)

data class TableDto(
    val id: String,
    val number: Int,
    val area: String?,
    val capacity: Int,
    val status: String,
    val active: Boolean,
    val qrToken: String?,
)

data class MenuDto(
    val id: String,
    val categoryId: String?,
    val name: String,
    val description: String?,
    val price: Double,
    val imageUrl: String?,
    val active: Boolean,
)

data class CreatePosOrderItemRequest(
    val menuId: String,
    val qty: Int,
    val note: String? = null,
)

data class CreatePosOrderRequest(
    val tableId: String? = null,
    val customerName: String? = null,
    val paymentMethod: String,
    val note: String? = null,
    val items: List<CreatePosOrderItemRequest>,
)

data class OrderItemDto(
    val id: String,
    val menuId: String,
    val menuName: String?,
    val qty: Int,
    val price: Double,
    val note: String?,
    val status: String,
)

data class OrderDto(
    val id: String,
    val tableId: String?,
    val tableNumber: Int?,
    val source: String,
    val customerName: String?,
    val status: String,
    val subtotal: Double,
    val total: Double,
    val note: String?,
    val createdAt: String,
    val paidAt: String?,
    val items: List<OrderItemDto> = emptyList(),
)

data class ConfirmPaymentRequest(
    val method: String,
    val amount: Double? = null,
)

data class UpdateBaristaStatusRequest(
    val status: String,
)

data class OpenCashSessionRequest(
    val openingCash: Double,
    val shiftId: String? = null,
)

data class CloseCashSessionRequest(
    val closingCash: Double,
)

data class CashSessionDto(
    val id: String,
    val openingCash: Double,
    val closingCash: Double,
    val expectedCash: Double,
    val diff: Double,
    val openedAt: String,
    val closedAt: String?,
    val expected: Double? = null,
    val actual: Double? = null,
)

data class SyncItemRequest(
    val entity: String,
    val payload: Map<String, Any?>,
    val idempotencyKey: String,
)

data class SyncBatchRequest(
    val deviceId: String,
    val items: List<SyncItemRequest>,
)

data class SyncBatchResponse(
    val deviceId: String,
    val processed: Int,
    val synced: Int,
    val duplicates: Int,
)
