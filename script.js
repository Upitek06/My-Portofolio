const root = document.documentElement;
const $ = (sel, ctx = document) => ctx.querySelector(sel);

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

/* ---------- Intro bertema matematika: spirograf (hypotrochoid) tergambar ---------- */
function runIntro(done) {
  const box = $("#loader");
  if (!box || root.classList.contains("no-intro")) return done();

  const DUR = 1600;      // lama menggambar kurva (ms)
  const HOLD = 250;      // jeda setelah kurva selesai
  const FADE = 450;      // harus sama dengan transition di CSS
  const MAX_WAIT = 6000; // jangan menahan pengunjung lebih dari ini

  const svg = $(".spiro", box), curve = $("#curve"), ghost = $("#ghost");
  const dot = $("#dot"), lt = $("#lt");

  // Hypotrochoid: x = (R-r)cos t + d cos(((R-r)/r) t),  y = (R-r)sin t - d sin(((R-r)/r) t)
  // Parameter R=7, r=2, d=5 -> 7 kelopak, tertutup sempurna di t = 4π.
  const R = 7, r = 2, dd = 5, END = Math.PI * 4;
  const S = 82 / (R - r + dd); // skala agar muat di viewBox 200x200
  const N = 480;
  let d = "";
  for (let i = 0; i <= N; i++) {
    const t = (END * i) / N;
    const x = 100 + S * ((R - r) * Math.cos(t) + dd * Math.cos(((R - r) / r) * t));
    const y = 100 + S * ((R - r) * Math.sin(t) - dd * Math.sin(((R - r) / r) * t));
    d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
  }
  curve.setAttribute("d", d);
  ghost.setAttribute("d", d);
  const L = curve.getTotalLength();

  let loaded = document.readyState === "complete";
  if (!loaded) addEventListener("load", () => { loaded = true; }, { once: true });

  let finished = false;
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
    const p = Math.min((now - t0) / DUR, 1);
    const k = (1 - Math.cos(Math.PI * p)) / 2; // easeInOutSine
    const pt = curve.getPointAtLength(k * L);

    curve.style.strokeDashoffset = 1 - k;
    dot.setAttribute("cx", pt.x.toFixed(1));
    dot.setAttribute("cy", pt.y.toFixed(1));
    svg.style.transform = "rotate(" + (k * 45).toFixed(1) + "deg)";
    lt.textContent = (k * 4).toFixed(2);

    if (p < 1) return requestAnimationFrame(frame);

    box.classList.add("done");
    const waitLoad = () => (loaded || performance.now() - t0 > MAX_WAIT ? setTimeout(end, HOLD) : setTimeout(waitLoad, 100));
    waitLoad();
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

/* ---------- Perjalanan: garis menyala mengikuti scroll, cahaya melompat ke lampu ---------- */
function initJourney() {
  const trail = $("#perjalanan .trail");
  if (!trail) return;

  const stops = [...trail.querySelectorAll(".stop")];
  const beam = $(".beam", trail), lit = $(".beam-lit", trail);
  const orb = $(".orb", trail), orbX = $(".orb-x", trail), dot = $(".orb i", trail);

  // Reduced motion: langsung terang semua, tanpa cahaya bergerak
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    trail.classList.add("static");
    stops.forEach((s) => s.classList.add("on"));
    lit.style.transform = "scaleY(1)";
    return;
  }

  const WINDOW = 56;   // jarak (px) dari lampu saat cahaya "melompat" ke sana
  const HOP_MS = 380;  // lama lompatan sebelum lampu menyala
  let H = 0, geo = [], perch = -1, ticking = false;

  // Ukur posisi tiap lampu relatif terhadap trail (tidak bergantung scroll)
  function measure() {
    const tr = trail.getBoundingClientRect();
    const b = beam.getBoundingClientRect();
    const lineX = b.left + b.width / 2 - tr.left;
    H = tr.height;
    geo = stops.map((s) => {
      const r = $(".lamp", s).getBoundingClientRect();
      return { y: r.top + r.height / 2 - tr.top, dx: r.left + r.width / 2 - tr.left - lineX };
    });
  }

  const light = (i) => stops[i].classList.add("on"); // dinyalakan permanen

  function update() {
    ticking = false;
    const tr = trail.getBoundingClientRect();
    // Posisi cahaya = titik di 55% tinggi layar, dipetakan ke dalam trail
    const raw = innerHeight * 0.55 - tr.top;       // < 0 berarti cahaya belum masuk trail
    const y = Math.min(Math.max(raw, 0), H);
    lit.style.transform = "scaleY(" + (H ? y / H : 0).toFixed(4) + ")";

    let near = -1;
    if (raw >= 0) {
      geo.forEach((g, i) => {
        const d = y - g.y;
        if (Math.abs(d) <= WINDOW) near = i;
        else if (d > WINDOW) light(i); // terlewat cepat: nyalakan tanpa melompat
      });
    }

    if (near !== perch) {
      perch = near;
      dot.classList.remove("hop"); void dot.offsetWidth; dot.classList.add("hop");
      orb.classList.toggle("perch", near >= 0);
      if (near >= 0) setTimeout(() => light(near), HOP_MS);
    }

    const ty = near >= 0 ? geo[near].y : y;
    orb.style.transform = "translateY(" + ty.toFixed(1) + "px)";
    orbX.style.transform = "translateX(" + (near >= 0 ? geo[near].dx : 0).toFixed(1) + "px)";
  }

  const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  const remeasure = () => { measure(); update(); };

  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", remeasure);
  addEventListener("load", remeasure, { once: true });
  if ("ResizeObserver" in window) new ResizeObserver(remeasure).observe(trail);
  remeasure();
}

/* ---------- Mulai ---------- */
runIntro(initReveal);
initJourney();
