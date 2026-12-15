const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);

// Pengaman: bila ada error JS apa pun, jangan sampai loader menutupi halaman selamanya
addEventListener("error", () => {
  const l = document.getElementById("loader");
  if (l) l.remove();
  root.classList.remove("intro-lock", "in-tunnel");
  document.querySelectorAll(".reveal").forEach((n) => n.classList.add("in"));
  document.querySelectorAll(".stop").forEach((n) => n.classList.add("on"));
  const t = document.getElementById("trail");
  const k = document.getElementById("kontak");
  if (t) t.classList.add("end");
  if (k) k.classList.add("lit");
});

/* ---------- Sertifikat: dirender dari certificates.js ---------- */
(function () {
  const list = $("#cert-list");
  const bar = $("#cert-filters");
  if (!list || !bar) return;

  const cfg = window.SERTIFIKAT_CONFIG || {};
  const raw = Array.isArray(window.SERTIFIKAT) ? window.SERTIFIKAT : [];
  const fmt = new Intl.DateTimeFormat("id-ID", { month: "short", year: "numeric" });
  const now = new Date();

  const toDate = (ym) => {
    const m = /^(\d{4})-(\d{2})$/.exec(ym || "");
    return m ? new Date(+m[1], +m[2] - 1, 1) : null;
  };
  const safeHttp = (u) => {
    try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : null; }
    catch (e) { return null; }
  };
  const safeFile = (f) =>
    typeof f === "string" && f && !/^[a-z][a-z0-9+.-]*:/i.test(f) && !f.startsWith("//") && !f.includes("..")
      ? f : null;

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

  const DUR = 1800;
  const HOLD = 300;
  const FADE = 450;
  const MAX_WAIT = 6000;

  const TAU = Math.PI * 2;
  const cv = $("#fourier"), c = cv.getContext("2d");
  const W = 360, H = 200;
  const kx = (cv.getBoundingClientRect().width / W || 1) * Math.max(window.devicePixelRatio || 1, 2);
  cv.width = Math.round(W * kx); cv.height = Math.round(H * kx);

  const css = getComputedStyle(root);
  const col = (v) => css.getPropertyValue(v).trim();
  const AC = col("--accent"), AC2 = col("--accent-2"), LINE = col("--border"), MUTED = col("--muted");

  const ns = [1, 3, 5, 7], birth = [0, 0.4, 0.8, 1.2];
  const R = H * 0.17, om = TAU * 0.7, cx = 80, cy = H / 2, wx0 = 172, wx1 = W - 10, K = 150, hStep = 0.012;
  const amp = (k, tt) => { const u = Math.min(Math.max((tt - birth[k]) / 0.3, 0), 1); return u * u * (3 - 2 * u); };
  const rad = (k, tt) => amp(k, tt) * (R * 4) / (Math.PI * ns[k]);
  const yAt = (tt) => { let y = 0; for (let k = 0; k < ns.length; k++) y += rad(k, tt) * Math.sin(ns[k] * om * tt); return y; };

  function paint(t) {
    c.setTransform(kx, 0, 0, kx, 0, 0);
    c.clearRect(0, 0, W, H);
    c.lineWidth = 1;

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

    c.setLineDash([3, 4]); c.strokeStyle = AC2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(wx0, y); c.stroke(); c.setLineDash([]);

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

    c.save();
    c.globalCompositeOperation = "destination-out";
    const g = c.createLinearGradient(wx1 - 90, 0, wx1 + 4, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,1)");
    c.fillStyle = g; c.fillRect(wx1 - 90, 0, 100, H);
    c.restore();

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
    done();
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
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  $("#skip-loader").addEventListener("click", end);
  addEventListener("keydown", (e) => { if (e.key === "Escape") end(); });
  setTimeout(end, MAX_WAIT + DUR + 1000);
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
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((n, i) => {
    n.style.transitionDelay = (i % 4) * 60 + "ms";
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

/* ---------- Perjalanan, Kontak & Camera Dive Zoom (60fps Zero-Lag) ---------- */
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

  const backdrop = document.createElement("div");
  backdrop.className = "tunnel-backdrop";
  backdrop.setAttribute("aria-hidden", "true");
  const vignette = document.createElement("div");
  vignette.className = "tunnel-vignette";
  vignette.setAttribute("aria-hidden", "true");
  document.body.prepend(backdrop, vignette);

  const stops = [...trail.querySelectorAll(".stop")];
  const beam = $(".beam", trail);
  const lit = $(".beam-lit", trail);

  const beamTip = document.createElement("span");
  beamTip.className = "beam-tip";
  beam.appendChild(beamTip);

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    backdrop.style.opacity = "1";
    trail.classList.add("end");
    stops.forEach((s) => s.classList.add("on"));
    if (contact) contact.classList.add("lit");
    lit.style.transform = "scaleY(1)";
    return;
  }

  let H = 0, geo = [], litFlags = stops.map(() => false);
  let ticking = false, tunnelOn = false, lastWidth = 0;
  let lastEnd = false, lastActiveIdx = -2, tipVisible = false;

  function measure() {
    H = trail.offsetHeight;
    geo = stops.map((s) => {
      const node = $(".node", s);
      return s.offsetTop + node.offsetTop + node.offsetHeight / 2;
    });
  }

  function update() {
    ticking = false;
    const vh = document.documentElement.clientHeight;

    // 1. Progres transisi gelap & efek zoom masuk lorong (smoothstep)
    const jTop = journey.getBoundingClientRect().top;
    const startY = vh * 1.15;
    const endY = vh * 0.08;
    const rawP = (startY - jTop) / (startY - endY);
    const clampedP = Math.min(Math.max(rawP, 0), 1);
    const p = clampedP * clampedP * (3 - 2 * clampedP);

    const isDesktop = trail.offsetWidth >= 700;
    const zoomDelta = isDesktop ? 0.195 : 0.165;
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

    // 2. Garis lurus berujung tumpul & nyala lampu gantung
    const tr = trail.getBoundingClientRect();
    const currentScale = tr.height / (H || 1);
    const raw = (vh * 0.55 - tr.top) / (currentScale || 1);
    const y = Math.min(Math.max(raw, 0), H);

    lit.style.transform = "scaleY(" + (H ? y / H : 0).toFixed(4) + ")";
    beamTip.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";

    const showTip = raw > 0;
    if (showTip !== tipVisible) {
      tipVisible = showTip;
      beamTip.style.opacity = showTip ? "1" : "0";
    }

    let activeIdx = -1;
    if (raw >= 0) {
      for (let i = 0; i < geo.length; i++) {
        if (y >= geo[i] - 6) {
          if (!litFlags[i]) {
            litFlags[i] = true;
            stops[i].classList.add("on");
          }
          activeIdx = i;
        }
      }
    }

    const isEnd = raw >= H - 4;
    const focusIdx = isEnd ? -1 : activeIdx;
    if (focusIdx !== lastActiveIdx) {
      lastActiveIdx = focusIdx;
      for (let i = 0; i < stops.length; i++) {
        stops[i].classList.toggle("focus", i === focusIdx);
      }
    }

    if (isEnd !== lastEnd) {
      lastEnd = isEnd;
      trail.classList.toggle("end", isEnd);
      if (contact) contact.classList.toggle("lit", isEnd);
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

/* ---------- Tombol Salin Kontak ---------- */
(function () {
  document.querySelectorAll(".copy-btn").forEach((btn) => {
    let timer = null;
    btn.addEventListener("click", () => {
      const text = btn.dataset.copy;
      if (!text) return;

      const done = () => {
        btn.textContent = "Tersalin ✓";
        btn.classList.add("copied");
        clearTimeout(timer);
        timer = setTimeout(() => {
          btn.textContent = "Salin";
          btn.classList.remove("copied");
        }, 1800);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
      } else {
        fallbackCopy(text, done);
      }
    });
  });

  function fallbackCopy(text, cb) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); cb(); } catch (e) {}
    ta.remove();
  }
})();

/* ---------- Mulai ---------- */
runIntro(initReveal);
initJourney();