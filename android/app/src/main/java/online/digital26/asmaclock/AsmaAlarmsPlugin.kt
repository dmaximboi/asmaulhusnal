package online.digital26.asmaclock

import android.Manifest
import android.annotation.SuppressLint
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.GeomagneticField
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.view.Surface
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import android.util.Base64
import java.io.File
import java.io.FileOutputStream
import org.json.JSONArray
import java.util.concurrent.Executor
import java.util.function.Consumer

@CapacitorPlugin(
    name = "AsmaAlarms",
    permissions = [
        Permission(
            alias = "notifications",
            strings = [Manifest.permission.POST_NOTIFICATIONS]
        ),
        Permission(
            alias = "fine",
            strings = [Manifest.permission.ACCESS_FINE_LOCATION]
        ),
        Permission(
            alias = "coarse",
            strings = [Manifest.permission.ACCESS_COARSE_LOCATION]
        )
    ]
)
class AsmaAlarmsPlugin : Plugin(), SensorEventListener {

    private var compassWanted = false
    private var compassLat = Double.NaN
    private var compassLng = Double.NaN
    private var lastHeadingMs = 0L
    private val gravity = FloatArray(3)
    private val magnetic = FloatArray(3)
    private var haveGravity = false
    private var haveMagnetic = false
    private val rotation = FloatArray(9)
    private val remapped = FloatArray(9)
    private val orientation = FloatArray(3)

    @PluginMethod
    fun schedule(call: PluginCall) {
        val arr = call.getArray("items") ?: JSONArray()
        ExactAlarmScheduler.replacePrayers(context, arr)
        call.resolve()
    }

