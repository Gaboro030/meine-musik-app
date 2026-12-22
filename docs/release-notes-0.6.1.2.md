# Reson 0.6.1.2

## Neu
- **Playlist per Satz:** Schreib auf der Startseite einfach, was du hören willst, zum Beispiel „30 ruhige Songs für nachts, nichts von Kanye“. Reson baut die Playlist aus deiner Bibliothek. Das läuft komplett auf deinem Gerät, und du kannst sie als Smart-Playlist speichern.
- **Bibliothek aufräumen** (unter Health-Check): Findet Titel mit Zusätzen wie „(Official Video)“, doppelt genannte und fehlende Interpreten und fehlende Cover. Du bestätigst jede Änderung. Titel und Interpreten lassen sich zurücksetzen.
- Smart-Playlists kennen die neuen Regeln „Energie“ und „Titel oder Interpret“.

## Behoben
- **Android: Die Zurück-Taste beendete die App**, auch wenn gerade Musik lief. Jetzt geht Reson in den Hintergrund und spielt weiter.
- **Android: Absturz bei wenig Speicher.** Beendet Android die Anzeige, startet sich Reson von selbst neu, statt zu verschwinden. Der Schutz aus 0.6.1 war in der fertigen App nicht aktiv.
- **Android:** Große Cover brauchen für die Benachrichtigung viel weniger Speicher.
- **Bühne und Songtext** belasten Prozessor und Grafikkarte am PC deutlich weniger, die Bühne nur noch rund ein Drittel.

## Unter der Haube
- Der Player-Code ist in übersichtliche Dateien aufgeteilt.
- Vor jedem Release prüft ein automatischer Test, ob die Oberfläche unnötig viel rechnet.
