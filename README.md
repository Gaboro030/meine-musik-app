<div align="center">

<img src="icons-source.png" width="112" alt="Reson-Logo: fünf Balken in Bernstein" />

# Reson

**Deine Musik. Auf deinem Gerät. Ohne Abo.**

Songs von YouTube Music, YouTube und Spotify laden, offline hören und mit Freunden
synchron mithören. Für Windows, Linux und Android.

[![Neueste Version](https://img.shields.io/github/v/release/Gaboro030/meine-musik-app?label=Version&color=f2a93b&style=flat-square)](https://github.com/Gaboro030/meine-musik-app/releases/latest)
[![Build](https://img.shields.io/github/actions/workflow/status/Gaboro030/meine-musik-app/build.yml?label=Build&style=flat-square)](https://github.com/Gaboro030/meine-musik-app/actions/workflows/build.yml)
![Windows · Linux · Android](https://img.shields.io/badge/Windows_·_Linux_·_Android-121212?style=flat-square)
![Tauri 2 · Rust](https://img.shields.io/badge/Tauri_2_·_Rust-121212?style=flat-square)

**[Download](#download)** · **[Was Reson kann](#was-reson-kann)** · **[Anleitungen](#anleitungen)** · **[Selbst bauen](#selbst-bauen)** · **[Website](https://gaboro030.github.io/meine-musik-app/)**

</div>

<br>

Link einfügen, Titel auswählen, fertig: Jeder Song landet mit Titel, Interpret und Cover in
deiner Bibliothek. Die Dateien liegen ganz normal auf deinem Gerät und gehören dir.
Kein Konto, keine Werbung, kein Tracking.

## Download

| System | Datei | So geht's |
|---|---|---|
| **Windows 10 / 11** | [`windows-Reson_…_x64-setup.exe`](https://github.com/Gaboro030/meine-musik-app/releases/latest) | Doppelklick, installiert sich und startet. |
| **Linux** (x86_64) | [`ubuntu-Reson_…_amd64.AppImage`](https://github.com/Gaboro030/meine-musik-app/releases/latest) oder [`.deb`](https://github.com/Gaboro030/meine-musik-app/releases/latest) | `chmod +x Reson_*.AppImage` und starten, oder `sudo apt install ./Reson_*.deb` |
| **Android 7+** | [**`android-Reson.apk`**](https://github.com/Gaboro030/meine-musik-app/releases/latest/download/android-Reson.apk) | Auf dem Handy laden und antippen. |

Danach hält sich Reson selbst aktuell: Gibt es eine neue Version, fragt die App und
installiert sie auf Wunsch.

> [!NOTE]
> **Windows** zeigt bei neuen Apps ohne Herausgeber-Zertifikat „Der Computer wurde geschützt“.
> Auf **Weitere Informationen** und dann **Trotzdem ausführen** klicken.
> **Android** fragt beim ersten Mal, ob dein Browser Apps installieren darf: einmal erlauben.

## Was Reson kann

### Musik holen
- Playlists, Alben und einzelne Songs von **YouTube Music, YouTube und Spotify**
- **MP3** mit 128–320 kbps, **Original** (Tonspur der Quelle ohne Neukodierung) oder **FLAC** (verlustfrei), mit Titel, Interpret und quadratischem Cover
- **Studio-Audio**: nimmt die saubere Albumfassung statt des Musikvideo-Tons, wenn es sie gibt
- Mehrere Titel gleichzeitig, Fortschritt je Titel, Pause und Abbrechen
- **ffmpeg** wird am PC beim ersten Start (oder ersten Download) automatisch eingerichtet
- Songs über eine **Zeile aus dem Songtext** finden
- **Lossless**: FLAC, WAV, ALAC und Opus vom eigenen Gerät abspielen, mit Anzeige „Lossless“ / „Hi-Res Lossless“
- Eigene Musik aus einem **Ordner** oder **ZIP** importieren. Unterordner werden zu Playlists,
  die Originale bleiben unverändert

### Hören
- Aufgeräumte Oberfläche mit Seitenleiste, Inhaltsbereich und Player-Leiste
- **Fortschrittslinie**, die auf Wunsch im Takt der Musik leuchtet (oder die klassische Wellenform)
- **Vollbild-Player am Handy** mit großem Cover und großer Steuerung, kompakte Player-Leiste in einer Zeile
- **Warteschlange** zum Umsortieren per Ziehen – im Vollbild-Player am Handy und als Fläche rechts am PC
- Playlists in der Seitenleiste per Ziehen ordnen
- **DJ-Übergänge**: gleicht das Tempo an, legt die Schläge übereinander, wechselt auf der Takt-Eins, Bass-Tausch, Filter oder Echo – leise Intros und Outros werden dafür passend gekürzt
- Crossfade, Lautstärke-Ausgleich, Stille überspringen
- **Endlos-Radio**, **Smart-Playlists** nach Regeln, **Einschlaf-Timer** und **Wecker**
- **Tempo, Tonhöhe, Hall und Karaoke** (Stimme ausblenden), Presets wie „Slowed + Reverb“
- **Tag-Editor** für Titel, Interpret, Album und Cover
- **Reson Wrapped**: jedes Jahr am 1. Januar dein Jahresrückblick
- Equalizer, Songtexte, Visualizer, schwebender **Mini-Player**
- Maustasten Zurück/Vor und Alt+Pfeil blättern durch die besuchten Seiten
- Frei belegbare Hotkeys, auch global im Hintergrund

### Zusammen hören
- **Freunde**: Freundescode austauschen, sehen, wer online ist und was Freunde gerade hören
  (beides abschaltbar), und sich gegenseitig zur Party einladen. Ende-zu-Ende verschlüsselt
- **Mithören direkt in der App**: Die Musik des Gastgebers läuft synchron in Reson, mit eigener
  Lautstärke. Kein Browser, keine Webseite
- **Party im WLAN**: Gäste ohne Reson scannen einen QR-Code und wünschen sich Songs
- **Internet-Link**: klappt auch über mobile Daten, ohne Portfreigabe und ohne Konto
- **Sprachchat**: Musik in Discord, WhatsApp oder ins Spiel schicken, deine Stimme bleibt hörbar
- **Discord-Status**: „Hört … von …“ mit Cover und Fortschritt
- **Gemeinsame Playlists**: zusammen mit Freunden füllen, fehlende Songs lädt Reson automatisch

### Ordnung halten
- **Geräte-Sync**: Playlists samt Songs vom PC aufs Handy und zurück, schon vorhandene Titel
  werden übersprungen
- **Playlists abgleichen** mit Spotify und YouTube Music
- Papierkorb, Duplikate finden, Health-Check (kaputte Dateien, fehlende Cover, Stille), Statistik, Verlauf
- Backup der Einstellungen und der kompletten Bibliothek

### Passt sich an
- **Bühnen-Modus** mit großem Cover, synchronem Songtext, Musiklicht und Spektrum. Das Vollbildsymbol sitzt in der Player-Leiste und auf dem Handy im großen Player. Unter **Einstellungen → Bühne & Looks** kannst du den Start bei Inaktivität einschalten.
- **Looks** kombinieren Musiklicht und Player-Leiste. Wähle eine Vorlage oder passe die Details selbst an. Mit **Look kopieren** teilst du deine aktuellen Einstellungen als kurzen Code. **Rückgängig** stellt den vorherigen Look wieder her.
- Themes Reson, **Grünfunk** (Aufbau wie große Streaming-Apps), zwei AMOLED und **Klarglas** / **Milchglas** mit echter Lichtbrechung (WebGL, kein Weichzeichner), schwebender Glas-Tab-Leiste und Mini-Player-Pille
- **Theme-Editor**: Farben, Schrift, Größe, Ecken, Abstände, Glas – als Code teilbar
- Das **Logo passt sich dem Theme an**, auch in Taskleiste, Infobereich und auf dem Android-Startbildschirm
- **Android**: Widget für den Startbildschirm, Android Auto mit Start-Reiter, Herz-/Zufall-/Radio-Knöpfen und Warteschlange
- **Mit dem System starten** und **beim Schließen im Infobereich weiterspielen** (Windows/Linux)
- Spart Strom: Ist das Fenster versteckt, ruhen Animationen und Anzeigen, nur die Musik läuft
- Deutsch und Englisch

## Anleitungen

<details>
<summary><b>Mit Freunden hören</b></summary>

<br>

1. Links auf **Freunde** gehen und unter **Dein Profil** auf **Einladung kopieren** klicken.
   Die Nachricht enthält deinen Freundescode, schick sie einfach per Chat.
2. Dein Freund fügt den Code bei sich unter **Freund hinzufügen** ein und du nimmst die Anfrage an.
3. Auf der Freunde-Seite unter **Party-Modus** die Party starten und bei deinem Freund auf
   **Zur Party einladen** klicken. Er tippt auf **Beitreten** und hört sofort synchron mit,
   direkt in seiner Reson-App.

Wer **Zeigen, was ich höre** einschaltet, erscheint bei Freunden mit dem aktuellen Song.
Ist dort gerade eine Party offen, steht daneben **Mithören**.

> Mithören in der App braucht auf beiden Seiten Reson 0.5.1 oder neuer.

</details>

<details>
<summary><b>Party für Gäste ohne Reson</b></summary>

<br>

1. Links auf **Freunde** gehen. Rechts steht der QR-Code unter **Gäste im selben WLAN**.
2. Gäste scannen ihn mit der Handykamera, ohne App.
3. Alle hören synchron mit und können sich Songs wünschen.

Mit **Internet-Link erstellen** klappt das auch über mobile Daten: Der Link läuft über einen
kostenlosen Cloudflare-Tunnel, ohne Portfreigabe.

> Beim ersten Start fragt die **Windows-Firewall**. „Zulassen“ klicken, sonst kommen Gäste nicht rein.

</details>

<details>
<summary><b>Playlists zwischen PC und Handy übertragen</b></summary>

<br>

1. Auf beiden Geräten Reson öffnen und **Geräte-Sync** wählen (am Handy unter **Mehr**).
2. Auf beiden **Sync-Modus starten**. Im selben WLAN finden sich die Geräte von selbst.
3. Beim Gerät auf **Playlists senden** tippen und auswählen, was rüber soll.

Nicht im selben WLAN? Das empfangende Gerät erstellt einen **Code**, das sendende gibt ihn ein.
Danach bleibt das Gerät dauerhaft in der Liste.

</details>

<details>
<summary><b>Spotify-Playlists laden</b></summary>

<br>

YouTube- und YouTube-Music-Links funktionieren ohne Einrichtung. Für Spotify-Playlists braucht
Reson einmalig kostenlose Zugangsdaten von
[developer.spotify.com/dashboard](https://developer.spotify.com/dashboard): `SPOTIFY_CLIENT_ID`
und `SPOTIFY_CLIENT_SECRET` als Umgebungsvariablen setzen. Reson sucht dann jeden Titel auf
YouTube; Titel ohne Treffer werden übersprungen.

</details>

<details>
<summary><b>Musik im Sprachchat mithören lassen (Windows)</b></summary>

<br>

Freunde sollen die Musik in Discord, WhatsApp, TeamSpeak oder einem Spiel mithören und dich
dabei weiter reden hören.

**Warum eine Installation nötig ist:** Windows lässt keine Anwendung sich als Mikrofon
anmelden; das ist Treiberarbeit. Ein **virtuelles Kabel** meldet sich gleichzeitig als Ausgabe-
*und* Aufnahmegerät an: Was man hineinschickt, ist für jedes andere Programm ein Mikrofon.
**Das Mischen übernimmt Reson selbst**, ein Mischprogramm wie VoiceMeeter ist nicht nötig.

```
   Musik (hinter EQ) ──> Lautstärke ─┐
                                     ├──> Kabel ──> Discord / WhatsApp / Spiel
   Dein Mikrofon ─────> Lautstärke ─┘
```

**Einrichtung (einmalig):**

1. [VB-Cable](https://vb-audio.com/Cable/) installieren (kostenlos), danach neu starten.
2. In Reson: **Einstellungen → Discord & Sprachchat → Musik an den Sprachchat weitergeben**
   einschalten. Das Kabel wird automatisch als Ziel vorgeschlagen.
3. **Lautstärken** einstellen: Musik deutlich leiser als die Stimme, 30–40 % ist ein guter Start.
4. In Discord/WhatsApp/im Spiel als Mikrofon **`CABLE Output`** wählen. Einmal pro Programm.

Du hörst weiter ganz normal über deine Kopfhörer; die beiden Regler gelten nur für das, was
drüben ankommt.

> **Kopfhörer benutzen.** Über Lautsprecher nimmt dein Mikrofon die Musik ein zweites Mal auf.

</details>

<details>
<summary><b>Im Hintergrund laufen lassen</b></summary>

<br>

Unter **Einstellungen → System**:

- **Mit dem System starten**: Reson startet nach der Anmeldung am Computer.
- **Im Infobereich starten**: dabei kein Fenster öffnen, nur das Symbol neben der Uhr.
- **Beim Schließen weiterlaufen**: Das X versteckt Reson nur, die Musik spielt weiter.
  Über das Symbol neben der Uhr gibt es Play/Pause, Vor, Zurück und **Beenden**.

</details>

<details>
<summary><b>Ruckelt die App unter Linux?</b></summary>

<br>

Mit dem proprietären **NVIDIA-Treiber** schaltet Reson beim Start selbst zwei Grafikwege von
WebKitGTK ab, die dort sehr langsam sind (`WEBKIT_DISABLE_DMABUF_RENDERER=1`,
`__NV_DISABLE_EXPLICIT_SYNC=1`). Wer die Variablen selbst setzt, behält seine Werte.
Bleibt es zäh, hilft als letzter Ausweg:

```bash
WEBKIT_DISABLE_COMPOSITING_MODE=1 ./Reson_*.AppImage
```

Für das Symbol neben der Uhr braucht Linux `libayatana-appindicator3` (bei den meisten
Desktops schon installiert).

</details>

## Mithören lokal testen

Mit Node.js ab Version 20 im Projektordner `npm test` für die automatischen Tests ausführen.
Für die interaktive Probe zuerst einen eventuell laufenden Dev-Server stoppen und `npm run test:party` starten.
Beide Server lauschen nur auf dem eigenen Rechner.

1. [Reson mit Testbibliothek öffnen](http://localhost:1420/?mock&party) und oben links **Test-Party → Beitreten** wählen.
2. Mit **⏯** pausieren oder fortsetzen, mit **0:08** zur Stimme springen und mit **⏭** den Titel wechseln. Der Gast sollte unmittelbar folgen. **■** beendet die Party, **↻** startet den Gastgeber neu.
3. Musiklicht und Spektrum in der Bühne ausprobieren. Der 40-Sekunden-Testtrack hat 120 BPM und eine synthetische Stimme von Sekunde 8 bis 20 und ab Sekunde 28. Auch ein Klick auf einen Bibliothekstitel spielt diesen Testtrack.
4. Mit **Strg+C** beide Server beenden. Der Test simuliert den Gastgeber auf Port 8799. Cloudflare, die Einladung und die Übertragung zwischen zwei Geräten brauchen einen separaten Test.

## Selbst bauen

Voraussetzungen: [Rust](https://rustup.rs), Node 20+, unter Linux die WebKitGTK-Pakete
(siehe `.github/workflows/build.yml`).

```bash
npm install
npx tauri icon icons-source.png   # App-Icons erzeugen
npm run dev                       # Entwicklungsfenster
npm run build                     # fertige Installer in dist-app/
```

yt-dlp und cloudflared gehören als Sidecar nach `src-tauri/binaries/` (Namensschema und
Download siehe `.github/workflows/build.yml`; die CI macht das automatisch).

**Android:** `npm run android:init` (Android SDK + NDK nötig), dann
`node scripts/merge-android-extras.mjs` und `npm run build:android`. Ergebnis:
`dist-app/android-Reson.apk`, direkt installierbar.

**Release:** Version in `package.json`, `src-tauri/tauri.conf.json` und `src-tauri/Cargo.toml`
anheben und einen Tag `vX.Y.Z` pushen. Die CI baut Windows, Linux und Android und
veröffentlicht das Release samt `latest.json` für das In-App-Update. Die Release-Notizen
entstehen aus den Commit-Titeln seit dem letzten Tag.

<details>
<summary><b>Technik und Aufbau</b></summary>

<br>

| Schicht | Technologie | Warum |
|---|---|---|
| Kern | Rust + Tauri 2 | Nativ, klein, schnell, ein Codebestand für drei Plattformen |
| Downloads (PC) | yt-dlp als Sidecar, ffmpeg wird beim ersten Bedarf in den App-Ordner geladen | Das bewährteste Werkzeug dafür |
| Downloads (Android) | eigene Innertube-Anbindung | yt-dlp gibt es für Android nicht |
| Party-Server | axum, eingebettet | LAN- und Internet-Gäste ohne eigenen Server |
| Freunde | ntfy.sh + AES-GCM | Nachrichten ohne eigenen Server, für Dritte unlesbar |
| Oberfläche | Vanilla JS + CSS | Kein Framework-Ballast, startet sofort |

```
src/                      Oberfläche
  player.js               Player, Bibliothek, Ansichten, Verlauf
  downloader.*            Musik hinzufügen
  friends.js              Freunde, Einladungen, "hört gerade"
  party-guest.js          Mithören bei Freunden in der App
  sync.js                 Geräte-Sync
  now-playing-full.js     Vollbild-Player am Handy
  settings-ui.js, desktop-settings.js, themes.js, i18n.js
src-tauri/src/
  commands.rs             Bibliothek, Streaming, Downloads
  backup.rs               Import (Ordner/ZIP), Backup
  desktop.rs              Infobereich, Autostart, eine Instanz
  innertube.rs            Android-Downloads über YouTubes Innertube-API
  party.rs                Eingebetteter LAN-/Internet-Server + QR
  playlist.rs             Spotify-/YouTube-/YT-Music-Auflösung
  discovery.rs            Empfehlungen, Online-Suche, Studio-Audio
  sync.rs, trash.rs, lyrics.rs, health.rs …
android-extra/            Hintergrund-Wiedergabe auf Android
website/                  Werbe- und Download-Seite (GitHub Pages)
docs/                     Release-Notizen
.github/workflows/        CI: Windows + Linux + Android parallel, Release bei Tag
```

**Android-Downloads und PoToken:** YouTube verlangt für Downloads meist einen **PoToken**, eine
Bestätigung, dass eine echte Browser-Umgebung anfragt. Da die Tauri-WebView selbst eine echte
Browser-Engine ist, erzeugt die App den Token selbst: `src/bgutils.js` (unverändert von
[bgutils-js](https://github.com/LuanRT/BgUtils), MIT) führt Googles BotGuard-Skript aus,
`src/potoken.js` / `potoken-init.js` starten das im Hintergrund und übergeben das Ergebnis per
`set_po_token` an Rust. Dafür braucht die WebView `script-src 'unsafe-eval'` – eine
Voraussetzung von BotGuard, keine Bequemlichkeit.

</details>

<details>
<summary><b>In den Google Play Store bringen</b></summary>

<br>

Play nimmt **keine Debug-APK** an, sondern ein **signiertes AAB**. Das baut die CI automatisch,
sobald ein Schlüssel hinterlegt ist. Ohne Schlüssel entsteht weiter die APK zum
Selbst-Installieren.

**Einmalig: Upload-Schlüssel erzeugen** (`keytool` kommt mit dem JDK):

```bash
keytool -genkeypair -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
```

> [!WARNING]
> **Diese Datei und das Passwort niemals verlieren und niemals veröffentlichen.** Ohne sie lässt
> sich die App bei Play nie wieder aktualisieren. Die Datei gehört **nicht** ins Projekt
> (`.gitignore` blockt `*.jks`).

**Dann unter GitHub → Settings → Secrets and variables → Actions** anlegen:

| Name | Inhalt |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | die `.jks`-Datei als Base64: `base64 -w0 upload-keystore.jks` |
| `ANDROID_KEYSTORE_PASSWORD` | Passwort des Schlüsselspeichers |
| `ANDROID_KEY_ALIAS` | `upload` (bzw. der gewählte Alias) |
| `ANDROID_KEY_PASSWORD` | Passwort des Schlüssels |

Ab dem nächsten Push liegen in den CI-Artefakten `android-Reson.aab` (für Play) **und**
`android-Reson.apk`. Play lehnt jeden Upload ab, dessen `versionCode` nicht höher ist als der
letzte; der kommt aus `version` in `tauri.conf.json`.

</details>

## Wer dahintersteckt

<table>
  <tr>
    <td align="center" width="180">
      <a href="https://github.com/Gaboro030"><img src="https://github.com/Gaboro030.png?size=160" width="80" alt="" /><br /><b>Gaboro030</b></a>
    </td>
    <td align="center" width="180">
      <a href="https://github.com/Emre1001"><img src="https://github.com/Emre1001.png?size=160" width="80" alt="" /><br /><b>Emre1001</b></a>
    </td>
  </tr>
</table>

Reson wird von **[Gaboro030](https://github.com/Gaboro030)** und **[Emre1001](https://github.com/Emre1001)** gemacht.
Ablauf und Download-Logik des Downloaders stammen aus Emre1001s
[Ytms-to-mp3](https://github.com/Emre1001/Ytms-to-mp3).

**Danke an** [yt-dlp](https://github.com/yt-dlp/yt-dlp), [FFmpeg](https://ffmpeg.org),
[Tauri](https://tauri.app), [cloudflared](https://github.com/cloudflare/cloudflared),
[ntfy](https://ntfy.sh), [bgutils-js](https://github.com/LuanRT/BgUtils) und
[VB-Cable](https://vb-audio.com/Cable/).

## Hinweise

- Nur Musik herunterladen, an der du die Rechte hast oder die du privat nutzen darfst.
- Abspielen kann Reson MP3, M4A, FLAC, WAV, Opus/Ogg (und den Ton von MP4). Andere Formate
  (z. B. WMA, AIFF) überspringt der Import und sagt dir, wie viele es waren.
- Bei manchen Formaten zeigt die Titeldauer noch „—“ (kein vollständiger Decoder eingebaut).