    @PluginMethod
    fun stopAdhan(call: PluginCall) {
        context.stopService(Intent(context, AdhanPlayerService::class.java))
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun cancelAll(call: PluginCall) {
        ExactAlarmScheduler.cancelPrayers(context)
        call.resolve()
    }

    @PluginMethod
    fun getStatus(call: PluginCall) {
        call.resolve(statusObject())
    }

    @PluginMethod
    fun openUrl(call: PluginCall) {
        val raw = call.getString("url") ?: ""
        val uri = try {
            Uri.parse(raw)
        } catch (_: Exception) {
            null
        }
        if (uri == null || !AsmaWebViewClient.canOpenExternally(uri)) {
            call.reject("failed")
            return
        }
        if (AsmaWebViewClient.openExternally(context, uri)) call.resolve()
        else call.reject("unavailable")
    }

    @PluginMethod
    fun pushStore(call: PluginCall) {
        val json = call.getString("json") ?: ""
        AsmaStore.write(context, json)
        call.resolve()
    }

    @PluginMethod
    fun getDeviceInfo(call: PluginCall) {
        val result = JSObject()
        result.put("manufacturer", Build.MANUFACTURER.orEmpty().take(80))
        result.put("model", Build.MODEL.orEmpty().take(120))
        result.put("os", "Android")
        result.put("osVersion", Build.VERSION.RELEASE.orEmpty().take(80))
        result.put("androidApi", Build.VERSION.SDK_INT)
        call.resolve(result)
    }

    @PluginMethod
    fun saveCustomAdhan(call: PluginCall) {
        val encoded = call.getString("base64") ?: run { call.reject("Missing audio data"); return }
        if (encoded.length > 28 * 1024 * 1024) { call.reject("Audio file is too large"); return }
        try {
            val bytes = Base64.decode(encoded, Base64.DEFAULT)
            if (bytes.isEmpty() || bytes.size > 20 * 1024 * 1024) { call.reject("Audio file must be smaller than 20 MB"); return }
            val folder = File(context.filesDir, "adhan").apply { if (!exists() && !mkdirs()) throw IllegalStateException("Storage unavailable") }
            val target = File(folder, "my-adhan.audio")
            val temp = File(folder, "my-adhan.audio.tmp")
            FileOutputStream(temp).use { stream -> stream.write(bytes); stream.fd.sync() }
            if (target.exists() && !target.delete()) throw IllegalStateException("Could not replace saved Adhan")
            if (!temp.renameTo(target)) throw IllegalStateException("Could not save Adhan")
            AsmaStore.prefs(context).edit().putString("adhan_custom_path", target.absolutePath).apply()
            call.resolve(JSObject().put("ok", true).put("bytes", bytes.size))
        } catch (error: Exception) {
            call.reject(error.message ?: "Could not save custom Adhan")
        }
    }

    @PluginMethod
    fun savePremiumAdhan(call: PluginCall) {
        val id = call.getInt("id") ?: run { call.reject("Missing Adhan id"); return }
        if (id !in 1..8) { call.reject("Invalid Adhan id"); return }
        val encoded = call.getString("base64") ?: run { call.reject("Missing audio data"); return }
        if (encoded.length > 28 * 1024 * 1024) { call.reject("Audio file is too large"); return }
        try {
            val bytes = Base64.decode(encoded, Base64.DEFAULT)
            if (bytes.isEmpty() || bytes.size > 20 * 1024 * 1024) { call.reject("Audio file must be smaller than 20 MB"); return }
            val folder = File(context.filesDir, "adhan").apply { if (!exists() && !mkdirs()) throw IllegalStateException("Storage unavailable") }
            val target = File(folder, "premium-adhan-$id.audio")
            val temp = File(folder, "premium-adhan-$id.audio.tmp")
            FileOutputStream(temp).use { stream -> stream.write(bytes); stream.fd.sync() }
            if (target.exists() && !target.delete()) throw IllegalStateException("Could not replace saved Adhan")
            if (!temp.renameTo(target)) throw IllegalStateException("Could not save premium Adhan")
            call.resolve(JSObject().put("ok", true).put("id", id).put("bytes", bytes.size))
        } catch (error: Exception) {
            call.reject(error.message ?: "Could not save premium Adhan")
        }
    }

    @PluginMethod
    fun deletePremiumAdhan(call: PluginCall) {
        val id = call.getInt("id") ?: run { call.reject("Missing Adhan id"); return }
        if (id !in 1..8) { call.reject("Invalid Adhan id"); return }
        try {
            val folder = File(context.filesDir, "adhan")
            val target = File(folder, "premium-adhan-$id.audio")
            val temp = File(folder, "premium-adhan-$id.audio.tmp")
            if (target.exists() && !target.delete()) throw IllegalStateException("Could not remove saved Adhan")
            if (temp.exists()) temp.delete()
            val prefs = AsmaStore.prefs(context)
            val editor = prefs.edit()
            listOf("fajr", "dhuhr", "asr", "maghrib", "isha").forEach { prayer ->
                if (prefs.getString("adhan_prayer_$prayer", null) == "premium:$id") {
                    editor.putString("adhan_prayer_$prayer", "bundled:1")
                }
            }
            editor.apply()
            call.resolve(JSObject().put("ok", true).put("id", id))
        } catch (error: Exception) {
            call.reject(error.message ?: "Could not remove premium Adhan")
        }
    }

    @PluginMethod
    fun setPrayerAdhan(call: PluginCall) {
        val prayer = (call.getString("prayer") ?: "").lowercase()
        val selection = call.getString("selection") ?: ""
        if (prayer !in setOf("fajr", "dhuhr", "asr", "maghrib", "isha")) {
            call.reject("Invalid prayer"); return
        }
        if (!Regex("^(bundled:[123]|premium:[1-8]|custom)$").matches(selection)) {
            call.reject("Invalid Adhan selection"); return
        }
        AsmaStore.prefs(context).edit().putString("adhan_prayer_$prayer", selection).apply()
        call.resolve(JSObject().put("ok", true).put("prayer", prayer).put("selection", selection))
    }

    @PluginMethod
    fun setCustomAdhanEnabled(call: PluginCall) {
        val enabled = call.getBoolean("enabled", false) ?: false
        AsmaStore.prefs(context).edit().putBoolean("adhan_custom_enabled", enabled).apply()
        call.resolve(JSObject().put("ok", true).put("enabled", enabled))
    }

    @PluginMethod
    fun clearCustomAdhan(call: PluginCall) {
        val path = AsmaStore.prefs(context).getString("adhan_custom_path", null)
        if (!path.isNullOrBlank()) {
            val file = File(path)
            if (file.canonicalPath.startsWith(context.filesDir.canonicalPath + File.separator)) file.delete()
        }
        AsmaStore.prefs(context).edit().remove("adhan_custom_path").apply()
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun startCompass(call: PluginCall) {
        compassLat = call.getDouble("lat") ?: Double.NaN
        compassLng = call.getDouble("lng") ?: Double.NaN
        compassWanted = true
        call.resolve(JSObject().put("available", registerCompass()))
    }

    @PluginMethod
    fun stopCompass(call: PluginCall) {
        compassWanted = false
        unregisterCompass()
        call.resolve()
    }

    @PluginMethod
    fun pinWidget(call: PluginCall) {
        val mgr = AppWidgetManager.getInstance(context)
        val cn = ComponentName(context, ClockWidgetProvider::class.java)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && mgr.isRequestPinAppWidgetSupported) {
                val requested = mgr.requestPinAppWidget(cn, null, null)
                call.resolve(JSObject().put("ok", requested))
                return
            }
        } catch (_: Exception) { }
        call.resolve(JSObject().put("ok", false))
    }

