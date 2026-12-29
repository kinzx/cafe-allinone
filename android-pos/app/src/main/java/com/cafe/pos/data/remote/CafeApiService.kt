package com.cafe.pos.data.remote

import retrofit2.http.Body
import retrofit2.http.DELETE
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

interface CafeApiService {
    @POST("auth/login")
    suspend fun login(@Body body: LoginRequest): LoginResponse

    @GET("auth/me")
    suspend fun me(): UserDto

    @GET("menus")
    suspend fun getMenus(): List<MenuDto>

    @GET("pos/tables")
    suspend fun getTables(): List<TableDto>

    @POST("pos/orders")
    suspend fun createPosOrder(@Body body: CreatePosOrderRequest): OrderDto

    @GET("pos/orders/pending-payment")
    suspend fun getPendingPayments(): List<OrderDto>

    @PATCH("pos/orders/{orderId}/confirm-payment")
    suspend fun confirmPayment(
        @Path("orderId") orderId: String,
        @Body body: ConfirmPaymentRequest,
    ): OrderDto

    @PATCH("pos/orders/{orderId}/void")
    suspend fun voidOrder(@Path("orderId") orderId: String): OrderDto

    @GET("barista/queue")
    suspend fun getBaristaQueue(): List<OrderDto>

    @PATCH("barista/orders/{orderId}/status")
    suspend fun updateBaristaOrderStatus(
        @Path("orderId") orderId: String,
        @Body body: UpdateBaristaStatusRequest,
    ): OrderDto

    @GET("barista/handovers")
    suspend fun getHandovers(@Query("limit") limit: Int = 15): List<HandoverDto>

    @POST("barista/handovers")
    suspend fun createHandover(@Body body: CreateHandoverRequest): HandoverDto

    @GET("shifts")
    suspend fun getAllShifts(@Query("month") month: String? = null): List<ShiftDto>

    @GET("shifts/my")
    suspend fun getMyShifts(@Query("month") month: String? = null): List<ShiftDto>

    @GET("shifts/window")
    suspend fun getShiftWindow(@Query("month") month: String? = null): ShiftWindowDto

    @GET("shifts/requests")
    suspend fun getShiftRequests(@Query("month") month: String? = null): List<ShiftRequestDto>

    @POST("shifts/requests")
    suspend fun createShiftRequest(@Body body: CreateShiftRequestBody): ShiftRequestDto

    @DELETE("shifts/requests/{id}")
    suspend fun deleteShiftRequest(@Path("id") id: String): Map<String, Any>

    @GET("attendance")
    suspend fun getAttendance(@Query("month") month: String? = null): List<AttendanceDto>

    @GET("attendance/current")
    suspend fun getCurrentAttendance(): AttendanceDto?

    @POST("attendance/clock-in")
    suspend fun clockIn(@Body body: ClockRequest): AttendanceDto

    @POST("attendance/clock-out")
    suspend fun clockOut(@Body body: ClockRequest): AttendanceDto

    @GET("ingredients")
    suspend fun getIngredients(): List<IngredientDto>

    @GET("stock/alerts")
    suspend fun getStockAlerts(): List<IngredientDto>

    @POST("ingredients/{id}/movements")
    suspend fun recordStockMovement(
        @Path("id") id: String,
        @Body body: StockMovementRequest,
    ): IngredientDto

    @GET("recipes/{menuId}")
    suspend fun getRecipesByMenu(@Path("menuId") menuId: String): List<RecipeItemDto>

    @GET("pos/cash-sessions/current")
    suspend fun getCurrentCashSession(): CashSessionDto?

    @POST("pos/cash-sessions/open")
    suspend fun openCashSession(@Body body: OpenCashSessionRequest): CashSessionDto

    @POST("pos/cash-sessions/{id}/close")
    suspend fun closeCashSession(
        @Path("id") id: String,
        @Body body: CloseCashSessionRequest,
    ): CashSessionDto

    @POST("sync/batch")
    suspend fun syncBatch(@Body body: SyncBatchRequest): SyncBatchResponse
}
