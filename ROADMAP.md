# Roadmap Pengembangan — Latar Duren Songgon

Aplikasi Integrated Farming (Pertanian + Perternakan)  
Versi: 1.0 | Tanggal: 2026-12-31

---

## Status Saat Ini (Checkpoint 0 — Selesai)

✅ Aplikasi berjalan lokal di `http://localhost:5173`  
✅ Terhubung ke Supabase milik Anda sendiri (`fijmbybrhfvkvauuckmb`)  
✅ Jejak Lovable telah dibersihkan (kode bebas dari platform Lovable)  
✅ Auth dengan 4 role: Owner, Manager, Worker, Viewer  
✅ Manajemen pengguna (hanya Owner) di halaman Pengaturan  
✅ Menu: Dashboard, Kebun (Blok, Tanaman, Kesehatan), Operasional (Aktivitas, Pengamatan, Tugas, Dokumentasi), Sistem (Pengaturan)  

---

## Fase 1: Fondasi & Stabilisasi (Checkpoint 1)

**Tujuan:** Memastikan aplikasi stabil, aman, dan siap dikembangkan lebih lanjut.

### Fitur
| No | Fitur | Deskripsi |
|----|-------|-----------|
| 1.1 | Validasi form lengkap | Setiap form (aktivitas, pengamatan, tugas, dll.) memiliki validasi input yang jelas |
| 1.2 | Konfirmasi hapus | Dialog konfirmasi sebelum menghapus data (blok, tanaman, tugas, dll.) |
| 1.3 | Loading state global | Indikator loading saat menarik data dari Supabase |
| 1.4 | Error handling yang ramah | Pesan error yang mudah dipahami pengguna, tidak hanya stack trace |
| 1.5 | Proteksi route | Hanya user yang login yang bisa mengakses halaman terautentikasi |
| 1.6 | RLS (Row Level Security) | Verifikasi ulang semua policy Supabase agar user hanya akses data miliknya/perannya |

### Definition of Done
- [ ] Tidak ada error 500 pada halaman utama
- [ ] Semua form memiliki validasi input
- [ ] Semua aksi hapus memiliki konfirmasi
- [ ] RLS aktif dan teruji di Supabase Dashboard

**Estimasi:** 1–2 minggu

---

## Fase 2: Manajemen Pertanian Tanaman (Checkpoint 2)

**Tujuan:** Memperdalam fitur pertanian sesuai komoditas Latar Duren Songgon (durian, alpukat, kelapa, sayur, cabe).

### Fitur
| No | Fitur | Deskripsi |
|----|-------|-----------|
| 2.1 | Katalog komoditas | Daftar tanaman: Durian, Alpukat, Kelapa, Sayuran, Cabe, dll. |
| 2.2 | Detail tanaman per blok | Setiap blok menampilkan tanaman yang ditanam di sana |
| 2.3 | Tanaman sela (interkrop) | Manajemen tanaman sela antara tanaman utama (mis. cabe di bawah kelapa) |
| 2.4 | Catatan tanaman | Tanggal tanam, varietas, jumlah pohon, status pertumbuhan |
| 2.5 | Kalender panen | Perkiraan tanggal panen per komoditas |
| 2.6 | Foto pertumbuhan | Dokumentasi foto tanaman dari waktu ke waktu |

### File yang akan dibuat/diubah
- `src/routes/_authenticated/kebun/tanaman.tsx` — detail komoditas
- `src/routes/_authenticated/kebun/panen.tsx` — baru (jika diperlukan)
- `src/components/farm/` — komponen kartu tanaman, kalender

### Definition of Done
- [ ] Pengguna bisa menambah/mengedit/hapus komoditas tanaman
- [ ] Setiap tanaman terhubung ke blok tertentu
- [ ] Foto pertumbuhan bisa diunggah dan ditampilkan

**Estimasi:** 2–3 minggu

---

## Fase 3: Manajemen Perternakan (Checkpoint 3)

**Tujuan:** Menambahkan fitur ternak (domba, cacing, ayam) sebagai bagian dari integrated farming.

### Fitur
| No | Fitur | Deskripsi |
|----|-------|-----------|
| 3.1 | Menu Ternak di sidebar | Grup baru: Ternak (Domba, Cacing, Ayam) |
| 3.2 | Data domba | Jumlah domba, jenis kelamin, usia, kesehatan, reproduksi |
| 3.3 | Data cacing | Koloni cacing, produksi pupuk organik, pemupukan |
| 3.4 | Data ayam | Jumlah ayam, produksi telur, kematian, pemeliharaan |
| 3.5 | Manajemen pakan | Stok dan distribusi pakan ternak |
| 3.6 | Kesehatan ternak | Vaksinasi, obat, pengobatan ternak |

