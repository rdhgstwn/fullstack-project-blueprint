# Stack Adapter: Next.js (App Router) / React / TypeScript

Baca referensi ini saat proyek menggunakan **Next.js (App Router) / React + TypeScript** + **Tailwind CSS** + **Prisma / Drizzle ORM** + **Vitest / Playwright**.

---

## 1. Struktur Modular Feature-First

```text
src/
├── app/                               # Next.js App Router (tipis: routing, layout, auth gate)
├── core/
│   ├── auth/                          # Session resolver, RBAC guard, TenantContext
│   ├── db/                            # Prisma/Drizzle client + scoped tenant query helper
│   ├── domain/                        # Single Source of Truth: enums, formulas, formatters (pure TS)
│   └── validation/                    # Shared Zod schemas (dipakai API/Server Actions & Form)
├── components/
│   ├── layout/AppShell.tsx            # 4-Device shell (Mobile, Tablet, Desktop, TV/4K)
│   ├── data/DataTableCard.tsx         # Dual-view (Desktop Table + Mobile Card + Sticky col)
│   ├── data/PaginationNav.tsx         # Anti-overflow pagination
│   └── ui/                            # Primitives berbasis semantic CSS tokens (shadcn/custom)
└── modules/
    └── <domain-module>/               # Mis. billing, orders, projects, reporting
        ├── actions.ts                 # Server Actions / use-cases (1 fungsi = 1 tugas bisnis)
        ├── policies.ts                # Authorization & tenant ownership checks
        ├── queries.ts                 # Scoped data access
        ├── schemas.ts                 # Zod input/output contracts
        └── components/                # UI khusus modul
```

**Aturan Batas Modul:**
- Modul A dilarang mengimpor langsung `queries.ts` internal atau skema tabel privat Modul B; gunakan fungsi ekspor publik modul atau domain helper bersama.
- Aktifkan `"strict": true` dan `"noUncheckedIndexedAccess": true` di `tsconfig.json`.
- Batasi ukuran file (`≤ 400` baris, ideal `≤ 150` baris) dan fungsi (`≤ 80` baris, ideal `≤ 35` baris).

---

## 2. Isolasi Multi-Tenant di TypeScript + Prisma / Drizzle

- **Server-Side Tenant Context:** Selalu turunkan `tenantId` dari sesi server (`auth()` / verified JWT), **jangan** dari `searchParams` atau body form client.
- **Scoped Query Helper:** Buat wrapper `withTenant(tenantId)` (atau Prisma Client Extension / PostgreSQL Row-Level Security) agar setiap query wajib menyertakan `tenantId`.
- **Database Composite Foreign Key (Contoh Prisma):**
  ```prisma
  model ParentRecord {
    id       String @id @default(cuid())
    tenantId String
    children ChildRecord[]

    @@unique([id, tenantId])
    @@index([tenantId])
  }

  model ChildRecord {
    id       String @id @default(cuid())
    tenantId String
    parentId String
    parent   ParentRecord @relation(fields: [parentId, tenantId], references: [id, tenantId], onDelete: Restrict)

    @@index([tenantId, parentId])
  }
  ```

---

## 3. Single Source of Truth dengan Zod & Pure Domain Functions

- Definisikan status & enum menggunakan `as const` + Zod enum di `src/core/domain/` sehingga tipe TypeScript, validasi form, validasi API, dan label UI semuanya berasal dari 1 deklarasi.
- Seluruh fungsi perhitungan bisnis ditulis sebagai **pure TypeScript functions** di `src/core/domain/` agar bisa langsung diuji unit-test dengan Vitest dan dipanggil ulang baik oleh Server Components, Route Handlers, maupun generator ekspor CSV/XLSX/PDF.

---

## 4. Standar `.vscode/extensions.json` (Kompatibel Open VSX & VS Code)

Sertakan `.vscode/extensions.json` saat inisialisasi proyek agar `Code - OSS` (Open VSX) maupun VS Code resmi otomatis menyarankan ekstensi inti:

```json
{
  "recommendations": [
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "bradlc.vscode-tailwindcss",
    "usernamehw.errorlens",
    "EditorConfig.EditorConfig"
  ]
}
```
*(Tambahkan `"Prisma.prisma"` jika proyek menggunakan Prisma ORM.)*

---

## 5. Gate Verifikasi Per Fase (Next.js / TS)

```bash
npx tsc --noEmit                      # Strict TypeScript check
npm run lint                          # ESLint (larang console.log di src/ kecuali logger)
npm run test                          # Vitest unit + cross-role integration tests
npm run build                         # Production Next.js build check
```
