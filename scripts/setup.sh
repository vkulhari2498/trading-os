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

# Ensure local SQLite by default
if grep -q '^DATABASE_URL=' .env; then
  sed -i.bak 's|^DATABASE_URL=.*|DATABASE_URL="file:./dev.db"|' .env || true
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Database setup
echo "🗄️  Setting up database..."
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
echo "  DB:       SQLite (packages/db/prisma/dev.db)"
echo "  Prisma:   pnpm --filter @tradingos/db db:studio"
echo ""
