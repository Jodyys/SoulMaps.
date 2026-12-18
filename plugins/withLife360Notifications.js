const { withAndroidManifest, withAppBuildGradle, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const SERVICE_CLASS = '.SoulMapsMessagingService';

const KOTLIN_SOURCE = `package com.kabarin.personal

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Shader
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import com.google.firebase.messaging.RemoteMessage
import expo.modules.notifications.service.ExpoFirebaseMessagingService
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class SoulMapsMessagingService : ExpoFirebaseMessagingService() {

  override fun onMessageReceived(remoteMessage: RemoteMessage) {
    val payload = extractPayload(remoteMessage.data)
    if (payload?.optString("soulmapsStyle") != "conversation") {
      super.onMessageReceived(remoteMessage)
      return
    }

    val senderId = payload.optString("senderId", "member").ifBlank { "member" }
    val senderName = payload.optString("senderName", "SoulMaps").ifBlank { "SoulMaps" }
    val body = payload.optString("body", "").ifBlank {
      super.onMessageReceived(remoteMessage)
      return
    }
    val avatarUrl = payload.optString("avatarUrl", "").takeIf { it.startsWith("https://") }
    val channelId = payload.optString("channelId", "places").ifBlank { "places" }

    ensureChannel(channelId)
    val avatarBitmap = downloadCircularAvatar(avatarUrl) ?: createInitialAvatar(senderName)
    val iconCompat = IconCompat.createWithBitmap(avatarBitmap)
    val person = Person.Builder()
      .setKey("soulmaps-$senderId")
      .setName(senderName)
      .setIcon(iconCompat)
      .build()

    val launchIntent = packageManager.getLaunchIntentForPackage(packageName)?.apply {
      addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    } ?: Intent(this, MainActivity::class.java)

    val shortcutId = "soulmaps-chat-$senderId"
    try {
      val shortcut = ShortcutInfoCompat.Builder(this, shortcutId)
        .setShortLabel(senderName)
        .setPerson(person)
        .setIcon(iconCompat)
        .setLongLived(true)
        .setIntent(Intent(Intent.ACTION_VIEW).setPackage(packageName))
        .build()
      ShortcutManagerCompat.pushDynamicShortcut(this, shortcut)
    } catch (_: Exception) {}

    val pendingIntent = PendingIntent.getActivity(
      this,
      senderId.hashCode(),
      launchIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )

    val style = NotificationCompat.MessagingStyle(person)
      .addMessage(body, System.currentTimeMillis(), person)

    val notification = NotificationCompat.Builder(this, channelId)
      .setSmallIcon(applicationInfo.icon)
      .setLargeIcon(avatarBitmap)
      .setContentTitle(senderName)
      .setContentText(body)
      .setColor(0xFF0D9488.toInt())
      .setStyle(style)
      .setShortcutId(shortcutId)
      .setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .setAutoCancel(true)
      .setContentIntent(pendingIntent)
      .build()

    try {
      NotificationManagerCompat.from(this).notify((System.currentTimeMillis() % Int.MAX_VALUE).toInt(), notification)
    } catch (_: SecurityException) {}
  }

  private fun extractPayload(data: Map<String, String>): JSONObject? {
    if (data["soulmapsStyle"] == "conversation") {
      return JSONObject(data as Map<*, *>)
    }
    for (value in data.values) {
      if (!value.contains("soulmapsStyle")) continue
      try {
        val parsed = JSONObject(value)
        if (parsed.optString("soulmapsStyle") == "conversation") return parsed
      } catch (_: Exception) {}
    }
    return null
  }

  private fun ensureChannel(channelId: String) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(channelId) == null) {
      val channel = NotificationChannel(channelId, "Kabar tempat", NotificationManager.IMPORTANCE_HIGH).apply {
        enableVibration(true)
      }
      manager.createNotificationChannel(channel)
    }
  }

  private fun downloadCircularAvatar(urlString: String?): Bitmap? {
    if (urlString.isNullOrBlank()) return null
    var conn: HttpURLConnection? = null
    return try {
      conn = (URL(urlString).openConnection() as HttpURLConnection).apply {
        connectTimeout = 5000
        readTimeout = 5000
        doInput = true
      }
      if (conn.responseCode != HttpURLConnection.HTTP_OK) return null
      val raw = conn.inputStream.use { BitmapFactory.decodeStream(it) } ?: return null
      val cropped = toCircularBitmap(raw, 192)
      if (raw != cropped) raw.recycle()
      cropped
    } catch (_: Exception) {
      null
    } finally {
      conn?.disconnect()
    }
  }

  private fun toCircularBitmap(source: Bitmap, size: Int): Bitmap {
    val minEdge = minOf(source.width, source.height)
    val x = (source.width - minEdge) / 2
    val y = (source.height - minEdge) / 2
    val square = Bitmap.createBitmap(source, x, y, minEdge, minEdge)
    val scaled = Bitmap.createScaledBitmap(square, size, size, true)
    if (square != source && square != scaled) square.recycle()
    val output = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(output)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = BitmapShader(scaled, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
    }
    val radius = size / 2f
    canvas.drawCircle(radius, radius, radius, paint)
    scaled.recycle()
    return output
  }

  private fun createInitialAvatar(name: String): Bitmap {
    val size = 192
    val output = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(output)
    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = 0xFF0D9488.toInt() }
    canvas.drawCircle(size / 2f, size / 2f, size / 2f, bgPaint)
    val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.WHITE
      textSize = 78f
      textAlign = Paint.Align.CENTER
      isFakeBoldText = true
    }
    val initial = name.trim().take(1).uppercase().ifEmpty { "S" }
    val yPos = (size / 2f) - ((textPaint.descent() + textPaint.ascent()) / 2f)
    canvas.drawText(initial, size / 2f, yPos, textPaint)
    return output
  }
}
`;

function withLife360Notifications(config) {
  config = withDangerousMod(config, [
    'android',
    async cfg => {
      const targetDir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', 'com', 'kabarin', 'personal');
      fs.mkdirSync(targetDir, { recursive: true });
      fs.writeFileSync(path.join(targetDir, 'SoulMapsMessagingService.kt'), KOTLIN_SOURCE, 'utf8');
      return cfg;
    },
  ]);

  config = withAppBuildGradle(config, cfg => {
    const dep = 'implementation("com.google.firebase:firebase-messaging:25.0.1")';
    if (!cfg.modResults.contents.includes('com.google.firebase:firebase-messaging')) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        /dependencies\s*\{/,
        `dependencies {\n    ${dep}\n    implementation("androidx.core:core:1.17.0")`
      );
    }
    return cfg;
  });

  config = withAndroidManifest(config, cfg => {
    cfg.modResults.manifest.$ = cfg.modResults.manifest.$ || {};
    cfg.modResults.manifest.$['xmlns:tools'] = 'http://schemas.android.com/tools';
    const app = cfg.modResults.manifest.application?.[0];
    if (!app) return cfg;
    app.service = app.service || [];
    const expoSvc = 'expo.modules.notifications.service.ExpoFirebaseMessagingService';
    if (!app.service.some(svc => svc.$?.['android:name'] === expoSvc)) {
      app.service.push({
        $: {
          'android:name': expoSvc,
          'tools:node': 'remove',
        },
      });
    }
    const exists = app.service.some(svc => svc.$?.['android:name'] === SERVICE_CLASS);
    if (!exists) {
      app.service.push({
        $: {
          'android:name': SERVICE_CLASS,
          'android:exported': 'false',
        },
        'intent-filter': [
          {
            $: { 'android:priority': '999' },
            action: [{ $: { 'android:name': 'com.google.firebase.MESSAGING_EVENT' } }],
          },
        ],
      });
    }
    return cfg;
  });

  return config;
}

module.exports = withLife360Notifications;
