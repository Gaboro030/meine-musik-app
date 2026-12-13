/* UI-Pruefer fuer den Test-Modus (http://localhost:1420/?mock).
   In der Browser-Konsole: await ResonAudit.run()  -> Liste der Funde.
   Findet: Geschwister, die sich ueberlappen; Text, der aus seinem Kasten
   laeuft; Elemente, die aus dem Fenster ragen; zu kleine Tippflaechen.
   Landet nie in der App: wird nur von Hand eingefuegt. */
(function () {
  "use strict";
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || +s.opacity < 0.05) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  };
  const name = (el) => {
    let n = el.tagName.toLowerCase();
    if (el.id) n += "#" + el.id;
    const c = [...el.classList].filter((x) => !/^(st-in|rv|rv-in|active)$/.test(x)).slice(0, 3);
    if (c.length) n += "." + c.join(".");
    return n;
  };
  const path = (el) => {
    const p = [];
    for (let e = el; e && e !== document.body && p.length < 4; e = e.parentElement) p.unshift(name(e));
    return p.join(" > ");
  };
  const inter = (a, b) => {
    const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
    const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    return { x, y, area: x * y };
  };
  const outOfFlow = (el) => {
    const s = getComputedStyle(el);
    return s.position === "absolute" || s.position === "fixed" || s.position === "sticky";
  };
  // Absichtlich ueberlagernd (Hintergruende, Glanz, Indikatoren, Abzeichen)
  const DECOR = /(^|[-_ ])(bg|backdrop|glow|shine|ind|indicator|badge|dot|ripple|overlay-bg|blur|fx|gloss|shade|mask|ring|burst)([-_ ]|$)/i;
  const isDecor = (el) => {
    const s = getComputedStyle(el);
    return s.pointerEvents === "none" || DECOR.test(el.className && el.className.baseVal === undefined ? el.className : "") || el.getAttribute("aria-hidden") === "true";
  };

  function scan(rootEl) {
    const out = [];
    const all = [rootEl, ...rootEl.querySelectorAll("*")].filter((e) => e instanceof HTMLElement && visible(e));
    const vw = document.documentElement.clientWidth;
    for (const el of all) {
      if (el.closest("svg")) continue;
      const kids = [...el.children].filter((k) => k instanceof HTMLElement && visible(k) && !isDecor(k) && !outOfFlow(k));
      for (let i = 0; i < kids.length; i++) {
        const a = kids[i].getBoundingClientRect();
        for (let j = i + 1; j < kids.length; j++) {
          const b = kids[j].getBoundingClientRect();
          const o = inter(a, b);
          if (o.x > 2 && o.y > 2 && o.area > 16) out.push({ kind: "overlap", a: path(kids[i]), b: name(kids[j]), px: `${o.x.toFixed(0)}x${o.y.toFixed(0)}` });
        }
      }
      // Positionierte Kinder, die ueber Text-Geschwister liegen
      const abs = [...el.children].filter((k) => k instanceof HTMLElement && visible(k) && !isDecor(k) && outOfFlow(k) && getComputedStyle(k).position === "absolute" && (k.matches("button, a, [role=button]") || k.innerText.trim()));
      for (const k of abs) {
        const a = k.getBoundingClientRect();
        for (const s of kids) {
          if (!s.innerText.trim()) continue;
          const o = inter(a, s.getBoundingClientRect());
          if (o.x > 3 && o.y > 3) out.push({ kind: "abs-covers-text", a: path(k), b: name(s), px: `${o.x.toFixed(0)}x${o.y.toFixed(0)}` });
        }
      }
      // Text laeuft aus dem Kasten (ohne Abschneiden)
      const s = getComputedStyle(el);
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (hasText && el.scrollWidth > el.clientWidth + 1 && s.overflowX === "visible" && s.textOverflow !== "ellipsis" && el.clientWidth > 0) {
        out.push({ kind: "text-overflow", a: path(el), px: `${el.scrollWidth}>${el.clientWidth}`, text: el.textContent.trim().slice(0, 40) });
      }
      // Ragt aus dem Fenster
      const r = el.getBoundingClientRect();
      if (s.position !== "fixed" && (r.right > vw + 1 || r.left < -1) && !el.closest("[class*=scroll], [class*=carousel], [class*=row], [class*=shelf], .h-scroll") && getComputedStyle(el.parentElement || el).overflowX === "visible") {
        out.push({ kind: "off-screen-x", a: path(el), px: `${r.left.toFixed(0)}..${r.right.toFixed(0)} / ${vw}` });
      }
      // Tippflaeche
      if (el.matches("button, a[href], [role=button], input[type=checkbox], input[type=range]") && matchMedia("(pointer: coarse)").matches) {
        if (r.width < 32 || r.height < 32) out.push({ kind: "small-target", a: path(el), px: `${r.width.toFixed(0)}x${r.height.toFixed(0)}` });
      }
    }
    // doppelte entfernen
    const seen = new Set();
    return out.filter((f) => { const k = f.kind + f.a + (f.b || ""); if (seen.has(k)) return false; seen.add(k); return true; });
  }

  /* Overlays ohne Ein-Animation: alles fixed/absolute mit hohem z-index */
  function motionInventory() {
    const res = [];
    document.querySelectorAll("body *").forEach((el) => {
      if (!(el instanceof HTMLElement) || el.closest("svg")) return;
      const s = getComputedStyle(el);
      if (s.position !== "fixed") return;
      const anim = s.animationName !== "none" || /opacity|transform|all/.test(s.transitionProperty) && parseFloat(s.transitionDuration) > 0;
      res.push({ el: name(el), anim, z: s.zIndex });
    });
    return res;
  }

  window.ResonAudit = {
    scan: (sel) => scan(sel ? document.querySelector(sel) : document.body),
    motion: motionInventory,
    run() {
      const f = scan(document.body);
      const by = {};
      f.forEach((x) => { by[x.kind] = (by[x.kind] || 0) + 1; });
      return { count: f.length, by, findings: f.slice(0, 60) };
    },
  };
})();
