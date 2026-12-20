package com.cafe.pos

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.printer.EscPosThermalPrinter
import com.cafe.pos.ui.PosApp
import com.cafe.pos.ui.theme.CafePosTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repository = PosRepository(applicationContext)
        val printer = EscPosThermalPrinter(applicationContext)

        setContent {
            CafePosTheme {
                PosApp(
                    repository = repository,
                    printer = printer,
                )
            }
        }
    }
}
