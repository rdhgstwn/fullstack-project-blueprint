# Stack Adapter: Laravel (Modular Monolith) + Vue / Inertia

Baca referensi ini saat proyek menggunakan **Laravel (PHP 8.2+)** + **Vue 3 / Inertia.js** + **Tailwind CSS** + **Pest** + **Larastan**.

---

## 1. Struktur Modular Monolith

```text
app/
├── Core/
│   ├── Models/BaseModel.php           # Base model + tenant guard hooks
│   ├── Support/                       # Domain calculators, formatters, TenantResolver
│   └── Traits/BelongsToTenant.php     # Global scope + auto-fill tenant_id
└── Modules/
    └── <DomainModule>/                # Mis. Billing, Inventory, Academic, Reporting
        ├── Actions/                   # Single-Action Classes (1 Action = 1 tugas bisnis)
        ├── Controllers/               # Tipis: validasi -> authorize -> Action -> Response
        ├── Enums/                     # PHP Backed Enums (status, tipe, label, variant)
        ├── Models/
        ├── Policies/                  # Otorisasi granular lintas peran & tenant
        ├── Requests/                  # FormRequest validation (tidak boleh validasi inline besar)
        └── Resources/                 # DTO / Inertia / API serializer konsisten
```

**Aturan Batas Modul:**
- Modul A **dilarang mengimpor `Models` Modul B secara langsung**. Komunikasi antar-modul wajib melalui kontrak/service publik atau `Actions` milik Modul B.
- Setiap file PHP wajib diawali `declare(strict_types=1);`.
- Seluruh rumus domain (skor, total, pajak, persentase) ditempatkan di `app/Core/Support/` atau `DomainCalculator` yang dipakai bersama oleh Inertia Controller, Blade Print View, dan Laravel Excel / CSV Export.

---

## 2. Isolasi Multi-Tenant di Laravel

- **`BelongsToTenant` Trait:**
  - Pasang Global Scope `tenant` yang membaca `TenantResolver::currentId()`.
  - Pada event `creating`, isi `tenant_id` otomatis dari `TenantResolver::currentId()` (jangan terima `tenant_id` di `$fillable` kecuali jalur Superadmin eksplisit).
- **Database Migration:**
  - Tambahkan `$table->unique(['id', 'tenant_id']);` pada tabel induk.
  - Pada tabel turunan kritis, gunakan composite foreign key:
    ```php
    $table->foreign(['parent_id', 'tenant_id'])
        ->references(['id', 'tenant_id'])
        ->on('parent_tables')
        ->restrictOnDelete();
    ```

---

## 3. Komponen Fondasi Vue + Inertia (`resources/js/`)

Kunci 5 komponen fondasi sebelum membuat halaman modul:
1. `resources/css/app.css` — Semantic CSS Variables (Light/Dark + optional dynamic tenant brand `--primary`).
2. `Components/Layout/AppShell.vue` — Topbar + Bottom Nav (`< 640px`), 2-baris terpusat maks. 5 pill + dropdown Lainnya (`768px`), Desktop 1-baris/Sidebar (`1024px+`), `.app-container` lebar di TV/4K (`1920px+`).
3. `Components/Data/DataTableCard.vue` — Dual-View (`#mobile-card` pada `md:hidden` + `#desktop-table` pada `hidden md:block overflow-x-auto`, sticky first col untuk tabel matriks lebar).
4. `Components/Data/PaginationNav.vue` — Wrapper `max-w-full overflow-x-auto no-scrollbar` dengan `shrink-0` pada tiap tombol halaman.
5. `Components/UI/StateWrapper.vue` — Menangani `loading`, `empty`, dan `error` secara konsisten di seluruh halaman.

---

## 4. Automated Architecture Tests (Pasang Sejak Hari ke-3 dengan Pest)

Tambahkan `tests/Arch/ArchitectureTest.php` sejak awal proyek:

```php
<?php

declare(strict_types=1);

arch('strict types enforced everywhere')
    ->expect('App')
    ->toUseStrictTypes();

arch('no debug helpers left in codebase')
    ->expect(['dd', 'dump', 'ray', 'var_dump', 'print_r'])
    ->not->toBeUsed();

arch('controllers stay thin and invoke actions')
    ->expect('App\Modules')
    ->classes()
    ->toHaveLineCountLessThan(400); // ideal <= 150 baris; method <= 80 baris (ideal <= 35)
```

*(Tambahkan pula assertion batas antar-modul sesuai daftar modul proyek agar Modul A tidak pernah mengimpor `App\Modules\<ModulB>\Models`.)*

---

## 5. Standar `.vscode/extensions.json` (Kompatibel Open VSX & VS Code)

Sertakan `.vscode/extensions.json` saat inisialisasi proyek agar `Code - OSS` (Open VSX) maupun VS Code resmi otomatis menyarankan ekstensi inti:

```json
{
  "recommendations": [
    "bmewburn.vscode-intelephense-client",
    "Vue.volar",
    "bradlc.vscode-tailwindcss",
    "dbaeumer.vscode-eslint",
    "esbenp.prettier-vscode",
    "usernamehw.errorlens",
    "EditorConfig.EditorConfig"
  ]
}
```

---

## 6. Gate Verifikasi Per Fase (Laravel + Vue)

```bash
./vendor/bin/pint --test              # Code style
./vendor/bin/phpstan analyse          # Larastan static analysis
npx vue-tsc --noEmit                  # TypeScript check Vue
npm run build                         # Production bundle check
./vendor/bin/pest                     # Arch + Feature (200 OK & 403 Forbidden) + Unit tests
```
