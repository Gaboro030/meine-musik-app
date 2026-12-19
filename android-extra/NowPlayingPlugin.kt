// Copy this into src-tauri/gen/android/app/src/main/java/com/reson/app/
// (merge-android-extras.mjs does this automatically after `tauri android
// init`). Rust<->Kotlin bridge for the PlaybackService foreground-service
// notification (see PlaybackService.kt) - updateNowPlaying/clearNowPlaying
// are called from nowplaying.rs whenever a track starts/changes/stops.
// Notification button taps arrive here via a broadcast from
// PlaybackService and get relayed to JS as a "media-control" event.
package com.reson.app

import android.app.Activity
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.net.Uri
import android.net.wifi.WifiManager
import android.os.Build
import android.provider.Settings
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.ScriptHandler
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.JSObject
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin

@InvokeArg
class NowPlayingArgs {
    var title: String = ""
    var artist: String = ""
    var playing: Boolean = false
    /** Dateipfad des Covers, leer wenn keines existiert. */
    var cover: String = ""
    var positionMs: Long = 0
    var durationMs: Long = 0
}

@InvokeArg
class UpdateArgs {
    var url: String = ""
}

@InvokeArg
class NetzSperrenArgs {
    var an: Boolean = false
}

@InvokeArg
class AutoStateArgs {
    /** JSON: {liked, shuffle, repeat, radio, queue: [{id, title, artist}]} */
    var state: String = ""
}

@InvokeArg
class LauncherIconArgs {
    /** reson | spotify | amoled | glass | hell */
    var variant: String = "reson"
}

@InvokeArg
class AutoLibraryArgs {
    /** JSON aus nowplaying-native.js: [{name, tracks: [{file, title, artist}]}] */
    var library: String = ""
}

@TauriPlugin
class NowPlayingPlugin(private val activity: Activity) : Plugin(activity) {
    private var receiver: BroadcastReceiver? = null
    private var multicastLock: WifiManager.MulticastLock? = null
    private var wifiLock: WifiManager.WifiLock? = null

    /* ===== In-App-Update =====
       Das APK landet im App-Cache (keine Speicher-Berechtigung noetig, das
       System raeumt dort notfalls selbst auf) und wird NIE aufbewahrt:
       geloescht bei jedem Start (nach einem Update startet die App neu),
       vor jedem neuen Download und bei Fehlern.
       NICHT mehr loeschen, sobald die App wieder vorn ist: manche
       Hersteller-Installer (ColorOS, OxygenOS u.a.) bestehen aus mehreren
       Schritten und lassen die App dazwischen kurz nach vorn - die Datei
       war dann weg, bevor Android sie gelesen hatte, und es kam "Paket
       offenbar ungueltig". */
    private val updateDir get() = File(activity.cacheDir, "updates")

    private fun deleteInstallerFiles() {
        updateDir.deleteRecursively()
    }

