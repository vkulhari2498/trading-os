#!/bin/bash
set -e

echo "🚀 Setting up TradingOS..."

# Check requirements
command -v node >/dev/null 2>&1 || { echo "❌ Node 20+ required"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "❌ pnpm required: npm install -g pnpm"; exit 1; }

# Copy env
if [ ! -f .env ]; then
  cp .env.example .env
  echo "✅ Created .env from .env.example"
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Database setup (SQLite for local development, no Docker required)
echo "🗄️  Setting up local database..."
pnpm --filter @tradingos/db db:generate
pnpm --filter @tradingos/db db:push
pnpm --filter @tradingos/db db:seed

echo ""
echo "✅ TradingOS is ready!"
echo ""
echo "Start the dev server:"
echo "  pnpm dev"
echo ""
echo "Services:"
echo "  App:      http://localhost:3000"
echo "  DB:       SQLite file at packages/db/prisma/dev.db"
echo "  Prisma:   pnpm --filter @tradingos/db db:studio"
echo ""
