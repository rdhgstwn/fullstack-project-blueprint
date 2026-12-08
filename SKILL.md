---
name: fullstack-project-blueprint
description: >-
  Stack-agnostic architectural blueprint and 6-stage planning playbook ("Design First, Code Once")
  for building, initializing, or refactoring full-stack web applications (SaaS, LMS, ERP,
  Multi-Role & Multi-Tenant portals). Enforces Single Source of Truth domain contracts, 2-layer
  multi-tenant isolation, 4-device responsive UI (Mobile, Tablet, Desktop, TV/4K) with zero
  horizontal overflow, vertical-slice delivery, and automated 4-viewport verification. Use when
  designing a new web project, establishing architecture standards, or auditing/refactoring an
  existing full-stack codebase.
---

# Full-Stack & Multi-Device Project Blueprint ("Design First, Code Once")

Playbook arsitektur untuk mencegah siklus tambal-sulam (*fix-fix-fix*) pada aplikasi web full-stack multi-role dan multi-tenant. Inti skill ini **stack-agnostic** (berlaku untuk Laravel + Vue/Inertia, Next.js/React/TS, Nuxt, Django/FastAPI, maupun Go), dengan adapter konkret di folder `references/`.

> **Komposisi dengan Skill Lain (Jangan Duplikat):**
> - **Alur proses & dokumen proyek (SDD):** gunakan `github/spec-kit` (`specify init . --integration agy`) — skill ini menjadi standar teknis / isi *Constitution* & *Plan*-nya.
> - **Pemodelan domain, glosarium, & batas modul:** kombinasikan dengan `domain-modeling` (`GLOSSARY.md` + `docs/adr/`) dan `codebase-design`.
> - **Diagram arsitektur, ERD, sequence API & diagnosis coupling:** gunakan `archify` (dan `archify-pr` untuk PR).
> - **Optimasi skema & query database:** gunakan `supabase-postgres-best-practices` (PostgreSQL) atau `mysql` (MySQL/InnoDB).
> - **Disiplin eksekusi, testing, & debugging:** gunakan `tdd`, `test-value`, `systematic-debugging`, `verification-before-completion`, `simplify-codebase`, dan `requesting-code-review`.
> - **Desain UI & microcopy bebas klise AI:** riset referensi awal dengan `ui-ux-pro-max`, kunci arah visual & audit craft dengan `impeccable`, bersihkan teks UI ID/EN dengan `stop-slop`.
> - **Audit keamanan mendalam / pen-test pra-rilis:** gunakan `security-audit`.

---

## Panduan Referensi Modular (Progressive Disclosure)

Jangan muat semua file sekaligus. Deteksi stack proyek terlebih dahulu, lalu baca hanya referensi yang relevan dengan fase kerja aktif:

| Topik / Tugas | Referensi |
|---|---|
| Matriks RBAC, Single Source of Truth rumus & enum, isolasi Multi-Tenant 2-lapis, seeder realistis | [domain-and-tenant-contract.md](./references/domain-and-tenant-contract.md) |
| Matriks pemilihan teknologi/ADR, kontrak API REST/JSON, pagination, idempotency, Queue/Cache, **Secure-by-Default checklist** | [api-and-backend-contract.md](./references/api-and-backend-contract.md) |
| Semantic CSS Tokens (Light/Dark), AppShell 4-Device, Dual-View Table, Anti-Overflow (`min-w-0`), kontrak state UI | [responsive-4device-ui.md](./references/responsive-4device-ui.md) |
| Adapter konkret **Laravel (Modular Monolith) + Vue/Inertia + Pest + Larastan** | [stack-laravel-vue.md](./references/stack-laravel-vue.md) |
| Adapter konkret **Next.js (App Router) / React / TypeScript + Prisma/Drizzle + Vitest** | [stack-nextjs-ts.md](./references/stack-nextjs-ts.md) |
| Checklist Vertical Slice, audit otorisasi lintas peran, verifikasi 4-viewport, & keamanan pre-deploy | [verification-and-deploy.md](./references/verification-and-deploy.md) |
| Skrip otomatis audit horizontal overflow & error di 4 ukuran layar (Playwright) | [audit-4viewports.mjs](./scripts/audit-4viewports.mjs) |