### File yang akan dibuat/diubah
- `src/components/farm/AppShell.tsx` — tambah menu Ternak di nav
- `src/routes/_authenticated/ternak/index.tsx` — baru
- `src/routes/_authenticated/ternak/domba.tsx` — baru
- `src/routes/_authenticated/ternak/cacing.tsx` — baru
- `src/routes/_authenticated/ternak/ayam.tsx` — baru

### Definition of Done
- [ ] Menu Ternak muncul di sidebar (hanya untuk Owner/Manager)
- [ ] Setiap jenis ternak bisa ditambah, diedit, dihapus
- [ ] Data ternak tersimpan terpisah dari data tanaman

**Estimasi:** 2–3 minggu

---

## Fase 4: Keuangan & Inventaris (Checkpoint 4)

**Tujuan:** Melacak pengeluaran dan pemasukan dari usaha pertanian dan perternakan.

### Fitur
| No | Fitur | Deskripsi |
|----|-------|-----------|
| 4.1 | Pencatatan pengeluaran | Biaya benih, pupuk, pakan, obat, tenaga kerja |
| 4.2 | Pencatatan pemasukan | Jual hasil panen, jual ternak, jual pupuk cacing |
| 4.3 | Inventaris alat | Daftar alat pertanian/ternak dan kondisinya |
| 4.4 | Laporan laba rugi | Ringkasan keuangan per periode (bulanan/tahunan) |
| 4.5 | Kategori keuangan | Pemakaian, Panen, Ternak, Operasional, Lainnya |

### Definition of Done
- [ ] User bisa mencatat transaksi keuangan
- [ ] Laporan keuangan bisa dilihat per periode
- [ ] Inventaris alat tersimpan dan dapat diperbarui

**Estimasi:** 2 minggu

---

## Fase 5: Laporan & Visualisasi (Checkpoint 5)

**Tujuan:** Memberikan gambaran visual tentang performa kebun dan ternak.

### Fitur
| No | Fitur | Deskripsi |
|----|-------|-----------|
| 5.1 | Dashboard grafik | Grafik pertumbuhan tanaman, populasi ternak, produksi |
| 5.2 | Statistik kesehatan | Persentase tanaman sehat/perlu perhatian/bermasalah |
| 5.3 | Laporan aktivitas | Ringkasan aktivitas yang telah dilakukan |
| 5.4 | Export data | Unduh data ke CSV/Excel (aktivitas, panen, keuangan) |
| 5.5 | Notifikasi tugas | Peringatan tugas yang terlambat atau mendekati deadline |

### Definition of Done
- [ ] Setidaknya 3 grafik/chart pada dashboard
- [ ] Fitur export data berfungsi
- [ ] Notifikasi tugas muncul di aplikasi

**Estimasi:** 2 minggu

---

## Fase 6: Deploy Produksi (Checkpoint 6)

**Tujuan:** Menyebarkan aplikasi ke server produksi agar bisa diakses oleh tim kebun.

### Fitur
| No | Fitur | Deskripsi |
|----|-------|-----------|
| 6.1 | Build produksi | `npm run build` dioptimasi untuk produksi |
| 6.2 | Variabel environment produksi | `.env` untuk Supabase produksi (bukan development) |
| 6.3 | Domain custom | Konfigurasi domain untuk Latar Duren Songgon |
| 6.4 | Backup database | Jadwal backup otomatis Supabase |
| 6.5 | Dokumentasi pengguna | Panduan singkat untuk petugas lapangan |

### Definition of Done
- [ ] Aplikasi accessible via domain produksi
- [ ] Build produksi tanpa error
- [ ] Minimal 2 user (selain owner) sudah bisa login dan menggunakan aplikasi

**Estimasi:** 1 minggu

---

## Ringkasan Checkpoint

| Checkpoint | Fase | Fokus Utama | Estimasi |
|------------|------|-------------|----------|
| 0 | Saat ini | Fondasi sudah selesai | — |
| 1 | Fase 1 | Stabilisasi & keamanan | 1–2 minggu |
| 2 | Fase 2 | Pertanian tanaman | 2–3 minggu |
| 3 | Fase 3 | Perternakan (domba, cacing, ayam) | 2–3 minggu |
| 4 | Fase 4 | Keuangan & inventaris | 2 minggu |
| 5 | Fase 5 | Laporan & visualisasi | 2 minggu |
| 6 | Fase 6 | Deploy produksi | 1 minggu |

**Total estimasi:** ~10–13 minggu

---

## Cara Menggunakan Roadmap Ini

1. Pilih checkpoint yang ingin dikerjakan berikutnya (disarankan mulai dari Checkpoint 1).
2. Selesaikan semua fitur dalam checkpoint tersebut sebelum melanjutkan.
3. Setiap akhir checkpoint, uji aplikasi secara menyeluruh di `localhost:5173`.
4. Jika ada fitur yang ingin diprioritaskan lebih awal, urutan checkpoint dapat disesuaikan.

---

*Dokumen ini adalah panduan pengembangan dan bisa diperbarui seiring dengan kebutuhan Latar Duren Songgon.*
