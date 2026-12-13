//! Audioformate jenseits von MP3: FLAC, WAV, Opus/Ogg, ALAC (in .m4a).
//!
//! Liest ohne zusaetzliche Bibliotheken nur die Kopfdaten:
//! - FLAC: STREAMINFO (Abtastrate, Bittiefe, Dauer), VORBIS_COMMENT (Titel,
//!   Interpret, Album), PICTURE (Cover).
//! - Ogg (Opus/Vorbis): Kennungs-Paket (Abtastrate), Kommentar-Paket (Tags,
//!   Cover als METADATA_BLOCK_PICTURE), letzte Seite (Dauer per Granule).
//! - WAV: fmt-/data-Block (Abtastrate, Bittiefe, Dauer).
//! - M4A: ob ALAC (verlustfrei) oder AAC drinsteckt.
//!
//! Dazu die "Qualitaet" eines Titels fuer die Anzeige im Player
//! ("FLAC · 24 bit · 96 kHz", "MP3 · 320 kbps", "Lossless").

use base64::{engine::general_purpose::STANDARD as B64, Engine};
use serde::Serialize;
use std::io::{Read, Seek, SeekFrom};
use std::path::Path;

/// Alles, was Reson abspielt. WebView2/Android-WebView koennen alle davon.
pub const AUDIO_EXTS: &[&str] = &["mp3", "m4a", "mp4", "flac", "wav", "opus", "ogg"];

pub fn is_audio_ext(ext: &str) -> bool {
    AUDIO_EXTS.iter().any(|e| e.eq_ignore_ascii_case(ext))
}

pub fn is_audio_path(p: &Path) -> bool {
    p.extension().and_then(|e| e.to_str()).map(is_audio_ext).unwrap_or(false)
}

#[derive(Serialize, Clone, Default, Debug)]
pub struct Quality {
    pub codec: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kbps: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub khz: Option<f32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bits: Option<u8>,
    pub lossless: bool,
}

#[derive(Default, Debug)]
pub struct Info {
    pub title: Option<String>,
    pub artist: Option<String>,
    pub album: Option<String>,
    pub picture: Option<(Vec<u8>, String)>,
    pub duration: Option<f64>,
    pub quality: Option<Quality>,
}

/* ---------- Vorbis-Kommentare (FLAC + Ogg teilen das Format) ---------- */
fn parse_vorbis_comments(b: &[u8], info: &mut Info) {
    let rd = |o: usize| -> Option<u32> { b.get(o..o + 4).map(|s| u32::from_le_bytes([s[0], s[1], s[2], s[3]])) };
    let Some(vlen) = rd(0) else { return };
    let mut o = 4 + vlen as usize;
    let Some(n) = rd(o) else { return };
    o += 4;
    for _ in 0..n.min(1000) {
        let Some(len) = rd(o) else { return };
        o += 4;
        let Some(raw) = b.get(o..o + len as usize) else { return };
        o += len as usize;
        let s = String::from_utf8_lossy(raw);
        let Some((k, v)) = s.split_once('=') else { continue };
        let v = v.trim().to_string();
        match k.to_ascii_uppercase().as_str() {
            "TITLE" if info.title.is_none() && !v.is_empty() => info.title = Some(v),
            "ARTIST" if info.artist.is_none() && !v.is_empty() => info.artist = Some(v),
            "ALBUM" if info.album.is_none() && !v.is_empty() => info.album = Some(v),
            "METADATA_BLOCK_PICTURE" if info.picture.is_none() => {
                if let Ok(pic) = B64.decode(v.as_bytes()) {
                    info.picture = parse_flac_picture(&pic);
                }
            }
            _ => {}
        }
    }
}

/// FLAC-PICTURE-Block (auch in Ogg als METADATA_BLOCK_PICTURE).
fn parse_flac_picture(b: &[u8]) -> Option<(Vec<u8>, String)> {
    let be = |o: usize| -> Option<usize> { b.get(o..o + 4).map(|s| u32::from_be_bytes([s[0], s[1], s[2], s[3]]) as usize) };
    let mut o = 4; // Bildtyp
    let mlen = be(o)?;
    o += 4;
    let mime = String::from_utf8_lossy(b.get(o..o + mlen)?).to_string();
    o += mlen;
    let dlen = be(o)?;
    o += 4 + dlen + 16; // Beschreibung + Breite/Hoehe/Tiefe/Farben
    let len = be(o)?;
    o += 4;
    let data = b.get(o..o + len)?.to_vec();
    Some((data, if mime.is_empty() { "image/jpeg".into() } else { mime }))
}

