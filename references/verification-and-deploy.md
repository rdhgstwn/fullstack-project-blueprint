# Vertical Slice Verification, 4-Viewport Audit & Pre-Deploy Safety

Referensi untuk **Tahap 5** dan **Tahap 6**. Jangan menyatakan satu fitur atau fase selesai sebelum seluruh gate di bawah lulus.

---

## 1. Checklist *Vertical Slice* per Fitur (Definition of Done)

- [ ] **Database & Seeder:** Migrasi reversibel (`down()` / rollback aman), indeks pada kolom filter & `tenant_id`, dan composite FK pada relasi kritis.
- [ ] **Domain & Otorisasi:** Rumus & enum memanggil Single Source of Truth; Policy/Guard menolak akses peran lain (`403`) dan data tenant lain (`403/404` anti-IDOR).
- [ ] **Validasi Input:** Seluruh input divalidasi di server dengan pesan error jelas; `tenant_id` tidak diterima dari payload user biasa.
- [ ] **UI 4-Device & 4-State:** Berfungsi rapi di HP (`390px`), Tablet (`768px`), Desktop (`1440px`), dan TV/4K (`1920px+`); mencakup *Loading skeleton*, *Empty state*, *Error state*, dan *Mobile Card View* untuk tabel.
- [ ] **Ekspor / Cetak (jika ada):** Memakai rumus domain yang sama dengan layar UI; angka tidak dibulatkan prematur.
- [ ] **Feature Test Lintas Peran:** Minimal menguji skenario *happy path* (`200/201`), *unauthorized role* (`403`), dan *cross-tenant access attempt* (`403/404`).

---

## 2. Audit Live 4-Viewport Otomatis (Playwright)

Jalankan skrip bawaan [audit-4viewports.mjs](../scripts/audit-4viewports.mjs) ke aplikasi lokal/staging yang sedang berjalan:

```bash
# Audit halaman publik / langsung (tanpa login)
node scripts/audit-4viewports.mjs --base-url=http://localhost:8000 --routes=/,/pricing,/login

# Audit halaman terautentikasi (menggunakan storageState Playwright per peran)
node scripts/audit-4viewports.mjs \
  --base-url=http://localhost:8000 \
  --routes=/dashboard,/reports,/settings \
  --storage-state=./tmp/auth-admin.json
```

**Kriteria Lulus Wajib (Exit Code `0`):**
1. **`scrollWidth - innerWidth === 0`** di keempat viewport (`390×844`, `768×1024`, `1440×900`, `1920×1080`) pada setiap route dan setiap peran.
2. **Nol uncaught `pageerror`** dan nol `console.error`.
3. **Nol HTTP `5xx`** (dan nol `4xx` tak terduga pada halaman yang diizinkan untuk peran tersebut).

Jika ada halaman gagal overflow (`scrollWidth > innerWidth`), skrip otomatis melaporkan **elemen DOM pemicu terlebar** (`tag`, `class`, `rect.right`) sehingga perbaikan langsung tepat sasaran (umumnya tambahkan `min-w-0` pada parent grid/card atau bungkus tabel dengan `overflow-x-auto`).

---

## 3. Checklist Keamanan Environment & Pre-Deploy

- [ ] **`.env.example` sinkron:** Seluruh variabel environment baru terdokumentasi di `.env.example` tanpa nilai rahasia nyata.
- [ ] **Nol rahasia di Git:** Tidak ada API key, password DB, private key, atau file `.env` nyata yang ter-track.
- [ ] **Pemisahan Seed Dev vs Production:** Demo/dummy seeder menolak berjalan saat `APP_ENV=production` / `NODE_ENV=production`.
- [ ] **Audit Log Aksi Sensitif:** Perubahan hak akses, penghapusan data penting, ekspor massal, dan perubahan pengaturan tenant tercatat (siapa, kapan, apa, tenant mana).
- [ ] **Production Build Bersih:** Build frontend (`npm run build`) dan caching konfigurasi/route backend berhasil tanpa warning fatal.
