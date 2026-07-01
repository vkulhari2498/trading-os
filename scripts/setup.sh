#!/bin/bash
set -e

echo "🚀 Setting up TradingOS..."

# Check requirements
command -v node >/dev/null 2>&1 || { echo "❌ Node 20+ required"; exit 1; }
command -v pnpm >/dev/null 2>&1 || { echo "❌ pnpm required: npm install -g pnpm"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "❌ Docker required"; exit 1; }

# Copy env
if [ ! -f .env ]; then
  cp .env.example .env
  echo "✅ Created .env from .env.example"
fi

# Install dependencies
echo "📦 Installing dependencies..."
pnpm install

# Start infrastructure
echo "🐳 Starting Docker services..."
docker compose -f docker/docker-compose.yml up -d

# Wait for postgres
echo "⏳ Waiting for database..."
sleep 5

# Database setup
echo "🗄️  Setting up database..."
pnpm --filter @tradingos/db db:generate
pnpm --filter @tradingos/db db:migrate
pnpm --filter @tradingos/db db:seed

echo ""
echo "✅ TradingOS is ready!"
echo ""
echo "Start the dev server:"
echo "  pnpm dev"
echo ""
echo "Services:"
echo "  App:      http://localhost:3000"
echo "  DB:       postgresql://localhost:5432/tradingos"
echo "  Redis:    redis://localhost:6379"
echo "  MinIO:    http://localhost:9001"
echo "  Prisma:   pnpm --filter @tradingos/db db:studio"
echo ""