/* ---------- FLAC ---------- */
pub fn read_flac(path: &Path) -> Option<Info> {
    let mut f = std::fs::File::open(path).ok()?;
    let mut magic = [0u8; 4];
    f.read_exact(&mut magic).ok()?;
    if &magic != b"fLaC" {
        return None;
    }
    let mut info = Info::default();
    loop {
        let mut h = [0u8; 4];
        if f.read_exact(&mut h).is_err() {
            break;
        }
        let last = h[0] & 0x80 != 0;
        let kind = h[0] & 0x7f;
        let len = u32::from_be_bytes([0, h[1], h[2], h[3]]) as usize;
        match kind {
            0 if len >= 18 => {
                let mut s = vec![0u8; len];
                f.read_exact(&mut s).ok()?;
                // 20 Bit Abtastrate, 3 Bit Kanaele-1, 5 Bit Bittiefe-1, 36 Bit Samples
                let rate = ((s[10] as u32) << 12) | ((s[11] as u32) << 4) | ((s[12] as u32) >> 4);
                let bits = (((s[12] & 0x01) << 4) | (s[13] >> 4)) + 1;
                let total = (((s[13] & 0x0f) as u64) << 32) | u32::from_be_bytes([s[14], s[15], s[16], s[17]]) as u64;
                if rate > 0 {
                    info.duration = Some(total as f64 / rate as f64);
                }
                info.quality = Some(Quality {
                    codec: "FLAC".into(),
                    kbps: None,
                    khz: Some(rate as f32 / 1000.0),
                    bits: Some(bits),
                    lossless: true,
                });
            }
            4 if len < 4_000_000 => {
                let mut s = vec![0u8; len];
                f.read_exact(&mut s).ok()?;
                parse_vorbis_comments(&s, &mut info);
            }
            6 if len < 16_000_000 => {
                let mut s = vec![0u8; len];
                f.read_exact(&mut s).ok()?;
                if info.picture.is_none() {
                    info.picture = parse_flac_picture(&s);
                }
            }
            _ => {
                f.seek(SeekFrom::Current(len as i64)).ok()?;
            }
        }
        if last {
            break;
        }
    }
    Some(info)
}

/* ---------- Ogg (Opus / Vorbis) ---------- */
/// Pakete der ersten Seiten zusammensetzen (Kommentar-Pakete ueberspannen
/// mit eingebettetem Cover gern mehrere Seiten).
fn ogg_packets(data: &[u8], max_packets: usize) -> Vec<Vec<u8>> {
    let mut out = Vec::new();
    let mut cur: Vec<u8> = Vec::new();
    let mut o = 0usize;
    while o + 27 <= data.len() && out.len() < max_packets {
        if &data[o..o + 4] != b"OggS" {
            break;
        }
        let nseg = data[o + 26] as usize;
        let table = &data[o + 27..(o + 27 + nseg).min(data.len())];
        let mut p = o + 27 + nseg;
        for &lace in table {
            let end = (p + lace as usize).min(data.len());
            cur.extend_from_slice(&data[p..end]);
            p = end;
            if lace < 255 {
                out.push(std::mem::take(&mut cur));
                if out.len() >= max_packets {
                    break;
                }
            }
        }
        o = p;
    }
    out
}

