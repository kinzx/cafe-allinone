package com.cafe.pos.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalanceWallet
import androidx.compose.material.icons.filled.Coffee
import androidx.compose.material.icons.filled.Logout
import androidx.compose.material.icons.filled.PointOfSale
import androidx.compose.material.icons.filled.ReceiptLong
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import com.cafe.pos.BuildConfig
import com.cafe.pos.data.remote.RealtimeSocketClient
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.printer.EscPosThermalPrinter
import com.cafe.pos.ui.screens.BaristaQueueScreen
import com.cafe.pos.ui.screens.CashSessionScreen
import com.cafe.pos.ui.screens.CashierPosScreen
import com.cafe.pos.ui.screens.LoginScreen
import com.cafe.pos.ui.screens.PendingPaymentScreen
import com.cafe.pos.ui.theme.ObsidianBlack

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PosApp(
    repository: PosRepository,
    printer: EscPosThermalPrinter,
) {
    var loggedIn by remember { mutableStateOf(!repository.sessionStore.token.isNullOrBlank()) }
    var currentTab by remember { mutableIntStateOf(0) }
    var realtimeTick by remember { mutableIntStateOf(0) }

    if (!loggedIn) {
        LoginScreen(
            repository = repository,
            onLoginSuccess = { loggedIn = true },
        )
        return
    }

    DisposableEffect(loggedIn) {
        val wsClient = RealtimeSocketClient(
            wsUrl = BuildConfig.WS_URL,
            onOrderEvent = { realtimeTick += 1 },
        )
        wsClient.connect()
        onDispose { wsClient.disconnect() }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Text(
                        text = "Cafe POS · ${repository.sessionStore.userName ?: ""} (${repository.sessionStore.userRole ?: ""})",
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
            NavigationBar(containerColor = Color(0xE6FFFFFF)) {
                NavigationBarItem(
                    selected = currentTab == 0,
                    onClick = { currentTab = 0 },
                    icon = { Icon(Icons.Default.PointOfSale, contentDescription = "POS") },
                    label = { Text("POS") },
                )
                NavigationBarItem(
                    selected = currentTab == 1,
                    onClick = { currentTab = 1 },
                    icon = { Icon(Icons.Default.ReceiptLong, contentDescription = "QR Bayar") },
                    label = { Text("QR Kasir") },
                )
                NavigationBarItem(
                    selected = currentTab == 2,
                    onClick = { currentTab = 2 },
                    icon = { Icon(Icons.Default.Coffee, contentDescription = "Barista") },
                    label = { Text("Barista") },
                )
                NavigationBarItem(
                    selected = currentTab == 3,
                    onClick = { currentTab = 3 },
                    icon = { Icon(Icons.Default.AccountBalanceWallet, contentDescription = "Kasir") },
                    label = { Text("Kasir") },
                )
            }
        },
    ) { innerPadding ->
        Box(modifier = Modifier.padding(innerPadding)) {
            when (currentTab) {
                0 -> CashierPosScreen(repository = repository, printer = printer)
                1 -> PendingPaymentScreen(repository = repository, refreshSignal = realtimeTick)
                2 -> BaristaQueueScreen(repository = repository, refreshSignal = realtimeTick)
                3 -> CashSessionScreen(repository = repository, printer = printer)
            }
        }
    }
}
