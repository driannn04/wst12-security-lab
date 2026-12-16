# Laporan Praktik Keamanan Ã¢â‚¬â€ Pertemuan 12

Nama: Abdullah Andrian Saputra
NIM: 12523031
Repository GitHub: https://github.com/driannn04/wst12-security-lab

## 1. Dependency audit
Perintah yang dijalankan: `bun install`, `bun audit`, `bun audit --registry=https://registry.npmjs.org`

Hasil asli (temuan / tidak ada temuan / gagal mengakses registry):
- Awal: project tidak punya dependency, sehingga `bun install` menghapus lockfile kosong ("No packages! Deleted empty lockfile") dan `bun audit` gagal: `error: missing lockfile, nothing to audit`.
- Setelah menambah devDependency (`@types/bun`, `typescript`) lockfile terbentuk. `bun audit` dengan registry bawaan komputer saya (mirror `registry.npmmirror.com`) gagal: `POST .../security/advisories/bulk - 404`, karena mirror tidak menyediakan endpoint audit. Ini dicatat sebagai **pemeriksaan tidak dapat dilakukan**, bukan bukti aman.
- Dengan registry resmi npm: `No vulnerabilities found (checked 25 packages)`.

Analisis: Tidak ada kerentanan yang dikenal pada 25 paket (termasuk transitif). Audit hanya mencocokkan versi dengan database advisory yang sudah dikenal. Lockfile awalnya berisi URL mirror, sehingga saya buat ulang dengan registry resmi (0 URL mirror tersisa).
Tindakan: Menambah devDependency agar `bun.lock` ada (dan audit di CI bisa berjalan); membuat ulang lockfile dari registry resmi. Tidak ada pembaruan mayor.

Analisis contoh laporan `simulasi/CONTOH_LAPORAN_AUDIT.md` (latihan membaca severity, **bukan hasil audit project ini**; kedua paket fiktif tidak terpasang):
- `sample-parser 1.0.0` — **High**: prioritas tertinggi. Langkah: baca advisory (apa celahnya, apakah fungsi yang rentan dipakai aplikasi), cari versi perbaikan, utamakan pembaruan minor/patch, lalu jalankan `bun test` dan `bun audit` ulang. Bila perbaikan berupa pembaruan mayor, uji dulu karena bisa merusak kompatibilitas.
- `sample-helper 2.1.0` — **Moderate**: tinjau dulu apakah paket benar-benar dipakai dan apakah jalur serangannya relevan; jadwalkan pembaruan setelah yang High, atau hapus paket bila tidak diperlukan.
- Severity menentukan urutan penanganan, tetapi konteks penggunaan di aplikasi tetap perlu dinilai; temuan Moderate pada kode yang terekspos ke internet bisa lebih mendesak daripada High yang tidak pernah dipanggil.
Bukti pemeriksaan ulang: `bun audit` Ã¢â€ â€™ "No vulnerabilities found", `bun test` Ã¢â€ â€™ 10 pass.

## 2. Konfigurasi rahasia
Temuan: `config/demo-credentials.txt` (berisi token dan password, walau dummy) ikut ada di repository dan tidak ter-ignore. Pola ini berbahaya: secret yang masuk Git tersimpan permanen di riwayat, bisa dibaca semua pengguna repo, dan terbawa saat clone/fork. Kebiasaan ini bila diulang dengan data sungguhan menyebabkan kebocoran kredensial.
Bukti: berkas terdaftar di folder `config/` pada repository awal; `.gitignore` awal hanya mengabaikan `.env`, `node_modules`, dll.
Perbaikan:
- Menghapus `config/demo-credentials.txt` dari repository.
- Menambah `config/*credentials*`, `*.pem`, `*.key` ke `.gitignore`.
- Nilai konfigurasi hanya lewat `.env` (ter-ignore); `.env.example` berisi placeholder dummy saja; `compose.yaml` membaca nilai dari environment variable dan hanya mengekspos port ke `127.0.0.1`.
Verifikasi Git: `git check-ignore -v .env` Ã¢â€ â€™ `.gitignore:1:.env	.env`. `git status` tidak menampilkan `.env` maupun `demo-credentials.txt`.

