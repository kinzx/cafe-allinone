package com.cafe.pos.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

val ObsidianBlack = Color(0xFF09090B)
val GraphiteDark = Color(0xFF18181B)
val ZincMuted = Color(0xFF71717A)
val SilverMist = Color(0xFFF2F2F5)
val HairlineBlack = Color(0x18000000)

private val MonochromeGlassScheme = lightColorScheme(
    primary = ObsidianBlack,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE4E4E7),
    onPrimaryContainer = ObsidianBlack,
    secondary = GraphiteDark,
    onSecondary = Color.White,
    secondaryContainer = ObsidianBlack,
    onSecondaryContainer = Color.White,
    tertiary = GraphiteDark,
    onTertiary = Color.White,
    background = SilverMist,
    onBackground = ObsidianBlack,
    surface = Color.White,
    onSurface = ObsidianBlack,
    surfaceVariant = Color(0xFFE4E4E7),
    onSurfaceVariant = ZincMuted,
    outline = Color(0x33000000),
    outlineVariant = HairlineBlack,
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
    val brush = if (dark) {
        Brush.linearGradient(
            colors = listOf(Color(0xFF18181B), Color(0xFF09090B)),
        )
    } else {
        Brush.linearGradient(
            colors = listOf(Color(0xFAFFFFFF), Color(0xF0F8F8FA)),
        )
    }

    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(24.dp),
        color = Color.Transparent,
        contentColor = if (dark) Color.White else ObsidianBlack,
        border = BorderStroke(
            width = 1.dp,
            color = if (dark) Color(0x29FFFFFF) else HairlineBlack,
        ),
        shadowElevation = 0.dp,
    ) {
        Box(modifier = Modifier.background(brush)) {
            content()
        }
    }
}

@Composable
fun monochromeTextFieldColors(dark: Boolean = false) = OutlinedTextFieldDefaults.colors(
    focusedTextColor = if (dark) Color.White else ObsidianBlack,
    unfocusedTextColor = if (dark) Color.White else ObsidianBlack,
    cursorColor = if (dark) Color.White else ObsidianBlack,
    focusedBorderColor = if (dark) Color.White else ObsidianBlack,
    unfocusedBorderColor = if (dark) Color(0x40FFFFFF) else Color(0x28000000),
    focusedLabelColor = if (dark) Color(0xFFE4E4E7) else ObsidianBlack,
    unfocusedLabelColor = if (dark) Color(0xFFA1A1AA) else ZincMuted,
    focusedPlaceholderColor = if (dark) Color(0xFFA1A1AA) else ZincMuted,
    unfocusedPlaceholderColor = if (dark) Color(0xFFA1A1AA) else ZincMuted,
    focusedContainerColor = if (dark) Color(0x14FFFFFF) else Color(0xB3FFFFFF),
    unfocusedContainerColor = if (dark) Color(0x0DFFFFFF) else Color(0x80FFFFFF),
)

@Composable
fun monochromeFilterChipColors(dark: Boolean = false) = FilterChipDefaults.filterChipColors(
    selectedContainerColor = if (dark) Color.White else ObsidianBlack,
    selectedLabelColor = if (dark) ObsidianBlack else Color.White,
    containerColor = if (dark) Color(0x1AFFFFFF) else Color.White,
    labelColor = if (dark) Color(0xFFE4E4E7) else ObsidianBlack,
)

fun formatRupiah(amount: Double): String {
    val rounded = amount.toLong()
    val formatted = String.format("%,d", rounded).replace(',', '.')
    return "Rp $formatted"
}
