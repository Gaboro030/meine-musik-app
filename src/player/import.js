/* ===== Drag & Drop: add a playlist / add tracks by dropping a folder ===== */

// A dropped folder gives us FileSystemDirectoryEntry objects, not File
// objects directly - webkitGetAsEntry() + a recursive reader is the only
// way to walk into it and pull out the actual .mp3 files.
function readAllDirectoryEntries(reader) {
  return new Promise((resolve) => {
    let all = [];
    function readBatch() {
      reader.readEntries((entries) => {
        if (!entries.length) {
          resolve(all);
          return;
        }
        all = all.concat(entries);
        readBatch(); // readEntries only hands back a batch at a time
      }, () => resolve(all));
    }
    readBatch();
  });
}

function fileFromEntry(entry) {
  return new Promise((resolve) => entry.file(resolve, () => resolve(null)));
}

async function collectFilesFromEntry(entry, out) {
  if (!entry) return;
  if (entry.isFile) {
    const file = await fileFromEntry(entry);
    if (file && file.name.toLowerCase().endsWith(".mp3")) out.push(file);
  } else if (entry.isDirectory) {
    const entries = await readAllDirectoryEntries(entry.createReader());
    for (const child of entries) await collectFilesFromEntry(child, out);
  }
}

async function collectFilesFromDataTransfer(dataTransfer) {
  const out = [];
  const items = dataTransfer.items;
  if (items && items.length && items[0].webkitGetAsEntry) {
    const entries = [...items].map((item) => item.webkitGetAsEntry()).filter(Boolean);
    for (const entry of entries) await collectFilesFromEntry(entry, out);
  } else {
    // Browser without folder-entry support - fall back to whatever files came through.
    for (const file of dataTransfer.files) {
      if (file.name.toLowerCase().endsWith(".mp3")) out.push(file);
    }
  }
  return out;
}

function folderNameFromDataTransfer(dataTransfer) {
  const items = dataTransfer.items;
  if (items && items.length && items[0].webkitGetAsEntry) {
    const entry = items[0].webkitGetAsEntry();
    if (entry && entry.isDirectory) return entry.name;
  }
  return null;
}

function showUploadToast(msg) {
  uploadToast.textContent = plainMessage(msg);
  uploadToast.classList.remove("hidden");
}

async function uploadFiles(playlistName, files, onDone) {
  if (!files.length) {
    showToast(t("Keine MP3-Dateien gefunden."));
    return;
  }
  showUploadToast(t("⏳ Lade {count} Titel hoch …", { count: files.length }));
  const formData = new FormData();
  formData.set("playlist", playlistName);
  files.forEach((f) => formData.append("files", f, f.name));
  try {
    const res = await fetch("/api/library/upload", { method: "POST", body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t("Hochladen fehlgeschlagen."));
    const skippedNote = data.skipped ? t(", {count} übersprungen", { count: data.skipped }) : "";
    showUploadToast(
      t('{count} Titel zu „{name}" hinzugefügt{skipped}', {
        count: data.saved,
        name: data.playlist,
        skipped: skippedNote,
      })
    );
    await refreshLibrary();
    if (onDone) onDone(data.playlist);
  } catch (err) {
    showUploadToast(`${err.message || t("Hochladen fehlgeschlagen.")}`);
  } finally {
    setTimeout(() => uploadToast.classList.add("hidden"), 3000);
  }
}

function jumpToPlaylistByName(name) {
  const idx = library.findIndex((p) => p.name === name);
  if (idx !== -1) selectPlaylist(idx);
}

// Library view: dropping (or picking) a folder here creates a NEW playlist.
["dragenter", "dragover"].forEach((evt) =>
  libraryDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    libraryDropzone.classList.add("drag-over");
  })
);
["dragleave", "drop"].forEach((evt) =>
  libraryDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    libraryDropzone.classList.remove("drag-over");
  })
);
libraryDropzone.addEventListener("drop", async (e) => {
  const folderName = folderNameFromDataTransfer(e.dataTransfer) || "Neue Playlist";
  const files = await collectFilesFromDataTransfer(e.dataTransfer);
  await uploadFiles(folderName, files, jumpToPlaylistByName);
});
libraryDropzone.addEventListener("click", () => libraryFileInput.click());
libraryFileInput.addEventListener("change", async () => {
  const all = [...libraryFileInput.files];
  const mp3s = all.filter((f) => f.name.toLowerCase().endsWith(".mp3"));
  const folderName = (all[0] && all[0].webkitRelativePath && all[0].webkitRelativePath.split("/")[0]) || "Neue Playlist";
  await uploadFiles(folderName, mp3s, jumpToPlaylistByName);
  libraryFileInput.value = "";
});

// Playlist detail view: dropping here adds tracks to the CURRENTLY open playlist.
["dragenter", "dragover"].forEach((evt) =>
  playlistDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    playlistDropzone.classList.add("drag-over");
  })
);
["dragleave", "drop"].forEach((evt) =>
  playlistDropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    playlistDropzone.classList.remove("drag-over");
  })
);
playlistDropzone.addEventListener("drop", async (e) => {
  if (!currentPlaylist) return;
  const playlistName = currentPlaylist.name;
  const files = await collectFilesFromDataTransfer(e.dataTransfer);
  await uploadFiles(playlistName, files, jumpToPlaylistByName);
});

// Safety net: if a drag slips off a real dropzone, stop the browser from
// navigating away to open the dropped file as a page.
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", (e) => e.preventDefault());

