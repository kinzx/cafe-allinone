package com.cafe.pos.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.Crossfade
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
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
import com.cafe.pos.ui.screens.BaristaAttendanceScreen
import com.cafe.pos.ui.screens.BaristaHomeScreen
import com.cafe.pos.ui.screens.BaristaScheduleScreen
import com.cafe.pos.ui.screens.LoginScreen
import com.cafe.pos.ui.theme.HairlineBlack
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted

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
                        message = "Ada update pesanan baru dari cafe.",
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

        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(ambientBackdrop),
        ) {
            Scaffold(
                containerColor = Color.Transparent,
                topBar = {
                    // Floating rounded dark liquid-glass header
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .statusBarsPadding()
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                    ) {
                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(24.dp),
                            color = Color.Transparent,
                            border = BorderStroke(1.dp, Color(0x28FFFFFF)),
                            shadowElevation = 0.dp,
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .background(
                                        Brush.linearGradient(
                                            colors = listOf(Color(0xF518181B), Color(0xF009090B)),
                                        ),
                                    )
                                    .padding(start = 18.dp, end = 6.dp, top = 6.dp, bottom = 6.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Text(
                                    text = "Cafe Barista · ${repository.sessionStore.userName ?: ""}",
                                    color = Color.White,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp,
                                )
                                IconButton(onClick = {
                                    repository.sessionStore.clearAuth()
                                    loggedIn = false
                                }) {
                                    Icon(
                                        imageVector = Icons.Default.Logout,
                                        contentDescription = "Keluar",
                                        tint = Color.White,
                                    )
                                }
                            }
                        }
                    }
                },
                bottomBar = {
                    // Floating rounded light liquid-glass bottom nav
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .navigationBarsPadding()
                            .padding(horizontal = 16.dp, vertical = 10.dp),
                    ) {
                        Surface(
                            modifier = Modifier.fillMaxWidth(),
                            shape = RoundedCornerShape(28.dp),
                            color = Color(0xF5FFFFFF),
                            border = BorderStroke(1.dp, HairlineBlack),
                            shadowElevation = 0.dp,
                        ) {
                            NavigationBar(
                                containerColor = Color.Transparent,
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
                                    icon = { Icon(Icons.Default.Fingerprint, contentDescription = "Absensi") },
                                    label = { Text("Absensi", fontWeight = FontWeight.Medium) },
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
                        }
                    }
                },
            ) { innerPadding ->
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(innerPadding),
                ) {
                    AnimatedContent(
                        targetState = currentTab,
                        transitionSpec = {
                            val dir = if (targetState > initialState) 1 else -1
                            (fadeIn(tween(240, easing = FastOutSlowInEasing)) +
                                slideInHorizontally(tween(240, easing = FastOutSlowInEasing)) { dir * it / 8 }) togetherWith
                                (fadeOut(tween(180, easing = FastOutSlowInEasing)) +
                                    slideOutHorizontally(tween(180, easing = FastOutSlowInEasing)) { -dir * it / 8 })
                        },
                        label = "barista_tab_transition",
                    ) { tab ->
                        when (tab) {
                            0 -> BaristaHomeScreen(
                                repository = repository,
                                refreshSignal = realtimeTick,
                                onOpenAttendance = { currentTab = 1 },
                                onOpenSchedule = { currentTab = 2 },
                                onOpenSop = { currentTab = 3 },
                            )
                            1 -> BaristaAttendanceScreen(
                                repository = repository,
                                refreshSignal = realtimeTick,
                            )
                            2 -> BaristaScheduleScreen(repository = repository)
                            3 -> BarSopScreen(repository = repository)
                        }
                    }
                }
            }
        }
    }
}
