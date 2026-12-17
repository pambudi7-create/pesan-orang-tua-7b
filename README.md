# Pesan untuk Orang Tua — Kelas 7B

Web app statis (GitHub Pages) + Google Apps Script (REST JSON) + Google Sheets. Lihat `PRD-Pesan-Untuk-Orang-Tua-7B.md`.

## Setup (sekali saja)

### 1. Spreadsheet baru + backend
1. Buat **spreadsheet Google baru** (bukan file SSO), beri nama mis. `PESAN_ORANG_TUA_7B`.
2. **Extensions → Apps Script**. Hapus isi `Code.gs`, tempel seluruh isi `gas/Kode.gs`, simpan.
3. Pilih fungsi `setupAwal` lalu **Run**. Setujui izin (akses spreadsheet, SSO, UrlFetch). Sheet `Pesan`, `Log`, `Rekap` terbentuk dan 32 siswa 7B disalin dari SSO (SSO hanya dibaca).
4. **Project Settings → Script Properties**: isi `GEMINI_API_KEY` (dapatkan di https://aistudio.google.com/apikey). Boleh dikosongkan dulu; tombol Rapikan baru berfungsi setelah diisi.
5. **Deploy → New deployment → Web app**: *Execute as: Me*, *Who has access: Anyone*. Salin URL `/exec`.
6. Tiap ubah kode: **Deploy → Manage deployments → Edit → New version** (URL tetap).

### 2. Frontend
1. Buka `js/config.js`, ganti `GAS_URL` dengan URL `/exec`.
2. `git add -A && git commit -m "Isi GAS_URL" && git push`. GitHub Pages memperbarui otomatis.

## Menu guru ("Pesan 7B" di spreadsheet)
Setup awal · Sinkronkan siswa dari SSO · Buka kunci siswa terpilih · Rekap status.

## Catatan
- Password siswa dibaca dari sheet `Siswa` SSO (tidak diubah/di-hash karena database bersama).
- Tidak ada rahasia di repo. Kunci Gemini dan `SESSION_SECRET` ada di Script Properties.
