const fs = require('fs');
const path = require('path');
const { withDangerousMod, withMainApplication } = require('@expo/config-plugins');

const MODULE_KT = `package com.kabarin.personal

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Rect
import android.graphics.RectF
import androidx.core.app.NotificationCompat
import androidx.core.app.Person
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream

class AvatarPaddingModule(private val ctx: ReactApplicationContext) : ReactContextBaseJavaModule(ctx) {
  override fun getName(): String = "AvatarPadding"

  @ReactMethod
  fun displayConversationNotification(
    id: String,
    channelId: String,
    senderName: String,
    body: String,
    avatarUri: String?,
    promise: Promise
  ) {
    try {
      val bitmap = avatarUri?.removePrefix("file://")?.let { BitmapFactory.decodeFile(it) }
      val icon = bitmap?.let { src ->
        val size = 256
        val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(out)
        val clipPath = Path().apply { addCircle(size / 2f, size / 2f, size / 2f, Path.Direction.CW) }
        canvas.clipPath(clipPath)
        val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
        val side = minOf(src.width, src.height)
        val left = (src.width - side) / 2
        val top = (src.height - side) / 2
        canvas.drawBitmap(src, Rect(left, top, left + side, top + side), RectF(0f, 0f, size.toFloat(), size.toFloat()), paint)
        src.recycle()
        IconCompat.createWithBitmap(out)
      }

      val person = Person.Builder()
        .setKey("soulmaps-$senderName")
        .setName(senderName)
        .apply { if (icon != null) setIcon(icon) }
        .build()

      val shortcutId = "soulmaps-conv-\${senderName.lowercase().replace(Regex("[^a-z0-9]+"), "-")}"
      val launchIntent = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName) ?: Intent()
      launchIntent.action = Intent.ACTION_VIEW

      val shortcut = ShortcutInfoCompat.Builder(ctx, shortcutId)
        .setLongLived(true)
        .setShortLabel(senderName)
        .setPerson(person)
        .apply { if (icon != null) setIcon(icon) }
        .setIntent(launchIntent)
        .build()
      ShortcutManagerCompat.pushDynamicShortcut(ctx, shortcut)

      val pendingIntent = PendingIntent.getActivity(
        ctx,
        id.hashCode(),
        launchIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val style = NotificationCompat.MessagingStyle(person)
        .addMessage(body, System.currentTimeMillis(), person)

      val smallIcon = ctx.resources.getIdentifier("notification_icon", "drawable", ctx.packageName)
        .takeIf { it != 0 }
        ?: ctx.applicationInfo.icon

      val notification = NotificationCompat.Builder(ctx, channelId)
        .setSmallIcon(smallIcon)
        .setColor(0xFF0D9488.toInt())
        .setStyle(style)
        .setShortcutId(shortcutId)
        .setCategory(NotificationCompat.CATEGORY_MESSAGE)
        .setPriority(NotificationCompat.PRIORITY_HIGH)
        .setAutoCancel(true)
        .setContentIntent(pendingIntent)
        .build()

      val manager = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
      manager.notify(id.hashCode(), notification)
      promise.resolve(true)
    } catch (e: Throwable) {
      promise.reject("CONV_NOTIF_ERR", e)
    }
  }

  @ReactMethod
  fun padForNotification(inputUri: String, outputUri: String, promise: Promise) {
    try {
      val srcPath = inputUri.removePrefix("file://")
      val dstPath = outputUri.removePrefix("file://")
      val src = BitmapFactory.decodeFile(srcPath) ?: run {
        promise.resolve(inputUri)
        return
      }
      val size = 256
      val inset = (size * 0.17f)
      val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(out)
      val paint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)
      val cropSide = minOf(src.width, src.height)
      val left = (src.width - cropSide) / 2
      val top = (src.height - cropSide) / 2
      val srcRect = Rect(left, top, left + cropSide, top + cropSide)
      val dstRect = RectF(inset, inset, size - inset, size - inset)
      canvas.drawBitmap(src, srcRect, dstRect, paint)
      src.recycle()
      FileOutputStream(File(dstPath)).use { stream ->
        out.compress(Bitmap.CompressFormat.PNG, 100, stream)
      }
      out.recycle()
      promise.resolve("file://$dstPath")
    } catch (_: Throwable) {
      promise.resolve(inputUri)
    }
  }
}
`;

const PACKAGE_KT = `package com.kabarin.personal

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

class AvatarPaddingPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(AvatarPaddingModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
`;

module.exports = function withAvatarPadding(config) {
  config = withDangerousMod(config, ['android', async cfg => {
    const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', 'com', 'kabarin', 'personal');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'AvatarPaddingModule.kt'), MODULE_KT);
    fs.writeFileSync(path.join(dir, 'AvatarPaddingPackage.kt'), PACKAGE_KT);
    return cfg;
  }]);

  config = withMainApplication(config, cfg => {
    if (!cfg.modResults.contents.includes('AvatarPaddingPackage()')) {
      cfg.modResults.contents = cfg.modResults.contents.replace(
        'PackageList(this).packages.apply {',
        'PackageList(this).packages.apply {\n              add(AvatarPaddingPackage())',
      );
    }
    return cfg;
  });

  return config;
};
