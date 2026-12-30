package com.cafe.pos.data.repository

import android.content.Context
import com.cafe.pos.data.SessionStore
import com.cafe.pos.data.local.CachedMenuEntity
import com.cafe.pos.data.local.CachedTableEntity
import com.cafe.pos.data.local.PendingSyncEntity
import com.cafe.pos.data.local.PosDatabase
import com.cafe.pos.data.remote.ApiClient
import com.cafe.pos.data.remote.AttendanceDto
import com.cafe.pos.data.remote.CashSessionDto
import com.cafe.pos.data.remote.ClockRequest
import com.cafe.pos.data.remote.CloseCashSessionRequest
import com.cafe.pos.data.remote.ConfirmPaymentRequest
import com.cafe.pos.data.remote.CreateHandoverRequest
import com.cafe.pos.data.remote.CreatePosOrderItemRequest
import com.cafe.pos.data.remote.CreatePosOrderRequest
import com.cafe.pos.data.remote.CreateShiftRequestBody
import com.cafe.pos.data.remote.HandoverDto
import com.cafe.pos.data.remote.IngredientDto
import com.cafe.pos.data.remote.LoginRequest
import com.cafe.pos.data.remote.MenuDto
import com.cafe.pos.data.remote.OpenCashSessionRequest
import com.cafe.pos.data.remote.OrderDto
import com.cafe.pos.data.remote.RecipeItemDto
import com.cafe.pos.data.remote.ShiftDto
import com.cafe.pos.data.remote.ShiftRequestDto
import com.cafe.pos.data.remote.ShiftWindowDto
import com.cafe.pos.data.remote.StockMovementRequest
import com.cafe.pos.data.remote.TableDto
import com.cafe.pos.data.remote.UpdateBaristaStatusRequest
import com.cafe.pos.data.remote.UserDto
import com.cafe.pos.data.sync.OfflineSyncWorker
import com.google.gson.Gson
import java.util.UUID

data class OrderSubmitResult(
    val syncedOnline: Boolean,
    val orderCode: String,
    val total: Double,
)

class PosRepository(private val context: Context) {
    val sessionStore = SessionStore(context)
    private val dao = PosDatabase.getInstance(context).posDao()
    private val gson = Gson()

    private fun api() = ApiClient.create(sessionStore)

    suspend fun login(phone: String, pin: String): UserDto {
        val res = api().login(LoginRequest(phone = phone, pin = pin))
        sessionStore.token = res.token
        sessionStore.userId = res.user.id
        sessionStore.userName = res.user.name
        sessionStore.userRole = res.user.role
        return res.user
    }

    suspend fun loadMenus(): Pair<List<MenuDto>, Boolean> {
        return try {
            val remote = api().getMenus()
            dao.upsertMenus(
                remote.map {
                    CachedMenuEntity(
                        id = it.id,
                        categoryId = it.categoryId,
                        name = it.name,
                        description = it.description,
                        price = it.price,
                        active = it.active,
                    )
                },
            )
            remote to false
        } catch (_: Exception) {
            val cached = dao.getMenus().map {
                MenuDto(
                    id = it.id,
                    categoryId = it.categoryId,
                    name = it.name,
                    description = it.description,
                    price = it.price,
                    imageUrl = null,
                    active = it.active,
                )
            }
            cached to true
        }
    }

    suspend fun loadTables(): Pair<List<TableDto>, Boolean> {
        return try {
            val remote = api().getTables()
            dao.upsertTables(
                remote.map {
                    CachedTableEntity(
                        id = it.id,
                        number = it.number,
                        area = it.area,
                        capacity = it.capacity,
                        status = it.status,
                    )
                },
            )
            remote to false
        } catch (_: Exception) {
            val cached = dao.getTables().map {
                TableDto(
                    id = it.id,
                    number = it.number,
                    area = it.area,
                    capacity = it.capacity,
                    status = it.status,
                    active = true,
                    qrToken = null,
                )
            }
            cached to true
        }
    }

    suspend fun createPosOrder(
        tableId: String?,
        customerName: String?,
        paymentMethod: String,
        items: List<Pair<MenuDto, Int>>,
    ): OrderSubmitResult {
        val request = CreatePosOrderRequest(
            tableId = tableId,
            customerName = customerName?.takeIf { it.isNotBlank() },
            paymentMethod = paymentMethod,
            items = items.map { (menu, qty) ->
                CreatePosOrderItemRequest(menuId = menu.id, qty = qty)
            },
        )
        val total = items.sumOf { (menu, qty) -> menu.price * qty }

        return try {
            val created = api().createPosOrder(request)
            OrderSubmitResult(
                syncedOnline = true,
                orderCode = "#${created.id.replace("-", "").take(6).uppercase()}",
                total = created.total,
            )
        } catch (_: Exception) {
            val idempotencyKey = "offline-order-${UUID.randomUUID()}"
            dao.enqueueSync(
                PendingSyncEntity(
                    idempotencyKey = idempotencyKey,
                    entity = "pos_order",
                    payloadJson = gson.toJson(request),
                ),
            )
            OfflineSyncWorker.schedule(context)
            OrderSubmitResult(
                syncedOnline = false,
                orderCode = "#OFF-${idempotencyKey.takeLast(4).uppercase()}",
                total = total,
            )
        }
    }

