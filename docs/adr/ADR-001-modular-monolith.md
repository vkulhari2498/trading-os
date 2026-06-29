# ADR-001: Modular Monolith Architecture for Version 1.0

**Date:** 2025-01-01  
**Status:** Accepted  
**Deciders:** TradingOS Architecture Team

## Context

TradingOS needs an architecture that supports rapid development of Version 1.0 while remaining evolvable toward a distributed system if scale demands it.

## Decision

Adopt a **Modular Monolith** architecture for Version 1.0.

Domains are isolated into well-defined packages within a monorepo:
- `packages/db` — Database layer (Prisma, PostgreSQL)
- `packages/shared` — Shared types, schemas, utilities
- `packages/core` — Domain logic and services
- `packages/analytics` — Analytics computation
- `packages/ui` — Shared component library
- `apps/web` — Next.js application

All domains communicate through application services and domain events. No direct database coupling across domains.

## Consequences

**Positive:**
- Single deployable unit — simpler operations for v1.0
- Shared types eliminate contract drift
- Easy local development
- Modules can be extracted into services later without full rewrite

**Negative:**
- Cannot scale individual domains independently in v1.0
- Requires discipline to maintain domain boundaries

## Evolution Path

Phase 1 → Modular Monolith  
Phase 2 → Background workers extracted  
Phase 3 → Analytics service extracted  
Phase 4 → Full distributed where justified by load
