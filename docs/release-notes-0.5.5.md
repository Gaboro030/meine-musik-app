# Reson 0.5.5

## Behoben
- **Musik herunterladen klappt wieder.** Es fehlte ffmpeg, ohne das keine MP3, FLAC oder Cover entstehen können – es kam nur „yt-dlp beendet mit Code Some(1)“. Reson richtet ffmpeg jetzt einmalig selbst ein (ca. 90 MB, beim ersten Start oder ersten Download). Schlägt ein Download fehl, steht dort jetzt der echte Grund.
- Am Handy lag der Inhalt unter der Player-Leiste, das Listenende war nicht erreichbar.
- „Musik hinzufügen“ war am Handy durchsichtig, die Startseite schien durch.

## Neu
- **Warteschlange zum Ziehen**: im Vollbild-Player am Handy als eigener Modus (wie der Songtext), am PC als Fläche rechts neben dem Inhalt. Reihenfolge per Ziehen ändern, Titel überspringen oder direkt abspielen. „Danach“-Titel lassen sich auch umstellen – die gespeicherte Playlist bleibt dabei unverändert.
- **Playlists links per Ziehen ordnen** (PC). Die Reihenfolge bleibt gespeichert.
- **Neue Einrichtung** beim ersten Start: Sprache, Hell/Dunkel, Akzentfarbe, Download-Format, DJ-Übergänge und Lautstärke angleichen – und ffmpeg wird gleich vorbereitet.

## Besser
- **DJ-Übergänge**: Leise Outros und lange Intros werden passend gekürzt (immer auf der Takt-Eins), damit nicht zwei leise Teile ineinanderlaufen. Der Hauptteil des neuen Songs setzt genau beim Bass-Tausch ein, der neue Song kommt erst ohne Bass herein.
- **Handy**: Player-Leiste kompakt in einer Zeile. Nichts schwebt mehr: Einstellungen, Equalizer und „Musik hinzufügen“ sind eigene Seiten, kurze Abfragen sitzen am unteren Rand. Zu große Elemente verkleinert.
- **Aus einem Guss**: einheitliche Ecken, Flächen, Überschriften und Knöpfe überall.
- **Viel mehr Bewegung**, überall im gleichen Takt: Ansichten bauen sich auf, Listen erscheinen nacheinander, Bilder blenden ein, Karten heben sich, Schalter federn. „Weniger Bewegung“ im System schaltet alles ab.