    @PluginMethod
    fun refreshWidget(call: PluginCall) {
        ClockWidgetProvider.refreshAll(context)
        call.resolve(JSObject().put("ok", true))
    }

    @PluginMethod
    fun requestNotifications(call: PluginCall) {
        if (notificationsOn()) {
            call.resolve(JSObject().put("granted", true))
            return
        }
        if (Build.VERSION.SDK_INT >= 33) {
            val act = activity
            val asked = AsmaStore.prefs(context).getBoolean("asked_notif", false)
            val show = act?.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS) == true
            if (asked && !show && !notificationsOn()) {
                openAppSettings()
                call.resolve(JSObject().put("granted", false))
                return
            }
            AsmaStore.prefs(context).edit().putBoolean("asked_notif", true).apply()
            requestPermissionForAlias("notifications", call, "onNotifPerm")
            return
        }
        openAppSettings()
        call.resolve(JSObject().put("granted", notificationsOn()))
    }

    @PermissionCallback
    fun onNotifPerm(call: PluginCall) {
        call.resolve(JSObject().put("granted", notificationsOn()))
    }

    @PluginMethod
    fun getLocation(call: PluginCall) {
        if (hasLocation()) {
            readLocation(call)
            return
        }
        requestPermissionForAlias("fine", call, "onLocFine")
    }

    @PermissionCallback
    fun onLocFine(call: PluginCall) {
        if (hasLocation()) {
            readLocation(call)
            return
        }
        requestPermissionForAlias("coarse", call, "onLocCoarse")
    }

    @PermissionCallback
    fun onLocCoarse(call: PluginCall) {
        if (hasLocation()) readLocation(call)
        else {
            val act = activity
            val show = act?.shouldShowRequestPermissionRationale(Manifest.permission.ACCESS_COARSE_LOCATION) == true
            if (!show) openAppSettings()
            call.reject("denied")
        }
    }

    @PluginMethod
    fun showFastNotice(call: PluginCall) {
        val notice = Intent(context, FastNoticeService::class.java)
        notice.putExtra(ExactAlarmScheduler.EXTRA_TITLE, call.getString("title") ?: "")
        notice.putExtra(ExactAlarmScheduler.EXTRA_BODY, call.getString("body") ?: "")
        notice.putExtra(ExactAlarmScheduler.EXTRA_SPEAK, call.getString("speak") ?: "")
        notice.putExtra(ExactAlarmScheduler.EXTRA_SHARE, call.getString("share") ?: "")
        notice.putExtra(ExactAlarmScheduler.EXTRA_LANG, call.getString("lang") ?: "en")
        notice.putExtra(ExactAlarmScheduler.EXTRA_STAY, call.getBoolean("stay", true) ?: true)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(notice)
            } else {
                context.startService(notice)
            }
            call.resolve()
        } catch (e: Exception) {
            call.reject(e.message ?: "notice failed")
        }
    }

    @PluginMethod
    fun requestOverlay(call: PluginCall) {
        IslandOverlayService.prefs(context).edit().putBoolean(IslandOverlayService.KEY_WANT, true).apply()
        val granted = Settings.canDrawOverlays(context)
        if (!granted) {
            try {
                activity?.startActivity(
                    Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).setData(
                        Uri.parse("package:" + context.packageName)
                    )
                )
            } catch (_: Exception) { }
        }
        call.resolve(JSObject().put("granted", granted))
    }

    @PluginMethod
    fun startIsland(call: PluginCall) {
        IslandOverlayService.prefs(context).edit().putBoolean(IslandOverlayService.KEY_WANT, true).apply()
        if (!Settings.canDrawOverlays(context)) {
            try {
                activity?.startActivity(
                    Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).setData(
                        Uri.parse("package:" + context.packageName)
                    )
                )
            } catch (_: Exception) { }
            call.reject("overlay")
            return
        }
        IslandOverlayService.start(context)
        call.resolve(statusObject())
    }

    @PluginMethod
    fun stopIsland(call: PluginCall) {
        IslandOverlayService.prefs(context).edit().putBoolean(IslandOverlayService.KEY_WANT, false).apply()
        IslandOverlayService.stop(context)
        call.resolve(statusObject())
    }

    @PluginMethod
    fun requestReady(call: PluginCall) {
        val act = activity
        if (act != null && Build.VERSION.SDK_INT >= 33) {
            val granted = ContextCompat.checkSelfPermission(act, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
            if (!granted) {
                requestPermissionForAlias("notifications", call, "onReadyNotif")
                return
            }
        }
        openReadyScreens()
        call.resolve(statusObject())
    }

    @PermissionCallback
    fun onReadyNotif(call: PluginCall) {
        openReadyScreens()
        call.resolve(statusObject())
    }

    private fun openReadyScreens() {
        val act = activity
        if (!ExactAlarmScheduler.canScheduleExact(context) && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                act?.startActivity(
                    Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM).setData(
                        Uri.parse("package:" + context.packageName)
                    )
                )
            } catch (_: Exception) { }
        }
        val pm = context.getSystemService(android.content.Context.POWER_SERVICE) as PowerManager
        if (!pm.isIgnoringBatteryOptimizations(context.packageName)) {
            try {
                act?.startActivity(
                    Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).setData(
                        Uri.parse("package:" + context.packageName)
                    )
                )
            } catch (_: Exception) { }
        }
    }

    private fun openAppSettings() {
        try {
            activity?.startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).setData(
                    Uri.parse("package:" + context.packageName)
                )
            )
        } catch (_: Exception) { }
    }

    private fun notificationsOn(): Boolean {
        if (!NotificationManagerCompat.from(context).areNotificationsEnabled()) return false
        if (Build.VERSION.SDK_INT < 33) return true
        return ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
            PackageManager.PERMISSION_GRANTED
    }

    private fun hasLocation(): Boolean {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) ==
            PackageManager.PERMISSION_GRANTED
    }

    @SuppressLint("MissingPermission")
    private fun readLocation(call: PluginCall) {
        val lm = context.getSystemService(android.content.Context.LOCATION_SERVICE) as LocationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && !lm.isLocationEnabled) {
            try {
                activity?.startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
            } catch (_: Exception) { }
            call.reject("off")
            return
        }
        val last = listOf(
            LocationManager.NETWORK_PROVIDER,
            LocationManager.GPS_PROVIDER,
            LocationManager.PASSIVE_PROVIDER
        ).mapNotNull {
            try {
                lm.getLastKnownLocation(it)
            } catch (_: Exception) {
                null
            }
        }.maxByOrNull { it.time }
        if (last != null && System.currentTimeMillis() - last.time < 15 * 60 * 1000L) {
            call.resolve(coords(last))
            return
        }
        val providers = mutableListOf<String>()
        if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) providers.add(LocationManager.NETWORK_PROVIDER)
        if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) providers.add(LocationManager.GPS_PROVIDER)
        if (providers.isEmpty()) {
            if (last != null) {
                call.resolve(coords(last))
                return
            }
            try {
                activity?.startActivity(Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS))
            } catch (_: Exception) { }
            call.reject("off")
            return
        }
        val handler = Handler(Looper.getMainLooper())
        var done = false
        val finish: (Location?) -> Unit = { loc ->
            if (!done) {
                done = true
                if (loc != null) call.resolve(coords(loc))
                else if (last != null) call.resolve(coords(last))
                else call.reject("timeout")
            }
        }
        val listener = object : LocationListener {
            override fun onLocationChanged(location: Location) {
                handler.removeCallbacksAndMessages(null)
                try {
                    lm.removeUpdates(this)
                } catch (_: Exception) { }
                finish(location)
            }
        }
        handler.postDelayed({
            try {
                lm.removeUpdates(listener)
            } catch (_: Exception) { }
            finish(null)
        }, 20000)
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val exec: Executor = ContextCompat.getMainExecutor(context)
                val cancel = CancellationSignal()
                handler.postDelayed({ cancel.cancel() }, 18000)
                val cb = Consumer<Location?> { loc -> finish(loc) }
                lm.getCurrentLocation(providers[0], cancel, exec, cb)
            } else {
                lm.requestLocationUpdates(providers[0], 0L, 0f, listener, Looper.getMainLooper())
            }
        } catch (e: Exception) {
            handler.removeCallbacksAndMessages(null)
            if (last != null) call.resolve(coords(last))
            else call.reject(e.message ?: "location failed")
        }
    }

    private fun coords(loc: Location): JSObject {
        val o = JSObject()
        o.put("lat", loc.latitude)
        o.put("lng", loc.longitude)
        return o
    }

    override fun handleOnPause() {
        super.handleOnPause()
        unregisterCompass()
    }

    override fun handleOnResume() {
        super.handleOnResume()
        if (IslandOverlayService.prefs(context).getBoolean(IslandOverlayService.KEY_WANT, false) &&
            Settings.canDrawOverlays(context)
        ) {
            IslandOverlayService.start(context)
        }
        if (ClockWidgetProvider.ids(context).isNotEmpty()) {
            ClockWidgetProvider.refreshAll(context)
        }
        if (compassWanted) registerCompass()
    }

    override fun handleOnDestroy() {
        compassWanted = false
        unregisterCompass()
        super.handleOnDestroy()
    }

    private fun registerCompass(): Boolean {
        val sm = context.getSystemService(android.content.Context.SENSOR_SERVICE) as? SensorManager
            ?: return false
        unregisterCompass()
        val rotationVector = sm.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR)
        if (rotationVector != null) {
            val registered = sm.registerListener(this, rotationVector, SensorManager.SENSOR_DELAY_GAME)
            if (registered) return true
            unregisterCompass()
            return false
        }
        val acc = sm.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        val mag = sm.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD)
        if (acc == null || mag == null) return false
        val gravityRegistered = sm.registerListener(this, acc, SensorManager.SENSOR_DELAY_GAME)
        val magneticRegistered = sm.registerListener(this, mag, SensorManager.SENSOR_DELAY_GAME)
        if (gravityRegistered && magneticRegistered) return true
        unregisterCompass()
        return false
    }

    private fun unregisterCompass() {
        haveGravity = false
        haveMagnetic = false
        try {
            val sm = context.getSystemService(android.content.Context.SENSOR_SERVICE) as? SensorManager
            sm?.unregisterListener(this)
        } catch (_: Exception) { }
    }

    override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) { }

    override fun onSensorChanged(event: SensorEvent?) {
        if (!compassWanted || event == null) return
        when (event.sensor.type) {
            Sensor.TYPE_ROTATION_VECTOR -> {
                SensorManager.getRotationMatrixFromVector(rotation, event.values)
                emitHeading()
            }
            Sensor.TYPE_ACCELEROMETER -> {
                System.arraycopy(event.values, 0, gravity, 0, 3)
                haveGravity = true
                if (haveMagnetic && SensorManager.getRotationMatrix(rotation, null, gravity, magnetic)) {
                    emitHeading()
                }
            }
            Sensor.TYPE_MAGNETIC_FIELD -> {
                System.arraycopy(event.values, 0, magnetic, 0, 3)
                haveMagnetic = true
                if (haveGravity && SensorManager.getRotationMatrix(rotation, null, gravity, magnetic)) {
                    emitHeading()
                }
            }
        }
    }

    private fun emitHeading() {
        val now = System.currentTimeMillis()
        if (now - lastHeadingMs < 80L) return
        lastHeadingMs = now
        val rotationIndex = screenRotation()
        val xAxis: Int
        val yAxis: Int
        when (rotationIndex) {
            Surface.ROTATION_90 -> {
                xAxis = SensorManager.AXIS_Y
                yAxis = SensorManager.AXIS_MINUS_X
            }
            Surface.ROTATION_180 -> {
                xAxis = SensorManager.AXIS_MINUS_X
                yAxis = SensorManager.AXIS_MINUS_Y
            }
            Surface.ROTATION_270 -> {
                xAxis = SensorManager.AXIS_MINUS_Y
                yAxis = SensorManager.AXIS_X
            }
            else -> {
                xAxis = SensorManager.AXIS_X
                yAxis = SensorManager.AXIS_Y
            }
        }
        SensorManager.remapCoordinateSystem(rotation, xAxis, yAxis, remapped)
        SensorManager.getOrientation(remapped, orientation)
        var heading = Math.toDegrees(orientation[0].toDouble())
        if (!compassLat.isNaN() && !compassLng.isNaN()) {
            try {
                val field = GeomagneticField(
                    compassLat.toFloat(),
                    compassLng.toFloat(),
                    0f,
                    System.currentTimeMillis()
                )
                heading += field.declination.toDouble()
            } catch (_: Exception) { }
        }
        heading = (heading + 360.0) % 360.0
        val payload = JSObject()
        payload.put("heading", heading)
        notifyListeners("heading", payload)
    }

    private fun screenRotation(): Int {
        return try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                activity?.display?.rotation ?: Surface.ROTATION_0
            } else {
                @Suppress("DEPRECATION")
                activity?.windowManager?.defaultDisplay?.rotation ?: Surface.ROTATION_0
            }
        } catch (_: Exception) {
            Surface.ROTATION_0
        }
    }

    private fun statusObject(): JSObject {
        val o = JSObject()
        o.put("exact", ExactAlarmScheduler.canScheduleExact(context))
        val pm = context.getSystemService(android.content.Context.POWER_SERVICE) as PowerManager
        o.put("battery", pm.isIgnoringBatteryOptimizations(context.packageName))
        o.put("notif", notificationsOn())
        o.put("location", hasLocation())
        o.put("overlay", Settings.canDrawOverlays(context))
        o.put("island", IslandOverlayService.prefs(context).getBoolean(IslandOverlayService.KEY, false))
        o.put("widget", ClockWidgetProvider.ids(context).isNotEmpty())
        return o
    }
}
