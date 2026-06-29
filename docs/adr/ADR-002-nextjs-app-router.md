# ADR-002: Next.js 15 App Router as Primary Framework

**Date:** 2025-01-01  
**Status:** Accepted

## Context

Need a full-stack TypeScript framework for TradingOS web application.

## Decision

Use **Next.js 15** with the App Router.

Rationale:
- Server Components reduce client bundle size for data-heavy dashboards
- Route Handlers replace a separate API layer for v1.0
- Built-in image optimization, font optimization
- TypeScript-first
- Large ecosystem aligns with our UI library choices

## API Strategy

For v1.0: Next.js Route Handlers (`app/api/...`)  
For v2.0: Extract to standalone API if needed (contracts already defined via Zod schemas)

## Consequences

Route Handlers keep the deployment simple. All business logic lives in `packages/core` and is called from handlers — keeping the framework as a thin layer.
