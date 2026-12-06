package online.digital26.asmaclock

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.PorterDuff
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.TextView
import androidx.core.app.NotificationCompat
import kotlin.math.min

class IslandOverlayService : Service() {
    private var host: FrameLayout? = null
    private var pill: View? = null
    private var pillTime: TextView? = null
    private var pillSky: ImageView? = null
    private var pillStop: TextView? = null
    private var adhanOn = false
    private var web: WebView? = null
    private var params: WindowManager.LayoutParams? = null
    private var wake: PowerManager.WakeLock? = null
    private var expanded = false
    private val main = Handler(Looper.getMainLooper())
    private val pillTick = object : Runnable {
        override fun run() {
            paintPill()
            main.postDelayed(this, 1000)
        }
    }
    private val holdRun = Runnable {
        if (adhanOn) {
            armHold()
            return@Runnable
        }
        web?.evaluateJavascript(
            "if(window.__island&&window.__island.collapse)window.__island.collapse();",
            null
        )
        closeWeb()
    }
    private val loadWait = Runnable {
        if (web != null && !expanded) {
            showWeb()
            web?.evaluateJavascript(
                "if(window.__island&&window.__island.expand)window.__island.expand(0);",
                null
            )
        }
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        live = this
        ensureChannel()
        val n = notice()
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(NOTIF, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
            startForeground(NOTIF, n)
        }
        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return
        }
        attachPill()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            prefs(this).edit().putBoolean(KEY, false).apply()
            stopSelf()
            return START_NOT_STICKY
        }
        prefs(this).edit().putBoolean(KEY, true).apply()
        if (host == null && Settings.canDrawOverlays(this)) attachPill()
        return START_STICKY
    }

    override fun onDestroy() {
        if (live === this) live = null
        main.removeCallbacks(pillTick)
        detach()
        super.onDestroy()
    }

    private fun attachPill() {
        val wm = getSystemService(WINDOW_SERVICE) as WindowManager
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }
        val p = WindowManager.LayoutParams(
            dp(176),
            dp(48),
            type,
            collapsedFlags(),
            PixelFormat.TRANSLUCENT
        )
        p.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        p.y = dp(16)
        p.x = 0
        params = p
        val box = object : FrameLayout(this) {
            override fun dispatchTouchEvent(ev: MotionEvent): Boolean {
                if (ev.actionMasked == MotionEvent.ACTION_DOWN && expanded) armHold()
                return super.dispatchTouchEvent(ev)
            }
        }
        box.setBackgroundColor(Color.TRANSPARENT)
        box.isClickable = true
        box.setOnClickListener { if (!expanded) openExpanded() }
        val pillView = LayoutInflater.from(this).inflate(R.layout.island_pill, box, false)
        pillView.isClickable = true
        pillView.setOnClickListener { openExpanded() }
        box.addView(
            pillView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        host = box
        pill = pillView
        pillTime = pillView.findViewById(R.id.island_pill_time)
        pillSky = pillView.findViewById(R.id.island_pill_sky)
        pillStop = pillView.findViewById(R.id.island_pill_stop)
        pillStop?.setOnClickListener {
            stopService(Intent(this, AdhanPlayerService::class.java))
            setAdhanUi(false)
        }
        try {
            wm.addView(box, p)
            paintPill()
            applySize("c", 0)
            main.removeCallbacks(pillTick)
            main.post(pillTick)
        } catch (_: Exception) {
            host = null
            stopSelf()
        }
    }

    private fun storeObj(): org.json.JSONObject? {
        return try {
            val raw = AsmaStore.read(this)
            if (raw.isEmpty()) null else org.json.JSONObject(raw)
        } catch (_: Exception) {
            null
        }
    }

    private fun shiftAmt(): Float {
        val n = storeObj()?.optInt("islandShift", 0) ?: 0
        return (n / 100f).coerceIn(-1f, 1f)
    }

    private fun paintPill() {
        val tv = pillTime ?: return
        val now = java.util.Calendar.getInstance()
        val j = storeObj()
        val h24 = j?.optBoolean("h24", false) ?: false
        tv.text = WidgetCopy.timeLineClock(now, h24)
        val hour = now.get(java.util.Calendar.HOUR_OF_DAY)
        val sky = pillSky
        if (sky != null) {
            sky.setImageResource(if (hour >= 6 && hour < 18) R.drawable.ic_island_sun else R.drawable.ic_island_moon)
        }
        val th = themeOf(j?.optString("islandTheme", "black") ?: "black")
        tv.setTextColor(th.fg)
        sky?.setColorFilter(th.fg, PorterDuff.Mode.SRC_IN)
        val g = GradientDrawable()
        g.cornerRadius = dp(19).toFloat()
        g.setColor(th.bg)
        g.setStroke(dp(1), th.line)
        pill?.background = g
        setAdhanUi(adhanOn)
    }

    private fun setAdhanUi(on: Boolean) {
        adhanOn = on
        pillStop?.visibility = if (on && !expanded) View.VISIBLE else View.GONE
        if (on) {
            if (!expanded) openExpanded()
            web?.evaluateJavascript(
                "if(window.__island&&window.__island.alertAdhan)window.__island.alertAdhan();",
                null
            )
        }
    }

    private fun openExpanded() {
        if (web != null) {
            showWeb()
            web?.evaluateJavascript(
                "if(window.__island&&window.__island.expand)window.__island.expand(0);",
                null
            )
            return
        }
        val box = host ?: return
        val view = WebView(this)
        view.setBackgroundColor(Color.TRANSPARENT)
        view.setLayerType(View.LAYER_TYPE_NONE, null)
        val s = view.settings
        s.javaScriptEnabled = true
        s.domStorageEnabled = true
        s.allowFileAccess = true
        s.allowContentAccess = false
        s.mediaPlaybackRequiresUserGesture = true
        s.cacheMode = WebSettings.LOAD_NO_CACHE
        s.blockNetworkImage = true
        s.blockNetworkLoads = true
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.JELLY_BEAN) {
            @Suppress("DEPRECATION")
            s.allowFileAccessFromFileURLs = false
            @Suppress("DEPRECATION")
            s.allowUniversalAccessFromFileURLs = false
        }
        view.addJavascriptInterface(Bridge(), "AsmaBridge")
        view.webViewClient = object : WebViewClient() {
            private fun assetOk(url: String?): Boolean {
                if (url.isNullOrBlank()) return false
                return try {
                    val uri = Uri.parse(url)
                    if (uri.scheme != "file" || !uri.authority.isNullOrEmpty()) return false
                    val assetPath = uri.path ?: return false
                    assetPath.startsWith("/android_asset/public/") &&
                        assetPath.split('/').none { it == "." || it == ".." }
                } catch (_: Exception) {
                    false
                }
            }

            override fun shouldOverrideUrlLoading(v: WebView?, url: String?): Boolean {
                return !assetOk(url)
            }

            override fun shouldOverrideUrlLoading(v: WebView?, req: android.webkit.WebResourceRequest?): Boolean {
                return !assetOk(req?.url?.toString())
            }

            override fun onPageFinished(v: WebView?, url: String?) {
                if (!assetOk(url)) return
                main.removeCallbacks(loadWait)
                injectStore(AsmaStore.read(this@IslandOverlayService))
                v?.evaluateJavascript(
                    if (adhanOn) "if(window.__island&&window.__island.alertAdhan)window.__island.alertAdhan();"
                    else "if(window.__island&&window.__island.expand)window.__island.expand(0);",
                    null
                )
                showWeb()
            }
        }
        view.visibility = View.GONE
        box.addView(
            view,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )
        web = view
        view.loadUrl("file:///android_asset/public/island.html")
        main.removeCallbacks(loadWait)
        main.postDelayed(loadWait, 1600)
    }

    private fun armHold() {
        main.removeCallbacks(holdRun)
        main.postDelayed(holdRun, 3500)
    }

    @Suppress("DEPRECATION")
    private fun lockscreenFlags(): Int {
        return WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
    }

    private fun collapsedFlags(): Int {
        return WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
            lockscreenFlags()
    }

    private fun expandedFlags(): Int {
        return WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
            WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
            WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
            WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS or
            lockscreenFlags()
    }

    private fun showWeb() {
        expanded = true
        pill?.visibility = View.GONE
        web?.visibility = View.VISIBLE
        applySize("e", 0)
        armHold()
    }

    private fun closeWeb() {
        main.removeCallbacks(holdRun)
        main.removeCallbacks(loadWait)
        if (!expanded && (web == null || web?.visibility != View.VISIBLE)) {
            applySize("c", 0)
            return
        }
        expanded = false
        val box = host
        val view = web
        web = null
        if (view != null && box != null) {
            try {
                box.removeView(view)
            } catch (_: Exception) { }
            view.destroy()
        }
        pill?.visibility = View.VISIBLE
        applySize("c", 0)
        paintPill()
    }

    private fun detach() {
        main.removeCallbacks(pillTick)
        val wm = getSystemService(WINDOW_SERVICE) as WindowManager
        val box = host
        host = null
        pill = null
        pillTime = null
        pillSky = null
        pillStop = null
        adhanOn = false
        val view = web
        web = null
        if (view != null) {
            try {
                view.destroy()
            } catch (_: Exception) { }
        }
        expanded = false
        main.removeCallbacks(holdRun)
        main.removeCallbacks(loadWait)
        if (box != null) {
            try {
                wm.removeView(box)
            } catch (_: Exception) { }
        }
        try {
            wake?.release()
        } catch (_: Exception) { }
        wake = null
    }

    private fun applySize(mode: String, page: Int) {
        val p = params ?: return
        val box = host ?: return
        val maxW = resources.displayMetrics.widthPixels - dp(16)
        when (mode) {
            "c" -> {
                p.width = dp(176)
                p.height = dp(43)
                p.flags = collapsedFlags()
            }
            "al" -> {
                p.width = min(maxW, dp(448))
                p.height = dp(210)
                p.flags = expandedFlags()
            }
            else -> {
                p.width = min(maxW, dp(428))
                p.height = when (page) {
                    1 -> dp(281)
                    2 -> dp(203)
                    3 -> dp(194)
                    else -> dp(162)
                }
                p.flags = expandedFlags()
            }
        }
        val max = (resources.displayMetrics.widthPixels - p.width) / 2
        p.x = (shiftAmt() * max).toInt()
        p.y = dp(16)
        p.gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        try {
            (getSystemService(WINDOW_SERVICE) as WindowManager).updateViewLayout(box, p)
        } catch (_: Exception) { }
    }

    private fun dp(v: Int): Int {
        return (v * resources.displayMetrics.density).toInt()
    }

    private fun notice() = NotificationCompat.Builder(this, CHANNEL)
        .setSmallIcon(R.drawable.ic_notify)
        .setContentTitle(getString(R.string.island_notif_title))
        .setContentText(getString(R.string.island_notif_body))
        .setOngoing(true)
        .setContentIntent(
            PendingIntent.getActivity(
                this,
                41,
                Intent(this, MainActivity::class.java),
                pendingFlags()
            )
        )
        .addAction(
            0,
            getString(R.string.island_stop),
            PendingIntent.getService(
                this,
                42,
                Intent(this, IslandOverlayService::class.java).setAction(ACTION_STOP),
                pendingFlags()
            )
        )
        .build()

    private fun pendingFlags(): Int {
        var flags = PendingIntent.FLAG_UPDATE_CURRENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags = flags or PendingIntent.FLAG_IMMUTABLE
        }
        return flags
    }

    private fun ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = getSystemService(NotificationManager::class.java)
        val ch = NotificationChannel(
            CHANNEL,
            getString(R.string.island_channel),
            NotificationManager.IMPORTANCE_LOW
        )
        ch.setShowBadge(false)
        nm.createNotificationChannel(ch)
    }

    inner class Bridge {
        @JavascriptInterface
        fun ignore(v: Boolean) { }

        @JavascriptInterface
        fun show() {
            main.post { showWeb() }
        }

        @JavascriptInterface
        fun openApp() {
            val i = Intent(this@IslandOverlayService, MainActivity::class.java)
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            startActivity(i)
        }

        @JavascriptInterface
        fun stopAdhan() {
            main.post {
                stopService(Intent(this@IslandOverlayService, AdhanPlayerService::class.java))
            }
        }

        @JavascriptInterface
        fun holdAwake(on: Boolean) {
            main.post {
                if (on) {
                    if (wake == null) {
                        val pm = getSystemService(POWER_SERVICE) as PowerManager
                        wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "asma:island")
                        wake?.acquire(10 * 60 * 1000L)
                    }
                } else {
                    try {
                        wake?.release()
                    } catch (_: Exception) { }
                    wake = null
                }
            }
        }

        @JavascriptInterface
        fun resize(mode: String, page: Int) {
            main.post {
                if (mode == "c") {
                    if (!adhanOn) closeWeb()
                } else {
                    if (!expanded) showWeb()
                    applySize(mode, page)
                }
            }
        }

        @JavascriptInterface
        fun storeJson(): String {
            return AsmaStore.read(this@IslandOverlayService)
        }
    }

    private fun injectStore(json: String) {
        val view = web ?: return
        if (json.isEmpty()) return
        val quoted = org.json.JSONObject.quote(json)
        view.evaluateJavascript(
            "(function(){try{var j=$quoted;window.__ASMA_STORE=JSON.parse(j);try{localStorage.setItem('asma.v1',j);}catch(e){}if(window.__islandReload)window.__islandReload();}catch(e){}})();",
            null
        )
    }

    companion object {
        const val ACTION_STOP = "online.digital26.asmaclock.STOP_ISLAND"
        const val CHANNEL = "asma-island"
        const val NOTIF = 2704
        const val PREFS = "asma_island"
        const val KEY = "on"
        const val KEY_WANT = "want"
        private var live: IslandOverlayService? = null

        fun prefs(ctx: Context) = ctx.getSharedPreferences(PREFS, MODE_PRIVATE)

        fun start(ctx: Context) {
            if (!Settings.canDrawOverlays(ctx)) return
            val i = Intent(ctx, IslandOverlayService::class.java)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(i)
            } else {
                ctx.startService(i)
            }
        }

        fun stop(ctx: Context) {
            ctx.stopService(Intent(ctx, IslandOverlayService::class.java))
            prefs(ctx).edit().putBoolean(KEY, false).apply()
        }

        fun notifyAdhan(ctx: Context, playing: Boolean) {
            val svc = live ?: return
            svc.main.post { svc.setAdhanUi(playing) }
        }

        fun pushStore(ctx: Context, json: String) {
            live?.main?.post {
                val svc = live ?: return@post
                svc.injectStore(json)
                svc.paintPill()
                svc.applySize(if (svc.expanded) "e" else "c", 0)
            }
        }

        data class Theme(val bg: Int, val line: Int, val fg: Int)

        fun themeOf(id: String): Theme {
            return when (id) {
                "navy" -> Theme(Color.parseColor("#061428"), Color.parseColor("#1a3355"), Color.parseColor("#e8f0ff"))
                "gold" -> Theme(Color.parseColor("#1a1404"), Color.parseColor("#5c4a12"), Color.parseColor("#f8efd0"))
                "orange" -> Theme(Color.parseColor("#1a0c04"), Color.parseColor("#5c2e12"), Color.parseColor("#fde8d8"))
                "teal" -> Theme(Color.parseColor("#041614"), Color.parseColor("#14524a"), Color.parseColor("#dff7f3"))
                "coffee" -> Theme(Color.parseColor("#1a100c"), Color.parseColor("#4a3228"), Color.parseColor("#f3e6d8"))
                "chocolate" -> Theme(Color.parseColor("#140a08"), Color.parseColor("#3d2218"), Color.parseColor("#f0ddd0"))
                "forest" -> Theme(Color.parseColor("#08140c"), Color.parseColor("#1e3d28"), Color.parseColor("#e4f5e8"))
                "plum" -> Theme(Color.parseColor("#140814"), Color.parseColor("#3d1e3d"), Color.parseColor("#f6e8f8"))
                "wine" -> Theme(Color.parseColor("#14060a"), Color.parseColor("#4a1824"), Color.parseColor("#fde8ee"))
                else -> Theme(Color.parseColor("#070707"), Color.parseColor("#2a2a28"), Color.parseColor("#f4f4f1"))
            }
        }
    }
}
