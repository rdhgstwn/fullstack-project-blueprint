# Kontrak API, Arsitektur Backend, Teknologi, & Secure-by-Default

Referensi untuk **Tahap 0–3** dan **Tahap 5**. Kunci keputusan teknologi, kontrak komunikasi BE↔FE, proses asinkron, dan standar keamanan harian sebelum menulis endpoint atau migrasi pertama.

---

## 1. Matriks Pemilihan Teknologi & ADR Ringan

Jangan memilih arsitektur hanya karena tren. Gunakan matriks ini saat proyek baru (*Greenfield*) atau ketika menambah komponen infrastruktur:

| Keputusan | Pilihan Default (Mayoritas Proyek Web) | Kapan Memilih Alternatif |
|---|---|---|
| **Bentuk Aplikasi** | **Modular Monolith** (1 repo, batas modul tegas, 1 deploy) | Pisah service / microservice hanya jika ada tim independen berbeda atau beban scaling tiap domain terpaut jauh (>10x). |
| **Rendering & BE↔FE** | **SSR / Inertia / App Router** (Laravel+Vue Inertia atau Next.js) untuk web app CRUD/SaaS/ERP | **Separate SPA + REST/OpenAPI** jika satu backend melayani banyak klien (Web + Mobile Flutter/iOS/Android + Integrasi pihak ketiga). |
| **Database Relasional** | **PostgreSQL** (unggul untuk JSONB, CTE, partial index, RLS, PostGIS/geospasial) | **MySQL/InnoDB** jika ekosistem hosting/legacy klien sudah standar MySQL (terapkan aturan `utf8mb4` & leftmost-prefix index). |
| **Queue & Cache (Redis)** | Opsional saat prototipe lokal (database queue cukup sementara) | **Wajib sejak awal** begitu ada email massal, ekspor PDF/Excel besar, import CSV, webhook pihak ketiga, rate limiter terdistribusi, atau trafik tinggi. |

### Catatan Keputusan Arsitektur (*Lightweight ADR*)
Untuk setiap keputusan penting yang mahal diubah belakangan (stack, DB, auth, multi-tenancy, payment), catat 1 file ringkas di `docs/adr/0001-<topik>.md` (selaras dengan skill `domain-modeling`):
- **Konteks:** masalah & batasan nyata proyek.
- **Keputusan:** pilihan yang dikunci.
- **Konsekuensi:** keuntungan, trade-off, dan hal yang sengaja tidak dipilih.

---

## 2. Kontrak API REST / JSON (BE ↔ FE)

Jika aplikasi mengekspos endpoint JSON/REST (baik untuk frontend terpisah, mobile app, maupun integrasi):