pub fn read_ogg(path: &Path) -> Option<Info> {
    let mut f = std::fs::File::open(path).ok()?;
    let len = f.metadata().ok()?.len();
    let mut head = vec![0u8; (len.min(8_000_000)) as usize];
    f.read_exact(&mut head).ok()?;
    if head.len() < 4 || &head[0..4] != b"OggS" {
        return None;
    }
    let packets = ogg_packets(&head, 2);
    let mut info = Info::default();
    let (codec, rate, granule_rate) = match packets.first() {
        Some(p) if p.starts_with(b"OpusHead") && p.len() >= 16 => {
            let input = u32::from_le_bytes([p[12], p[13], p[14], p[15]]);
            ("Opus", if input > 0 { input } else { 48000 }, 48000u32)
        }
        Some(p) if p.len() >= 16 && &p[1..7] == b"vorbis" => {
            let r = u32::from_le_bytes([p[12], p[13], p[14], p[15]]);
            ("Vorbis", r, r.max(1))
        }
        _ => return None,
    };
    if let Some(p) = packets.get(1) {
        if p.starts_with(b"OpusTags") {
            parse_vorbis_comments(&p[8..], &mut info);
        } else if p.len() > 7 && &p[1..7] == b"vorbis" {
            parse_vorbis_comments(&p[7..], &mut info);
        }
    }
    // Dauer: Granule-Position der letzten Seite
    let tail_len = len.min(65_536);
    let mut tail = vec![0u8; tail_len as usize];
    if f.seek(SeekFrom::Start(len - tail_len)).is_ok() && f.read_exact(&mut tail).is_ok() {
        if let Some(pos) = tail.windows(4).rposition(|w| w == b"OggS") {
            if pos + 14 <= tail.len() {
                let g = u64::from_le_bytes([
                    tail[pos + 6], tail[pos + 7], tail[pos + 8], tail[pos + 9],
                    tail[pos + 10], tail[pos + 11], tail[pos + 12], tail[pos + 13],
                ]);
                if g > 0 && g < u64::MAX / 2 {
                    info.duration = Some(g as f64 / granule_rate as f64);
                }
            }
        }
    }
    let kbps = info.duration.filter(|d| *d > 1.0).map(|d| ((len as f64 * 8.0) / d / 1000.0).round() as u32);
    info.quality = Some(Quality { codec: codec.into(), kbps, khz: Some(rate as f32 / 1000.0), bits: None, lossless: false });
    Some(info)
}

/* ---------- WAV ---------- */
pub fn read_wav(path: &Path) -> Option<Info> {
    let mut f = std::fs::File::open(path).ok()?;
    let mut h = [0u8; 12];
    f.read_exact(&mut h).ok()?;
    if &h[0..4] != b"RIFF" || &h[8..12] != b"WAVE" {
        return None;
    }
    let mut info = Info::default();
    let (mut rate, mut bits, mut byte_rate) = (0u32, 0u16, 0u32);
    for _ in 0..64 {
        let mut c = [0u8; 8];
        if f.read_exact(&mut c).is_err() {
            break;
        }
        let size = u32::from_le_bytes([c[4], c[5], c[6], c[7]]) as u64;
        if &c[0..4] == b"fmt " {
            let mut b = vec![0u8; size.min(64) as usize];
            f.read_exact(&mut b).ok()?;
            if b.len() >= 16 {
                rate = u32::from_le_bytes([b[4], b[5], b[6], b[7]]);
                byte_rate = u32::from_le_bytes([b[8], b[9], b[10], b[11]]);
                bits = u16::from_le_bytes([b[14], b[15]]);
            }
            if size > 64 {
                f.seek(SeekFrom::Current((size - 64) as i64)).ok()?;
            }
        } else if &c[0..4] == b"data" {
            if byte_rate > 0 {
                info.duration = Some(size as f64 / byte_rate as f64);
            }
            break;
        } else {
            f.seek(SeekFrom::Current((size + (size & 1)) as i64)).ok()?;
        }
    }
    info.quality = Some(Quality {
        codec: "WAV".into(),
        kbps: None,
        khz: if rate > 0 { Some(rate as f32 / 1000.0) } else { None },
        bits: if bits > 0 { Some(bits as u8) } else { None },
        lossless: true,
    });
    Some(info)
}

/* ---------- Qualitaet fuer MP3/M4A ---------- */
/// ALAC steckt im selben Container wie AAC - am Codec-Kennzeichen 'alac' in
/// der Probenbeschreibung erkennbar (liegt in 'moov', Anfang oder Ende).
fn m4a_is_alac(path: &Path) -> bool {
    let Ok(mut f) = std::fs::File::open(path) else { return false };
    let len = f.metadata().map(|m| m.len()).unwrap_or(0);
    let mut buf = vec![0u8; len.min(1_000_000) as usize];
    if f.read_exact(&mut buf).is_ok() && buf.windows(4).any(|w| w == b"alac") {
        return true;
    }
    if len > 1_000_000 {
        let tail = len.min(2_000_000);
        let mut t = vec![0u8; tail as usize];
        if f.seek(SeekFrom::Start(len - tail)).is_ok() && f.read_exact(&mut t).is_ok() {
            return t.windows(4).any(|w| w == b"alac");
        }
    }
    false
}

