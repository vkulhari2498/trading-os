'use client';

import { useState } from 'react';
import { Header } from '@/components/layout/header';

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <>
      <Header title="Settings" />
      <div className="p-6 max-w-lg space-y-6">
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <p className="text-sm font-medium">Trading Defaults</p>
          {[
            { label: 'Default Risk %', id: 'risk', type: 'number', placeholder: '1', hint: 'Percentage of account risked per trade' },
            { label: 'Account Size ($)', id: 'account', type: 'number', placeholder: '10000' },
            { label: 'Default Currency', id: 'currency', type: 'text', placeholder: 'USD' },
            { label: 'Timezone', id: 'timezone', type: 'text', placeholder: 'America/New_York' },
          ].map(({ label, id, type, placeholder, hint }) => (
            <div key={id} className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">{label}</label>
              <input type={type} placeholder={placeholder}
                className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <p className="text-sm font-medium">Intelligence</p>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">Anthropic API Key</label>
            <input type="password" placeholder="sk-ant-…"
              className="flex h-9 w-full rounded-lg border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
            <p className="text-xs text-muted-foreground">Used for AI trade reviews and Trader DNA analysis.</p>
          </div>
        </div>

        <button onClick={handleSave}
          className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors">
          {saved ? '✓ Saved' : 'Save Settings'}
        </button>
      </div>
    </>
  );
}
