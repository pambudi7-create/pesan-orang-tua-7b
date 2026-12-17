# Pesan untuk Orang Tua — Kelas 7B

Web app statis (GitHub Pages) + Google Apps Script (REST JSON) + Google Sheets. Lihat `PRD-Pesan-Untuk-Orang-Tua-7B.md`.

## Setup (sekali saja)

### 1. Spreadsheet baru + backend
1. Buat **spreadsheet Google baru** (bukan file SSO), beri nama mis. `PESAN_ORANG_TUA_7B`.
2. **Extensions → Apps Script**. Hapus isi `Code.gs`, tempel seluruh isi `gas/Kode.gs`, simpan.
3. Pilih fungsi `setupAwal` lalu **Run**. Setujui izin (akses spreadsheet, SSO, UrlFetch). Sheet `Pesan`, `Log`, `Rekap` terbentuk dan 32 siswa 7B disalin dari SSO (SSO hanya dibaca).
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

## Dashboard guru & pengingat WhatsApp (Fonnte)
- Alamat dashboard: `.../admin.html` (tidak ditautkan dari halaman siswa).
- Atur password guru: spreadsheet → **Pesan 7B → Atur password guru** (disimpan sebagai hash, bukan di repo).
- Atur token Fonnte: **Pesan 7B → Atur token Fonnte** (token device dari fonnte.com). Pengingat dikirim ke nomor `No_WA` di database SSO, bertahap (jeda 3–6 detik).
- Setiap kali kode `gas/Kode.gs` berubah: tempel ulang lalu **Deploy → Manage deployments → New version**. Jika `js/*.js` atau `css/*` berubah, naikkan angka `?v=` di `index.html` dan `admin.html`.

## Catatan: tanpa AI di server
Aplikasi tidak memanggil AI. Halaman siswa membuat *prompt* berisi nama siswa; siswa menyalinnya ke Gemini sendiri, lalu menempel hasilnya ke kotak Pesanku untuk diedit. `GEMINI_API_KEY` tidak diperlukan.
