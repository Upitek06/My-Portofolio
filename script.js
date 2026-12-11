// Aktifkan gaya animasi hanya jika JS berjalan (konten tetap terlihat tanpa JS)
document.documentElement.classList.add("js");

/* ---------- Tema: ikuti sistem, ingat pilihan pengguna ---------- */
(function () {
  const root = document.documentElement;
  const btn = document.getElementById("theme-toggle");
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) {}

  const prefersLight = window.matchMedia("(prefers-color-scheme: light)").matches;
  root.dataset.theme = saved || (prefersLight ? "light" : "dark");

  btn.addEventListener("click", () => {
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (e) {}
  });
})();

/* ---------- Animasi muncul saat di-scroll ---------- */
(function () {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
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
  items.forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 60 + "ms"; // jeda kecil agar bergelombang
    io.observe(el);
  });
})();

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
document.getElementById("year").textContent = new Date().getFullYear();
