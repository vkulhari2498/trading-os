'use client';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) { setStatus('error'); setError('No verification token provided'); return; }
    fetch('/api/auth/verify-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    }).then(async (res) => {
      if (res.ok) setStatus('success');
      else {
        const data = await res.json() as { error?: string };
        setStatus('error');
        setError(data.error ?? 'Verification failed');
      }
    }).catch(() => { setStatus('error'); setError('Something went wrong'); });
  }, [token]);

  return (
    <div className="text-center space-y-4 p-8 rounded-xl border border-border bg-card">
      {status === 'loading' && <Loader2 className="h-10 w-10 text-primary mx-auto animate-spin" />}
      {status === 'success' && <CheckCircle2 className="h-10 w-10 text-profit mx-auto" />}
      {status === 'error' && <XCircle className="h-10 w-10 text-destructive mx-auto" />}

      <div>
        <p className="text-sm font-medium text-foreground">
          {status === 'loading' && 'Verifying your email…'}
          {status === 'success' && 'Email verified!'}
          {status === 'error' && 'Verification failed'}
        </p>
        {status === 'error' && <p className="text-xs text-muted-foreground mt-1">{error}</p>}
      </div>

      {status !== 'loading' && (
        <Link href="/dashboard" className="inline-block text-sm text-primary hover:underline">
          Go to Dashboard
        </Link>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center mx-auto">
            <span className="text-primary-foreground font-bold text-lg">T</span>
          </div>
        </div>
        <Suspense fallback={<p className="text-sm text-muted-foreground text-center">Loading…</p>}>
          <VerifyEmailContent />
        </Suspense>
      </div>
    </div>
  );
}
