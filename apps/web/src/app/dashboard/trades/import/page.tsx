'use client';
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { ArrowLeft, Upload, FileSpreadsheet, CheckCircle2, AlertCircle } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const REQUIRED_FIELDS = [
  { key: 'symbol', label: 'Symbol' },
  { key: 'direction', label: 'Direction (Long/Short)' },
  { key: 'entryPrice', label: 'Entry Price' },
  { key: 'exitPrice', label: 'Exit Price' },
  { key: 'quantity', label: 'Quantity' },
  { key: 'entryTime', label: 'Entry Time' },
  { key: 'exitTime', label: 'Exit Time' },
] as const;
const OPTIONAL_FIELDS = [{ key: 'fees', label: 'Fees' }] as const;

type FieldKey = typeof REQUIRED_FIELDS[number]['key'] | typeof OPTIONAL_FIELDS[number]['key'];

export default function ImportTradesPage() {
  const router = useRouter();
  const [csvData, setCsvData] = useState<Record<string, string>[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Partial<Record<FieldKey, string>>>({});
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ imported: number; failed: number } | null>(null);

  const onDrop = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        setCsvData(res.data);
        setHeaders(res.meta.fields ?? []);
        // Attempt auto-mapping by fuzzy header match
        const auto: Partial<Record<FieldKey, string>> = {};
        const allFields = [...REQUIRED_FIELDS, ...OPTIONAL_FIELDS];
        for (const field of allFields) {
          const match = (res.meta.fields ?? []).find((h) =>
            h.toLowerCase().replace(/[^a-z]/g, '').includes(field.key.toLowerCase().replace(/[^a-z]/g, ''))
          );
          if (match) auto[field.key] = match;
        }
        setMapping(auto);
        toast.success(`Parsed ${res.data.length} rows`);
      },
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'] }, maxFiles: 1,
  });

  const allMapped = REQUIRED_FIELDS.every((f) => mapping[f.key]);

  async function handleImport() {
    if (!allMapped) return;
    setImporting(true);

    const rows = csvData.map((row) => {
      const dirRaw = (row[mapping.direction!] ?? '').toUpperCase();
      const direction = dirRaw.includes('SHORT') || dirRaw === 'S' ? 'SHORT' : 'LONG';
      return {
        symbol: row[mapping.symbol!] ?? '',
        direction,
        entryPrice: parseFloat(row[mapping.entryPrice!] ?? '0'),
        exitPrice: parseFloat(row[mapping.exitPrice!] ?? '0'),
        quantity: parseFloat(row[mapping.quantity!] ?? '0'),
        entryTime: new Date(row[mapping.entryTime!] ?? '').toISOString(),
        exitTime: new Date(row[mapping.exitTime!] ?? '').toISOString(),
        fees: mapping.fees ? parseFloat(row[mapping.fees] ?? '0') : 0,
      };
    }).filter((r) => r.symbol && !isNaN(r.entryPrice) && !isNaN(r.exitPrice));

    const res = await fetch('/api/trades/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows }),
    });

    if (res.ok) {
      const data = await res.json() as { data: { imported: number; failed: number } };
      setResult(data.data);
      toast.success(`Imported ${data.data.imported} trades`);
    } else {
      toast.error('Import failed');
    }
    setImporting(false);
  }

  return (
    <>
      <Header title="Import Trades" subtitle="Upload a CSV export from your broker"
        actions={<Link href="/dashboard/trades"><Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground"><ArrowLeft className="h-3.5 w-3.5" />Back</Button></Link>}
      />
      <div className="p-6 max-w-3xl space-y-4">
        {result ? (
          <Card>
            <CardContent className="p-8 text-center space-y-4">
              <CheckCircle2 className="h-12 w-12 text-profit mx-auto" />
              <div>
                <p className="text-lg font-semibold">Import Complete</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {result.imported} trades imported{result.failed > 0 && `, ${result.failed} failed`}
                </p>
              </div>
              <Button onClick={() => router.push('/dashboard/trades')}>View Trades</Button>
            </CardContent>
          </Card>
        ) : csvData.length === 0 ? (
          <Card>
            <CardContent className="p-8">
              <div {...getRootProps()} className={cn(
                'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors',
                isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-muted-foreground/40'
              )}>
                <input {...getInputProps()} />
                <FileSpreadsheet className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm font-medium">{isDragActive ? 'Drop your CSV here' : 'Drag & drop a CSV file, or click to browse'}</p>
                <p className="text-xs text-muted-foreground mt-1">Supports exports from MT4, MT5, Tradovate, and most brokers</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm normal-case font-semibold text-foreground">Map Columns</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-xs text-muted-foreground mb-2">{csvData.length} rows detected. Match your CSV columns to TradingOS fields.</p>
                {[...REQUIRED_FIELDS, ...OPTIONAL_FIELDS].map((field) => (
                  <div key={field.key} className="flex items-center gap-3">
                    <span className="text-xs w-40 text-muted-foreground">{field.label}{REQUIRED_FIELDS.some(f=>f.key===field.key) && <span className="text-loss">*</span>}</span>
                    <Select value={mapping[field.key] ?? ''} onValueChange={(v) => setMapping({ ...mapping, [field.key]: v })}>
                      <SelectTrigger className="flex-1"><SelectValue placeholder="Select column…" /></SelectTrigger>
                      <SelectContent>
                        {headers.map((h) => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    {mapping[field.key] && <CheckCircle2 className="h-4 w-4 text-profit shrink-0" />}
                  </div>
                ))}
              </CardContent>
            </Card>

            {!allMapped && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-warning-muted text-warning text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" /> Map all required fields (*) before importing.
              </div>
            )}

            {/* Preview */}
            <Card>
              <CardHeader><CardTitle className="text-sm normal-case font-semibold text-foreground">Preview</CardTitle></CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="border-b border-border">{headers.slice(0, 6).map((h) => <th key={h} className="text-left py-1.5 pr-4 text-muted-foreground font-medium">{h}</th>)}</tr></thead>
                    <tbody>
                      {csvData.slice(0, 3).map((row, i) => (
                        <tr key={i} className="border-b border-border last:border-0">
                          {headers.slice(0, 6).map((h) => <td key={h} className="py-1.5 pr-4 text-muted-foreground">{row[h]}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button onClick={handleImport} loading={importing} disabled={!allMapped} className="gap-2">
                <Upload className="h-4 w-4" /> Import {csvData.length} Trades
              </Button>
              <Button variant="outline" onClick={() => { setCsvData([]); setHeaders([]); setMapping({}); }}>Start Over</Button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
