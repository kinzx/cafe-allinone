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

data class ShiftAssignmentDto(
    val userId: String,
    val name: String,
    val role: String,
)

data class ShiftDto(
    val id: String,
    val date: String,
    val type: String,
    val slotCount: Int,
    val startTime: String,
    val endTime: String,
    val assignments: List<ShiftAssignmentDto> = emptyList(),
)

data class ShiftRequestDto(
    val id: String,
    val userId: String,
    val userName: String? = null,
    val date: String,
    val shiftType: String,
    val status: String,
    val note: String? = null,
)

data class ShiftWindowDto(
    val month: String,
    val mode: String,
    val openAt: String? = null,
    val closeAt: String? = null,
    val isOpen: Boolean,
    val isPastMonth: Boolean = false,
    val recommendedMonth: String? = null,
    val openMonths: List<String> = emptyList(),
    val reason: String,
)

data class CreateShiftRequestBody(
    val date: String,
    val shiftType: String,
    val note: String? = null,
)

data class AttendanceDto(
    val id: String,
    val userId: String,
    val userName: String? = null,
    val userRole: String? = null,
    val shiftId: String? = null,
    val shiftDate: String? = null,
    val shiftType: String? = null,
    val clockIn: String? = null,
    val clockOut: String? = null,
    val lateMinutes: Int = 0,
    val overtimeMinutes: Int = 0,
    val distanceMeters: Int? = null,
    val qrVerified: Boolean = false,
    val note: String? = null,
)

data class ClockRequest(
    val shiftId: String? = null,
    val note: String? = null,
    val qrToken: String? = null,
    val latitude: Double? = null,
    val longitude: Double? = null,
)

data class IngredientDto(
    val id: String,
    val name: String,
    val unit: String,
    val stock: Double,
    val minStock: Double,
    val active: Boolean = true,
)

data class StockMovementRequest(
    val type: String,
    val qty: Double,
    val note: String? = null,
)

data class RecipeItemDto(
    val id: String,
    val menuId: String,
    val ingredientId: String,
    val ingredientName: String? = null,
    val unit: String? = null,
    val qty: Double,
)

data class HandoverDto(
    val id: String,
    val userId: String? = null,
    val userName: String? = null,
    val date: String,
    val shiftType: String,
    val checklist: List<String> = emptyList(),
    val note: String? = null,
    val createdAt: String,
)

data class CreateHandoverRequest(
    val shiftType: String,
    val checklist: List<String> = emptyList(),
    val note: String? = null,
)
