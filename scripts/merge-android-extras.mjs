// Runs after `tauri android init` (which generates src-tauri/gen/android/
// from scratch every time) and before the actual build - copies in the
// PlaybackService.kt foreground-service/MediaSession code and patches the
// generated AndroidManifest.xml with the permissions + <service> entry it
// needs. Idempotent: safe to run multiple times.
import { existsSync, readFileSync, writeFileSync, copyFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const androidRoot = join(root, "src-tauri", "gen", "android");
const pkgDir = join(androidRoot, "app", "src", "main", "java", "com", "reson", "app");
const manifestPath = join(androidRoot, "app", "src", "main", "AndroidManifest.xml");
const gradlePath = join(androidRoot, "app", "build.gradle.kts");

if (!existsSync(androidRoot)) {
  console.error("gen/android not found - run `tauri android init` first.");
  process.exit(1);
}

mkdirSync(pkgDir, { recursive: true });
copyFileSync(join(root, "android-extra", "PlaybackService.kt"), join(pkgDir, "PlaybackService.kt"));
console.log("-> copied PlaybackService.kt");
copyFileSync(join(root, "android-extra", "NowPlayingPlugin.kt"), join(pkgDir, "NowPlayingPlugin.kt"));
console.log("-> copied NowPlayingPlugin.kt");
copyFileSync(join(root, "android-extra", "ResonWidget.kt"), join(pkgDir, "ResonWidget.kt"));
console.log("-> copied ResonWidget.kt");
copyFileSync(join(root, "android-extra", "Neustart.kt"), join(pkgDir, "Neustart.kt"));
console.log("-> copied Neustart.kt");

// Zurueck auf der Startseite: App nach hinten legen statt beenden, sonst
// bricht die laufende Musik ab. Zuerst angemeldet heisst zuletzt gefragt:
// deshalb VOR super.onCreate(), dort meldet sich Tauri an. Nur so schliessen
// offene Ebenen (back-nav.js) weiterhin zuerst.
const mainPath = join(pkgDir, "MainActivity.kt");
let main = readFileSync(mainPath, "utf8");
if (!main.includes("moveTaskToBack")) {
  const vorher = main;
  main = main.replace(
    /(super\.onCreate\(savedInstanceState\))/,
    `onBackPressedDispatcher.addCallback(this, object : androidx.activity.OnBackPressedCallback(true) {
      override fun handleOnBackPressed() { moveTaskToBack(true) }
    })
    $1`
  );
  if (main === vorher) throw new Error("MainActivity.kt: onCreate nicht gefunden");
  writeFileSync(mainPath, main);
  console.log("-> Zurueck-Taste legt die App nach hinten");
}

let manifest = readFileSync(manifestPath, "utf8");

const permissions = [
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />',
  '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
  '<uses-permission android:name="android.permission.WAKE_LOCK" />',
  // Geraete-Sync: ohne CHANGE_WIFI_MULTICAST_STATE laesst sich keine
  // MulticastLock anfordern, und ohne die verwirft Android eingehende
  // WLAN-Broadcasts - das Handy sieht den PC dann nie (NowPlayingPlugin.kt,
  // setNetzSperren).
  '<uses-permission android:name="android.permission.CHANGE_WIFI_MULTICAST_STATE" />',
  '<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />',
  // In-App-Update: das geladene APK an Androids Installer geben
  // (NowPlayingPlugin.kt, updateInstall). Android fragt trotzdem jedes Mal
  // selbst nach - ohne diese Zeile darf die App gar nicht erst fragen.
  '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />',
];
for (const perm of permissions) {
  if (!manifest.includes(perm)) {
    manifest = manifest.replace(/(<manifest[^>]*>)/, `$1\n    ${perm}`);
  }
}

// Exportiert und mit MediaBrowserService-Filter: so findet Android Auto
// die App und darf sich zum Durchblaettern der Bibliothek binden. Wer
// blaettern darf, entscheidet PlaybackService.onGetRoot; Start-Befehle
// von fremden Apps verwirft der Dienst (Kennwort, siehe TOKEN).
const serviceTag =
  '<service android:name=".PlaybackService" android:foregroundServiceType="mediaPlayback" android:exported="true">' +
  '<intent-filter><action android:name="android.media.browse.MediaBrowserService" /></intent-filter></service>';
// Aeltere Fassung (nicht exportiert, ohne Filter) aus einem schon
// gepatchten Manifest ersetzen statt sie doppelt stehen zu lassen.
manifest = manifest.replace(/\s*<service android:name="\.PlaybackService"[^>]*\/>/, "");
if (!manifest.includes('android:name=".PlaybackService"')) {
  manifest = manifest.replace(/(<\/application>)/, `    ${serviceTag}\n$1`);
}

// Neustart nach Absturz der Anzeige (Neustart.kt), eigener Prozess.
if (!manifest.includes('android:name=".NeustartActivity"')) {
  manifest = manifest.replace(
    /(<\/application>)/,
    '    <activity android:name=".NeustartActivity" android:process=":neustart" android:exported="false" ' +
      'android:taskAffinity="" android:excludeFromRecents="true" android:theme="@android:style/Theme.Translucent.NoTitleBar" />\n$1'
  );
}

// Android Auto: "diese App ist eine Medien-App".
const autoMeta =
  '<meta-data android:name="com.google.android.gms.car.application" android:resource="@xml/automotive_app_desc" />';
if (!manifest.includes("com.google.android.gms.car.application")) {
  manifest = manifest.replace(/(<\/application>)/, `    ${autoMeta}\n$1`);
}

// FileProvider: Android 7+ erlaubt keine file://-Adressen an fremde Apps -
// der Installer bekommt das APK ueber content:// aus dem App-Cache.
const providerTag =
  '<provider android:name="androidx.core.content.FileProvider" android:authorities="${applicationId}.fileprovider" ' +
  'android:exported="false" android:grantUriPermissions="true">' +
  '<meta-data android:name="android.support.FILE_PROVIDER_PATHS" android:resource="@xml/file_paths" /></provider>';
if (!manifest.includes("androidx.core.content.FileProvider")) {
  manifest = manifest.replace(/(<\/application>)/, `    ${providerTag}\n$1`);
}
const xmlDir = join(androidRoot, "app", "src", "main", "res", "xml");
mkdirSync(xmlDir, { recursive: true });
writeFileSync(
  join(xmlDir, "file_paths.xml"),
  // auto-art: Kachelbilder der Playlists fuer Android Auto (PlaybackService.kachelUri)
  '<?xml version="1.0" encoding="utf-8"?>\n<paths><cache-path name="updates" path="updates/" /><cache-path name="autoart" path="auto-art/" /></paths>\n'
);

/* ===== Reson 0.6: Startbildschirm-Symbol passend zum Theme =====
   Ein Paket kann sein Symbol zur Laufzeit nicht umzeichnen - aber es darf
   mehrere "Eingaenge" (activity-alias) mit eigenem Symbol haben, von denen
   genau einer eingeschaltet ist. NowPlayingPlugin.setLauncherIcon schaltet
   um. Die Symbole sind adaptive Icons aus Vektoren (scharf auf jedem
   Geraet), mit Monochrom-Ebene fuer Android 13+ "Designbasierte Symbole". */
const resDir = join(androidRoot, "app", "src", "main", "res");
const ICON_VARIANTS = {
  reson: { bg: "#17140F", bar: "#F2A93B" },
  spotify: { bg: "#121212", bar: "#1DB954" },
  amoled: { bg: "#000000", bar: "#FFFFFF" },
  glass: { bg: "#142446", bar: "#FFFFFF" },
  hell: { bg: "#F7F2E8", bar: "#B8741A" },
};
const BARS = [[292, 452, 572], [402, 362, 662], [512, 282, 742], [622, 382, 642], [732, 462, 562]];
const barPaths = (color) =>
  BARS.map(([x, a, b]) =>
    `    <path android:pathData="M${x},${a}L${x},${b}" android:strokeColor="${color}" android:strokeWidth="72" android:strokeLineCap="round"/>`
  ).join("\n");
const fgVector = (color) => `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="1024" android:viewportHeight="1024">
  <group android:scaleX="0.62" android:scaleY="0.62" android:pivotX="512" android:pivotY="512">
${barPaths(color)}
  </group>
</vector>
`;
for (const d of ["drawable", "mipmap", "mipmap-anydpi-v26", "values"]) mkdirSync(join(resDir, d), { recursive: true });
writeFileSync(join(resDir, "drawable", "ic_reson_mono.xml"), fgVector("#FFFFFFFF"));
let colors = '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n';
for (const [name, v] of Object.entries(ICON_VARIANTS)) {
  writeFileSync(join(resDir, "drawable", `ic_reson_fg_${name}.xml`), fgVector(v.bar));
  colors += `    <color name="ic_reson_bg_${name}">${v.bg}</color>\n`;
  writeFileSync(
    join(resDir, "mipmap-anydpi-v26", `ic_reson_${name}.xml`),
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@color/ic_reson_bg_${name}"/>
  <foreground android:drawable="@drawable/ic_reson_fg_${name}"/>
  <monochrome android:drawable="@drawable/ic_reson_mono"/>
</adaptive-icon>
`
  );
  // Vor Android 8 gibt es keine adaptiven Symbole: dort das normale Symbol.
  writeFileSync(
    join(resDir, "mipmap", `ic_reson_${name}.xml`),
    `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item android:drawable="@mipmap/ic_launcher"/>
</layer-list>
`
  );
}
colors += "</resources>\n";
writeFileSync(join(resDir, "values", "reson_icon_colors.xml"), colors);

// Eingaenge eintragen. Der bisherige LAUNCHER-Eintrag der MainActivity
// wandert in den Standard-Eingang "Icon_reson" (eingeschaltet), damit es nie
// zwei oder null Symbole gibt. Nur wenn alles passt - sonst bleibt alles,
// wie es war (lieber ohne Wechsel als ohne Symbol).
if (!manifest.includes('android:name=".Icon_reson"')) {
  const launcherRe = /(<activity[^>]*android:name="\.MainActivity"[\s\S]*?)<intent-filter>\s*<action android:name="android\.intent\.action\.MAIN"\s*\/>\s*<category android:name="android\.intent\.category\.LAUNCHER"\s*\/>\s*<\/intent-filter>/;
  if (launcherRe.test(manifest)) {
    manifest = manifest.replace(launcherRe, "$1");
    const aliases = Object.keys(ICON_VARIANTS)
      .map((name) =>
        `<activity-alias android:name=".Icon_${name}" android:targetActivity=".MainActivity" android:exported="true" ` +
        `android:enabled="${name === "reson" ? "true" : "false"}" ` +
        `android:icon="${name === "reson" ? "@mipmap/ic_launcher" : `@mipmap/ic_reson_${name}`}" ` +
        `android:roundIcon="${name === "reson" ? "@mipmap/ic_launcher" : `@mipmap/ic_reson_${name}`}">` +
        `<intent-filter><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent-filter>` +
        `</activity-alias>`
      )
      .join("\n    ");
    manifest = manifest.replace(/(<\/activity>)/, `$1\n    ${aliases}`);
    console.log("-> Startbildschirm-Symbole je Theme eingetragen");
  } else {
    console.log("-> MainActivity-LAUNCHER nicht gefunden - Symbolwechsel bleibt aus");
  }
}

/* Android Auto: Symbole fuer die eigenen Knoepfe (Herz, Zufall, Wiederholen,
   Radio) - weiss, Auto faerbt sie selbst ein. */
const vec = (paths) => `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
${paths}
</vector>
`;
const stroke = (d) => `  <path android:pathData="${d}" android:strokeColor="#FFFFFFFF" android:strokeWidth="2" android:strokeLineCap="round" android:strokeLineJoin="round" android:fillColor="#00000000"/>`;
const fill = (d) => `  <path android:pathData="${d}" android:fillColor="#FFFFFFFF"/>`;
const HEART = "M12,20.5s-7.5,-4.6 -9.6,-9.3C0.9,7.8 3,4 6.7,4c2.1,0 3.6,1.2 4.3,2.4C11.7,5.2 13.2,4 15.3,4 19,4 21.1,7.8 19.6,11.2 17.5,15.9 12,20.5 12,20.5z";
const SHUFFLE = "M16,3h5v5M4,20L21,3M21,16v5h-5M15,15l6,6M4,4l5,5";
const REPEAT = "M17,2l4,4 -4,4M3,11V9a4,4 0,0 1,4 -4h14M7,22l-4,-4 4,-4M21,13v2a4,4 0,0 1,-4 4H3";
const RADIO = "M12,12m-2,0a2,2 0,1 0,4 0a2,2 0,1 0,-4 0M16.2,7.8a6,6 0,0 1,0 8.5M7.8,16.2a6,6 0,0 1,0 -8.5M19.1,4.9a10,10 0,0 1,0 14.2M4.9,19.1a10,10 0,0 1,0 -14.2";
const DOT = "M12,23.2m-1.3,0a1.3,1.3 0,1 0,2.6 0a1.3,1.3 0,1 0,-2.6 0";
const ICONS = {
  ic_auto_heart: stroke(HEART),
  ic_auto_heart_on: fill(HEART),
  ic_auto_shuffle: stroke(SHUFFLE),
  ic_auto_shuffle_on: stroke(SHUFFLE) + "\n" + fill(DOT),
  ic_auto_repeat: stroke(REPEAT),
  ic_auto_repeat_on: stroke(REPEAT) + "\n" + fill(DOT),
  ic_auto_repeat_one: stroke(REPEAT) + "\n" + stroke("M11,10h1v4"),
  ic_auto_radio: stroke(RADIO),
  ic_auto_radio_on: stroke(RADIO) + "\n" + fill(DOT),
};
for (const [name, body] of Object.entries(ICONS)) writeFileSync(join(resDir, "drawable", `${name}.xml`), vec(body));
console.log("-> Android-Auto-Knopfsymbole geschrieben");

/* ===== Startbildschirm-Widget (ResonWidget.kt) ===== */
const W = {
  ic_widget_play: fill("M8,5.2L19,12L8,18.8Z"),
  ic_widget_pause: fill("M6.5,5h3.7v14H6.5zM13.8,5h3.7v14h-3.7z"),
  ic_widget_prev: fill("M19,20L9,12L19,4Z") + "\n" + stroke("M5,19V5"),
  ic_widget_next: fill("M5,4L15,12L5,20Z") + "\n" + stroke("M19,5v14"),
};
for (const [name, body] of Object.entries(W)) writeFileSync(join(resDir, "drawable", `${name}.xml`), vec(body));
writeFileSync(join(resDir, "drawable", "reson_widget_bg.xml"), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="#FFFFFFFF"/>
  <corners android:radius="24dp"/>
</shape>
`);
writeFileSync(join(resDir, "drawable", "reson_widget_circle.xml"), `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
  <solid android:color="#FFFFFFFF"/>
</shape>
`);
mkdirSync(join(resDir, "layout"), { recursive: true });
writeFileSync(join(resDir, "layout", "reson_widget.xml"), `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/widget_root" android:layout_width="match_parent" android:layout_height="match_parent">
  <ImageView android:id="@+id/widget_bg" android:layout_width="match_parent" android:layout_height="match_parent"
      android:src="@drawable/reson_widget_bg" android:scaleType="fitXY" android:importantForAccessibility="no"/>
  <LinearLayout android:layout_width="match_parent" android:layout_height="match_parent"
      android:orientation="horizontal" android:gravity="center_vertical" android:padding="12dp">
    <ImageView android:id="@+id/widget_cover" android:layout_width="72dp" android:layout_height="72dp"
        android:scaleType="centerCrop" android:contentDescription="Cover"/>
    <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"
        android:orientation="vertical" android:paddingStart="12dp" android:paddingEnd="4dp">
      <LinearLayout android:id="@+id/widget_text" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical">
        <TextView android:id="@+id/widget_title" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:textSize="15sp" android:textStyle="bold" android:maxLines="1" android:ellipsize="end" android:text="Reson"/>
        <TextView android:id="@+id/widget_artist" android:layout_width="match_parent" android:layout_height="wrap_content"
            android:textSize="13sp" android:maxLines="1" android:ellipsize="end"/>
      </LinearLayout>
      <LinearLayout android:layout_width="match_parent" android:layout_height="48dp" android:orientation="horizontal"
          android:gravity="center_vertical" android:layout_marginTop="6dp">
        <ImageButton android:id="@+id/widget_prev" android:layout_width="44dp" android:layout_height="44dp"
            android:background="@android:color/transparent" android:src="@drawable/ic_widget_prev" android:contentDescription="Zurück"/>
        <FrameLayout android:layout_width="48dp" android:layout_height="48dp" android:layout_marginStart="6dp" android:layout_marginEnd="6dp">
          <ImageView android:id="@+id/widget_play_bg" android:layout_width="match_parent" android:layout_height="match_parent"
              android:src="@drawable/reson_widget_circle" android:importantForAccessibility="no"/>
          <ImageButton android:id="@+id/widget_play" android:layout_width="match_parent" android:layout_height="match_parent"
              android:background="@android:color/transparent" android:padding="12dp" android:scaleType="fitCenter"
              android:src="@drawable/ic_widget_play" android:contentDescription="Abspielen"/>
        </FrameLayout>
        <ImageButton android:id="@+id/widget_next" android:layout_width="44dp" android:layout_height="44dp"
            android:background="@android:color/transparent" android:src="@drawable/ic_widget_next" android:contentDescription="Weiter"/>
      </LinearLayout>
    </LinearLayout>
  </LinearLayout>
</FrameLayout>
`);
writeFileSync(join(xmlDir, "reson_widget_info.xml"), `<?xml version="1.0" encoding="utf-8"?>
<appwidget-provider xmlns:android="http://schemas.android.com/apk/res/android"
    android:minWidth="250dp" android:minHeight="110dp"
    android:targetCellWidth="4" android:targetCellHeight="2"
    android:resizeMode="horizontal|vertical" android:updatePeriodMillis="0"
    android:initialLayout="@layout/reson_widget" android:previewLayout="@layout/reson_widget"
    android:widgetCategory="home_screen" android:description="@string/app_name"/>
`);
const widgetTag =
  '<receiver android:name=".ResonWidget" android:exported="true" android:label="Reson">' +
  '<intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>' +
  '<meta-data android:name="android.appwidget.provider" android:resource="@xml/reson_widget_info" /></receiver>';
if (!manifest.includes('android:name=".ResonWidget"')) {
  manifest = manifest.replace(/(<\/application>)/, `    ${widgetTag}\n$1`);
  console.log("-> Widget im Manifest eingetragen");
}
writeFileSync(
  join(xmlDir, "automotive_app_desc.xml"),
  '<?xml version="1.0" encoding="utf-8"?>\n<automotiveApp>\n    <uses name="media" />\n</automotiveApp>\n'
);

writeFileSync(manifestPath, manifest);
console.log("-> patched AndroidManifest.xml");

// PlaybackService.kt uses MediaSessionCompat/MediaStyle from the
// androidx.media artifact (which, confusingly, still publishes under the
// android.support.v4.media package for compat reasons) - Tauri's generated
// build.gradle.kts doesn't include it by default, so the Kotlin compile
// fails with "Unresolved reference" until this dependency is added.
let gradle = readFileSync(gradlePath, "utf8");
const mediaDep = 'implementation("androidx.media:media:1.7.0")';
if (!gradle.includes(mediaDep)) {
  gradle = gradle.replace(/(dependencies\s*\{)/, `$1\n    ${mediaDep}`);
  console.log("-> added androidx.media dependency to build.gradle.kts");
} else {
  console.log("-> androidx.media dependency already present");
}
// NowPlayingPlugin.kt reicht die Systemleisten-Abstaende per
// WebViewCompat.addDocumentStartJavaScript an die Seite. wry nutzt
// androidx.webkit selbst schon - nur falls die Vorlage es mal nicht
// mehr mitbringt, hier nachziehen.
if (!gradle.includes("androidx.webkit:webkit")) {
  gradle = gradle.replace(/(dependencies\s*\{)/, `$1\n    implementation("androidx.webkit:webkit:1.12.1")`);
  console.log("-> added androidx.webkit dependency to build.gradle.kts");
}

/* ===== R8/Minify im Release abschalten =====
   Der Debug-Build (bisher der einzige) laeuft mit isMinifyEnabled = false,
   der Release-Build mit true. R8 wirft dabei alles weg, was es fuer
   unerreichbar haelt - und erkennt Reflection nicht. Tauri laedt seine
   Kotlin-Plugins aber genau so: NowPlayingPlugin wird ueber seinen
   Klassennamen geladen und seine @Command-Methoden per Reflection
   aufgerufen. Die mitgelieferten Keep-Regeln (proguard-tauri.pro,
   proguard-wry.pro) decken nur Tauris eigene Klassen ab, nicht unsere.

   Das Tueckische: der Build bliebe gruen, der Fehler zeigte sich erst auf
   dem Handy als Absturz oder als tote Medien-Benachrichtigung. Der Gewinn
   waere dabei minimal - der Loewenanteil des APK sind die nativen
   Rust-Bibliotheken und die WebView-Assets, an die R8 gar nicht rangeht. */
const minifyAn = "isMinifyEnabled = true";
if (gradle.includes(minifyAn)) {
  gradle = gradle.replace(minifyAn, "isMinifyEnabled = false");
  console.log("-> R8/Minify im Release abgeschaltet");
} else {
  console.log("-> R8/Minify bereits aus");
}

/* ===== Signatur fuer den Play-Store =====
   Google Play nimmt nur Uploads an, die mit einem echten Schluessel
   signiert sind - die Debug-Signatur, mit der Gradle sonst baut, lehnt es
   ab. Das generierte Projekt weiss davon nichts, also wird der
   Signatur-Block hier nachtraeglich eingesetzt.

   Angeschaltet wird das allein durch die Anwesenheit von
   gen/android/keystore.properties (schreibt die CI aus den hinterlegten
   Geheimnissen, siehe build.yml). Fehlt die Datei - etwa in einer Kopie
   des Projekts ohne Schluessel -, bleibt alles wie vorher und der Build
   laeuft weiter durch, statt mit einem Fehler stehenzubleiben.

   Der Schluessel selbst gehoert NIE ins Projekt: weder die .jks-Datei
   noch die Passwoerter. Wer ihn verliert, kann die App bei Play nie
   wieder aktualisieren - deshalb liegt er beim Besitzer und in den
   GitHub-Geheimnissen, sonst nirgends. */
const keystorePropsPath = join(androidRoot, "keystore.properties");
if (existsSync(keystorePropsPath)) {
  if (!gradle.includes('signingConfigs.getByName("release")')) {
    // Importe muessen in einem Kotlin-Skript ganz oben stehen. Das
    // generierte Skript bringt Properties schon selbst mit - deshalb hier
    // nur nachlegen, wenn es fehlt, und sonst nichts anfassen. Gelesen wird
    // bewusst ueber propsFile.inputStream() statt FileInputStream: sonst
    // haengt der eingesetzte Block an einem zweiten Import, der bei
    // vorhandenem Properties-Import nie mitkaeme (genau daran ist der Build
    // gescheitert - "Unresolved reference: FileInputStream").
    if (!gradle.includes("import java.util.Properties")) {
      gradle = `import java.util.Properties\n\n${gradle}`;
    }

    const signingBlock = `
    signingConfigs {
        create("release") {
            val propsFile = rootProject.file("keystore.properties")
            if (propsFile.exists()) {
                val props = Properties()
                propsFile.inputStream().use { props.load(it) }
                // ?: error(...) statt "as String": fehlt ein Wert (leeres
                // GitHub-Geheimnis, vertippter Name), sagt Gradle sonst nur
                // "null cannot be cast to non-null type kotlin.String" und
                // man sucht im falschen Eck.
                keyAlias = props.getProperty("keyAlias")
                    ?: error("keystore.properties: keyAlias fehlt")
                keyPassword = props.getProperty("password")
                    ?: error("keystore.properties: password fehlt")
                // rootProject.file und NICHT file(): dieses Skript gehoert
                // zum app-Modul, file() wuerde also in gen/android/app/
                // suchen - die Schluesseldatei liegt aber eine Ebene
                // hoeher neben keystore.properties.
                storeFile = rootProject.file(
                    props.getProperty("storeFile")
                        ?: error("keystore.properties: storeFile fehlt")
                )
                storePassword = props.getProperty("storePassword")
                    ?: error("keystore.properties: storePassword fehlt")
            }
        }
    }
`;
    gradle = gradle.replace(/(android\s*\{)/, `$1\n${signingBlock}`);

    // Eine schon vorhandene Zuweisung im release-Block muss weg: in Kotlin
    // gewinnt die LETZTE, eine danebengesetzte Zeile waere also wirkungslos.
    gradle = gradle.replace(
      /(getByName\("release"\)\s*\{)([\s\S]*?)(\n\s*\})/,
      (_m, kopf, inhalt, ende) =>
        kopf +
        inhalt.replace(/\n\s*signingConfig\s*=.*/g, "") +
        '\n            signingConfig = signingConfigs.getByName("release")' +
        ende
    );
    console.log("-> Signatur-Konfiguration in build.gradle.kts eingesetzt");
  } else {
    console.log("-> Signatur-Konfiguration bereits vorhanden");
  }
} else {
  console.log("-> kein keystore.properties gefunden - Build bleibt unsigniert (Debug)");
}

writeFileSync(gradlePath, gradle);
