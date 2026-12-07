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

```bash
npm ci
npm run dev
```

## Quality Gate

```bash
npm run lint
npm run typecheck
npm test
npm run test:a11y
npm run build
npm run test:e2e
```

CI executes the same quality sequence on pushes to `main`, `feat/**`, and `chore/**`, and on pull requests targeting `main`.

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
