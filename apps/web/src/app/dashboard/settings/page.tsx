'use client';
import { useState } from 'react';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Sparkles, ShieldCheck } from 'lucide-react';

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);

  function handleSave() {
    setSaved(true);
    toast.success('Settings saved');
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <>
      <Header title="Settings" />
      <div className="p-6 max-w-2xl">
        <Tabs defaultValue="trading">
          <TabsList>
            <TabsTrigger value="trading">Trading</TabsTrigger>
            <TabsTrigger value="intelligence">Intelligence</TabsTrigger>
            <TabsTrigger value="account">Account</TabsTrigger>
          </TabsList>

          <TabsContent value="trading">
            <Card>
              <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Trading Defaults</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Default Risk %" type="number" defaultValue="1" hint="Per-trade risk as % of account" />
                  <Input label="Account Size" type="number" prefix="$" defaultValue="10000" />
                  <Input label="Default Currency" defaultValue="USD" />
                  <Input label="Timezone" defaultValue="America/New_York" />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="intelligence">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm normal-case font-semibold text-foreground">
                  <Sparkles className="h-4 w-4 text-primary" /> AI Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Input label="Anthropic API Key" type="password" placeholder="sk-ant-…" hint="Used for AI trade reviews, weekly summaries, and Trader DNA analysis." />
                <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50 border border-border">
                  <ShieldCheck className="h-4 w-4 text-muted-foreground shrink-0" />
                  <p className="text-xs text-muted-foreground">Your API key is encrypted and never shared. AI calls are made only when you request a review.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="account">
            <Card>
              <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Account</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                  <div>
                    <p className="text-sm font-medium">Subscription</p>
                    <p className="text-xs text-muted-foreground">Current plan</p>
                  </div>
                  <Badge variant="profit">PRO</Badge>
                </div>
                <Input label="Display Name" defaultValue="Demo Trader" />
                <Input label="Email" type="email" defaultValue="demo@tradingos.com" disabled />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Button onClick={handleSave} className="mt-6">{saved ? '✓ Saved' : 'Save Settings'}</Button>
      </div>
    </>
  );
}
