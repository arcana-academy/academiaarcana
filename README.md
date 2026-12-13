# Academia Arcana

Academia Arcana is a Next.js application organized as a modular monolith. The technical foundation is intentionally kept separate from product feature work so that future domains can evolve behind explicit boundaries.

## Product

The operational product baseline is documented in:

`docs/product/AA-PRODUCT-1.0.md`

It defines the product purpose, canonical learning cycle, educational model, module responsibilities, prioritization, product decisions, and the current implementation/backlog state. It is subordinate to the Master Constitution (Prompt 00).

## Stack

- Next.js + App Router
- React
- TypeScript (strict)
- Semantic CSS design system (custom properties and `aa-*` component classes)
- Lucide React
- Supabase (authentication and data integration)
- Vitest + Testing Library
- ESLint
- GitHub Actions

## Architecture

Academia Arcana uses a modular-monolith architecture with explicit domain, application, port, and infrastructure boundaries.

The approved domain boundaries are:

`identity`, `context`, `authorization`, `learning`, `planning`, `gamification`, `education`, `social`, `adaptive`, `intelligence`, `flonts`, `trust`, `data`, `sanctuary`.

The foundation keeps core contracts independent from presentation and infrastructure concerns.

**Canonical operational architecture:** `docs/architecture/AA-ARCHITECTURE-1.0.md`

The older design specification in `docs/superpowers/specs/2026-08-31-academia-arcana-architecture-design.md` remains the conceptual/strategic record; the operational baseline is authoritative for the current repository.

## Development

Use Node.js 24 and npm 11.19.1 (`package.json` and `.nvmrc`). A clean
install follows the same lifecycle-script boundary as CI:

```bash
node scripts/verify-dependency-lifecycle-scripts.cjs
npm ci --ignore-scripts
npm rebuild unrs-resolver --ignore-scripts=false
npm run dev
```

Copy `.env.example` to `.env.local` and configure a disposable Supabase
project for authenticated features; the example credentials are placeholders.
Never point local tests at production.

## Quality Gate

```bash
npm run lint
npm run typecheck
npm test
npm run test:a11y
npm run build
npm run test:e2e
```

The Quality Gate runs on pushes to `main`, pull requests targeting `main`, and
manual dispatch. It also runs security checks and an isolated container smoke
test. Playwright needs a production build and Chromium (`npx playwright install
chromium`) before `npm run test:e2e`.

Database tests run in a separate workflow using Docker and the Supabase CLI:

```bash
# Supabase CLI v3 sends usage telemetry to PostHog by default; keep it off.
export SUPABASE_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1
npx supabase db start
npx supabase migration up --local --include-all
npx supabase test db --yes --db-url "postgresql://supabase_admin:postgres@127.0.0.1:54322/postgres" supabase/tests/database/<test-file>.sql
npx supabase stop
```

With CLI v3, `test db --db-url` asks for confirmation; `--yes` answers it for
the disposable local database only. Never use `--yes` against a remote project.

Use a disposable local database only; see `.github/workflows/database-tests.yml`
for the individual test files and the pinned CI CLI version. Applying migrations
to a remote project or deploying requires separate authorization. Workspace CAS
requires the revision migration before deploying code that depends on it; during
rollout, old instances can still write without CAS and must be drained. The
migration's historical draft comment predates the later production record in
`docs/continuidade/CHECKPOINT.md`; verify actual remote migration history before
any deployment rather than relying on either document alone.

## Environment

Copy `.env.example` to `.env.local` only when the corresponding integration is enabled. Never commit local environment files or secrets.

## Runtime

The repository standardizes on Node.js 24 (`.nvmrc`, `package.json` `engines`, and CI).

## License

Copyright (c) 2026 Academia Arcana. All rights reserved. See [`LICENSE`](LICENSE): this is proprietary software, and no license to use, copy, modify, or distribute it is granted.

## Integration diagnostics and local AI transport

The public `/integracoes` page is a catalog only: it does not read runtime
credentials or verify external providers. `/api/integrations/status` and
`/api/integrations/github/verify` require a verified signed-in user and return
JSON `401` for anonymous requests. Diagnostics use the Next.js server data cache
with a 60-second revalidation interval; responses to browsers are private and
not cached. Status verification metadata is omitted. This cache reduces provider
traffic but is not a durable per-account rate limiter or an authorization to use
paid providers. Do not configure paid credentials without separate approval.

Open-source AI endpoints require HTTPS. Plain HTTP is accepted only outside
production for exact loopback hosts (`localhost`, `127.0.0.1`, `[::1]`), not remote
hosts or internal-network hostnames. Production requires HTTPS even on loopback.
