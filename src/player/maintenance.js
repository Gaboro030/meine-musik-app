/* ===== Trash (Papierkorb) ===== */
async function loadTrash() {
  let entries = [];
  try {
    const res = await fetch("/api/trash");
    const data = await res.json();
    entries = data.trash || [];
  } catch (_) {
    entries = [];
  }
  renderTrash(entries);
}

function renderTrash(entries) {
  trashTableBody.innerHTML = "";
  trashEmpty.classList.toggle("hidden", entries.length > 0);
  entries
    .slice()
    .sort((a, b) => (b.trashed_at || 0) - (a.trashed_at || 0))
    .forEach((entry) => {
      const tr = document.createElement("tr");
      tr.className = "track-row";

      const tdTitle = document.createElement("td");
      tdTitle.textContent = entry.filename.replace(/\.[^.]+$/, ""); // Endung ist nur Technik

      const tdPlaylist = document.createElement("td");
      tdPlaylist.textContent = entry.playlist;

      const tdDate = document.createElement("td");
      tdDate.textContent = entry.trashed_at
        ? new Date(entry.trashed_at * 1000).toLocaleString(getLanguage() === "en" ? "en-US" : "de-DE")
        : "—";

      const tdActions = document.createElement("td");
      tdActions.className = "trash-actions-cell";
      const restoreBtn = document.createElement("button");
      restoreBtn.className = "trash-restore-btn";
      restoreBtn.innerHTML = icon("restore");
      restoreBtn.title = t("Wiederherstellen");
      restoreBtn.addEventListener("click", () => restoreTrashEntry(entry.id));
      const deleteBtn = document.createElement("button");
      deleteBtn.className = "trash-delete-btn";
      deleteBtn.innerHTML = icon("trash");
      deleteBtn.title = t("Endgültig löschen");
      deleteBtn.addEventListener("click", () => deleteTrashEntryForever(entry.id));
      tdActions.append(restoreBtn, deleteBtn);

      tr.append(tdTitle, tdPlaylist, tdDate, tdActions);
      trashTableBody.appendChild(tr);
    });
}

