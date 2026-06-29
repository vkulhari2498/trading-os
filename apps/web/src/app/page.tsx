import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* Logo mark */}
        <div className="flex items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-bold text-lg">T</span>
          </div>
          <span className="text-2xl font-semibold tracking-tight">TradingOS</span>
        </div>

        {/* Headline */}
        <div className="space-y-4">
          <h1 className="text-5xl font-bold tracking-tight text-foreground">
            The operating system
            <br />
            <span className="text-primary">for serious traders.</span>
          </h1>
          <p className="text-lg text-muted-foreground max-w-lg mx-auto leading-relaxed">
            Transform trades into evidence, evidence into knowledge, and knowledge into better
            decisions.
          </p>
        </div>

        {/* CTA */}
        <div className="flex items-center justify-center gap-4">
          <Link
            href="/dashboard"
            className="px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
          >
            Open Dashboard
          </Link>
          <Link
            href="/auth/login"
            className="px-6 py-3 rounded-lg border border-border text-foreground font-medium hover:bg-muted transition-colors"
          >
            Sign in
          </Link>
        </div>

        {/* Pillars */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-8">
          {[
            { label: 'Trading Workspace', desc: 'Plan & execute' },
            { label: 'Evidence Engine', desc: 'Back every insight' },
            { label: 'Strategy Lab', desc: 'Build & validate' },
            { label: 'Trading Intelligence', desc: 'AI that explains why' },
          ].map((pillar) => (
            <div
              key={pillar.label}
              className="p-4 rounded-lg border border-border bg-card text-left"
            >
              <p className="text-sm font-medium text-foreground">{pillar.label}</p>
              <p className="text-xs text-muted-foreground mt-1">{pillar.desc}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-muted-foreground">
          Version 0.1.0 · Platform Foundation
        </p>
      </div>
    </main>
  );
}
