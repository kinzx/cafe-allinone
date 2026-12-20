package com.cafe.pos.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

val ObsidianBlack = Color(0xFF09090B)
val GraphiteDark = Color(0xFF18181B)
val ZincMuted = Color(0xFF71717A)
val SilverMist = Color(0xFFEFEFEF)
val GlassWhite = Color(0xCCFFFFFF)
val GlassBorder = Color(0xE6FFFFFF)
val HairlineBlack = Color(0x14000000)

private val MonochromeGlassScheme = lightColorScheme(
    primary = ObsidianBlack,
    onPrimary = Color.White,
    secondary = GraphiteDark,
    onSecondary = Color.White,
    background = SilverMist,
    onBackground = ObsidianBlack,
    surface = GlassWhite,
    onSurface = ObsidianBlack,
    surfaceVariant = Color(0xFFE4E4E7),
    onSurfaceVariant = ZincMuted,
    outline = HairlineBlack,
)

@Composable
fun CafePosTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = MonochromeGlassScheme,
        content = content,
    )
}

@Composable
fun LiquidGlassCard(
    modifier: Modifier = Modifier,
    dark: Boolean = false,
    content: @Composable () -> Unit,
) {
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(24.dp),
        color = if (dark) Color(0xEB09090B) else GlassWhite,
        contentColor = if (dark) Color.White else ObsidianBlack,
        border = BorderStroke(
            width = 1.dp,
            color = if (dark) Color(0x26FFFFFF) else GlassBorder,
        ),
        shadowElevation = if (dark) 8.dp else 2.dp,
        content = content,
    )
}

fun formatRupiah(amount: Double): String {
    val rounded = amount.toLong()
    val formatted = String.format("%,d", rounded).replace(',', '.')
    return "Rp $formatted"
}
