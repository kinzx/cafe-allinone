package com.cafe.dashboard

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.view.View
import android.webkit.CookieManager
import android.webkit.GeolocationPermissions
import android.webkit.JavascriptInterface
import android.webkit.JsResult
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import java.io.File
import java.io.FileOutputStream

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var webView: WebView
    private lateinit var loadingOverlay: LinearLayout
    private lateinit var errorOverlay: LinearLayout
    private lateinit var errorDetail: TextView
    private lateinit var retryButton: Button
    private lateinit var configUrlButton: Button

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var pendingGeoOrigin: String? = null
    private var pendingGeoCallback: GeolocationPermissions.Callback? = null
    private var hasMainFrameError = false
    private var lastBackPressedMs = 0L

    private val prefs by lazy {
        getSharedPreferences("cafe_dashboard_prefs", Context.MODE_PRIVATE)
    }

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val callback = filePathCallback ?: return@registerForActivityResult
            val uris =
                if (result.resultCode == Activity.RESULT_OK) {
                    WebChromeClient.FileChooserParams.parseResult(result.resultCode, result.data)
                } else {
                    null
                }
            callback.onReceiveValue(uris)
            filePathCallback = null
        }

    private val locationPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { granted ->
            val ok =
                granted[Manifest.permission.ACCESS_FINE_LOCATION] == true ||
                    granted[Manifest.permission.ACCESS_COARSE_LOCATION] == true
            pendingGeoCallback?.invoke(pendingGeoOrigin, ok, false)
            pendingGeoOrigin = null
            pendingGeoCallback = null
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        rootContainer = findViewById(R.id.rootContainer)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        webView = findViewById(R.id.webView)
        loadingOverlay = findViewById(R.id.loadingOverlay)
        errorOverlay = findViewById(R.id.errorOverlay)
        errorDetail = findViewById(R.id.errorDetail)
        retryButton = findViewById(R.id.retryButton)
        configUrlButton = findViewById(R.id.configUrlButton)

        // Keep WebView safely inside status bar, navigation bar, and soft keyboard insets
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime(),
            )
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }

        val initialDark = prefs.getBoolean("dark_mode", false)
        applySystemBarTheme(initialDark)

        configureWebView()

        swipeRefresh.setColorSchemeColors(Color.parseColor("#09090B"))
        swipeRefresh.setOnChildScrollUpCallback { _, _ ->
            webView.scrollY > 0 || webView.canScrollVertically(-1)
        }
        swipeRefresh.setOnRefreshListener {
            hasMainFrameError = false
            webView.reload()
        }

        retryButton.setOnClickListener {
            loadDashboard()
        }
        configUrlButton.setOnClickListener {
            showServerUrlDialog()
        }

        setupBackNavigation()
        loadDashboard()
    }

    private fun currentDashboardUrl(): String {
        val saved = prefs.getString("dashboard_url", null)?.trim()
        return if (!saved.isNullOrEmpty()) saved else BuildConfig.DEFAULT_DASHBOARD_URL
    }

    private fun loadDashboard() {
        hasMainFrameError = false
        errorOverlay.visibility = View.GONE
        loadingOverlay.visibility = View.VISIBLE
        webView.loadUrl(currentDashboardUrl())
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun configureWebView() {
        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.setGeolocationEnabled(true)
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.loadsImagesAutomatically = true
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.mediaPlaybackRequiresUserGesture = false
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.textZoom = 100
        settings.userAgentString = "${settings.userAgentString} CafeDashboardAndroid/1.0"

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.addJavascriptInterface(AndroidBridge(), "CafeAndroid")

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            when {
                url.startsWith("data:") -> {
                    val filename = URLUtil.guessFileName(url, contentDisposition, mimetype)
                    saveDataUrlToDownloads(url, filename, mimetype)
                }
                url.startsWith("blob:") -> {
                    // Handled by injected click interceptor; remind user if triggered directly
                    Toast.makeText(
                        this,
                        "Menyiapkan file untuk diunduh...",
                        Toast.LENGTH_SHORT,
                    ).show()
                }
                else -> {
                    enqueueHttpDownload(url, userAgent, contentDisposition, mimetype)
                }
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                view: WebView?,
                callback: ValueCallback<Array<Uri>>?,
                params: FileChooserParams?,
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                return try {
                    val intent = params?.createIntent()
                        ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "*/*"
                        }
                    fileChooserLauncher.launch(intent)
                    true
                } catch (err: Exception) {
                    filePathCallback = null
                    Toast.makeText(
                        this@MainActivity,
                        "Tidak dapat membuka pemilih file: ${err.localizedMessage}",
                        Toast.LENGTH_SHORT,
                    ).show()
                    false
                }
            }

            override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?,
            ) {
                val hasFine = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_FINE_LOCATION,
                ) == PackageManager.PERMISSION_GRANTED
                val hasCoarse = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.ACCESS_COARSE_LOCATION,
                ) == PackageManager.PERMISSION_GRANTED

                if (hasFine || hasCoarse) {
                    callback?.invoke(origin, true, false)
                } else {
                    pendingGeoOrigin = origin
                    pendingGeoCallback = callback
                    locationPermissionLauncher.launch(
                        arrayOf(
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION,
                        ),
                    )
                }
            }

            override fun onJsAlert(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?,
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message ?: "")
                    .setPositiveButton("OK") { _, _ -> result?.confirm() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }

            override fun onJsConfirm(
                view: WebView?,
                url: String?,
                message: String?,
                result: JsResult?,
            ): Boolean {
                AlertDialog.Builder(this@MainActivity)
                    .setMessage(message ?: "")
                    .setPositiveButton("Ya") { _, _ -> result?.confirm() }
                    .setNegativeButton("Batal") { _, _ -> result?.cancel() }
                    .setOnCancelListener { result?.cancel() }
                    .show()
                return true
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?,
            ): Boolean {
                val uri = request?.url ?: return false
                val scheme = uri.scheme?.lowercase() ?: return false
                if (scheme == "tel" || scheme == "mailto" || scheme == "whatsapp") {
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) {
                        false
                    }
                }
                val dashboardHost = Uri.parse(currentDashboardUrl()).host
                val targetHost = uri.host
                if (
                    dashboardHost != null &&
                    targetHost != null &&
                    !targetHost.equals(dashboardHost, ignoreCase = true)
                ) {
                    return try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                        true
                    } catch (_: Exception) {
                        false
                    }
                }
                return false
            }

            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                hasMainFrameError = false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                swipeRefresh.isRefreshing = false
                if (!hasMainFrameError) {
                    loadingOverlay.visibility = View.GONE
                    errorOverlay.visibility = View.GONE
                    injectAndroidShims()
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?,
            ) {
                if (request?.isForMainFrame == true) {
                    hasMainFrameError = true
                    swipeRefresh.isRefreshing = false
                    loadingOverlay.visibility = View.GONE
                    errorOverlay.visibility = View.VISIBLE
                    val desc = error?.description?.toString()
                    errorDetail.text = if (!desc.isNullOrBlank()) {
                        "Gagal memuat ${currentDashboardUrl()}\n($desc)"
                    } else {
                        "Periksa koneksi internet Anda lalu coba muat ulang."
                    }
                }
            }
        }
    }

    private fun injectAndroidShims() {
        val js = """
            (function () {
              if (window.__cafeAndroidShimsApplied) return;
              window.__cafeAndroidShimsApplied = true;

              // Route window.print() to native Android PrintManager
              if (window.CafeAndroid && typeof window.CafeAndroid.printPage === 'function') {
                window.print = function () {
                  window.CafeAndroid.printPage();
                };
              }

              // Intercept <a download> for data: and blob: URLs (CSV export, template, QR PNG)
              document.addEventListener('click', function (event) {
                var el = event.target;
                while (el && el.tagName !== 'A') el = el.parentElement;
                if (!el || !el.hasAttribute('download')) return;
                var href = el.getAttribute('href') || '';
                var filename = el.getAttribute('download') || 'download';
                if (!window.CafeAndroid || typeof window.CafeAndroid.downloadBase64 !== 'function') return;

                if (href.indexOf('data:') === 0) {
                  event.preventDefault();
                  var mimeMatch = href.match(/^data:([^;,]+)/);
                  var mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
                  window.CafeAndroid.downloadBase64(href, filename, mime);
                } else if (href.indexOf('blob:') === 0) {
                  event.preventDefault();
                  fetch(href)
                    .then(function (r) { return r.blob(); })
                    .then(function (blob) {
                      var reader = new FileReader();
                      reader.onloadend = function () {
                        window.CafeAndroid.downloadBase64(
                          reader.result,
                          filename,
                          blob.type || 'application/octet-stream'
                        );
                      };
                      reader.readAsDataURL(blob);
                    })
                    .catch(function () {});
                }
              }, true);

              // Sync current theme mode to Android status bar
              try {
                var isDark = document.documentElement.classList.contains('dark');
                window.CafeAndroid && window.CafeAndroid.setDarkMode && window.CafeAndroid.setDarkMode(isDark);
              } catch (e) {}
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun setupBackNavigation() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    webView.evaluateJavascript(
                        "(function(){ return Boolean(window.__cafeHandleBack && window.__cafeHandleBack()); })()",
                    ) { handled ->
                        if (handled == "true") return@evaluateJavascript
                        if (webView.canGoBack()) {
                            webView.goBack()
                        } else {
                            val now = System.currentTimeMillis()
                            if (now - lastBackPressedMs < 2000L) {
                                finish()
                            } else {
                                lastBackPressedMs = now
                                Toast.makeText(
                                    this@MainActivity,
                                    "Tekan sekali lagi untuk keluar",
                                    Toast.LENGTH_SHORT,
                                ).show()
                            }
                        }
                    }
                }
            },
        )
    }

    private fun showServerUrlDialog() {
        val input = EditText(this).apply {
            setText(currentDashboardUrl())
            hint = "https://dash.lab-sigma.web.id"
            setPadding(48, 32, 48, 24)
        }
        AlertDialog.Builder(this)
            .setTitle("URL Server Dashboard")
            .setMessage("Default: ${BuildConfig.DEFAULT_DASHBOARD_URL}")
            .setView(input)
            .setPositiveButton("Simpan & Muat") { _, _ ->
                val url = input.text.toString().trim().trimEnd('/')
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    prefs.edit().putString("dashboard_url", url).apply()
                    loadDashboard()
                } else {
                    Toast.makeText(
                        this,
                        "URL harus diawali https:// atau http://",
                        Toast.LENGTH_SHORT,
                    ).show()
                }
            }
            .setNeutralButton("Reset Default") { _, _ ->
                prefs.edit().remove("dashboard_url").apply()
                loadDashboard()
            }
            .setNegativeButton("Batal", null)
            .show()
    }

    private fun applySystemBarTheme(isDark: Boolean) {
        val color = Color.parseColor(if (isDark) "#09090B" else "#EFEFEF")
        rootContainer.setBackgroundColor(color)
        loadingOverlay.setBackgroundColor(color)
        errorOverlay.setBackgroundColor(color)
        @Suppress("DEPRECATION")
        window.statusBarColor = color
        @Suppress("DEPRECATION")
        window.navigationBarColor = color
        val controller = WindowCompat.getInsetsController(window, window.decorView)
        controller.isAppearanceLightStatusBars = !isDark
        controller.isAppearanceLightNavigationBars = !isDark
        prefs.edit().putBoolean("dark_mode", isDark).apply()
    }

    private fun enqueueHttpDownload(
        url: String,
        userAgent: String?,
        contentDisposition: String?,
        mimeType: String?,
    ) {
        try {
            val filename = URLUtil.guessFileName(url, contentDisposition, mimeType)
            val request = DownloadManager.Request(Uri.parse(url)).apply {
                setMimeType(mimeType)
                addRequestHeader("User-Agent", userAgent ?: "")
                val cookies = CookieManager.getInstance().getCookie(url)
                if (!cookies.isNullOrEmpty()) addRequestHeader("Cookie", cookies)
                setTitle(filename)
                setDescription("Mengunduh dari Cafe Dashboard")
                setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED,
                )
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(request)
            Toast.makeText(this, "Mengunduh $filename...", Toast.LENGTH_SHORT).show()
        } catch (err: Exception) {
            Toast.makeText(
                this,
                "Gagal mengunduh: ${err.localizedMessage}",
                Toast.LENGTH_SHORT,
            ).show()
        }
    }

    private fun saveDataUrlToDownloads(
        dataUrl: String,
        rawFilename: String,
        rawMime: String?,
    ) {
        try {
            val commaIndex = dataUrl.indexOf(',')
            if (commaIndex == -1) return
            val base64Data = dataUrl.substring(commaIndex + 1)
            val bytes = Base64.decode(base64Data, Base64.DEFAULT)
            val safeName = rawFilename.ifBlank { "cafe-export" }
                .replace(Regex("[\\\\/:*?\"<>|]"), "_")
            val mimeType = rawMime?.ifBlank { null } ?: "application/octet-stream"

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                val values = ContentValues().apply {
                    put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                    put(MediaStore.Downloads.MIME_TYPE, mimeType)
                    put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
                    put(MediaStore.Downloads.IS_PENDING, 1)
                }
                val uri = contentResolver.insert(
                    MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    values,
                ) ?: return
                contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                values.clear()
                values.put(MediaStore.Downloads.IS_PENDING, 0)
                contentResolver.update(uri, values, null, null)
            } else {
                val dir = Environment.getExternalStoragePublicDirectory(
                    Environment.DIRECTORY_DOWNLOADS,
                )
                dir.mkdirs()
                val file = File(dir, safeName)
                FileOutputStream(file).use { it.write(bytes) }
            }

            Toast.makeText(
                this,
                "Tersimpan di folder Download: $safeName",
                Toast.LENGTH_LONG,
            ).show()
        } catch (err: Exception) {
            Toast.makeText(
                this,
                "Gagal menyimpan file: ${err.localizedMessage}",
                Toast.LENGTH_SHORT,
            ).show()
        }
    }

    private fun triggerNativePrint() {
        val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
        val jobName = "Cafe Dashboard - Print"
        val adapter = webView.createPrintDocumentAdapter(jobName)
        printManager.print(jobName, adapter, PrintAttributes.Builder().build())
    }

    private fun triggerVibration(durationMs: Long) {
        val clamped = durationMs.coerceIn(10L, 400L)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val manager = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            manager?.defaultVibrator?.vibrate(
                VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE),
            )
        } else {
            @Suppress("DEPRECATION")
            val vibrator = getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            vibrator?.vibrate(
                VibrationEffect.createOneShot(clamped, VibrationEffect.DEFAULT_AMPLITUDE),
            )
        }
    }

    inner class AndroidBridge {
        @JavascriptInterface
        fun setDarkMode(isDark: Boolean) {
            runOnUiThread { applySystemBarTheme(isDark) }
        }

        @JavascriptInterface
        fun downloadBase64(dataUrl: String, filename: String, mimeType: String) {
            runOnUiThread { saveDataUrlToDownloads(dataUrl, filename, mimeType) }
        }

        @JavascriptInterface
        fun printPage() {
            runOnUiThread { triggerNativePrint() }
        }

        @JavascriptInterface
        fun vibrate(ms: Long) {
            runOnUiThread { triggerVibration(ms) }
        }

        @JavascriptInterface
        fun openServerSettings() {
            runOnUiThread { showServerUrlDialog() }
        }
    }
}
