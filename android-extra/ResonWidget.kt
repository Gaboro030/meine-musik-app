// Startbildschirm-Widget: Cover, Titel, Interpret, Zurueck / Play-Pause / Weiter.
// Farben folgen dem Theme der App (Hintergrund + Akzent, kommen ueber
// NowPlayingPlugin.setAutoState als "theme" mit). Wird von PlaybackService
// bei jedem Titel- oder Zustandswechsel aufgefrischt.
//
// Die Knoepfe gehen an diesen Empfaenger selbst (kein Dienst-Start aus dem
// Hintergrund, den neuere Android-Versionen verbieten). Laeuft die App, wird
// der Tastendruck wie aus der Benachrichtigung weitergereicht; sonst oeffnet
// ein Tipp die App.
package com.reson.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Color
import android.widget.RemoteViews

class ResonWidget : AppWidgetProvider() {

    companion object {
        private const val PREFS = "reson_widget"
        private const val ACTION_PREFIX = "com.reson.app.WIDGET_"
        @Volatile private var cover: Bitmap? = null

        /** Von PlaybackService: neuer Stand fuer alle Widgets. */
        fun aktualisieren(context: Context, title: String, artist: String, playing: Boolean, bild: Bitmap?, bg: String?, accent: String?) {
            val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            p.putString("title", title).putString("artist", artist).putBoolean("playing", playing)
            if (!bg.isNullOrEmpty()) p.putString("bg", bg)
            if (!accent.isNullOrEmpty()) p.putString("accent", accent)
            p.apply()
            if (bild != null) {
                cover = if (bild.width > 300) Bitmap.createScaledBitmap(bild, 300, (300f * bild.height / bild.width).toInt(), true) else bild
            }
            val mgr = AppWidgetManager.getInstance(context)
            val ids = mgr.getAppWidgetIds(ComponentName(context, ResonWidget::class.java))
            if (ids.isNotEmpty()) for (id in ids) mgr.updateAppWidget(id, ansicht(context))
        }

        private fun farbe(wert: String?, standard: Int): Int = try {
            if (wert.isNullOrEmpty()) standard else Color.parseColor(wert)
        } catch (e: Exception) {
            standard
        }

        private fun ansicht(context: Context): RemoteViews {
            val p = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            val v = RemoteViews(context.packageName, R.layout.reson_widget)
            val bg = farbe(p.getString("bg", null), Color.parseColor("#17140F"))
            val accent = farbe(p.getString("accent", null), Color.parseColor("#F2A93B"))
            // Helligkeit des Hintergrunds entscheidet ueber die Schriftfarbe
            val hell = (Color.red(bg) * 299 + Color.green(bg) * 587 + Color.blue(bg) * 114) / 1000 > 150
            val text = if (hell) Color.parseColor("#111111") else Color.WHITE
            v.setInt(R.id.widget_bg, "setColorFilter", bg)
            v.setTextViewText(R.id.widget_title, p.getString("title", "Reson"))
            v.setTextViewText(R.id.widget_artist, p.getString("artist", ""))
            v.setTextColor(R.id.widget_title, text)
            v.setTextColor(R.id.widget_artist, Color.argb(170, Color.red(text), Color.green(text), Color.blue(text)))
            val playing = p.getBoolean("playing", false)
            v.setImageViewResource(R.id.widget_play, if (playing) R.drawable.ic_widget_pause else R.drawable.ic_widget_play)
            v.setInt(R.id.widget_play_bg, "setColorFilter", accent)
            v.setInt(R.id.widget_play, "setColorFilter", if ((Color.red(accent) * 299 + Color.green(accent) * 587 + Color.blue(accent) * 114) / 1000 > 150) Color.parseColor("#111111") else Color.WHITE)
            v.setInt(R.id.widget_prev, "setColorFilter", text)
            v.setInt(R.id.widget_next, "setColorFilter", text)
            val c = cover
            if (c != null) v.setImageViewBitmap(R.id.widget_cover, c) else v.setImageViewResource(R.id.widget_cover, R.mipmap.ic_launcher)
            v.setOnClickPendingIntent(R.id.widget_prev, knopf(context, "prev"))
            v.setOnClickPendingIntent(R.id.widget_play, knopf(context, if (playing) "pause" else "play"))
            v.setOnClickPendingIntent(R.id.widget_next, knopf(context, "next"))
            oeffnen(context)?.let {
                v.setOnClickPendingIntent(R.id.widget_cover, it)
                v.setOnClickPendingIntent(R.id.widget_text, it)
            }
            return v
        }

        private fun knopf(context: Context, control: String): PendingIntent {
            val i = Intent(context, ResonWidget::class.java).setAction(ACTION_PREFIX + control)
            return PendingIntent.getBroadcast(context, control.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }

        private fun oeffnen(context: Context): PendingIntent? {
            val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
            return PendingIntent.getActivity(context, 7, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        }
    }

    override fun onUpdate(context: Context, mgr: AppWidgetManager, ids: IntArray) {
        for (id in ids) mgr.updateAppWidget(id, ansicht(context))
    }

    override fun onReceive(context: Context, intent: Intent) {
        super.onReceive(context, intent)
        val action = intent.action ?: return
        if (!action.startsWith(ACTION_PREFIX)) return
        val control = action.removePrefix(ACTION_PREFIX)
        if (PlaybackService.webAktiv) {
            context.sendBroadcast(
                Intent(PlaybackService.ACTION_MEDIA_CONTROL)
                    .putExtra("control", control)
                    .setPackage(context.packageName)
            )
        } else {
            context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
                context.startActivity(it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
            }
        }
    }
}
