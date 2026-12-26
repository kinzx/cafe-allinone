package com.cafe.pos.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Coffee
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.BuildConfig
import com.cafe.pos.data.remote.RealtimeSocketClient
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.notifications.OrderNotificationHelper
import com.cafe.pos.printer.EscPosThermalPrinter
import com.cafe.pos.ui.screens.BarSopScreen
import com.cafe.pos.ui.screens.BaristaHomeScreen
import com.cafe.pos.ui.screens.BaristaQueueScreen
import com.cafe.pos.ui.screens.BaristaScheduleScreen
import com.cafe.pos.ui.screens.LoginScreen
import com.cafe.pos.ui.theme.HairlineBlack
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PosApp(
    repository: PosRepository,
    printer: EscPosThermalPrinter,
) {
    val context = LocalContext.current
    var loggedIn by remember { mutableStateOf(!repository.sessionStore.token.isNullOrBlank()) }
    var currentTab by remember { mutableIntStateOf(0) }
    var realtimeTick by remember { mutableIntStateOf(0) }

    val ambientBackdrop = Brush.verticalGradient(
        colors = listOf(Color(0xFFF4F4F6), Color(0xFFE7E7EC)),
    )

    Crossfade(
        targetState = loggedIn,
        animationSpec = tween(260),
        label = "auth_crossfade",
    ) { isLoggedIn ->
    if (!isLoggedIn) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(ambientBackdrop),
        ) {
            LoginScreen(
                repository = repository,
                onLoginSuccess = { loggedIn = true },
            )
        }
        return@Crossfade
    }

    DisposableEffect(loggedIn) {
        val wsClient = RealtimeSocketClient(
            wsUrl = BuildConfig.WS_URL,
            onOrderEvent = {
                realtimeTick += 1
                OrderNotificationHelper.show(
                    context = context,
                    title = "Update Pesanan Cafe",
                    message = "Ada pesanan baru masuk atau pembayaran berhasil. Cek tab Antrian.",
                )
            },
            onStockLow = { msg ->
                OrderNotificationHelper.show(
                    context = context,
                    title = "Peringatan Stok Kritis",
                    message = msg,
                )
            },
        )
        wsClient.connect()
        onDispose { wsClient.disconnect() }
    }

    val navColors = NavigationBarItemDefaults.colors(
        selectedIconColor = Color.White,
        selectedTextColor = ObsidianBlack,
        indicatorColor = ObsidianBlack,
        unselectedIconColor = ZincMuted,
        unselectedTextColor = ZincMuted,
    )

    Scaffold(
        containerColor = Color.Transparent,
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = "Cafe Barista · ${repository.sessionStore.userName ?: ""}",
                        fontWeight = FontWeight.Bold,
                        fontSize = 15.sp,
                    )
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ObsidianBlack,
                    titleContentColor = Color.White,
                    actionIconContentColor = Color.White,
                ),
                actions = {
                    IconButton(onClick = {
                        repository.sessionStore.clearAuth()
                        loggedIn = false
                    }) {
                        Icon(Icons.Default.Logout, contentDescription = "Keluar")
                    }
                },
            )
        },
        bottomBar = {
            Box {
                NavigationBar(
                    containerColor = Color(0xFAFFFFFF),
                    tonalElevation = 0.dp,
                ) {
                    NavigationBarItem(
                        selected = currentTab == 0,
                        onClick = { currentTab = 0 },
                        colors = navColors,
                        icon = { Icon(Icons.Default.Home, contentDescription = "Beranda") },
                        label = { Text("Beranda", fontWeight = FontWeight.Medium) },
                    )
                    NavigationBarItem(
                        selected = currentTab == 1,
                        onClick = { currentTab = 1 },
                        colors = navColors,
                        icon = { Icon(Icons.Default.Coffee, contentDescription = "Antrian") },
                        label = { Text("Antrian", fontWeight = FontWeight.Medium) },
                    )
                    NavigationBarItem(
                        selected = currentTab == 2,
                        onClick = { currentTab = 2 },
                        colors = navColors,
                        icon = { Icon(Icons.Default.CalendarMonth, contentDescription = "Jadwal") },
                        label = { Text("Jadwal", fontWeight = FontWeight.Medium) },
                    )
                    NavigationBarItem(
                        selected = currentTab == 3,
                        onClick = { currentTab = 3 },
                        colors = navColors,
                        icon = { Icon(Icons.Default.MenuBook, contentDescription = "Bar & SOP") },
                        label = { Text("Bar & SOP", fontWeight = FontWeight.Medium) },
                    )
                }
                HorizontalDivider(color = HairlineBlack, thickness = 1.dp)
            }
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(ambientBackdrop)
                .padding(innerPadding),
        ) {
            AnimatedContent(
                targetState = currentTab,
                transitionSpec = {
                    val dir = if (targetState > initialState) 1 else -1
                    (fadeIn(tween(220)) + slideInHorizontally(tween(220)) { dir * it / 8 }) togetherWith
                        (fadeOut(tween(180)) + slideOutHorizontally(tween(180)) { -dir * it / 8 })
                },
                label = "barista_tab_transition",
            ) { tab ->
                when (tab) {
                    0 -> BaristaHomeScreen(
                        repository = repository,
                        refreshSignal = realtimeTick,
                        onOpenQueue = { currentTab = 1 },
                        onOpenSchedule = { currentTab = 2 },
                        onOpenSop = { currentTab = 3 },
                    )
                    1 -> BaristaQueueScreen(repository = repository, refreshSignal = realtimeTick)
                    2 -> BaristaScheduleScreen(repository = repository)
                    3 -> BarSopScreen(repository = repository)
                }
            }
        }
    }
    }
}
