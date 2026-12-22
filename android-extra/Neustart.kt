// Faengt ab, wenn Android den Anzeige-Prozess der WebView beendet (Speicher
// knapp, GPU-Fehler). Ohne Behandlung stirbt die ganze App.
//
// Aufgerufen aus RustWebViewClient.onRenderProcessGone (eingesetzt ueber
// WRY_RUSTWEBVIEWCLIENT_CLASS_EXTENSION, siehe .github/workflows/build.yml).
package com.reson.app

import android.app.Activity
import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.Process

object Neustart {
    private const val SPERRE_MS = 60_000L

    /** false = Android beendet die App wie ueblich. */
    @JvmStatic
    fun nachAbsturz(context: Context): Boolean {
        val ctx = context.applicationContext
        // Hoechstens einmal pro Minute, sonst Endlosschleife. Gespeichert statt
        // im Speicher gemerkt: nach dem Neustart ist es ein neuer Prozess.
        val merker = ctx.getSharedPreferences("neustart", Context.MODE_PRIVATE)
        val jetzt = System.currentTimeMillis()
        if (jetzt - merker.getLong("zuletzt", 0L) in 0 until SPERRE_MS) return false
        merker.edit().putLong("zuletzt", jetzt).commit()

        val stand = ActivityManager.RunningAppProcessInfo()
        ActivityManager.getMyMemoryState(stand)
        val sichtbar = stand.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
        // Im Hintergrund darf nichts aufgehen. Dann nur sauber beenden.
        if (sichtbar) {
            try {
                ctx.startActivity(
                    Intent(ctx, NeustartActivity::class.java)
                        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                        .putExtra("pid", Process.myPid())
                )
            } catch (e: Exception) {
                return false
            }
        }
        // Normalerweise beendet uns NeustartActivity, das hier ist das Netz.
        Handler(Looper.getMainLooper()).postDelayed(
            { Process.killProcess(Process.myPid()) },
            if (sichtbar) 3000L else 0L
        )
        return true
    }
}

/**
 * Laeuft im eigenen Prozess (":neustart"): Startet sich die App selbst neu und
 * beendet sich dann, landet der Start noch im sterbenden Prozess und geht
 * mit ihm verloren.
 */
class NeustartActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val pid = intent.getIntExtra("pid", 0)
        if (pid > 0) Process.killProcess(pid)
        packageManager.getLaunchIntentForPackage(packageName)?.let {
            startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK))
        }
        finish()
        Process.killProcess(Process.myPid())
    }
}