    override fun load(webView: android.webkit.WebView) {
        super.load(webView)
        // Musik-App: Wiedergabe darf ohne Antippen starten. Standard ist
        // "nur nach Geste" - dann blieb beim Mithoeren einer Freundes-Party
        // der Empfaenger am Ende jedes Titels stehen, weil der naechste
        // Titel ohne Fingertipp startet (party-guest.js).
        webView.settings.mediaPlaybackRequiresUserGesture = false
        deleteInstallerFiles()
        val filter = IntentFilter(PlaybackService.ACTION_MEDIA_CONTROL)
        val r = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                val action = intent?.getStringExtra("control") ?: return
                val data = JSObject()
                data.put("action", action)
                // Beim Ziehen an der Leiste im System-Player steht das Ziel
                // in Millisekunden dabei.
                if (action == "seek") {
                    data.put("position", intent.getLongExtra("position", 0L))
                }
                // Android Auto: mediaId bzw. Suchbegriff
                intent.getStringExtra("value")?.let { data.put("value", it) }
                trigger("media-control", data)
            }
        }
        receiver = r
        ContextCompat.registerReceiver(activity, r, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
        PlaybackService.webAktiv = true
        forwardInsets(webView)
    }

    override fun onDestroy(activity: androidx.appcompat.app.AppCompatActivity) {
        PlaybackService.webAktiv = false
        receiver?.let {
            try {
                activity.unregisterReceiver(it)
            } catch (e: IllegalArgumentException) {
                // war nie registriert
            }
        }
        receiver = null
    }

    /**
     * Hat Android Auto die App erst gestartet, wartet seine Auswahl im
     * Dienst - sobald die Seite auf "media-control" hoert, nachreichen.
     */
    @Command
    override fun registerListener(invoke: Invoke) {
        super.registerListener(invoke)
        val w = PlaybackService.wartend ?: return
        if (!hasListener("media-control")) return
        PlaybackService.wartend = null
        val data = JSObject()
        data.put("action", w.first)
        w.second?.let { data.put("value", it) }
        trigger("media-control", data)
    }

    /** Zustand (Herz, Zufall, Wiederholen, Radio, Warteschlange) fuer Android Auto. */
    @Command
    fun setAutoState(invoke: Invoke) {
        val args = invoke.parseArgs(AutoStateArgs::class.java)
        PlaybackService.zustandSetzen(args.state)
        invoke.resolve()
    }

    /**
     * Startbildschirm-Symbol passend zum Theme: genau einen der Eingaenge
     * (activity-alias im Manifest, siehe merge-android-extras.mjs)
     * einschalten. Erst den neuen an, dann die anderen aus - so gibt es nie
     * einen Moment ohne Symbol. DONT_KILL_APP: die laufende App bleibt offen.
     */
    @Command
    fun setLauncherIcon(invoke: Invoke) {
        val args = invoke.parseArgs(LauncherIconArgs::class.java)
        val varianten = listOf("reson", "spotify", "amoled", "glass", "hell")
        val ziel = if (args.variant in varianten) args.variant else "reson"
        val pm = activity.packageManager
        val pkg = activity.packageName
        try {
            val an = android.content.ComponentName(pkg, "$pkg.Icon_$ziel")
            pm.setComponentEnabledSetting(an, android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED, android.content.pm.PackageManager.DONT_KILL_APP)
            for (v in varianten) {
                if (v == ziel) continue
                val cn = android.content.ComponentName(pkg, "$pkg.Icon_$v")
                pm.setComponentEnabledSetting(cn, android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED, android.content.pm.PackageManager.DONT_KILL_APP)
            }
            invoke.resolve()
        } catch (e: Exception) {
            // Aeltere Pakete ohne Eingaenge: einfach nichts tun
            invoke.reject(e.message ?: "Symbol nicht gewechselt")
        }
    }

    /** Kopie der Bibliothek fuer Android Auto (PlaybackService). */
    @Command
    fun setAutoLibrary(invoke: Invoke) {
        val args = invoke.parseArgs(AutoLibraryArgs::class.java)
        Thread {
            try {
                PlaybackService.bibliothekSpeichern(activity, args.library)
                invoke.resolve()
            } catch (e: Exception) {
                invoke.reject(e.message ?: "Bibliothek nicht gespeichert")
            }
        }.start()
    }

    /* ===== Systemleisten / Kamera-Ausschnitt an die Seite =====
       Ab Android 15 zeichnet die App immer bis unter Status- und
       Gesten-Leiste (Edge-to-Edge). Manche WebViews melden dabei
       env(safe-area-inset-*) als 0 - dann lagen Knoepfe unter der Kamera
       bzw. der Gesten-Leiste. styles.css nimmt das Groessere aus env() und
       --native-inset-*. Das Document-Start-Script setzt die Werte auch nach
       jedem Neuladen der Seite, bevor sie das erste Mal zeichnet. */
    private var insetScript: ScriptHandler? = null

    private fun forwardInsets(webView: android.webkit.WebView) {
        ViewCompat.setOnApplyWindowInsetsListener(webView) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            val d = v.resources.displayMetrics.density
            val vars = "s.setProperty('--native-inset-top','${b.top / d}px');" +
                "s.setProperty('--native-inset-right','${b.right / d}px');" +
                "s.setProperty('--native-inset-bottom','${b.bottom / d}px');" +
                "s.setProperty('--native-inset-left','${b.left / d}px');"
            val js = "(function(){function f(){var s=document.documentElement.style;$vars}" +
                "if(document.documentElement)f();else document.addEventListener('DOMContentLoaded',f);})();"
            webView.evaluateJavascript(js, null)
            if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
                insetScript?.remove()
                insetScript = WebViewCompat.addDocumentStartJavaScript(webView, js, setOf("*"))
            }
            // Nicht verbrauchen: die WebView rechnet ihr env() weiter selbst.
            ViewCompat.onApplyWindowInsets(v, insets)
        }
        ViewCompat.requestApplyInsets(webView)
    }

    @Command
    fun updateNowPlaying(invoke: Invoke) {
        val args = invoke.parseArgs(NowPlayingArgs::class.java)
        val intent = Intent(activity, PlaybackService::class.java)
        intent.putExtra(PlaybackService.EXTRA_TOKEN, PlaybackService.TOKEN)
        intent.putExtra("title", args.title)
        intent.putExtra("artist", args.artist)
        intent.putExtra("playing", args.playing)
        intent.putExtra("cover", args.cover)
        intent.putExtra("positionMs", args.positionMs)
        intent.putExtra("durationMs", args.durationMs)
        try {
            if (!PlaybackService.uebergeben(intent)) ContextCompat.startForegroundService(activity, intent)
            invoke.resolve()
        } catch (e: Exception) {
            // Android 12+: Start aus dem Hintergrund verboten
            invoke.reject(e.message ?: "Benachrichtigung nicht gestartet")
        }
    }

    @Command
    fun clearNowPlaying(invoke: Invoke) {
        PlaybackService.beenden()
        invoke.resolve()
    }

    /**
     * Wird vom Geraete-Sync (sync.rs) an- und wieder abgeschaltet.
     *
     * MulticastLock: Android reicht eingehende WLAN-Broadcast- und
     * Multicast-Pakete nur an Apps weiter, die diese Sperre halten - ohne
     * sie verwirft der WLAN-Treiber sie, bevor irgendein Socket sie sieht.
     * Der Beacon des PCs kam deshalb nie an, das Handy zeigte eine leere
     * Geraeteliste, obwohl beide im selben Netz waren.
     *
     * WifiLock: haelt das WLAN waehrend einer laufenden Uebertragung wach,
     * damit es bei ausgeschaltetem Bildschirm nicht in den Stromsparmodus
     * faellt und die Verbindung mitten in der Datei einschlaeft.
     *
     * Beides zieht Strom, deshalb nicht dauerhaft, sondern nur solange der
     * Sync laeuft. setReferenceCounted(false): freigeben soll auch dann
     * wirken, wenn zwischendurch mehrfach angefordert wurde.
     */
    @Command
    fun setNetzSperren(invoke: Invoke) {
        val args = invoke.parseArgs(NetzSperrenArgs::class.java)
        val wifi = activity.applicationContext
            .getSystemService(Context.WIFI_SERVICE) as WifiManager
        if (args.an) {
            if (multicastLock == null) {
                multicastLock = wifi.createMulticastLock("reson-sync").apply {
                    setReferenceCounted(false)
                    acquire()
                }
            }
            if (wifiLock == null) {
                // HIGH_PERF gilt seit Android 10 als veraltet; LOW_LATENCY
                // ist der Nachfolger und wirkt, solange die App vorn ist -
                // sonst verhaelt es sich wie der normale Modus, was fuer
                // eine laufende Uebertragung reicht.
                @Suppress("DEPRECATION")
                val modus = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    WifiManager.WIFI_MODE_FULL_LOW_LATENCY
                } else {
                    WifiManager.WIFI_MODE_FULL_HIGH_PERF
                }
                wifiLock = wifi.createWifiLock(modus, "reson-sync").apply {
                    setReferenceCounted(false)
                    acquire()
                }
            }
        } else {
            multicastLock?.let { if (it.isHeld) it.release() }
            multicastLock = null
            wifiLock?.let { if (it.isHeld) it.release() }
            wifiLock = null
        }
        invoke.resolve()
    }

    @Command
    fun updateCanInstall(invoke: Invoke) {
        val ok = Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
            activity.packageManager.canRequestPackageInstalls()
        invoke.resolve(JSObject().put("ok", ok))
    }

    @Command
    fun updateOpenInstallSettings(invoke: Invoke) {
        activity.startActivity(
            Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${activity.packageName}"))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        invoke.resolve()
    }

    /** Laedt das APK (Rust hat die Adresse schon gegen das eigene Release geprueft). */
    @Command
    fun updateDownload(invoke: Invoke) {
        val args = invoke.parseArgs(UpdateArgs::class.java)
        Thread {
            deleteInstallerFiles()
            updateDir.mkdirs()
            val file = File(updateDir, "update.apk")
            var conn: HttpURLConnection? = null
            try {
                // GitHub leitet auf seinen Datei-Server um (https -> https,
                // dem folgt HttpURLConnection von selbst).
                conn = (URL(args.url).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15_000
                    readTimeout = 30_000
                    setRequestProperty("User-Agent", "Reson-Updater")
                }
                val total = conn.contentLengthLong
                conn.inputStream.use { input ->
                    file.outputStream().use { out ->
                        val buf = ByteArray(64 * 1024)
                        var done = 0L
                        var last = -1
                        while (true) {
                            val n = input.read(buf)
                            if (n < 0) break
                            out.write(buf, 0, n)
                            done += n
                            if (total > 0) {
                                val p = (done * 100 / total).toInt()
                                if (p != last) {
                                    last = p
                                    trigger("update-progress", JSObject().put("percent", p))
                                }
                            }
                        }
                        if (total > 0 && done < total) throw java.io.IOException("Download unvollständig")
                    }
                }
                invoke.resolve()
            } catch (e: Exception) {
                deleteInstallerFiles()
                invoke.reject(e.message ?: "Download fehlgeschlagen")
            } finally {
                conn?.disconnect()
            }
        }.start()
    }

    /** Uebergibt das geladene APK an Androids eigenen Installationsdialog. */
    @Command
    fun updateInstall(invoke: Invoke) {
        val file = File(updateDir, "update.apk")
        if (!file.isFile) {
            invoke.reject("Kein Update geladen")
            return
        }
        val uri = FileProvider.getUriForFile(activity, "${activity.packageName}.fileprovider", file)
        activity.startActivity(
            Intent(Intent.ACTION_VIEW)
                .setDataAndType(uri, "application/vnd.android.package-archive")
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        )
        invoke.resolve()
    }
}
