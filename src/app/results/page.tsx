'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ResultsView } from '@/components/results/ResultsView';
import type { AnalysisResult } from '@/lib/types';

export default function ResultsPage() {
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const stored = sessionStorage.getItem('qrguard:lastResult');
    if (stored) {
      try {
        setResult(JSON.parse(stored) as AnalysisResult);
      } catch {
        setResult(null);
      }
    }
    setChecked(true);
  }, []);

  if (!checked) return null;

  if (!result) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24 text-center">
        <h1 className="font-display text-2xl font-semibold">No scan result found</h1>
        <p className="mt-3 text-base-muted">
          It looks like you navigated here directly. Upload a QR code to see its security analysis.
        </p>
        <Link href="/scanner" className="mt-6 inline-block text-brand hover:text-brand-glow">
          Go to the scanner →
        </Link>
      </div>
    );
  }

  return <ResultsView result={result} />;
}
