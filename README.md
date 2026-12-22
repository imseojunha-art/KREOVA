# KREOVA - Student Creative Community

Proyek UAS Pemrograman Web 1  
**Nomor Absensi / Tema:** Nomor 4 - Website Pendaftaran Anggota Organisasi  
**Nama Mahasiswa:** [PLACEHOLDER: Isi Nama Lengkap Mahasiswa]  
**NIM:** [PLACEHOLDER: Isi NIM Mahasiswa]

## Deskripsi & Tujuan Proyek
**KREOVA - Student Creative Community** adalah sistem informasi pendaftaran anggota organisasi kemahasiswaan berbasis web statis. Website ini terdiri dari dua area utama:
1. **Public Website (`index.html`):** Memperkenalkan KREOVA, menampilkan lima divisi melalui AJAX JSON, menyajikan persyaratan serta FAQ interaktif, menyediakan formulir pendaftaran tervalidasi (12 field), dan menampilkan Direktori Anggota publik.
2. **Admin Dashboard (`admin.html`):** Panel simulasi lokal untuk melihat statistik pendaftar aktual, mencari dan memfilter data, melihat detail pendaftar, mengubah status (`pending`, `approved`, `rejected`), serta menghapus data dengan dialog konfirmasi.

## Fitur Utama
- **Public Website (`index.html`):**
  - Announcement bar status Open/Closed Recruitment.
  - Profil organisasi, statistik ringkas, visi, dan misi.
  - Daftar 5 divisi dimuat dinamis dari `data/divisions.json` via jQuery AJAX (`$.getJSON()`) dengan feedback loading, error, dan modal detail divisi.
  - Persyaratan pendaftaran, alur 5 langkah, dan FAQ accordion (`.slideToggle()`).
  - Formulir pendaftaran 3 kelompok (12 field) dengan validasi lengkap, normalisasi nomor WhatsApp, pengecekan duplikasi NIM & email, generate Registration ID unik (`KRV-YYYYMMDD-XXXX`), dan konfirmasi status awal `Pending`.
  - Direktori Anggota yang menggabungkan `data/members.json` dengan pendaftar berstatus `approved` tanpa menampilkan data sensitif (NIM, email, WhatsApp, pengalaman, atau alasan bergabung).
- **Admin Dashboard (`admin.html`):**
  - 4 kartu statistik aktual (Total, Pending, Approved, Rejected).
  - Search (Nama, NIM, Registration ID), filter status, filter divisi, dan reset filter.
  - Tabel responsif di desktop dan stacked cards di mobile.
  - Modal detail pendaftar, ubah status langsung tersinkronisasi ke Direktori Anggota, dialog konfirmasi hapus, dan toast notifikasi.

## Teknologi yang Digunakan
- HTML5 Semantik (`header`, `nav`, `main`, `section`, `article`, `form`, `fieldset`, `legend`, `footer`)
- CSS3 Responsif (Desktop, Tablet, Mobile)
- Vanilla JavaScript (variabel, tipe data, operator, percabangan, fungsi, array, perulangan dengan `break`/`continue`, DOM, `addEventListener()`)
- jQuery 3.7.1 CDN (selector, `.text()`, `.append()`, `.empty()`, `.slideToggle()`, `.fadeIn()`, `.on()` delegated events)
- AJAX & JSON (`$.getJSON()` untuk `data/divisions.json` dan `data/members.json`)
- Web Storage API (`localStorage` dengan key `kreova_applicants_v1`)

## Struktur Folder
```text
kreova-member-registration/
├── index.html
├── admin.html
├── README.md
├── UI_DESIGN_HANDOFF.md
├── UI_IMPLEMENTATION_MAPPING.md
├── css/
│   ├── style.css
│   └── admin.css
├── js/
│   ├── storage.js
│   ├── app.js
│   └── admin.js
└── data/
    ├── divisions.json
    └── members.json
```

## Cara Menjalankan Proyek
Karena website ini menggunakan **jQuery AJAX (`$.getJSON`)** untuk membaca file JSON lokal, jalankan melalui HTTP server lokal (jangan dibuka langsung menggunakan `file://`):
1. Buka folder `kreova-member-registration` di VS Code.
2. Klik kanan `login.html` (atau `index.html`) -> **Open with Live Server**, atau jalankan perintah di terminal:
   ```bash
   npx serve .
   ```
3. Akses:
   - `http://localhost:PORT/login.html` untuk memilih **Login User** atau **Login Admin**.
   - `http://localhost:PORT/index.html` untuk halaman publik (tidak menampilkan tombol/tautan Admin).
   - `http://localhost:PORT/admin.html` untuk Admin Dashboard (membutuhkan sesi Login Admin).

## Simulasi Login User & Admin
- Halaman `login.html` memisahkan akses ke halaman publik (`index.html`) dan dashboard panitia (`admin.html`).
- Kredensial demo Admin: Username `admin`, Password `kreova2026`.
- **Catatan Penting:** Login sisi klien ini hanya merupakan simulasi antarmuka untuk demonstrasi UAS dan **bukan autentikasi keamanan produksi**.

## Batasan Penting `localStorage`
- Data pendaftar disimpan pada `localStorage` (`kreova_applicants_v1`) di browser dan origin yang sama.
- Data yang dikirim di satu browser/perangkat **tidak otomatis tersinkronisasi** ke browser atau perangkat lain.
- `admin.html` adalah simulasi lokal untuk demonstrasi UAS dan tidak menggunakan autentikasi server/keamanan produksi.

## Tautan Pengumpulan
- **Website Publikasi:** [PLACEHOLDER: Link GitHub Pages jika sudah dipublikasikan]
- **Video Tutorial:** [PLACEHOLDER: Link Video Tutorial]
- **Screenshot:** [PLACEHOLDER: Tambahkan screenshot desktop & mobile setelah pengujian]
