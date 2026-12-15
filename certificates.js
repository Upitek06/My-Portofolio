/* =========================================================
   DATA SERTIFIKAT — edit file ini saja untuk menambah/mengubah
   =========================================================

   Field setiap sertifikat:
     title         (wajib)   nama sertifikat
     issuer        (wajib)   penerbit, mis. "Google", "Dicoding"
     issued        "YYYY-MM" bulan diterbitkan, mis. "2026-06"
     expires       "YYYY-MM" bulan kedaluwarsa, atau null bila tidak ada masa berlaku
     credentialId  (opsional) ID kredensial
     url           (opsional) link verifikasi kredensial, harus diawali https://
     file          (opsional) berkas di folder sertifikat/, mis. "sertifikat/nama-file.pdf"

   Status dihitung otomatis dari tanggal hari ini (sama seperti LinkedIn:
   berlaku sampai akhir bulan "expires"):
     - Berlaku              : masih lebih dari 90 hari
     - Berakhir N hari lagi : 90 hari terakhir
     - Kedaluwarsa          : sudah lewat
     - Tanpa masa berlaku   : expires = null

   Tips agar web tetap ringan: kompres PDF/gambar sertifikat (idealnya < 500 KB),
   dan beri nama berkas huruf kecil tanpa spasi (mis. aws-cloud-practitioner.pdf).
*/

window.SERTIFIKAT_CONFIG = {
  // true  = link kredensial disembunyikan untuk sertifikat yang sudah kedaluwarsa
  // false = link tetap tampil, tetapi diberi tanda "(kedaluwarsa)" dan warna redup
  sembunyikanLinkJikaKedaluwarsa: false,
};

window.SERTIFIKAT = [
  // ====== CONTOH — ganti atau hapus sebelum web dipublikasikan ======
  {
    title: "Web Penetration Testing",
    issuer: "Cyber Academy",
    issued: "2026-06",
    expires: "-",
    credentialId: "BWH01106261113",
    url: "https://www.cyberacademy.id/certificate/BWH01106261113",
    file: "pdf/CyberAcademyPenetration.pdf",
  },
  {
    title: "Contoh — Sertifikat Tanpa Kedaluwarsa",
    issuer: "Nama Penerbit",
    issued: "2025-01",
    expires: null,
    credentialId: "CONTOH-000002",
    url: "https://example.com/verifikasi/contoh-2",
    file: "",
  },
  {
    title: "Contoh — Sertifikat Sudah Kedaluwarsa",
    issuer: "Penerbit Lain",
    issued: "2023-03",
    expires: "2025-03",
    credentialId: "CONTOH-000003",
    url: "https://example.com/verifikasi/contoh-3",
    file: "",
  },
];
