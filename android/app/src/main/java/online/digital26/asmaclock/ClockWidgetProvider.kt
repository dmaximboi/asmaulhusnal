package online.digital26.asmaclock

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.os.Build
import android.util.Log
import android.widget.RemoteViews

class ClockWidgetProvider : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        paint(context, manager, ids)
        keepFresh(context)
    }

    override fun onEnabled(context: Context) {
        keepFresh(context)
    }

    override fun onDisabled(context: Context) {
        WidgetTickService.stop(context)
        cancelAlarm(context)
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: ""
        if (action == ACTION_TICK || action == Intent.ACTION_TIME_CHANGED ||
            action == Intent.ACTION_TIMEZONE_CHANGED || action == Intent.ACTION_DATE_CHANGED
        ) {
            refreshAll(context)
            return
        }
        super.onReceive(context, intent)
    }

    companion object {
        const val ACTION_TICK = "online.digital26.asmaclock.WIDGET_TICK"
        private const val TAG = "AsmaClockWidget"
        private const val ALARM_CODE = 2711

        fun ids(ctx: Context): IntArray {
            val mgr = AppWidgetManager.getInstance(ctx)
            return mgr.getAppWidgetIds(ComponentName(ctx, ClockWidgetProvider::class.java))
        }

        fun refreshAll(ctx: Context) {
            val list = ids(ctx)
            if (list.isEmpty()) {
                WidgetTickService.stop(ctx)
                cancelAlarm(ctx)
                return
            }
            paint(ctx, AppWidgetManager.getInstance(ctx), list)
            keepFresh(ctx)
        }

        fun keepFresh(ctx: Context) {
            if (ids(ctx).isEmpty()) return
            // Home-screen widgets are not allowed to depend on a permanently running
            // foreground service. Stop one left by an older app build, then refresh
            // immediately through onUpdate and on a minute alarm.
            WidgetTickService.stop(ctx)
            scheduleAlarm(ctx)
        }

        fun paint(ctx: Context, manager: AppWidgetManager, ids: IntArray) {
            val now = java.util.Calendar.getInstance()
            var h24 = false
            var lang = "en"
            var dialScale = 100
            try {
                val raw = AsmaStore.read(ctx)
                if (raw.isNotEmpty()) {
                    val o = org.json.JSONObject(raw)
                    h24 = o.optBoolean("h24", false)
                    lang = o.optString("lang", "en")
                    if (lang.isEmpty()) lang = "en"
                    dialScale = o.optInt("widgetClockScale", 100).coerceIn(65, 100)
                }
            } catch (error: Exception) {
                Log.e(TAG, "Widget settings could not be read: " + error.javaClass.simpleName)
            }
            val date = WidgetCopy.dateLine(now)
            val time = WidgetCopy.timeLine(now, h24)
            val dua = WidgetDuas.pick(now)
            val dial = drawDial(dialScale)
            ids.forEach { id ->
                try {
                    val views = RemoteViews(ctx.packageName, R.layout.widget_clock)
                    if (dial != null) views.setImageViewBitmap(R.id.widget_dial, dial)
                    views.setTextViewText(R.id.widget_date, date)
                    views.setTextViewText(R.id.widget_digital, time)
                    views.setTextViewText(R.id.widget_daily_label, WidgetDuas.label(lang))
                    views.setTextViewText(R.id.widget_daily_ar, dua.ar)
                    views.setTextViewText(R.id.widget_daily_src, dua.src)
                    val open = Intent(ctx, MainActivity::class.java)
                    open.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
                    var flags = PendingIntent.FLAG_UPDATE_CURRENT
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        flags = flags or PendingIntent.FLAG_IMMUTABLE
                    }
                    views.setOnClickPendingIntent(
                        R.id.widget_root,
                        PendingIntent.getActivity(ctx, 40 + id, open, flags)
                    )
                    manager.updateAppWidget(id, views)
                } catch (error: Exception) {
                    Log.e(TAG, "Widget " + id + " could not be painted: " + error.javaClass.simpleName + ": " + error.message)
                }
            }
        }

        private fun drawDial(scalePercent: Int): Bitmap? {
            return try {
                val base = try {
                    NamesDialBitmap.draw(sizePx = 360)
                } catch (error: Exception) {
                    Log.e(TAG, "Names dial could not be drawn: " + error.javaClass.simpleName)
                    NamesDialBitmap.draw(sizePx = 240)
                }
                val output = Bitmap.createBitmap(base.width, base.height, Bitmap.Config.ARGB_8888)
                val scale = scalePercent.coerceIn(65, 100) / 100f
                val width = base.width * scale
                val height = base.height * scale
                val left = (base.width - width) / 2f
                val top = (base.height - height) / 2f
                val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
                Canvas(output).drawBitmap(base, null, RectF(left, top, left + width, top + height), paint)
                if (base !== output && !base.isRecycled) base.recycle()
                output
            } catch (error: Exception) {
                Log.e(TAG, "Scaled names dial could not be drawn: " + error.javaClass.simpleName)
                null
            }
        }

        private fun alarmIntent(ctx: Context): PendingIntent {
            val intent = Intent(ctx, ClockWidgetProvider::class.java).setAction(ACTION_TICK)
            var flags = PendingIntent.FLAG_UPDATE_CURRENT
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags = flags or PendingIntent.FLAG_IMMUTABLE
            }
            return PendingIntent.getBroadcast(ctx, ALARM_CODE, intent, flags)
        }

        private fun scheduleAlarm(ctx: Context) {
            try {
                val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                val at = System.currentTimeMillis() + 60_000L
                val pending = alarmIntent(ctx)
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, at, pending)
                }
            } catch (error: Exception) {
                Log.e(TAG, "Widget refresh alarm could not be set: " + error.javaClass.simpleName)
            }
        }

        private fun cancelAlarm(ctx: Context) {
            try {
                val am = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
                am.cancel(alarmIntent(ctx))
            } catch (error: Exception) {
                Log.e(TAG, "Widget refresh alarm could not be cancelled: " + error.javaClass.simpleName)
            }
        }
    }
}
