const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const t = document.getElementById("trail");root.classList.remove("intro-lock", "in-tunnel");

// Pengaman: bila ada error JS apa pun, jangan sampai loader menutupi halaman selamanya
addEventListener("error", () => {
  const l = document.getElementById("loader");
  if (l) l.remove();
  root.classList.remove("intro-lock");
  document.querySelectorAll(".reveal").forEach((n) => n.classList.add("in"));
  document.querySelectorAll(".stop").forEach((n) => n.classList.add("on"));
});

/* ---------- Tema: pilihan awal diatur skrip kecil di <head> ---------- */
(function () {
  const btn = $("#theme-toggle");
  if (!root.dataset.theme) root.dataset.theme = "dark"; // cadangan
  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
})();

/* ---------- Sertifikat: dirender dari certificates.js ---------- */
(function () {
  const list = $("#cert-list");
  const bar = $("#cert-filters");
  if (!list || !bar) return;

  const cfg = window.SERTIFIKAT_CONFIG || {};
  const raw = Array.isArray(window.SERTIFIKAT) ? window.SERTIFIKAT : [];
  const fmt = new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric" });
  const now = new Date();

  // "2026-06" -> Date (tanggal 1 bulan itu); selain format itu -> null
  const toDate = (ym) => {
    const m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    return m ? new Date(+m[1], +m[2] - 1, 1) : null;
  };
  // Hanya izinkan link http(s); berkas hanya path relatif
  const safeHttp = (u) => {
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; }
    catch (e) { return null; }
  };
  const safeFile = (f) =>
    typeof f === "string" && f && !/^[a-z][a-z0-9+.-]*:/i.test(f) && !f.startsWith("//") && !f.includes("..")
      ? f : null;

  // Berlaku sampai akhir bulan "expires", seperti LinkedIn
  function statusOf(c) {
    const exp = toDate(c.expires);
    if (!exp) return { key: "valid", label: "Tanpa masa berlaku" };
    const end = new Date(exp.getFullYear(), exp.getMonth() + 1, 1);
    const days = Math.ceil((end - now) / 864e5);
    if (days <= 0) return { key: "expired", label: "Kedaluwarsa" };
    if (days <= 90) return { key: "soon", label: "Berakhir " + days + " hari lagi" };
    return { key: "valid", label: "Berlaku" };
  }

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const link = (href, text, cls) => {
    const a = el("a", cls, text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  };

  const items = raw
    .filter((c) => c && c.title && c.issuer)
    .map((c) => ({ c, s: statusOf(c), issued: toDate(c.issued), exp: toDate(c.expires) }))
    .sort((a, b) => (b.issued || 0) - (a.issued || 0));

  let filter = "all";
  const matches = (it) =>
    filter === "all" ||
    (filter === "valid" && it.s.key !== "expired") ||
    (filter === "expired" && it.s.key === "expired");

  function card(it) {
    const { c, s } = it;
    const art = el("article", "card cert cert--" + s.key);

    const head = el("div", "cert-head");
    const initials = c.issuer.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
    head.append(el("div", "cert-logo", initials));
    const titles = el("div");
    titles.append(el("h3", null, c.title), el("p", "issuer", c.issuer));
    head.append(titles);
    art.append(head);

    let meta = it.issued ? "Diterbitkan " + fmt.format(it.issued) : "";
    if (it.exp) meta += (meta ? " · " : "") + (s.key === "expired" ? "Kedaluwarsa " : "Berlaku hingga ") + fmt.format(it.exp);
    else meta += (meta ? " · " : "") + "Tanpa masa berlaku";
    art.append(el("p", "meta", meta));
    if (c.credentialId) art.append(el("p", "meta cid", "ID kredensial: " + c.credentialId));

    art.append(el("span", "status status--" + s.key, s.label));

    const links = el("div", "links");
    const url = safeHttp(c.url);
    if (url && !(s.key === "expired" && cfg.sembunyikanLinkJikaKedaluwarsa)) {
      links.append(link(url, s.key === "expired" ? "Lihat kredensial (kedaluwarsa) ↗" : "Lihat kredensial ↗", "cred"));
    }
    const file = safeFile(c.file);
    if (file) links.append(link(file, "Berkas ↗", "file"));
    if (links.children.length) art.append(links);
    return art;
  }

  function render() {
    list.replaceChildren();
    const shown = items.filter(matches);
    if (!items.length) {
      list.append(el("p", "empty", "Belum ada sertifikat. Tambahkan di certificates.js."));
    } else if (!shown.length) {
      list.append(el("p", "empty", "Tidak ada sertifikat pada filter ini."));
    } else {
      shown.forEach((it) => list.append(card(it)));
    }
    bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.f === filter)));
  }

  if (items.length) {
    const count = (f) => items.filter((it) => (f === "all" ? true : f === "valid" ? it.s.key !== "expired" : it.s.key === "expired")).length;
    [["all", "Semua"], ["valid", "Berlaku"], ["expired", "Kedaluwarsa"]].forEach(([f, label]) => {
      const b = el("button", "chip", label + " (" + count(f) + ")");
      b.type = "button";
      b.dataset.f = f;
      b.addEventListener("click", () => { filter = f; render(); });
      bar.append(b);
    });
  }
  render();
})();