async function restoreTrashEntry(id) {
  try {
    const res = await fetch(`/api/trash/${id}/restore`, { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Wiederherstellen fehlgeschlagen."));
    showToast(t("↩️ Titel wiederhergestellt"));
    await refreshLibrary();
    await loadTrash();
  } catch (err) {
    showToast(err.message || t("Wiederherstellen fehlgeschlagen."));
  }
}

/* ===== Duplikat-Erkennung =====
   find_duplicates (Rust) gruppiert alle Tracks der ganzen Bibliothek nach
   normalisiertem Titel+Interpret - z.B. derselbe Song, der versehentlich in
   zwei Playlists gelandet ist. Löschen nutzt denselben Weg wie ein
   normales Entfernen aus einer Playlist (Papierkorb, kein Hard-Delete). */
async function loadDuplicates() {
  let groups = [];
  try {
    const res = await fetch("/api/duplicates");
    const data = await res.json();
    groups = data.groups || [];
  } catch (_) {
    groups = [];
  }
  renderDuplicates(groups);
}

function renderDuplicates(groups) {
  duplicatesList.innerHTML = "";
  duplicatesEmpty.classList.toggle("hidden", groups.length > 0);
  groups.forEach((group) => {
    const card = document.createElement("div");
    card.className = "duplicate-group-card";
    const heading = document.createElement("div");
    heading.className = "duplicate-group-heading";
    heading.textContent = `${group.label} (${group.tracks.length}×)`;
    card.appendChild(heading);

    group.tracks.forEach((track, i) => {
      const row = document.createElement("div");
      row.className = "duplicate-track-row";
      const info = document.createElement("div");
      info.className = "duplicate-track-info";
      info.textContent = `${i === 0 ? "" : ""}${track.playlist} — ${track.file}`;
      const delBtn = document.createElement("button");
      delBtn.className = "trash-delete-btn";
      delBtn.innerHTML = icon("trash");
      delBtn.title = t("In den Papierkorb verschieben");
      delBtn.addEventListener("click", async () => {
        try {
          const res = await fetch(
            `/api/library/track/${encodeURIComponent(track.playlist)}/${encodeURIComponent(track.file)}`,
            { method: "DELETE" }
          );
          const data = await res.json();
          if (!res.ok) throw new Error(t("Löschen fehlgeschlagen."));
          if (data.trash_id) {
            showUndoToast(t("In den Papierkorb verschoben"), () => undoDelete(data.trash_id));
          } else {
            showToast(t("In den Papierkorb verschoben"));
          }
          // Duplikate-Ansicht ist nicht an currentPlaylist/currentTrackIndex
          // gebunden (kann aus jeder Playlist loeschen) - deshalb hier extra
          // gegen nowPlayingMeta pruefen, statt wie in deleteTrack() gegen
          // den Index. Sonst zeigt der Player weiter auf eine gerade
          // verschobene Datei.
          stopIfNowPlaying(track.playlist, track.file);
          await refreshLibrary();
          await loadDuplicates();
        } catch (err) {
          showToast(err.message || t("Löschen fehlgeschlagen."));
        }
      });
      row.append(info, delBtn);
      card.appendChild(row);
    });
    duplicatesList.appendChild(card);
  });
}

/* ===== Health-Check =====
   Findet verwaiste Sidecar-Dateien (Cover/Album/Interpret/Lyrics-Cache ohne
   zugehoerigen Track - z.B. nach manuellem Loeschen/Umbenennen ausserhalb
   der App) und Papierkorb-Eintraege, deren Datei physisch fehlt (Restore
   wuerde da scheitern). Rein informativ + ein "Alles bereinigen"-Knopf,
   keine Einzelauswahl - fuer den seltenen Aufraeum-Fall reicht das. */
async function loadHealthCheck() {
  healthOk.classList.add("hidden");
  healthOrphansSection.classList.add("hidden");
  healthTrashSection.classList.add("hidden");
  healthCleanupBtn.disabled = true;
  healthOrphansList.textContent = "";
  healthTrashList.textContent = "";
  let report = { orphaned_sidecars: [], broken_trash_entries: [] };
  try {
    const res = await fetch("/api/health-check");
    report = await res.json();
  } catch (_) {
    /* leerer Report - zeigt "alles sauber", ist im Zweifel harmloser als ein Fehler-Toast */
  }
  renderHealthCheck(report);
}

function renderHealthCheck(report) {
  const orphans = report.orphaned_sidecars || [];
  const brokenTrash = report.broken_trash_entries || [];
  const nothingFound = !orphans.length && !brokenTrash.length;

  healthOk.classList.toggle("hidden", !nothingFound);
  healthCleanupBtn.disabled = nothingFound;

  healthOrphansSection.classList.toggle("hidden", !orphans.length);
  healthOrphansList.textContent = "";
  orphans.forEach((o) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    row.textContent = `${o.playlist} — ${o.filename}`;
    healthOrphansList.appendChild(row);
  });

  healthTrashSection.classList.toggle("hidden", !brokenTrash.length);
  healthTrashList.textContent = "";
  brokenTrash.forEach((t) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    row.textContent = `${t.playlist} — ${t.filename}`;
    healthTrashList.appendChild(row);
  });
}

