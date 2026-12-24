package com.abonetik.app

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.MediaStore
import android.provider.Settings
import androidx.activity.enableEdgeToEdge
import androidx.core.app.ActivityCompat
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONObject
import java.io.File
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.concurrent.TimeUnit

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    requestRuntimePermissions()
    scheduleBackgroundReminders()
  }

  private fun scheduleBackgroundReminders() {
    val work = PeriodicWorkRequestBuilder<ReminderWorker>(12, TimeUnit.HOURS).build()
    WorkManager.getInstance(applicationContext).enqueueUniquePeriodicWork(
      "abonetik_daily_reminder",
      ExistingPeriodicWorkPolicy.KEEP,
      work
    )
  }

  private fun requestRuntimePermissions() {
    val perms = mutableListOf<String>()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
        perms.add(Manifest.permission.POST_NOTIFICATIONS)
      }
    }
    if (ContextCompat.checkSelfPermission(this, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      perms.add(Manifest.permission.CAMERA)
    }
    if (perms.isNotEmpty()) {
      ActivityCompat.requestPermissions(this, perms.toTypedArray(), 1001)
    }
  }

  companion object {
    private const val CHANNEL_ID = "abonetik_reminders"

    @JvmStatic
    fun saveBackupToPublicFolder(context: Context, filename: String, content: String): String {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val resolver = context.contentResolver
        val values = ContentValues().apply {
          put(MediaStore.MediaColumns.DISPLAY_NAME, filename)
          put(MediaStore.MediaColumns.MIME_TYPE, "application/json")
          put(MediaStore.MediaColumns.RELATIVE_PATH, "${Environment.DIRECTORY_DOWNLOADS}/Abonetik")
          put(MediaStore.MediaColumns.IS_PENDING, 1)
        }

        val collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI
        val uri = resolver.insert(collection, values)
          ?: throw RuntimeException("MediaStore Downloads URI oluşturulamadı.")

        resolver.openOutputStream(uri)?.use { out ->
          out.write(content.toByteArray(Charsets.UTF_8))
        } ?: throw RuntimeException("Dosya akışı açılamadı.")

        values.clear()
        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
        resolver.update(uri, values, null, null)

        return "Dahili Depolama / Download / Abonetik / $filename"
      } else {
        @Suppress("DEPRECATION")
        val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "Abonetik")
        if (!dir.exists()) {
          dir.mkdirs()
        }
        val outFile = File(dir, filename)
        outFile.writeText(content, Charsets.UTF_8)
        return outFile.absolutePath
      }
    }

    @JvmStatic
    fun shareJsonFile(context: Context, filename: String, content: String) {
      val file = File(context.cacheDir, filename)
      file.writeText(content, Charsets.UTF_8)
      val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)

      val sendIntent = Intent(Intent.ACTION_SEND).apply {
        type = "application/json"
        putExtra(Intent.EXTRA_STREAM, uri)
        putExtra(Intent.EXTRA_SUBJECT, "Abonetik Yedeği")
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }
      val chooser = Intent.createChooser(sendIntent, "Abonetik Yedeğini Paylaş").apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(chooser)
    }

    @JvmStatic
    fun showLocalNotification(context: Context, title: String, body: String) {
      val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val channel = NotificationChannel(
          CHANNEL_ID,
          "Ödeme Hatırlatıcıları",
          NotificationManager.IMPORTANCE_HIGH
        ).apply {
          description = "Yaklaşan abonelik ödemeleri için bildirimler"
        }
        nm.createNotificationChannel(channel)
      }

      val notif = NotificationCompat.Builder(context, CHANNEL_ID)
        .setSmallIcon(R.mipmap.ic_launcher)
        .setContentTitle(title)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .build()

      nm.notify((System.currentTimeMillis() and 0x7fffffff).toInt(), notif)
    }

    @JvmStatic
    fun getCacheDirPath(context: Context, unused1: String, unused2: String): String {
      if (!context.cacheDir.exists()) {
        context.cacheDir.mkdirs()
      }
      return context.cacheDir.absolutePath
    }

    @JvmStatic
    fun installApkFromCache(context: Context, filename: String, unused: String): String {
      return try {
        val file = File(context.cacheDir, filename)
        if (!file.exists() || file.length() == 0L) {
          return "ERROR:APK dosyası bulunamadı."
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !context.packageManager.canRequestPackageInstalls()) {
          val permIntent = Intent(
            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:${context.packageName}")
          ).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          }
          context.startActivity(permIntent)
          return "PERMISSION_REQUIRED"
        }

        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_VIEW).apply {
          setDataAndType(uri, "application/vnd.android.package-archive")
          addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(intent)
        "OK"
      } catch (e: Exception) {
        "ERROR:${e.message ?: "Bilinmeyen yükleme hatası"}"
      }
    }
  }
}

class ReminderWorker(
  private val ctx: Context,
  params: WorkerParameters
) : Worker(ctx, params) {
  override fun doWork(): Result {
    return try {
      val dataFile = File(ctx.filesDir, "abonetik_data.json")
      if (!dataFile.exists()) return Result.success()

      val root = JSONObject(dataFile.readText(Charsets.UTF_8))
      val settings = root.optJSONObject("settings")
      if (settings != null && !settings.optBoolean("notifications_enabled", true)) {
        return Result.success()
      }

      val subs = root.optJSONArray("subscriptions") ?: return Result.success()
      val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US)
      val todayCal = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }

      for (i in 0 until subs.length()) {
        val sub = subs.getJSONObject(i)
        if (!sub.optBoolean("active", true)) continue
        val name = sub.optString("name", "Abonelik")
        val notifyDays = sub.optInt("notify_days_before", 2)
        val startStr = sub.optString("start_date", "")
        val startDate = runCatching { sdf.parse(startStr) }.getOrNull() ?: continue

        val cal = Calendar.getInstance().apply {
          time = startDate
          set(Calendar.HOUR_OF_DAY, 0)
          set(Calendar.MINUTE, 0)
          set(Calendar.SECOND, 0)
          set(Calendar.MILLISECOND, 0)
        }
        val cycle = sub.opt("billing_cycle")?.toString() ?: "monthly"
        var guard = 0
        while (cal.before(todayCal) && guard < 1000) {
          when {
            cycle.contains("weekly") -> cal.add(Calendar.DAY_OF_YEAR, 7)
            cycle.contains("quarterly") -> cal.add(Calendar.MONTH, 3)
            cycle.contains("yearly") -> cal.add(Calendar.YEAR, 1)
            else -> cal.add(Calendar.MONTH, 1)
          }
          guard++
        }

        val diffDays = ((cal.timeInMillis - todayCal.timeInMillis) / (1000L * 60 * 60 * 24)).toInt()
        if (diffDays in 0..notifyDays) {
          val whenText = when (diffDays) {
            0 -> "BUGÜN"
            1 -> "YARIN"
            else -> "$diffDays gün sonra"
          }
          val price = sub.optDouble("price", 0.0)
          val cur = sub.optString("currency", "TRY")
          MainActivity.showLocalNotification(
            ctx,
            "Abonetik — Yaklaşan Ödeme",
            "$name ödemesi $whenText (${String.format(Locale("tr", "TR"), "%.2f", price)} $cur)"
          )
        }
      }
      Result.success()
    } catch (_: Exception) {
      Result.success()
    }
  }
}