/* ---------- Intro bertema matematika: epicycle Fourier merangkai gelombang persegi ---------- */
function runIntro(done) {
  const box = $("#loader");
  if (!box || root.classList.contains("no-intro")) return done();

  const DUR = 1800;      // sampai semua lingkaran muncul dan gelombang penuh (ms)
  const HOLD = 300;      // jeda setelah itu sebelum memudar
  const FADE = 450;      // harus sama dengan transition di CSS
  const MAX_WAIT = 6000; // jangan menahan pengunjung lebih dari ini

  const TAU = Math.PI * 2;
  const cv = $("#fourier"), c = cv.getContext("2d");
  const W = 360, H = 200;
  // Resolusi kanvas mengikuti ukuran tampil (minimal 2x) supaya garis dan glow tajam, tidak buram
  const kx = (cv.getBoundingClientRect().width / W || 1) * Math.max(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * kx); cv.height = Math.round(H * kx);

  // Warna mengikuti tema aktif
  const css = getComputedStyle(root);
  const col = (v) => css.getPropertyValue(v).trim();
  const AC = col("--accent"), AC2 = col("--accent-2"), LINE = col("--border"), MUTED = col("--muted");

  // Gelombang persegi = Σ (4/π)·sin(nx)/n untuk n ganjil. Tiap lingkaran (harmonik) muncul bertahap,
  // sehingga gelombang yang awalnya sinus perlahan menajam menjadi persegi.
  const ns = [1, 3, 5, 7], birth = [0, 0.4, 0.8, 1.2]; // detik kemunculan tiap lingkaran
  const R = H * 0.17, om = TAU * 0.7, cx = 80, cy = H / 2, wx0 = 172, wx1 = W - 10, K = 150, hStep = 0.012;
  const amp = (k, tt) => { const u = Math.min(Math.max((tt - birth[k]) / 0.3, 0), 1); return u * u * (3 - 2 * u); };
  const rad = (k, tt) => amp(k, tt) * (R * 4) / (Math.PI * ns[k]);
  const yAt = (tt) => { let y = 0; for (let k = 0; k < ns.length; k++) y += rad(k, tt) * Math.sin(ns[k] * om * tt); return y; };

  function paint(t) {
    c.setTransform(kx, 0, 0, kx, 0, 0);
    c.clearRect(0, 0, W, H);
    c.lineWidth = 1;

    // Rantai lingkaran
    let x = cx, y = cy;
    for (let k = 0; k < ns.length; k++) {
      const r = rad(k, t);
      if (r < 0.2) continue;
      const a = ns[k] * om * t;
      c.strokeStyle = LINE; c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
      const nx = x + r * Math.cos(a), ny = y + r * Math.sin(a);
      c.strokeStyle = MUTED; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke();
      x = nx; y = ny;
    }

    // Garis putus-putus dari ujung rantai ke awal gelombang
    c.setLineDash([3, 4]); c.strokeStyle = AC2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(wx0, y); c.stroke(); c.setLineDash([]);

    // Gelombang: riwayat tinggi ujung rantai, bergulir ke kanan
    c.save();
    c.lineWidth = 2; c.lineJoin = "round"; c.strokeStyle = AC2; c.shadowColor = AC2; c.shadowBlur = 8;
    c.beginPath();
    for (let i = 0; i <= K; i++) {
      const tt = t - i * hStep;
      if (tt < 0) break;
      const xx = wx0 + (i * (wx1 - wx0)) / K;
      i ? c.lineTo(xx, cy + yAt(tt)) : c.moveTo(xx, cy + yAt(tt));
    }
    c.stroke();
    c.restore();

    // Ujung kanan gelombang memudar
    c.save();
    c.globalCompositeOperation = "destination-out";
    const g = c.createLinearGradient(wx1 - 90, 0, wx1 + 4, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
    c.fillStyle = g; c.fillRect(wx1 - 90, 0, 100, H);
    c.restore();

    // Titik penanda
    c.save();
    c.fillStyle = AC; c.shadowColor = AC; c.shadowBlur = 8;
    c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill();
    c.beginPath(); c.arc(wx0, y, 3.5, 0, TAU); c.fill();
    c.restore();
  }

  let loaded = document.readyState === "complete";
  if (!loaded) addEventListener("load", () => { loaded = true; }, { once: true });

  let finished = false, armed = false;
  function end() {
    if (finished) return;
    finished = true;
    try { sessionStorage.setItem("intro", "1"); } catch (e) {}
    box.classList.add("hide");
    root.classList.remove("intro-lock");
    done(); // animasi hero mulai saat loader memudar
    setTimeout(() => box.remove(), FADE + 50);
  }

  const t0 = performance.now();
  function frame(now) {
    if (finished) return;
    const t = (now - t0) / 1000;
    paint(t);

    if (!armed && now - t0 >= DUR) {
      armed = true;
      box.classList.add("done");
      const waitLoad = () => {
        if (finished) return;
        if (loaded || performance.now() - t0 > MAX_WAIT) setTimeout(end, HOLD);
        else setTimeout(waitLoad, 100);
      };
      waitLoad();
    }
    requestAnimationFrame(frame); // gelombang tetap mengalir sampai loader memudar
  }
  requestAnimationFrame(frame);

  $("#skip-loader").addEventListener("click", end);
  addEventListener("keydown", (e) => { if (e.key === "Escape") end(); });
  setTimeout(end, MAX_WAIT + DUR + 1000); // pengaman bila rAF tertahan (tab di latar)
}

/* ---------- Animasi muncul saat di-scroll (mulai setelah intro) ---------- */
function initReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((n) => n.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          io.unobserve(entry.target); // sekali saja, hemat kerja browser
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((n, i) => {
    n.style.transitionDelay = (i % 4) * 60 + "ms"; // jeda kecil agar bergelombang
    io.observe(n);
  });
}

/* ---------- Tandai menu aktif sesuai section ---------- */
(function () {
  const links = document.querySelectorAll(".nav nav a");
  const map = new Map();
  links.forEach((a) => {
    const sec = document.querySelector(a.getAttribute("href"));
    if (sec) map.set(sec, a);
  });
  if (!("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((l) => l.classList.remove("active"));
          map.get(e.target).classList.add("active");
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  map.forEach((_, sec) => io.observe(sec));
})();

/* ---------- Tahun footer otomatis ---------- */
$("#year").textContent = new Date().getFullYear();

/* ---------- Perjalanan, Kontak & Camera Dive Zoom (60fps Mobile Optimized) ---------- */
const LAMP_SVG =
  '<rect class="sock" x="35" y="2" width="10" height="9" rx="2"/>' +
  '<path class="shade" d="M8 44 C8 22 24 13 40 13 C56 13 72 22 72 44 Z"/>' +
  '<path class="rim" d="M5 44 H75"/>' +
  '<circle class="bulb" cx="40" cy="51" r="7"/>' +
  '<circle class="glow" cx="40" cy="51" r="7"/>';

function initJourney() {
  const journey = $("#perjalanan");
  const journeyInner = $(".journey-inner", journey);
  const trail = $("#trail");
  const contact = $("#kontak");
  if (!journey || !journeyInner || !trail) return;

  document.querySelectorAll(".lamp-svg").forEach((s) => { s.innerHTML = LAMP_SVG; });

  // Buat lapisan gelap & vinyet terpisah agar perubahan opacity tidak memicu recalc seluruh DOM
  const backdrop = document.createElement("div");
  backdrop.className = "tunnel-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  const vignette = document.createElement("div");
  vignette.className = "tunnel-vignette";
  vignette.setAttribute("aria-hidden", "true");
  document.body.prepend(backdrop, vignette);

  const stops = [...trail.querySelectorAll(".stop")];
  const lit = $(".beam-lit", trail);
  const orb = $(".orb", trail);
  const orbX = $(".orb-x", trail);
  const beam = $(".beam", trail);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    backdrop.style.opacity = "1";
    trail.classList.add("static", "end");
    stops.forEach((s) => s.classList.add("on"));
    if (contact) contact.classList.add("lit");
    lit.style.transform = "scaleY(1)";
    return;
  }

  let H = 0, lineX = 0, midX = 0, geo = [], ticking = false, tunnelOn = false, lastWidth = 0;
  let lastNear = false, lastEnd = false, lastActiveIdx = -2;

  // Ukur posisi lokal (unscaled) agar zoom tidak menggeser titik lampu
  function measure() {
    H = trail.offsetHeight;
    lineX = beam.offsetLeft;
    midX = trail.offsetWidth / 2;
    geo = stops.map((s) => {
      const node = $(".node", s);
      return s.offsetTop + node.offsetTop + node.offsetHeight / 2;
    });
  }

  function update() {
    ticking = false;
    const vh = document.documentElement.clientHeight;

    // 1. Progres transisi warna & efek zoom masuk lorong (smoothstep)
    const jTop = journey.getBoundingClientRect().top;
    const startY = vh * 1.15;
    const endY = vh * 0.08;
    const rawP = (startY - jTop) / (startY - endY);
    const clampedP = Math.min(Math.max(rawP, 0), 1);
    const p = clampedP * clampedP * (3 - 2 * clampedP);

    const isDesktop = trail.offsetWidth >= 700;
    const zoomDelta = isDesktop ? 0.195 : 0.165; // 0.85 -> 1.045 (desktop) / 1.015 (HP)
    const scaleVal = 0.85 + p * zoomDelta;
    const ty = (1 - p) * 44;

    backdrop.style.opacity = p.toFixed(3);
    journeyInner.style.opacity = (0.35 + p * 0.65).toFixed(3);
    journeyInner.style.transform =
      "translate3d(0," + ty.toFixed(1) + "px,0) scale(" + scaleVal.toFixed(4) + ")";

    const activeTunnel = p > 0.35;
    if (activeTunnel !== tunnelOn) {
      tunnelOn = activeTunnel;
      root.classList.toggle("in-tunnel", tunnelOn);
    }

    // 2. Jalur cahaya & lampu gantung (dikompensasi terhadap skala zoom saat ini)
    const tr = trail.getBoundingClientRect();
    const currentScale = tr.height / (H || 1);
    const raw = (vh * 0.55 - tr.top) / (currentScale || 1);
    const y = Math.min(Math.max(raw, 0), H);

    lit.style.transform = "scaleY(" + (H ? y / H : 0).toFixed(4) + ")";
    orb.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";

    let near = false;
    let activeIdx = -1;

    if (raw >= 0) {
      for (let i = 0; i < geo.length; i++) {
        const gy = geo[i];
        if (y >= gy - 6) {
          if (!stops[i].classList.contains("on")) stops[i].classList.add("on");
          activeIdx = i;
        }
        if (Math.abs(y - gy) < 36) near = true;
      }
    }

    const isEnd = raw >= H - 4;
    const focusIdx = isEnd ? -1 : activeIdx;
    if (focusIdx !== lastActiveIdx) {
      lastActiveIdx = focusIdx;
      stops.forEach((s, i) => s.classList.toggle("focus", i === focusIdx));
    }

    if (near !== lastNear) {
      lastNear = near;
      orb.classList.toggle("near", near);
    }

    if (isEnd !== lastEnd) {
      lastEnd = isEnd;
      trail.classList.toggle("end", isEnd);
      if (contact) contact.classList.toggle("lit", isEnd);
      orbX.style.transform = isEnd
        ? "translate3d(" + (midX - lineX).toFixed(1) + "px,0,0)"
        : "translate3d(0,0,0)";
    }
  }

  const schedule = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  const remeasure = () => {
    measure();
    update();
  };

  addEventListener("scroll", schedule, { passive: true });
  // Abaikan resize tinggi akibat address bar HP naik-turun
  addEventListener("resize", () => {
    const w = document.documentElement.clientWidth;
    if (w !== lastWidth) {
      lastWidth = w;
      remeasure();
    } else {
      schedule();
    }
  });
  addEventListener("load", remeasure, { once: true });

  lastWidth = document.documentElement.clientWidth;
  remeasure();
}

/* ---------- Mulai ---------- */
runIntro(initReveal);
initJourney();