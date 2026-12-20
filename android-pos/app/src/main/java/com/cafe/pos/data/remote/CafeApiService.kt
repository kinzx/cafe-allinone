package com.cafe.pos.data.remote

import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.PATCH
import retrofit2.http.POST
import retrofit2.http.Path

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