healthScanBtn.addEventListener("click", loadHealthCheck);
healthCleanupBtn.addEventListener("click", async () => {
  healthCleanupBtn.disabled = true;
  try {
    const res = await fetch("/api/health-check/cleanup", { method: "POST" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Bereinigen fehlgeschlagen."));
    const total = (data.removed_sidecars || 0) + (data.removed_trash_entries || 0);
    showToast(total ? t("{count} Eintrag/Einträge bereinigt", { count: total }) : t("Nichts zu bereinigen."));
    await loadHealthCheck();
  } catch (err) {
    showToast(err.message || t("Bereinigen fehlgeschlagen."));
    healthCleanupBtn.disabled = false;
  }
});

/* ===== Auto-Trim Stille (Health-Check-Erweiterung) =====
   Bewusst NICHT Teil von loadHealthCheck() oben - der laeuft automatisch
   bei jedem Oeffnen der Seite, ein ffmpeg-Scan pro Track waere dafuer zu
   langsam. Eigener Button, eigener Scan, nur auf expliziten Klick. */
function renderSilenceHits(hits) {
  silenceList.innerHTML = "";
  silenceOk.classList.toggle("hidden", hits.length > 0);
  hits.forEach((hit) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    const label = document.createElement("span");
    label.className = "stats-list-label";
    label.textContent = `${hit.playlist} — ${hit.title}`;
    const detail = document.createElement("span");
    detail.className = "stats-list-count";
    const parts = [];
    if (hit.leading >= 0.5) parts.push(t("Anfang: {s}s", { s: hit.leading.toFixed(1) }));
    if (hit.trailing >= 0.5) parts.push(t("Ende: {s}s", { s: hit.trailing.toFixed(1) }));
    detail.textContent = parts.join(" · ");
    const trimBtn = document.createElement("button");
    trimBtn.type = "button";
    trimBtn.className = "btn-secondary";
    trimBtn.textContent = t("Trimmen");
    trimBtn.addEventListener("click", async () => {
      trimBtn.disabled = true;
      trimBtn.textContent = t("Wird getrimmt …");
      try {
        const res = await fetch("/api/health-check/silence/trim", {
          method: "POST",
          body: JSON.stringify({ playlist: hit.playlist, filename: hit.filename }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t("Trimmen fehlgeschlagen."));
        row.remove();
        if (!silenceList.children.length) silenceOk.classList.remove("hidden");
        showUndoToast(t('Stille entfernt: „{title}"', { title: hit.title }), async () => {
          try {
            const undoRes = await fetch("/api/health-check/silence/undo", {
              method: "POST",
              body: JSON.stringify({ trashId: data.trash_id, playlist: hit.playlist, filename: hit.filename }),
            });
            if (!undoRes.ok) throw new Error();
            showToast(t("Rückgängig gemacht."));
            await refreshLibrary();
          } catch (_) {
            showToast(t("Rückgängig machen fehlgeschlagen."));
          }
        });
        await refreshLibrary();
      } catch (err) {
        showToast(err.message || t("Trimmen fehlgeschlagen."));
        trimBtn.disabled = false;
        trimBtn.textContent = t("Trimmen");
      }
    });
    row.append(label, detail, trimBtn);
    silenceList.appendChild(row);
  });
}

silenceScanBtn.addEventListener("click", async () => {
  silenceScanBtn.disabled = true;
  const origLabel = silenceScanBtn.textContent;
  silenceScanBtn.textContent = t("Scanne …");
  silenceOk.classList.add("hidden");
  silenceList.innerHTML = "";
  try {
    const res = await fetch("/api/health-check/silence");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Scan fehlgeschlagen."));
    renderSilenceHits(data.hits || []);
  } catch (err) {
    showToast(err.message || t("Scan fehlgeschlagen."));
  } finally {
    silenceScanBtn.disabled = false;
    silenceScanBtn.textContent = origLabel;
  }
});

/* ===== Lautstärke-Messung (Health-Check-Erweiterung) =====
   Wie der Stille-Scan bewusst nur auf Knopfdruck: ffmpeg muss dafür jede
   Datei einmal komplett dekodieren. Der Fortschritt kommt als Tauri-Event
   ("loudness-progress") herein, weil ein einzelner invoke() über eine
   grössere Bibliothek minutenlang wortlos hängen würde. */
const loudnessScanBtn = document.getElementById("loudnessScanBtn");
const loudnessRescanBtn = document.getElementById("loudnessRescanBtn");
const loudnessProgressWrap = document.getElementById("loudnessProgressWrap");
const loudnessProgressBar = document.getElementById("loudnessProgressBar");
const loudnessProgressLabel = document.getElementById("loudnessProgressLabel");
const loudnessStatus = document.getElementById("loudnessStatus");

function renderLoudnessSummary() {
  const count = Object.keys(loudnessGains).length;
  if (!count) {
    loudnessStatus.textContent = t("Noch nichts gemessen - bis dahin gleicht ein Kompressor grob aus.");
    return;
  }
  const values = Object.values(loudnessGains).map((e) => e.gain_db);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  loudnessStatus.textContent = t("{count} Titel vermessen · Korrektur im Schnitt {avg} dB", {
    count,
    avg: avg.toFixed(1),
  });
}

async function runLoudnessScan(rescan) {
  loudnessScanBtn.disabled = true;
  loudnessRescanBtn.disabled = true;
  loudnessProgressWrap.classList.remove("hidden");
  loudnessProgressBar.style.width = "0%";
  loudnessProgressLabel.textContent = t("Vorbereitung …");

  let unlisten = null;
  try {
    if (window.__TAURI__) {
      unlisten = await window.__TAURI__.event.listen("loudness-progress", (e) => {
        const { done, total, file } = e.payload || {};
        const pct = total ? (done / total) * 100 : 0;
        loudnessProgressBar.style.width = `${pct}%`;
        loudnessProgressLabel.textContent = total
          ? `${done} / ${total}${file ? ` — ${file}` : ""}`
          : t("Alles bereits vermessen.");
      });
    }
    const res = await fetch("/api/health-check/loudness/scan", {
      method: "POST",
      body: JSON.stringify({ rescan: !!rescan }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Messung fehlgeschlagen."));
    loudnessGains = data.gains || {};
    // Der gerade laufende Titel soll die frische Messung sofort nutzen,
    // nicht erst beim nächsten Songwechsel.
    applyReplayGainForActiveTrack(audioEl.getAttribute("src") || "");
    renderLoudnessSummary();
    showToast(
      data.failed
        ? t("{n} Titel vermessen, {f} fehlgeschlagen.", { n: data.analyzed, f: data.failed })
        : t("{n} Titel vermessen.", { n: data.analyzed })
    );
  } catch (err) {
    showToast(err.message || t("Messung fehlgeschlagen."));
  } finally {
    if (unlisten) unlisten();
    loudnessProgressWrap.classList.add("hidden");
    loudnessScanBtn.disabled = false;
    loudnessRescanBtn.disabled = false;
  }
}

loudnessScanBtn.addEventListener("click", () => runLoudnessScan(false));
loudnessRescanBtn.addEventListener("click", () => runLoudnessScan(true));

/* ===== Qualitäts-Upgrade (Health-Check-Erweiterung) =====
   Scan und Aufwerten sind bewusst getrennt: der Scan liest nur ffmpeg-
   Kopfzeilen (schnell), das Aufwerten lädt pro Titel eine komplette Datei
   neu (langsam, kostet Bandbreite) - das soll niemand aus Versehen für die
   halbe Bibliothek auslösen.

   "Alle aufwerten" läuft hier im Frontend über dieselbe Einzel-Route statt
   über einen eigenen Batch-Befehl im Backend: so bleibt jeder Titel für
   sich rückgängig machbar, und ein Fehlschlag bei einem stoppt die
   anderen nicht. */
const qualityScanBtn = document.getElementById("qualityScanBtn");
const qualityUpgradeAllBtn = document.getElementById("qualityUpgradeAllBtn");
const qualityProgressWrap = document.getElementById("qualityProgressWrap");
const qualityProgressBar = document.getElementById("qualityProgressBar");
const qualityProgressLabel = document.getElementById("qualityProgressLabel");
const qualityOk = document.getElementById("qualityOk");
const qualityList = document.getElementById("qualityList");

/* Wertet einen Titel auf und pflegt dabei seine Zeile in der Liste.
   Liefert true bei Erfolg - "Alle aufwerten" zählt damit mit. */
async function upgradeOneTrack(hit, row, btn) {
  const origLabel = btn.textContent;
  btn.disabled = true;
  btn.textContent = t("Suche …");
  try {
    const res = await fetch("/api/health-check/quality/upgrade", {
      method: "POST",
      body: JSON.stringify({
        playlist: hit.playlist,
        filename: hit.filename,
        title: hit.title,
        artist: hit.artist || "",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Aufwerten fehlgeschlagen."));
    row.remove();
    if (!qualityList.children.length) {
      qualityOk.classList.remove("hidden");
      qualityUpgradeAllBtn.classList.add("hidden");
    }
    showUndoToast(
      t('{title}: {old} → {new} kbps', { title: hit.title, old: data.old_kbps, new: data.new_kbps }),
      async () => {
        try {
          const undoRes = await fetch("/api/health-check/quality/undo", {
            method: "POST",
            body: JSON.stringify({ trashId: data.trash_id, playlist: hit.playlist, filename: hit.filename }),
          });
          if (!undoRes.ok) throw new Error();
          showToast(t("Rückgängig gemacht."));
          await refreshLibrary();
        } catch (_) {
          showToast(t("Rückgängig machen fehlgeschlagen."));
        }
      }
    );
    await refreshLibrary();
    return true;
  } catch (err) {
    showToast(err.message || t("Aufwerten fehlgeschlagen."));
    btn.disabled = false;
    btn.textContent = origLabel;
    return false;
  }
}

function renderQualityHits(hits) {
  qualityList.innerHTML = "";
  qualityOk.classList.toggle("hidden", hits.length > 0);
  qualityUpgradeAllBtn.classList.toggle("hidden", hits.length === 0);
  hits.forEach((hit) => {
    const row = document.createElement("div");
    row.className = "stats-list-row";
    const label = document.createElement("span");
    label.className = "stats-list-label";
    label.textContent = `${hit.playlist} — ${hit.title}`;
    const detail = document.createElement("span");
    detail.className = "stats-list-count";
    detail.textContent = `${hit.kbps} kbps`;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-secondary";
    btn.textContent = t("Bessere Quelle suchen");
    btn.addEventListener("click", () => upgradeOneTrack(hit, row, btn));
    row.append(label, detail, btn);
    // Für "Alle aufwerten": Zeile und ihr Button müssen später wieder
    // auffindbar sein, ohne die Trefferliste ein zweites Mal zu führen.
    row._qualityHit = { hit, btn };
    qualityList.appendChild(row);
  });
}

qualityScanBtn.addEventListener("click", async () => {
  qualityScanBtn.disabled = true;
  qualityUpgradeAllBtn.classList.add("hidden");
  qualityOk.classList.add("hidden");
  qualityList.innerHTML = "";
  qualityProgressWrap.classList.remove("hidden");
  qualityProgressBar.style.width = "0%";
  qualityProgressLabel.textContent = t("Vorbereitung …");

  let unlisten = null;
  try {
    if (window.__TAURI__) {
      unlisten = await window.__TAURI__.event.listen("bitrate-progress", (e) => {
        const { done, total, file } = e.payload || {};
        qualityProgressBar.style.width = `${total ? (done / total) * 100 : 0}%`;
        qualityProgressLabel.textContent = `${done} / ${total}${file ? ` — ${file}` : ""}`;
      });
    }
    const res = await fetch("/api/health-check/quality");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Scan fehlgeschlagen."));
    renderQualityHits(data.hits || []);
  } catch (err) {
    showToast(err.message || t("Scan fehlgeschlagen."));
  } finally {
    if (unlisten) unlisten();
    qualityProgressWrap.classList.add("hidden");
    qualityScanBtn.disabled = false;
  }
});

qualityUpgradeAllBtn.addEventListener("click", async () => {
  // Reihen erst einsammeln: upgradeOneTrack entfernt erfolgreiche Zeilen
  // aus dem DOM, eine Live-HTMLCollection würde darunter wegrutschen.
  const rows = [...qualityList.children].filter((r) => r._qualityHit);
  if (!rows.length) return;
  qualityScanBtn.disabled = true;
  qualityUpgradeAllBtn.disabled = true;
  qualityProgressWrap.classList.remove("hidden");
  let done = 0;
  let ok = 0;
  for (const row of rows) {
    const { hit, btn } = row._qualityHit;
    qualityProgressBar.style.width = `${(done / rows.length) * 100}%`;
    qualityProgressLabel.textContent = `${done} / ${rows.length} — ${hit.title}`;
    if (await upgradeOneTrack(hit, row, btn)) ok++;
    done++;
  }
  qualityProgressBar.style.width = "100%";
  qualityProgressWrap.classList.add("hidden");
  qualityScanBtn.disabled = false;
  qualityUpgradeAllBtn.disabled = false;
  showToast(t("{ok} von {total} aufgewertet.", { ok, total: rows.length }));
});

async function deleteTrashEntryForever(id) {
  showConfirmModal(
    t("Endgültig löschen?"),
    t("Diese Datei wird unwiderruflich gelöscht und kann nicht wiederhergestellt werden."),
    async () => {
      try {
        const res = await fetch(`/api/trash/${id}`, { method: "DELETE" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || t("Löschen fehlgeschlagen."));
        showToast(t("Endgültig gelöscht"));
        await loadTrash();
      } catch (err) {
        showToast(err.message || t("Löschen fehlgeschlagen."));
      }
    }
  );
}

