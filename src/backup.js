/* ===== Backup: Einstellungen (klein, JSON) + Komplette Bibliothek (ZIP) =====
   App-native Zusatzfunktion ohne Flask-Vorbild (wie Handy-Sync in sync.js,
   M3U-Export in m3u-export.js) - kein eigener Cloud-Account/Server, der
   Nutzer waehlt selbst einen Zielordner (z.B. einen OneDrive/GDrive-
   Ordner) ueber den normalen Speichern-Dialog.

   Einstellungs-Backup laeuft komplett hier im Frontend (localStorage ist
   sowieso nur hier sichtbar). Der Komplett-ZIP dagegen laeuft in Rust
   (backup.rs export_library_zip/import_library_zip) - Musik-Bibliotheken
   koennen mehrere GB gross sein, das per IPC durchzureichen waere sowohl
   langsam als auch speicherhungrig; Rust bekommt nur den vom Dialog
   gewaehlten Zielpfad und schreibt/liest die Datei direkt. */
(function () {
  "use strict";
  if (!window.__TAURI__) return;
  const { invoke } = window.__TAURI__.core;

  const exportSettingsBtn = document.getElementById("exportSettingsBtn");
  const importSettingsBtn = document.getElementById("importSettingsBtn");
  const exportZipBtn = document.getElementById("exportZipBtn");
  const importZipBtn = document.getElementById("importZipBtn");
  if (!exportSettingsBtn) return;

  function toast(msg) {
    if (typeof showToast === "function") showToast(msg);
  }
  function errMsg(err) {
    return String(err && err.message ? err.message : err);
  }
  function todayStamp() {
    return new Date().toISOString().slice(0, 10);
  }

  exportSettingsBtn.addEventListener("click", async () => {
    exportSettingsBtn.disabled = true;
    try {
      const data = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        data[key] = localStorage.getItem(key);
      }
      const json = JSON.stringify(
        { app: "reson", kind: "settings-backup", version: 1, exportedAt: Date.now(), localStorage: data },
        null,
        2
      );
      const path = await window.__TAURI__.dialog.save({
        defaultPath: `reson-einstellungen-${todayStamp()}.json`,
        filters: [{ name: "Reson-Backup", extensions: ["json"] }],
      });
      if (!path) return;
      await invoke("write_settings_backup", { path, contents: json });
      toast(t("Einstellungen gesichert"));
    } catch (err) {
      toast(errMsg(err));
    } finally {
      exportSettingsBtn.disabled = false;
    }
  });

  if (importSettingsBtn) {
    importSettingsBtn.addEventListener("click", async () => {
      importSettingsBtn.disabled = true;
      try {
        const path = await window.__TAURI__.dialog.open({
          multiple: false,
          filters: [{ name: "Reson-Backup", extensions: ["json"] }],
        });
        if (!path) return;
        const text = await invoke("read_settings_backup", { path });
        const parsed = JSON.parse(text);
        if (!parsed || parsed.kind !== "settings-backup" || !parsed.localStorage) {
          throw new Error(t("Keine gültige Einstellungs-Backup-Datei."));
        }
        // Inhalt pruefen statt blind uebernehmen. Die Datei kommt aus dem
        // Dateisystem, kann also auch von woanders stammen (weitergegeben,
        // heruntergeladen). Erlaubt sind nur Zeichenketten-Paare in
        // vernuenftiger Groesse - alles andere wuerde beim setItem() still
        // zu "[object Object]" verkuemmern und Einstellungen zerschiessen,
        // und ein aufgeblaehter Eintrag koennte den Speicher der App
        // sprengen.
        const eintraege = Object.entries(parsed.localStorage);
        const MAX_SCHLUESSEL = 2000;
        const MAX_WERT_ZEICHEN = 5 * 1024 * 1024;
        if (eintraege.length > MAX_SCHLUESSEL) {
          throw new Error(t("Keine gültige Einstellungs-Backup-Datei."));
        }
        const sauber = eintraege.filter(
          ([k, v]) =>
            typeof k === "string" &&
            k.length > 0 &&
            k.length <= 200 &&
            typeof v === "string" &&
            v.length <= MAX_WERT_ZEICHEN
        );
        if (!sauber.length) {
          throw new Error(t("Keine gültige Einstellungs-Backup-Datei."));
        }
        sauber.forEach(([k, v]) => localStorage.setItem(k, v));
        toast(t("Einstellungen wiederhergestellt – App startet neu …"));
        setTimeout(() => window.location.reload(), 1200);
      } catch (err) {
        toast(errMsg(err));
        importSettingsBtn.disabled = false;
      }
    });
  }

  if (exportZipBtn) {
    exportZipBtn.addEventListener("click", async () => {
      exportZipBtn.disabled = true;
      const orig = exportZipBtn.textContent;
      exportZipBtn.textContent = t("Wird gepackt …");
      try {
        const path = await window.__TAURI__.dialog.save({
          defaultPath: `reson-bibliothek-${todayStamp()}.zip`,
          filters: [{ name: "ZIP-Archiv", extensions: ["zip"] }],
        });
        if (!path) return;
        await invoke("export_library_zip", { destPath: path });
        toast(t("Bibliothek als ZIP exportiert"));
      } catch (err) {
        toast(errMsg(err));
      } finally {
        exportZipBtn.disabled = false;
        exportZipBtn.textContent = orig;
      }
    });
  }

  /* ---------- Musik importieren: ZIP oder ganzer Ordner ----------
     Beide laufen in Rust (backup.rs) und melden zurueck, was passiert ist:
     neu, schon vorhanden, nicht unterstuetztes Format. Der Knopf zeigt
     waehrenddessen einen Hinweis, ohne sein Symbol zu verlieren (vorher
     ersetzte textContent den ganzen Inhalt). */
  const importFolderBtn = document.getElementById("importFolderBtn");
  const importResult = document.getElementById("importResult");

  function setBusy(btn, busy, label) {
    const span = btn.querySelector("span[data-i18n]") || btn;
    if (busy) {
      btn.dataset.label = span.textContent;
      span.textContent = label;
      btn.disabled = true;
      btn.setAttribute("aria-busy", "true");
    } else {
      if (btn.dataset.label) span.textContent = btn.dataset.label;
      btn.disabled = false;
      btn.removeAttribute("aria-busy");
    }
  }

  function describe(sum) {
    const parts = [];
    if (sum.imported) parts.push(t("{count} Titel hinzugefügt", { count: sum.imported }));
    if (sum.existing) parts.push(t("{count} schon vorhanden", { count: sum.existing }));
    if (sum.unsupported) parts.push(t("{count} in einem nicht unterstützten Format (z. B. FLAC/WAV) übersprungen", { count: sum.unsupported }));
    if (!parts.length) return t("Keine Songs gefunden. Unterstützt werden MP3, M4A und MP4.");
    let text = parts.join(" · ");
    if (sum.playlists && sum.playlists.length) {
      text += " – " + t("Playlists: {names}", { names: sum.playlists.slice(0, 6).join(", ") + (sum.playlists.length > 6 ? " …" : "") });
    }
    return text;
  }

  function showResult(text, isError) {
    if (!importResult) return toast(text);
    importResult.textContent = text;
    importResult.classList.remove("hidden");
    importResult.classList.toggle("is-error", !!isError);
  }

  async function runImport(btn, pick, command, busyLabel) {
    let path;
    try {
      path = await pick();
    } catch (err) {
      return showResult(errMsg(err), true);
    }
    if (!path) return;
    if (Array.isArray(path)) path = path[0];
    setBusy(btn, true, busyLabel);
    try {
      const sum = await invoke(command, { srcPath: path });
      const text = describe(sum);
      showResult(text, !sum.imported && !sum.existing);
      toast(text);
      if (typeof refreshLibrary === "function") await refreshLibrary();
    } catch (err) {
      showResult(errMsg(err), true);
    } finally {
      setBusy(btn, false);
    }
  }

  if (importZipBtn) {
    importZipBtn.addEventListener("click", () =>
      runImport(
        importZipBtn,
        () => window.__TAURI__.dialog.open({ multiple: false, filters: [{ name: "ZIP-Archiv", extensions: ["zip"] }] }),
        "import_library_zip",
        t("Wird entpackt …")
      )
    );
  }
  if (importFolderBtn) {
    importFolderBtn.addEventListener("click", () =>
      runImport(
        importFolderBtn,
        () => window.__TAURI__.dialog.open({ directory: true, multiple: false }),
        "import_music_folder",
        t("Wird kopiert …")
      )
    );
  }

  // Papierkorb / Health-Check sind von der Seitenleiste in die
  // Einstellungen gewandert: Knopf schliesst die Einstellungen und oeffnet
  // die Ansicht.
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-open-view]");
    if (!b) return;
    const close = document.getElementById("settingsModalClose");
    if (close) close.click();
    if (typeof showView === "function") showView(b.dataset.openView);
  });
})();