    suspend fun getPendingSyncCount(): Int = dao.countPendingSync()

    suspend fun triggerSyncNow() {
        OfflineSyncWorker.schedule(context)
    }

    suspend fun getPendingPayments(): List<OrderDto> = api().getPendingPayments()

    suspend fun confirmPayment(orderId: String, method: String): OrderDto =
        api().confirmPayment(orderId, ConfirmPaymentRequest(method = method))

    suspend fun voidOrder(orderId: String): OrderDto = api().voidOrder(orderId)

    suspend fun getBaristaQueue(): List<OrderDto> = api().getBaristaQueue()

    suspend fun updateBaristaStatus(orderId: String, status: String): OrderDto =
        api().updateBaristaOrderStatus(orderId, UpdateBaristaStatusRequest(status = status))

    suspend fun getCurrentCashSession(): CashSessionDto? = api().getCurrentCashSession()

    suspend fun openCashSession(openingCash: Double): CashSessionDto =
        api().openCashSession(OpenCashSessionRequest(openingCash = openingCash))

    suspend fun closeCashSession(id: String, closingCash: Double): CashSessionDto =
        api().closeCashSession(id, CloseCashSessionRequest(closingCash = closingCash))

    // Barista Schedule, Attendance, Recipes, Stock & Handovers
    suspend fun getAllShifts(month: String? = null): List<ShiftDto> = api().getAllShifts(month)

    suspend fun getMyShifts(month: String? = null): List<ShiftDto> = api().getMyShifts(month)

    suspend fun getShiftWindow(month: String? = null): ShiftWindowDto = api().getShiftWindow(month)

    suspend fun getShiftRequests(month: String? = null): List<ShiftRequestDto> =
        api().getShiftRequests(month)

    suspend fun createShiftRequest(
        date: String,
        shiftType: String,
        note: String? = null,
    ): ShiftRequestDto = api().createShiftRequest(
        CreateShiftRequestBody(
            date = date,
            shiftType = shiftType,
            note = note?.takeIf { it.isNotBlank() },
        ),
    )

    suspend fun deleteShiftRequest(id: String) {
        api().deleteShiftRequest(id)
    }

    suspend fun getAttendance(month: String? = null): List<AttendanceDto> =
        api().getAttendance(month)

    suspend fun getCurrentAttendance(): AttendanceDto? = api().getCurrentAttendance()

    suspend fun clockIn(
        shiftId: String? = null,
        note: String? = null,
        qrToken: String? = null,
        latitude: Double? = null,
        longitude: Double? = null,
    ): AttendanceDto = api().clockIn(
        ClockRequest(
            shiftId = shiftId,
            note = note?.takeIf { it.isNotBlank() },
            qrToken = qrToken?.takeIf { it.isNotBlank() },
            latitude = latitude,
            longitude = longitude,
        ),
    )

    suspend fun clockOut(
        note: String? = null,
        qrToken: String? = null,
        latitude: Double? = null,
        longitude: Double? = null,
    ): AttendanceDto = api().clockOut(
        ClockRequest(
            note = note?.takeIf { it.isNotBlank() },
            qrToken = qrToken?.takeIf { it.isNotBlank() },
            latitude = latitude,
            longitude = longitude,
        ),
    )

    suspend fun getIngredients(): List<IngredientDto> = api().getIngredients()

    suspend fun getStockAlerts(): List<IngredientDto> = api().getStockAlerts()

    suspend fun recordStockMovement(
        ingredientId: String,
        type: String,
        qty: Double,
        note: String? = null,
    ): IngredientDto = api().recordStockMovement(
        ingredientId,
        StockMovementRequest(type = type, qty = qty, note = note?.takeIf { it.isNotBlank() }),
    )

    suspend fun getRecipesByMenu(menuId: String): List<RecipeItemDto> =
        api().getRecipesByMenu(menuId)

    suspend fun getHandovers(limit: Int = 15): List<HandoverDto> = api().getHandovers(limit)

    suspend fun createHandover(
        shiftType: String,
        checklist: List<String>,
        note: String?,
    ): HandoverDto = api().createHandover(
        CreateHandoverRequest(
            shiftType = shiftType,
            checklist = checklist,
            note = note?.takeIf { it.isNotBlank() },
        ),
    )
}
