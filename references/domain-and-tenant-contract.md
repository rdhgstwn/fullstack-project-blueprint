# Domain Contract & 2-Layer Multi-Tenant Isolation

Referensi untuk **Tahap 1** dan **Tahap 2**. Kunci seluruh kontrak ini sebelum menulis migrasi dan halaman modul pertama.

---

## 1. Template Matriks Peran & Hak Akses (RBAC Matrix)

Buat matriks ini di dokumen spesifikasi proyek sebelum menulis policy atau middleware:

| Resource / Modul | Superadmin | Tenant Admin | Staff / Operator | Member / End-User |
|---|---|---|---|---|
| Tenant Settings | CRUD (All) | R, U (Own Tenant) | R (Own Tenant) | — |
| Master Data | CRUD (All) | CRUD (Own Tenant) | R (Own Tenant) | R (Assigned Only) |
| Operational Records | R (Audit) | CRUD + Export | C, R, U (Assigned) | R (Own Records Only) |
| Financial / Scoring Reports | R (Audit) | R + Export | R (Assigned Scope) | R (Own Summary Only) |

**Aturan Wajib:**
- Setiap endpoint/route wajib menguji **dua skenario** di feature test: peran yang berhak (`200/201`) dan peran yang tidak berhak (`403 Forbidden`).
- Jangan pernah mengandalkan penyembunyian tombol di frontend sebagai keamanan.

---

## 2. Single Source of Truth (Enum, Rumus, & Format)

1. **Typed Backend Enums:**
   - Seluruh status (`draft`, `active`, `archived`, `paid`, dsb.), peran, dan kategori wajib didefinisikan sebagai Enum di backend (PHP Backed Enum / TypeScript `as const` / Prisma Enum) beserta label manusia dan semantic badge variant (`success`, `warning`, `destructive`, `neutral`).
   - Frontend membaca nilai enum dari kontrak API/shared types — jangan menulis perbandingan string bebas tersebar di komponen.
2. **Satu Class Domain Calculator / Formatter:**
   - Tempatkan seluruh kalkulasi bisnis (skor, pajak, diskon, agregasi, persentase) di satu modul inti (`Core/Support/` atau `src/domain/`).
   - **API/Inertia/SSR, tampilan cetak (Print/PDF), dan ekspor Excel/CSV wajib memanggil fungsi yang sama.**
   - Simpan angka mentah presisi penuh di database/sel numerik; pembulatan hanya dilakukan pada lapis tampilan atau di satu formatter terpusat.
3. **Standar Unit & Lokalisasi:**
   - Kunci sejak awal: timezone database (`UTC`) vs tampilan (`Asia/Jakarta` / tenant timezone), presisi desimal mata uang (`DECIMAL` / integer minor unit, bukan `FLOAT`), format tanggal ISO di API, dan skala persentase konsisten (`0–100` atau `0–1`, jangan dicampur).

---

## 3. Isolasi Multi-Tenant 2-Lapis

Jika aplikasi bersifat multi-tenant (banyak organisasi/perusahaan/instansi dalam satu database), terapkan **kedua lapis sekaligus**:

### Lapis 1 — Aplikasi (Runtime Guard)
- **Tenant Resolver:** Ambil `tenant_id` aktif secara eksklusif dari sesi terautentikasi, subdomain, atau claim JWT yang sudah diverifikasi — **dilarang keras mempercayai `tenant_id` dari body request atau query parameter user biasa.**
- **Global Scope + Auto-Fill:** Setiap model/repository milik tenant menerapkan filter `WHERE tenant_id = :active_tenant_id` secara otomatis saat `SELECT` dan mengisi `tenant_id` otomatis saat `CREATE`.
- **Bypass Eksplisit:** Akses lintas-tenant oleh `Superadmin` harus memanggil scope/helper eksplisit yang mudah diaudit (mis. `withoutTenantScope()`), bukan mematikan isolasi secara global.

### Lapis 2 — Database (Physical Integrity)
- Tambahkan indeks komposit `(tenant_id, id)` (atau unique key `(id, tenant_id)`) pada tabel induk (`parent_table`).
- Pada tabel turunan kritis (`child_table`), pasang **Composite Foreign Key**:
  ```sql
  FOREIGN KEY (parent_id, tenant_id)
  REFERENCES parent_table (id, tenant_id)
  ON DELETE RESTRICT;
  ```
- **Hasilnya:** bahkan jika ada bug di kode aplikasi yang mencoba mengaitkan `child` milik Tenant A ke `parent` milik Tenant B, **database secara fisik menolak transaksi tersebut**.

---

## 4. Seeder Realistis (Khusus Development & Staging)

- Jangan gunakan data placeholder seragam (`User 1`, `Item 1`, nilai `100` semua).
- Sertakan sejak awal:
  - Minimal **2 tenant berbeda** untuk menguji kebocoran lintas-tenant secara langsung.
  - Seluruh variasi peran dan status enum.
  - Teks panjang (nama 50+ karakter, alamat panjang, email panjang) untuk menguji `truncate` dan anti-overflow.
  - Minimal **35–60 baris** pada tabel utama agar paginasi, pencarian, filter, dan grafik benar-benar teruji sejak hari pertama.
- **Pisahkan ketat** `ProductionBootstrapSeeder` (hanya data referensi wajib & akun superadmin awal) dari `DemoDevelopmentSeeder` (tolak eksekusi jika `APP_ENV === 'production'`).
