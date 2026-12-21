package online.digital26.asmaclock

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import java.io.File
import androidx.core.app.NotificationCompat

class AdhanPlayerService : Service() {
    private var player: MediaPlayer? = null
    private var wake: PowerManager.WakeLock? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        if (intent?.action == ACTION_STOP) {
            stopForeground(true)
            stopSelf()
            return START_NOT_STICKY
        }
        ensureChannel(this)
        val test = intent?.getBooleanExtra(ExactAlarmScheduler.EXTRA_TEST, false) == true
        val key = intent?.getStringExtra(ExactAlarmScheduler.EXTRA_KEY) ?: if (test) "test" else "isha"
        val title = intent?.getStringExtra(ExactAlarmScheduler.EXTRA_TITLE)
            ?: getString(R.string.alarm_notif_title)
        val body = intent?.getStringExtra(ExactAlarmScheduler.EXTRA_BODY)
            ?: getString(if (test) R.string.alarm_notif_body else R.string.adhan_notif_body)
        val notifId = if (test) NOTIF_TEST else NOTIF_ADHAN
        val notif = buildNotif(title, body, test, key)
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(notifId, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
            } else {
                startForeground(notifId, notif)
            }
        } catch (_: Exception) {
            try {
                startForeground(notifId, notif)
            } catch (_: Exception) {
                stopSelf()
                return START_NOT_STICKY
            }
        }
        play(if (test) "test" else key)
        if (!test) IslandOverlayService.notifyAdhan(this, true)
        return START_NOT_STICKY
    }

    private fun play(key: String) {
        releasePlayer()
        try {
            val mp = MediaPlayer()
            mp.setAudioAttributes(
                AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            )
            val prefs = AsmaStore.prefs(this)
            val selection = prefs.getString("adhan_prayer_$key", null)
            val premiumId = selection?.takeIf { it.startsWith("premium:") }?.substringAfter(":")?.toIntOrNull()
            val premiumFile = premiumId?.takeIf { it in 1..8 }?.let { File(filesDir, "adhan/premium-adhan-$it.audio") }
            val customEnabled = selection == "custom" || (selection == null && prefs.getBoolean("adhan_custom_enabled", false))
            val customPath = if (customEnabled) prefs.getString("adhan_custom_path", null) else null
            val customFile = customPath?.let { File(it) }
            val selectedFile = when {
                premiumFile != null -> premiumFile
                customFile != null -> customFile
                else -> null
            }
            if (selectedFile != null && selectedFile.isFile && selectedFile.canRead() &&
                selectedFile.canonicalPath.startsWith(filesDir.canonicalPath + File.separator)) {
                mp.setDataSource(selectedFile.absolutePath)
            } else {
                val rawKey = if (selection?.startsWith("bundled:") == true) selection.substringAfter(":") else key
                val fd = resources.openRawResourceFd(rawFor(rawKey))
                mp.setDataSource(fd.fileDescriptor, fd.startOffset, fd.length)
                fd.close()
            }
            mp.isLooping = false
            mp.setOnCompletionListener {
                IslandOverlayService.notifyAdhan(this, false)
                stopSelf()
            }
            mp.setOnErrorListener { _, _, _ ->
                IslandOverlayService.notifyAdhan(this, false)
                stopSelf()
                true
            }
            mp.prepare()
            mp.start()
            player = mp
            val pm = getSystemService(POWER_SERVICE) as PowerManager
            wake = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "asma:adhan").also {
                it.setReferenceCounted(false)
                it.acquire(6L * 60L * 1000L)
            }
        } catch (_: Exception) {
            stopSelf()
        }
    }

    private fun rawFor(key: String): Int {
        return when (key) {
            "1" -> R.raw.adhan_other
            "2", "fajr" -> R.raw.adhan_fajr
            "3", "dhuhr", "asr" -> R.raw.adhan_dhuhr
            else -> R.raw.adhan_other
        }
    }

    private fun buildNotif(title: String, body: String, test: Boolean, salahKey: String): Notification {
        val open = Intent(this, MainActivity::class.java)
        var flags = PendingIntent.FLAG_UPDATE_CURRENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags = flags or PendingIntent.FLAG_IMMUTABLE
        }
        val tap = PendingIntent.getActivity(this, if (test) 0 else 1, open, flags)
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notify)
            .setContentTitle(title)
            .setContentText(body)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setOngoing(true)
            .setContentIntent(tap)
            .setSilent(true)
        if (!test) {
            val stop = Intent(this, AdhanPlayerService::class.java).setAction(ACTION_STOP)
            val stopTap = PendingIntent.getService(this, 2, stop, flags)
            builder.addAction(R.drawable.ic_notify, getString(R.string.stop_adhan), stopTap)
            val salah = Intent(this, MainActivity::class.java)
                .putExtra(EXTRA_SALAH, salahKey)
                .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            val salahTap = PendingIntent.getActivity(this, 12, salah, flags)
            builder.addAction(R.drawable.ic_notify, getString(R.string.mark_salah), salahTap)
        }
        return builder.build()
    }

    private fun releasePlayer() {
        try {
            player?.stop()
        } catch (_: Exception) {
            /* already stopped */
        }
        try {
            player?.release()
        } catch (_: Exception) {
            /* ignore */
        }
        player = null
        try {
            if (wake?.isHeld == true) wake?.release()
        } catch (_: Exception) {
            /* ignore */
        }
        wake = null
    }

    override fun onDestroy() {
        IslandOverlayService.notifyAdhan(this, false)
        releasePlayer()
        super.onDestroy()
    }

    companion object {
        const val ACTION_STOP = "online.digital26.asmaclock.STOP_ADHAN"
        const val EXTRA_SALAH = "salah"
        const val CHANNEL_ID = "asma-adhan"
        const val NOTIF_TEST = 2601
        const val NOTIF_ADHAN = 2701

        fun ensureChannel(context: Context) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
            val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            val ch = NotificationChannel(
                CHANNEL_ID,
                context.getString(R.string.adhan_channel_name),
                NotificationManager.IMPORTANCE_HIGH
            )
            ch.description = context.getString(R.string.adhan_channel_desc)
            ch.enableVibration(true)
            ch.setSound(null, null)
            nm.createNotificationChannel(ch)
        }
    }
}
