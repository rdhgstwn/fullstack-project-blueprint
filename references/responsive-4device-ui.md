# Semantic Design Tokens & 4-Device Responsive UI

Referensi untuk **Tahap 4**. Bangun dan kunci 5 komponen fondasi ini sebelum membuat halaman modul apa pun agar tidak ada tambal-sulam tampilan di kemudian hari.

---

## 1. Semantic CSS Variables (0 Hardcoded Palette)

Dilarang menulis kelas warna mentah (`bg-emerald-600`, `text-slate-700`, `bg-amber-100`) langsung di komponen fitur. Definisikan token semantik di `app.css` / `globals.css` untuk Light Mode dan Dark Mode:

```css
:root {
  --background: #f8fafc;
  --card: #ffffff;
  --surface-2: #f1f5f9;
  --foreground: #0f172a;
  --muted-foreground: #475569;
  --primary: #2563eb;
  --primary-foreground: #ffffff;
  --accent: #e0f2fe;
  --success: #15803d;
  --warning: #b45309;
  --destructive: #dc2626;
  --border: #e2e8f0;
}

.dark {
  --background: #0b1120;
  --card: #111827;
  --surface-2: #1f2937;
  --foreground: #f8fafc;
  --muted-foreground: #94a3b8;
  --primary: #3b82f6;
  --primary-foreground: #ffffff;
  --accent: #1e293b;
  --success: #4ade80;
  --warning: #fbbf24;
  --destructive: #f87171;
  --border: #334155;
}
```

- Untuk aplikasi multi-tenant dengan *dynamic brand color*, override hanya `--primary` (dan `--primary-foreground` yang dihitung kontras WCAG AA `≥ 4.5:1`) pada root element tenant.

---

## 2. Kontrak `AppShell` untuk 4 Ukuran Layar

| Perangkat | Breakpoint | Pola Navigasi & Kontainer | Aturan Anti-Bocor |
|---|---|---|---|
| **Mobile (HP)** | `< 640px` (uji di `390×844`) | Topbar ringkas (`h-14`) + Bottom Navigation (**maks. 4 menu utama + Drawer Lainnya**). | Sembunyikan floating widget pojok kanan bawah (`hidden lg:inline-flex`) agar tidak menutupi tombol simpan/aksi. Beri `pb-20` pada konten utama agar tidak tertutup Bottom Nav. |
| **Tablet** | `768px – 1023px` (uji di `768×1024`) | Topbar 2-baris atau compact header dengan **maks. 5 pill utama + dropdown `Lainnya`** terpusat (`justify-center`). | Jangan taruh 6–8 item horizontal sejajar di `768px` (pasti terpotong atau meluber). |
| **Desktop** | `1024px – 1919px` (uji di `1440×900`) | Topbar 1-baris terpusat (`5 pill + Lainnya`) atau Sidebar kolapsibel (`240px` ↔ `72px`). | Pastikan lebar konten utama `min-w-0 flex-1`. |
| **TV / 4K** | `≥ 1920px` & `≥ 2560px` | Kontainer `.app-container` melebar proporsional (`max-w-[1640px]` di `1920px`, `max-w-[1840px]` di `2560px`). | Tingkatkan root font-size menjadi `18px` pada `min-width: 2560px` agar tidak terlalu kecil di layar besar. |

```css
.app-container {
  width: 100%;
  margin-inline: auto;
  padding-inline: 1rem;
  max-width: 1280px;
}
@media (min-width: 1536px) { .app-container { max-width: 1440px; } }
@media (min-width: 1920px) { .app-container { max-width: 1640px; } }
@media (min-width: 2560px) {
  html { font-size: 18px; }
  .app-container { max-width: 1840px; }
}
```

---

## 3. Dual-View Data Table & Pagination Anti-Overflow

Setiap tabel operasional wajib memiliki **dua tampilan dalam satu komponen wrapper (`DataTableCard`)**:
1. **Tampilan Mobile (`md:hidden`):** Daftar kartu (*stacked cards*) yang menampilkan 3–5 informasi kunci + tombol aksi yang mudah disentuh (`min-h-[44px]`).
2. **Tampilan Desktop/Tablet (`hidden md:block overflow-x-auto`):** Tabel standar dengan header jelas dan angka rata kanan (`tabular-nums`).
3. **Tabel Matriks Angka Lebar (Spreadsheet / Rekap / Matrix):**
   - Wajibkan kolom identitas pertama (`Nama` / `Kode`) menggunakan `sticky left-0 z-10 bg-card` dengan batas kanan tipis (`border-r border-border`) agar konteks baris tidak hilang saat digeser ke kanan.
4. **Pagination Anti-Overflow:**
   - Bungkus daftar nomor halaman dengan `max-w-full overflow-x-auto no-scrollbar` dan beri `shrink-0` pada setiap tombol halaman agar tidak pernah memaksa lebar halaman melebar di layar `390px`.

---

## 4. Aturan CSS Grid Anti-Overflow & Proporsi Widget

- **Hukum `min-w-0`:** Di CSS Grid dan Flexbox, nilai default item adalah `min-width: auto`. Semua komponen `<Card>`, kolom grid, dan wrapper konten **wajib memiliki `min-w-0`** (serta `overflow-hidden` bila menampung tabel/scroll horizontal) agar anak dengan `truncate` atau `overflow-x-auto` tidak memicu `scrollWidth > innerWidth`.
- **Stat Cards di Mobile:** Gunakan `grid-cols-2 sm:grid-cols-2 lg:grid-cols-4` (2 kartu per baris di HP — hemat ruang vertikal tanpa terlalu sempit).
- **Widget `aspect-square` (Chart Donut, Heatmap, Dot Matrix):** Wajib dibatasi `max-w-[220px] sm:max-w-[248px] mx-auto` agar tidak meledak menjadi raksasa saat kartu melebar penuh di layar Tablet/Mobile.

---

## 5. Kontrak 4 State UI Wajib (Anti Layar Kosong & Error Mentah)

Setiap halaman atau panel yang memuat data wajib mendefinisikan keempat state ini secara eksplisit:
1. **Loading:** Skeleton sesuai bentuk layout asli (bukan spinner kosong di tengah halaman yang memicu *layout shift*).
2. **Empty:** Pesan singkat menjelaskan mengapa kosong + 1 tombol aksi primer (*CTA*, mis. `"Buat Data Pertama"` atau `"Reset Filter"`).
3. **Error:** Pesan ramah manusia yang jelas + tombol `Coba Lagi` (jangan pernah menampilkan stack trace SQL/server ke pengguna).
4. **Populated:** Tampilan data penuh beserta kontrol filter/pencarian dan paginasi.
