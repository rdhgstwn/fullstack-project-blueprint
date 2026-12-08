# Full-Stack & Multi-Device Project Blueprint (`fullstack-project-blueprint`)

A stack-agnostic AI agent skill providing a 6-stage **"Design First, Code Once"** architectural playbook for planning, initializing, and refactoring full-stack web applications (SaaS, LMS, ERP, Multi-Role & Multi-Tenant portals).

Works across modern web stacks — with concrete stack adapters for **Laravel + Vue/Inertia** and **Next.js / React / TypeScript**, plus an executable **Playwright 4-viewport overflow & runtime audit script**.

## What's Inside

```text
fullstack-project-blueprint/
├── SKILL.md                              # Core 6-stage playbook, skill composition, Greenfield vs Refactor modes, & DoD gates
├── references/
│   ├── domain-and-tenant-contract.md     # RBAC matrix template, Single Source of Truth, 2-layer multi-tenant isolation
│   ├── api-and-backend-contract.md       # Tech/ADR matrix, REST API & error envelope, pagination, idempotency, Queue/Cache, Secure-by-Default
│   ├── responsive-4device-ui.md          # Semantic CSS tokens (Light/Dark), 4-device AppShell, Dual-View table, min-w-0 rules
│   ├── stack-laravel-vue.md              # Concrete adapter: Laravel Modular Monolith + Vue/Inertia + Pest + Larastan
│   ├── stack-nextjs-ts.md                # Concrete adapter: Next.js App Router / React / TS + Prisma/Drizzle + Vitest
│   └── verification-and-deploy.md        # Vertical slice DoD, cross-role security checks, 4-viewport audit, & pre-deploy safety
└── scripts/
    └── audit-4viewports.mjs              # Playwright audit checking horizontal overflow & runtime errors across 4 screen sizes
```

## The 6-Stage Playbook

1. **Domain Contract & Single Source of Truth** — Lock the Role × Permission matrix, typed backend enums, and a single domain calculator shared across UI, Print/PDF, and Excel/CSV exports.
2. **Database Schema & 2-Layer Multi-Tenant Isolation** — Combine runtime tenant scoping (from authenticated sessions, never user payloads) with physical database Composite Foreign Keys `(parent_id, tenant_id)` and realistic dev seeders separated from production.
3. **Modular Structure & Automated Quality Gates** — Enforce clean module boundaries, single-action use cases, file/method size limits, strict types, Open VSX-compatible `.vscode/extensions.json` DX, and zero debug helpers from day one.
4. **Semantic Design Tokens & 4-Device UI Foundation** — Lock Light/Dark CSS variables, 4-device `AppShell` (`Mobile 390px`, `Tablet 768px`, `Desktop 1440px`, `TV/4K 1920px+`), dual-view DataTables (Desktop Table + Mobile Card + sticky matrix column), `min-w-0` grid rules, and 4 UI states (`Loading`, `Empty`, `Error`, `Populated`).
5. **Vertical Slice Feature Delivery** — Ship each feature end-to-end (migration → action/policy → controller/validation → 4-device UI → export → cross-role `200 OK` & `403 Forbidden` tests) before starting the next.
6. **Automated Verification & Live 4-Viewport Audit** — Pass static analysis, production build, test suite, and live Playwright 4-viewport zero-overflow checks (`scrollWidth - innerWidth === 0`).

## Running the 4-Viewport Audit Script

```bash
node scripts/audit-4viewports.mjs \
  --base-url=http://localhost:8000 \
  --routes=/,/dashboard,/reports \
  --storage-state=./auth-admin.json
```

Reports exact offending DOM elements whenever `scrollWidth > innerWidth`, along with console errors, uncaught page errors, and unexpected HTTP `4xx`/`5xx` responses.

## Installation

### Option 1: Direct Clone (Antigravity)

```bash
git clone https://github.com/rdhgstwn/fullstack-project-blueprint.git ~/.gemini/config/skills/fullstack-project-blueprint
```

### Option 2: Clone + Symlink (Recommended if you customize & push updates)

```bash
git clone https://github.com/rdhgstwn/fullstack-project-blueprint.git ~/Projects/skills/fullstack-project-blueprint
ln -s ~/Projects/skills/fullstack-project-blueprint ~/.gemini/config/skills/fullstack-project-blueprint
```

### Other Agent Platforms

Follows the standard `SKILL.md` progressive-disclosure structure — works in Antigravity, Claude Code, Cursor, Gemini CLI, or per-project under `.agents/skills/fullstack-project-blueprint`.

## License

MIT License — see [LICENSE](./LICENSE).