---

## Mengapa Proyek Terjebak Siklus "Fix-Fix-Fix"?

1. **Rumus & Aturan Bisnis Tersebar:** Perhitungan ditulis ulang terpisah di controller/API, komponen frontend, dan utilitas ekspor. Begitu skala atau aturan berubah, sebagian layar ikut berubah dan sisanya tertinggal.
2. **Hanya Mendesain untuk Laptop (`1366px/1440px`):** Tabel 10 kolom dan navbar padat dibuat tanpa kontrak untuk **HP (`390px`)**, **Tablet (`768px`)**, dan **Monitor TV/4K (`1920px+`)**, memicu bocor samping (*horizontal overflow*) dan menu terpotong.
3. **Warna Hardcoded di Komponen:** Menulis warna utility mentah langsung di puluhan file merusak Dark Mode dan kustomisasi tema brand multi-tenant.
4. **Tambal Per Halaman Tanpa Cek Lintas Peran:** Memperbaiki layar Admin tanpa menguji dampak otorisasi (`403 Forbidden` / isolasi tenant) dan tampilan pada peran lain.

---

## Langkah 0: Tentukan Mode Kerja & Deteksi Stack

Sebelum menulis atau mengubah kode, identifikasi dua hal:

1. **Stack Proyek:** Cek `composer.json`, `package.json`, `pyproject.toml`, atau `go.mod`, lalu baca file adapter yang cocok (`stack-laravel-vue.md` atau `stack-nextjs-ts.md`). Jika proyek baru dan stack belum dipilih, tanyakan singkat ke pengguna sebelum scaffolding.
2. **Mode Proyek:**
   - **Mode A — Proyek Baru (*Greenfield*):** Jalankan **Tahap 1 s.d. Tahap 6** secara berurutan. Jangan membangun halaman fitur sebelum fondasi Tahap 1–4 terkunci.
   - **Mode B — Proyek Eksisting (*Continue / Refactor*):** **Jangan merombak struktur folder, skema database, atau design system yang sudah berjalan tanpa persetujuan.** Audit dulu kondisi saat ini (cari rumus duplikat, kebocoran tenant/IDOR, warna hardcoded, overflow di 4 viewport), lalu terapkan prinsip skill ini secara **inkremental** pada setiap modul/fitur yang sedang disentuh (*Vertical Slice*).

---

## Playbook 6-Tahap ("Design First, Code Once")

### Tahap 1 — Kontrak Domain, Teknologi, & API (*Single Source of Truth*)
- Kunci **pilihan arsitektur & stack** (Modular Monolith vs Separate BE/FE, Postgres vs MySQL, Queue/Redis) beserta ADR ringkas di `docs/adr/`.
- Kunci **Matriks Peran × Hak Akses** (`View`, `Create`, `Update`, `Delete`, `Export`) lintas seluruh peran sistem.
- Satukan semua status di **Typed Backend Enum** dan seluruh rumus/formatter bisnis di **1 Domain Calculator/Service** yang dipakai bersama oleh API/SSR, tampilan cetak, dan ekspor Excel/CSV/PDF.
- Sepakati kontrak API (`/api/v1`, error envelope, paginasi, idempotency transaksi) dan format baku (tanggal, timezone, mata uang, persentase) sebelum migrasi pertama.
- *Detail & template:* baca [domain-and-tenant-contract.md](./references/domain-and-tenant-contract.md) dan [api-and-backend-contract.md](./references/api-and-backend-contract.md).