## 3. Validasi dan tampilan web
Hasil `bun test` sebelum: **2 pass, 8 fail** (nama kosong, nama >60 karakter, spasi luar, harga negatif/pecahan/nol/NaN/>1 miliar lolos).
Masalah yang ditemukan:
- `src/validation.ts` belum memvalidasi (hanya mengecek tipe).
- `public/index.html` memakai `li.innerHTML` dengan nama produk dari pengguna Ã¢â€ â€™ rentan **XSS** (mis. nama `<img src=x onerror=alert(1)>` akan dieksekusi).
Perubahan yang dibuat:
- `validateProductName`: `trim()`, tolak kosong, tolak >60 karakter.
- `validatePrice`: harus `number`, `Number.isInteger` (menolak NaN/Infinity/pecahan), rentang 1 sampai 1.000.000.000.
- `index.html`: `innerHTML` diganti `textContent` sehingga teks ditampilkan apa adanya.
- Folder `tests` tidak diubah.
- Saat uji lewat Docker, `POST /products` awalnya error 500 (`ERR_MYSQL_PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`) karena MySQL 8.4 mewajibkan TLS. Saya tambahkan `tls: { rejectUnauthorized: false }` di `src/index.ts` (khusus lab lokal karena sertifikat self-signed; di produksi verifikasi harus aktif). Setelah itu produk berhasil ditambah, dan input `<b>tes</b>` tampil sebagai teks biasa di browser.
Hasil `bun test` setelah: **10 pass, 0 fail**.
Penjelasan keamanan query database: Query di `src/index.ts` memakai tagged template `db\`... VALUES (${name}, ${price})\``. Struktur SQL dan nilai dikirim terpisah (parameterized query), sehingga input seperti `'); DROP TABLE products;--` diperlakukan sebagai data, bukan perintah SQL. Jika SQL dirangkai dari string input, penyerang dapat mengubah makna perintah (SQL Injection).

## 4. GitHub Actions
URL workflow run: https://github.com/driannn04/wst12-security-lab/actions/runs/49758027220/job/153285636959
Status dan langkah yang diperiksa: Workflow `security.yml` berjalan pada `push` dan `pull_request` dengan langkah checkout, setup Bun, `bun install`, `bun test`, `bun audit`. Saya menambahkan `permissions: contents: read` (prinsip least privilege). Hasil run: **hijau (berhasil)** — semua langkah (install, `bun test`, `bun audit`) lulus. Hijau hanya berarti pemeriksaan yang dijalankan lulus, bukan bukti sistem bebas kerentanan.
Bukti perbaikan jika pernah gagal: Sebelum perbaikan, langkah `bun audit` akan gagal karena tidak ada lockfile (`missing lockfile`) dan `bun test` gagal 8 tes. Keduanya diperbaiki (lihat bagian 1 dan 3). Catatan: jika audit tidak dapat menghubungi registry, itu dicatat sebagai pemeriksaan gagal, bukan bukti aman.

## 5. Penggunaan bantuan AI (jika ada)
Alat: Antigravity (asisten AI)
Pertanyaan/perintah yang diberikan: Meminta AI memahami instruksi tugas, memeriksa kode, memperbaiki validasi/XSS/konfigurasi rahasia/workflow, dan membantu menyusun draf laporan.
Bagian yang digunakan: Perbaikan `src/validation.ts`, `public/index.html`, `.gitignore`, `security.yml`, penambahan devDependency, dan draf laporan ini.
Cara saya memverifikasi: Menjalankan `bun test` (10 pass), `bun audit`, `git check-ignore -v .env`, `git status`, menguji di browser lokal via Docker (`<b>tes</b>` tampil sebagai teks), dan membaca `git diff`/commit.

## Kesimpulan
Audit dependency hanya menemukan kerentanan yang **sudah diketahui** dan tercatat di database advisory; ia tidak menemukan bug logika, kesalahan konfigurasi, atau secret yang bocor, dan bergantung pada akses registry. Pengujian otomatis hanya memeriksa kasus yang ditulis; 10 tes hijau tidak membuktikan tidak ada celah lain (mis. XSS di UI tidak tercakup tes). Pipeline hijau bukan bukti sistem bebas kerentanan, sehingga tetap perlu review kode, manajemen secret, dan pengujian manual.