1. **Versioning & Penamaan Konsisten:**
   - Prefix eksplisit `/api/v1/<plural-kebab-resource>` (mis. `/api/v1/purchase-orders`).
   - Pakai HTTP status code jujur (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`) — dilarang mengembalikan `200 OK` berisi `{ "success": false }`.
2. **Envelope Response & Error Seragam (berbasis RFC 9457 / Problem Details):**
   ```json
   // Sukses (list)
   {
     "data": [...],
     "meta": { "next_cursor": "eyJpZCI6NDJ9", "per_page": 25 }
   }

   // Error (4xx / 5xx)
   {
     "error": {
       "code": "VALIDATION_ERROR",
       "message": "Data pembayaran belum lengkap.",
       "fields": { "amount": ["Nominal wajib lebih besar dari 0."] },
       "request_id": "req_01J9X..."
     }
   }
   ```
   - Jangan pernah membocorkan stack trace, nama tabel SQL, atau pesan exception internal di environment `production`.
3. **Paginasi Aman:**
   - **Cursor pagination** untuk feed, audit log, dan tabel besar (>50 ribu baris) agar bebas bottleneck `OFFSET`.
   - **Offset pagination** boleh untuk tabel admin dengan nomor halaman, tetapi **wajib batasi `per_page` maksimal** (mis. default `25`, maks `100`).
4. **Idempotency untuk Aksi Kritis:**
   - Endpoint pembuatan transaksi, pembayaran, pencairan dana, atau webhook consumer wajib mendukung header `Idempotency-Key` (simpan kunci + hash payload + hasil response dengan TTL, mis. 24 jam) agar retry jaringan tidak memicu transaksi ganda.
5. **Rate Limiting Berlapis:**
   - Pisahkan kuota rate limit: ketat pada auth/login/OTP/reset password (mis. 5–10 percobaan/menit per IP+identifier), standar pada API baca/tulis terautentikasi per user/tenant.

---

## 3. Background Jobs, Queue, Caching, & Observability

### Proses Sinkron vs Asinkron
- Jaga response HTTP sinkron tetap cepat (`< 300ms` untuk operasi biasa).
- Pindahkan ke **Queue / Background Job**: pengiriman email/WhatsApp/notifikasi, generasi laporan PDF/Excel besar, import file massal, resizing media, dan pengiriman webhook keluar.
- **Aturan Job:**
  - Kirim **ID entitas + `tenant_id`**, bukan serialisasi objek besar.
  - Buat job **idempoten** (aman dijalankan ulang saat retry tanpa duplikasi data).
  - Tetapkan batas retry + *exponential backoff* + simpan kegagalan final ke *Dead-Letter / Failed Jobs* yang bisa dipantau.

### Caching yang Aman di Multi-Tenant
- **Selalu sertakan `tenant_id` dalam cache key:** `tenant:{tenant_id}:dashboard:summary:{period}` — melupakan `tenant_id` di cache key adalah sumber kebocoran data lintas tenant yang sering terjadi.
- Tentukan TTL jelas dan jalur invalidasi eksplisit saat data induk berubah.

### Observability Minimum
- Pasang **`X-Request-Id` / Correlation ID** pada setiap request HTTP dan teruskan ke log serta background job.
- Gunakan **structured logging (JSON)** berisi `level`, `request_id`, `tenant_id`, `user_id`, `route`, `duration_ms`.
- **Dilarang keras** mencatat password, token, OTP, nomor kartu, atau payload sensitif ke dalam log.
- Sediakan endpoint `/health` ringan (cek status aplikasi + koneksi DB/cache tanpa membocorkan versi server/kredensial).

---

## 4. Checklist *Secure-by-Default* Harian (Preventive saat Coding)

Terapkan checklist ini pada setiap *Vertical Slice* selama pembangunan (untuk audit kerentanan mendalam / pen-test pra-rilis, lanjutkan dengan skill **`security-audit`**):

- [ ] **Auth & Session/Cookie:** Password di-hash dengan Argon2id atau bcrypt; cookie sesi memakai `HttpOnly`, `Secure` (production), dan `SameSite=Lax` (atau `Strict`); lakukan regenerasi ID sesi setelah login/perubahan privilege.
- [ ] **Otorisasi di Server:** Setiap route/action memeriksa Policy/Guard di server (termasuk kepemilikan resource & `tenant_id` — anti-IDOR).
- [ ] **Validasi & Mass Assignment:** Semua input divalidasi dengan allowlist field eksplisit; dilarang melempar `request->all()` / `req.body` mentah langsung ke `Model::create()` atau `update()`.
- [ ] **SQL Injection & XSS:** Selalu pakai parameterized query/ORM binding; hindari `v-html` / `dangerouslySetInnerHTML` / `{!! !!}` kecuali melalui sanitizer HTML ketat (DOMPurify).
- [ ] **CORS & Security Headers:** Dilarang memasang `Access-Control-Allow-Origin: *` bersamaan dengan `Access-Control-Allow-Credentials: true`; pasang `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Content-Security-Policy` (CSP), dan HSTS di production.
- [ ] **Upload File Aman:** Verifikasi tipe MIME nyata (*magic bytes*), batasi ukuran file, ubah nama file menjadi UUID acak, simpan di direktori/bucket **di luar webroot publik yang bisa mengeksekusi skrip**, dan layani unduhan privat lewat controller berotorisasi atau signed URL berdurasi pendek.
- [ ] **Anti-SSRF & Webhook:** Jika backend melakukan HTTP fetch ke URL dari user, blokir skema non-HTTP(S) dan rentang IP privat/loopback/link-local (`127.0.0.0/8`, `10.0.0.0/8`, `169.254.169.254`, `::1`). Untuk webhook masuk, wajib verifikasi signature HMAC menggunakan *constant-time comparison* + cek timestamp anti-replay.
- [ ] **Audit Dependensi:** Jalankan `composer audit` / `npm audit --omit=dev` (atau setara) di CI dan pastikan lockfile (`composer.lock`, `package-lock.json`/`pnpm-lock.yaml`) selalu di-commit.