### Tahap 2 — Skema Database & Isolasi Multi-Tenant 2-Lapis
- **Lapis Aplikasi:** Resolver tenant dari sesi/token terautentikasi (bukan dari payload form), dengan auto-scoping query dan auto-fill `tenant_id`.
- **Lapis Database:** **Composite Foreign Key** `(parent_id, tenant_id)` pada tabel turunan kritis agar database menolak relasi lintas tenant secara fisik.
- **Seeder Realistis (Khusus Dev/Staging):** Variasi data nyata (nama panjang, status campuran, 30+ baris untuk menguji paginasi & grafik) yang **terpisah ketat** dari skrip inisialisasi production.

### Tahap 3 — Struktur Modular, *Secure-by-Default*, & Gate Kualitas Otomatis
- Organisasikan fitur ke batas modul yang jelas (`Core` vs `Modules/<Domain>` atau feature slices) dengan aturan **1 Action/Use-Case = 1 Tugas Bisnis** dan batas ukuran file/method yang ketat.
- Terapkan standar **Queue/Cache ber-namespace tenant, Correlation ID logging, dan checklist *Secure-by-Default*** (cookie flags, CORS/CSP, validasi upload, anti-SSRF, webhook HMAC) sejak awal; lihat [api-and-backend-contract.md](./references/api-and-backend-contract.md).
- Pasang linter, formatter, static type-checker, starter `.vscode/extensions.json` (kompatibel Open VSX & VS Code), dan architecture/boundary test **sejak awal proyek** — larang debug helper (`dd`, `dump`, `console.log`) lolos ke commit.
- *Implementasi per stack:* baca [stack-laravel-vue.md](./references/stack-laravel-vue.md) atau [stack-nextjs-ts.md](./references/stack-nextjs-ts.md).

### Tahap 4 — Semantic Design Tokens & Fondasi UI 4-Device
Bangun dan kunci **5 komponen fondasi** sebelum menulis halaman modul:
1. **Semantic CSS Variables** (`--background`, `--card`, `--surface-2`, `--foreground`, `--primary`, `--success`, `--warning`, `--destructive`, `--border`) untuk Light & Dark Mode (0 warna palet hardcoded).
2. **AppShell 4-Device:** HP (`< 640px`), Tablet (`768px–1023px`), Desktop (`1024px–1919px`), TV/4K (`≥ 1920px` & `≥ 2560px`).
3. **Dual-View DataTable & Pagination:** Tabel desktop + Kartu mobile (`md:hidden`), sticky first column pada tabel matriks lebar, paginasi anti-overflow.
4. **CSS Grid Anti-Overflow:** Setiap kartu dan grid item wajib punya `min-w-0` agar `truncate` dan `overflow-x-auto` tidak meledakkan lebar layar.
5. **Kontrak State UI:** Setiap layar data wajib menangani 4 kondisi (`Loading skeleton`, `Empty state + CTA`, `Error state terukur`, `Populated state`).
- *Detail & boilerplate:* baca [responsive-4device-ui.md](./references/responsive-4device-ui.md).

### Tahap 5 — Eksekusi Fitur secara *Vertical Slice*
Kerjakan setiap fitur tuntas dari hulu ke hilir dalam 1 siklus sebelum berpindah ke fitur berikutnya:
`Migration & Dev Seeder → Domain Action & Authorization Policy → Route/Controller + Validation → UI 4-Device (Desktop + Tablet + Mobile Card) + Loading/Empty/Error States → Export/Print (via Domain Calculator) → Cross-Role Feature Test (200 OK & 403 Forbidden + Tenant Isolation)`.

### Tahap 6 — Verifikasi Otomatis & Audit Live 4-Viewport
Satu fase **belum selesai** sebelum lulus seluruh *Definition of Done* (DoD) gate:
1. Formatter, Static Analysis / Type Check, Production Build, dan Automated Test Suite hijau seluruhnya.
2. Audit live 4-viewport (`390×844`, `768×1024`, `1440×900`, `1920×1080`) memakai [audit-4viewports.mjs](./scripts/audit-4viewports.mjs) memastikan `scrollWidth - innerWidth === 0`, nol console/page error, dan nol request `5xx` lintas peran.
- *Detail checklist & pre-deploy:* baca [verification-and-deploy.md](./references/verification-and-deploy.md).
