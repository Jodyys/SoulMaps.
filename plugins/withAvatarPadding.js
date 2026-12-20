const fs = require('fs');
const path = require('path');
const { withDangerousMod, withMainApplication } = require('@expo/config-plugins');

const MODULE_KT = `package com.kabarin.personal

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.RectF
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.FileOutputStream

class AvatarPaddingModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
  override fun getName(): String = "AvatarPadding"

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
