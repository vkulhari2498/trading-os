# TradingOS

> The Operating System for Discretionary Traders

Transform trades into evidence, evidence into knowledge, knowledge into better decisions.

---

## Quick Start

```bash
# 1. Clone and setup
git clone <repo>
cd tradingos
./scripts/setup.sh

# 2. Start development
pnpm dev
```

App runs at **http://localhost:3000**

---

## Architecture

**Modular Monolith** (v1.0) → distributed services (v2.0+)

```
tradingos/
├── apps/
│   └── web/              # Next.js 15 application
├── packages/
│   ├── ui/               # Shared component library
│   ├── core/             # Domain services & business logic
│   ├── db/               # Prisma schema & database client
│   ├── shared/           # Types, schemas, utilities
│   ├── analytics/        # Analytics computation engine
│   └── config/           # Environment & configuration
├── docker/               # Docker Compose files
├── docs/
│   └── adr/              # Architecture Decision Records
└── scripts/              # Developer scripts
```

## Domains

| Domain | Responsibility |
|---|---|
| Trading | Trade lifecycle, planning, execution |
| Strategy | Strategy library, playbooks, rules |
| Analytics | KPIs, equity curve, evidence engine |
| Psychology | Emotion tracking, discipline metrics |
| Knowledge | Notes, lessons, research |
| Intelligence | AI reviews, Trader DNA, recommendations |
| Administration | Auth, users, roles, audit |

## Testing

```bash
pnpm --filter @tradingos/analytics test   # Performance, equity, patterns, DQS, Trader DNA
pnpm --filter @tradingos/core test        # Error hierarchy, event bus
pnpm test                                  # All packages via Turborepo
```

## Commands

```bash
pnpm dev              # Start all apps
pnpm build            # Build all packages
pnpm test             # Run all tests
pnpm lint             # Lint all packages
pnpm type-check       # TypeScript check

# Database
pnpm --filter @tradingos/db db:migrate    # Run migrations
pnpm --filter @tradingos/db db:seed       # Seed demo data
pnpm --filter @tradingos/db db:studio     # Open Prisma Studio
```

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript (strict)
- **Database:** PostgreSQL + Prisma
- **Cache:** Redis
- **Storage:** MinIO
- **Styling:** Tailwind CSS
- **State:** TanStack Query + Zustand
- **Auth:** NextAuth.js v5
- **Monorepo:** pnpm + Turborepo
- **Linting:** Biome
- **CI/CD:** GitHub Actions

## Version Roadmap

| Version | Focus |
|---|---|
| 0.x | Platform Foundation ← **You are here** |
| 1.0 | Trading Workspace MVP |
| 2.0 | Intelligence Expansion |
| 3.0+ | Enterprise Platform |

---

*"Evidence over opinion. Process over outcome."*