/// Qualitaet aus Endung, Dateigroesse und Dauer (Durchschnitts-Bitrate).
pub fn quality_for(path: &Path, duration: Option<f64>) -> Option<Quality> {
    let ext = path.extension()?.to_str()?.to_ascii_lowercase();
    let size = std::fs::metadata(path).ok()?.len();
    let kbps = duration.filter(|d| *d > 1.0).map(|d| ((size as f64 * 8.0) / d / 1000.0).round() as u32);
    match ext.as_str() {
        "mp3" => {
            // Auf die ueblichen Stufen runden (Tags/Cover blaehen die Datei auf)
            let k = kbps.map(|k| {
                [96u32, 128, 160, 192, 224, 256, 320].iter().copied().min_by_key(|s| (*s as i64 - k as i64).abs()).unwrap_or(k)
            });
            Some(Quality { codec: "MP3".into(), kbps: k, khz: None, bits: None, lossless: false })
        }
        "m4a" => {
            if m4a_is_alac(path) {
                Some(Quality { codec: "ALAC".into(), kbps: None, khz: None, bits: None, lossless: true })
            } else {
                Some(Quality { codec: "AAC".into(), kbps, khz: None, bits: None, lossless: false })
            }
        }
        _ => None,
    }
}

/// Fuer read_track_meta: Formate mit eigenem Kopf lesen.
pub fn read_extended(path: &Path) -> Option<Info> {
    let ext = path.extension()?.to_str()?.to_ascii_lowercase();
    match ext.as_str() {
        "flac" => read_flac(path),
        "ogg" | "opus" => read_ogg(path),
        "wav" => read_wav(path),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn wav_header() {
        let dir = std::env::temp_dir().join(format!("reson-wav-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("a.wav");
        let rate = 44100u32;
        let data_len = rate * 4 * 2; // 2 s Stereo 16 bit
        let mut b = Vec::new();
        b.extend(b"RIFF");
        b.extend((36 + data_len).to_le_bytes());
        b.extend(b"WAVEfmt ");
        b.extend(16u32.to_le_bytes());
        b.extend(1u16.to_le_bytes());
        b.extend(2u16.to_le_bytes());
        b.extend(rate.to_le_bytes());
        b.extend((rate * 4).to_le_bytes());
        b.extend(4u16.to_le_bytes());
        b.extend(16u16.to_le_bytes());
        b.extend(b"data");
        b.extend(data_len.to_le_bytes());
        b.extend(vec![0u8; data_len as usize]);
        std::fs::write(&p, b).unwrap();
        let i = read_wav(&p).unwrap();
        assert!((i.duration.unwrap() - 2.0).abs() < 1e-6);
        let q = i.quality.unwrap();
        assert!(q.lossless);
        assert_eq!(q.bits, Some(16));
        std::fs::remove_dir_all(dir).ok();
    }

    #[test]
    fn flac_streaminfo_and_tags() {
        let dir = std::env::temp_dir().join(format!("reson-flac-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("a.flac");
        let mut b = b"fLaC".to_vec();
        // STREAMINFO: 96 kHz, 2 Kanaele, 24 bit, 960000 Samples (10 s)
        let mut si = vec![0u8; 34];
        let rate: u32 = 96000;
        let ch_minus1: u8 = 1;
        let bits_minus1: u8 = 23;
        let total: u64 = 960_000;
        si[10] = (rate >> 12) as u8;
        si[11] = (rate >> 4) as u8;
        si[12] = (((rate & 0xf) as u8) << 4) | (ch_minus1 << 1) | (bits_minus1 >> 4);
        si[13] = ((bits_minus1 & 0x0f) << 4) | ((total >> 32) as u8 & 0x0f);
        si[14..18].copy_from_slice(&(total as u32).to_be_bytes());
        b.push(0);
        b.extend(&(34u32.to_be_bytes()[1..]));
        b.extend(&si);
        // VORBIS_COMMENT (letzter Block)
        let mut vc = Vec::new();
        vc.extend(3u32.to_le_bytes());
        vc.extend(b"abc");
        vc.extend(2u32.to_le_bytes());
        for c in ["TITLE=Song", "ARTIST=Band"] {
            vc.extend((c.len() as u32).to_le_bytes());
            vc.extend(c.as_bytes());
        }
        b.push(0x80 | 4);
        b.extend(&((vc.len() as u32).to_be_bytes()[1..]));
        b.extend(&vc);
        std::fs::write(&p, b).unwrap();
        let i = read_flac(&p).unwrap();
        assert_eq!(i.title.as_deref(), Some("Song"));
        assert_eq!(i.artist.as_deref(), Some("Band"));
        assert!((i.duration.unwrap() - 10.0).abs() < 1e-6);
        let q = i.quality.unwrap();
        assert_eq!(q.bits, Some(24));
        assert_eq!(q.khz, Some(96.0));
        std::fs::remove_dir_all(dir).ok();
    }
}
