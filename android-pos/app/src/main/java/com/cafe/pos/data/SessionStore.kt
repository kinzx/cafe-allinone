package com.cafe.pos.data

import android.content.Context
import com.cafe.pos.BuildConfig

class SessionStore(context: Context) {
    private val prefs = context.getSharedPreferences("cafe_pos_prefs", Context.MODE_PRIVATE)

    var token: String?
        get() = prefs.getString("jwt_token", null)
        set(value) = prefs.edit().putString("jwt_token", value).apply()

    var userId: String?
        get() = prefs.getString("user_id", null)
        set(value) = prefs.edit().putString("user_id", value).apply()

    var userName: String?
        get() = prefs.getString("user_name", null)
        set(value) = prefs.edit().putString("user_name", value).apply()

    var userRole: String?
        get() = prefs.getString("user_role", null)
        set(value) = prefs.edit().putString("user_role", value).apply()

    var apiBaseUrl: String
        get() = prefs.getString("api_base_url", BuildConfig.API_BASE_URL) ?: BuildConfig.API_BASE_URL
        set(value) {
            val normalized = if (value.endsWith("/")) value else "$value/"
            prefs.edit().putString("api_base_url", normalized).apply()
        }

    var printerMac: String
        get() = prefs.getString("printer_mac", "") ?: ""
        set(value) = prefs.edit().putString("printer_mac", value.trim()).apply()

    var deviceId: String
        get() = prefs.getString("device_id", BuildConfig.DEFAULT_DEVICE_ID) ?: BuildConfig.DEFAULT_DEVICE_ID
        set(value) = prefs.edit().putString("device_id", value.trim()).apply()

    var reminderH1Enabled: Boolean
        get() = prefs.getBoolean("reminder_h1_enabled", true)
        set(value) = prefs.edit().putBoolean("reminder_h1_enabled", value).apply()

    var reminder2hEnabled: Boolean
        get() = prefs.getBoolean("reminder_2h_enabled", true)
        set(value) = prefs.edit().putBoolean("reminder_2h_enabled", value).apply()

    var darkMode: Boolean
        get() = prefs.getBoolean("dark_mode", false)
        set(value) = prefs.edit().putBoolean("dark_mode", value).apply()

    fun clearAuth() {
        prefs.edit()
            .remove("jwt_token")
            .remove("user_id")
            .remove("user_name")
            .remove("user_role")
            .apply()
    }
}
