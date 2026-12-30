package com.cafe.pos.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.FilterChip
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.cafe.pos.data.remote.HandoverDto
import com.cafe.pos.data.remote.IngredientDto
import com.cafe.pos.data.remote.MenuDto
import com.cafe.pos.data.remote.RecipeItemDto
import com.cafe.pos.data.repository.PosRepository
import com.cafe.pos.ui.theme.LiquidGlassCard
import com.cafe.pos.ui.theme.ObsidianBlack
import com.cafe.pos.ui.theme.ZincMuted
import com.cafe.pos.ui.theme.monochromeFilterChipColors
import com.cafe.pos.ui.theme.monochromeTextFieldColors
import kotlinx.coroutines.launch

private val DEFAULT_BAR_CHECKLIST = listOf(
    "Mesin espresso menyala & bersih",
    "Grinder dikalibrasi & bersih",
    "Stok susu, es & sirup cukup",
    "Cup, lid & sedotan tersedia",
    "Area bar rapi & siap operasional",
)

@Composable
fun BarSopScreen(repository: PosRepository) {
    val scope = rememberCoroutineScope()
    var subTab by remember { mutableIntStateOf(0) } // 0 = Resep, 1 = Stok/Waste, 2 = Checklist/Handover

    var menus by remember { mutableStateOf<List<MenuDto>>(emptyList()) }
    var selectedMenuId by remember { mutableStateOf<String?>(null) }
    var recipes by remember { mutableStateOf<List<RecipeItemDto>>(emptyList()) }

    var ingredients by remember { mutableStateOf<List<IngredientDto>>(emptyList()) }
    var selectedIngId by remember { mutableStateOf<String?>(null) }
    var moveType by remember { mutableStateOf("waste") }
    var moveQty by remember { mutableStateOf("") }
    var moveNote by remember { mutableStateOf("") }

    var shiftType by remember { mutableStateOf("pagi") }
    val checkedItems = remember { mutableStateListOf<String>() }
    var handoverNote by remember { mutableStateOf("") }
    var handovers by remember { mutableStateOf<List<HandoverDto>>(emptyList()) }

    var feedback by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    suspend fun loadInitial() {
        try {
            val (menuList, _) = repository.loadMenus()
            menus = menuList
            if (selectedMenuId == null && menuList.isNotEmpty()) {
                selectedMenuId = menuList.first().id
                recipes = runCatching { repository.getRecipesByMenu(selectedMenuId!!) }.getOrDefault(emptyList())
            }
            ingredients = runCatching { repository.getIngredients() }.getOrDefault(emptyList())
            if (selectedIngId == null && ingredients.isNotEmpty()) {
                selectedIngId = ingredients.first().id
            }
            handovers = runCatching { repository.getHandovers(10) }.getOrDefault(emptyList())
            error = null
        } catch (e: Exception) {
            error = e.message ?: "Gagal memuat data Bar & SOP"
        }
    }

    LaunchedEffect(Unit) {
        loadInitial()
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(start = 16.dp, end = 16.dp, top = 88.dp, bottom = 104.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = "Bar & SOP",
            fontSize = 18.sp,
            fontWeight = FontWeight.Bold,
            color = ObsidianBlack,
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = subTab == 0,
                onClick = { subTab = 0 },
                colors = monochromeFilterChipColors(),
                label = { Text("Resep") },
            )
            FilterChip(
                selected = subTab == 1,
                onClick = { subTab = 1 },
                colors = monochromeFilterChipColors(),
                label = { Text("Stok/Waste") },
            )
            FilterChip(
                selected = subTab == 2,
                onClick = { subTab = 2 },
                colors = monochromeFilterChipColors(),
                label = { Text("Handover") },
            )
        }

        if (error != null) Text(error!!, fontSize = 12.sp, color = ObsidianBlack, fontWeight = FontWeight.Medium)
        if (feedback != null) Text(feedback!!, fontSize = 12.sp, color = ZincMuted)

        when (subTab) {
            0 -> {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    item {
                        Text("Pilih Menu untuk Melihat Takaran Resep:", fontSize = 12.sp, color = ZincMuted)
                    }
                    items(menus, key = { it.id }) { menu ->
                        val isSelected = menu.id == selectedMenuId
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth(), dark = isSelected) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = menu.name,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = if (isSelected) Color.White else ObsidianBlack,
                                    )
                                    Button(
                                        onClick = {
                                            selectedMenuId = menu.id
                                            scope.launch {
                                                recipes = runCatching { repository.getRecipesByMenu(menu.id) }.getOrDefault(emptyList())
                                            }
                                        },
                                        shape = RoundedCornerShape(10.dp),
                                        colors = ButtonDefaults.buttonColors(
                                            containerColor = if (isSelected) Color.White else ObsidianBlack,
                                            contentColor = if (isSelected) ObsidianBlack else Color.White,
                                        ),
                                    ) {
                                        Text(if (isSelected) "Terbuka" else "Lihat", fontSize = 11.sp)
                                    }
                                }
                                if (isSelected) {
                                    if (recipes.isEmpty()) {
                                        Text(
                                            text = "Belum ada resep terdaftar untuk menu ini.",
                                            fontSize = 12.sp,
                                            color = Color(0xFFD4D4D8),
                                        )
                                    } else {
                                        recipes.forEach { r ->
                                            Text(
                                                text = "• ${r.ingredientName ?: "Bahan"}: ${r.qty} ${r.unit ?: ""}",
                                                fontSize = 13.sp,
                                                color = Color.White,
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            1 -> {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    item {
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Text("Catat Stok Habis / Waste", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf("waste" to "Waste / Rusak", "out" to "Keluar / Habis").forEach { (key, label) ->
                                        FilterChip(
                                            selected = moveType == key,
                                            onClick = { moveType = key },
                                            colors = monochromeFilterChipColors(),
                                            label = { Text(label) },
                                        )
                                    }
                                }
                                OutlinedTextField(
                                    value = moveQty,
                                    onValueChange = { moveQty = it },
                                    label = { Text("Jumlah") },
                                    singleLine = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                    colors = monochromeTextFieldColors(),
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(14.dp),
                                )
                                OutlinedTextField(
                                    value = moveNote,
                                    onValueChange = { moveNote = it },
                                    label = { Text("Alasan / catatan") },
                                    singleLine = true,
                                    colors = monochromeTextFieldColors(),
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(14.dp),
                                )
                                Button(
                                    onClick = {
                                        val ingId = selectedIngId ?: return@Button
                                        val qty = moveQty.toDoubleOrNull()
                                        if (qty == null || qty <= 0) {
                                            error = "Masukkan jumlah lebih dari 0"
                                            return@Button
                                        }
                                        scope.launch {
                                            try {
                                                repository.recordStockMovement(ingId, moveType, qty, moveNote)
                                                moveQty = ""
                                                moveNote = ""
                                                feedback = "Pergerakan stok berhasil dicatat."
                                                ingredients = repository.getIngredients()
                                                error = null
                                            } catch (e: Exception) {
                                                error = e.message ?: "Gagal mencatat stok"
                                            }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(14.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = ObsidianBlack,
                                        contentColor = Color.White,
                                    ),
                                ) {
                                    Text("SIMPAN CATATAN STOK", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                }
                            }
                        }
                    }

                    items(ingredients, key = { it.id }) { ing ->
                        val isLow = ing.stock <= ing.minStock
                        val isSelected = ing.id == selectedIngId
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth(), dark = isSelected) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Column {
                                    Text(
                                        text = ing.name,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 14.sp,
                                        color = if (isSelected) Color.White else ObsidianBlack,
                                    )
                                    Text(
                                        text = "Stok: ${ing.stock} ${ing.unit}${if (isLow) " · KRITIS" else ""}",
                                        fontSize = 12.sp,
                                        color = if (isSelected) Color(0xFFD4D4D8) else ZincMuted,
                                    )
                                }
                                Button(
                                    onClick = { selectedIngId = ing.id },
                                    shape = RoundedCornerShape(10.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = if (isSelected) Color.White else ObsidianBlack,
                                        contentColor = if (isSelected) ObsidianBlack else Color.White,
                                    ),
                                ) {
                                    Text(if (isSelected) "Dipilih" else "Pilih", fontSize = 11.sp)
                                }
                            }
                        }
                    }
                }
            }

            2 -> {
                LazyColumn(
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.weight(1f),
                ) {
                    item {
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Text("Checklist & Handover Shift", fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf("pagi" to "Shift Pagi", "malam" to "Shift Malam").forEach { (key, label) ->
                                        FilterChip(
                                            selected = shiftType == key,
                                            onClick = { shiftType = key },
                                            colors = monochromeFilterChipColors(),
                                            label = { Text(label) },
                                        )
                                    }
                                }
                                DEFAULT_BAR_CHECKLIST.forEach { task ->
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        Checkbox(
                                            checked = checkedItems.contains(task),
                                            onCheckedChange = { checked ->
                                                if (checked) {
                                                    if (!checkedItems.contains(task)) checkedItems.add(task)
                                                } else {
                                                    checkedItems.remove(task)
                                                }
                                            },
                                        )
                                        Text(task, fontSize = 13.sp)
                                    }
                                }
                                OutlinedTextField(
                                    value = handoverNote,
                                    onValueChange = { handoverNote = it },
                                    label = { Text("Catatan handover untuk shift berikutnya") },
                                    colors = monochromeTextFieldColors(),
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(14.dp),
                                )
                                Button(
                                    onClick = {
                                        scope.launch {
                                            try {
                                                repository.createHandover(
                                                    shiftType = shiftType,
                                                    checklist = checkedItems.toList(),
                                                    note = handoverNote,
                                                )
                                                handoverNote = ""
                                                checkedItems.clear()
                                                feedback = "Checklist & handover tersimpan."
                                                handovers = repository.getHandovers(10)
                                                error = null
                                            } catch (e: Exception) {
                                                error = e.message ?: "Gagal menyimpan handover"
                                            }
                                        }
                                    },
                                    modifier = Modifier.fillMaxWidth(),
                                    shape = RoundedCornerShape(14.dp),
                                    colors = ButtonDefaults.buttonColors(
                                        containerColor = ObsidianBlack,
                                        contentColor = Color.White,
                                    ),
                                ) {
                                    Text("KIRIM HANDOVER", fontWeight = FontWeight.Bold, fontSize = 12.sp)
                                }
                            }
                        }
                    }

                    items(handovers, key = { it.id }) { h ->
                        LiquidGlassCard(modifier = Modifier.fillMaxWidth()) {
                            Column(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Text(
                                    text = "${h.date} · Shift ${h.shiftType.uppercase()} · ${h.userName ?: "Barista"}",
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 13.sp,
                                )
                                Text(
                                    text = "${h.checklist.size} item checklist selesai",
                                    fontSize = 12.sp,
                                    color = ZincMuted,
                                )
                                if (!h.note.isNullOrBlank()) {
                                    Text(h.note, fontSize = 12.sp, color = ObsidianBlack)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
