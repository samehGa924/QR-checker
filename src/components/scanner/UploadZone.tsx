'use client';

import { useCallback, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import type { AnalysisResult } from '@/lib/types';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function UploadZone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError('Please upload a PNG, JPEG, or WebP image.');
        return;
      }
      if (file.size > MAX_BYTES) {
        setError('That file is larger than 5MB. Please upload a smaller image.');
        return;
      }

      setPreview(URL.createObjectURL(file));
      setLoading(true);

      try {
        const formData = new FormData();
        formData.append('image', file);

        const res = await fetch('/api/analyze', { method: 'POST', body: formData });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error ?? 'Something went wrong analyzing this image.');
          setLoading(false);
          return;
        }

        const result = data as AnalysisResult;
        // QR payloads can contain credentials (for example Wi-Fi passwords).
        // Do not persist the raw secret in browser session storage.
        const storedResult = redactSensitiveQrData(result);
        sessionStorage.setItem('qrguard:lastResult', JSON.stringify(storedResult));
        router.push('/results');
      } catch {
        setError('Could not reach the analysis service. Please try again.');
        setLoading(false);
      }
    },
    [router]
  );

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) handleFile(file);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        className={`flex min-h-[280px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
          dragging ? 'border-brand bg-brand/5' : 'border-base-border bg-base-surface hover:border-brand/40'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Uploaded QR code preview" className="mb-4 h-32 w-32 rounded-lg object-contain" />
        ) : (
          <UploadIcon />
        )}

        {loading ? (
          <p className="mt-4 text-sm font-medium text-brand">Decoding and analyzing...</p>
        ) : (
          <>
            <p className="mt-4 text-sm font-medium">Drop a QR code image here, or click to browse</p>
            <p className="mt-1 text-xs text-base-faint">PNG, JPEG, or WebP - up to 5MB</p>
          </>
        )}
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-risk-dangerous/30 bg-risk-dangerous/10 px-4 py-3 text-sm text-risk-dangerous">
          {error}
        </div>
      )}

      <div className="mt-6 flex justify-center">
        <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={loading}>
          Choose an image
        </Button>
      </div>
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="3" width="7" height="7" rx="1" stroke="#4FD1C5" strokeWidth="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1" stroke="#4FD1C5" strokeWidth="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1" stroke="#4FD1C5" strokeWidth="1.5" />
      <path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 21h3M21 14v3" stroke="#4FD1C5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}


function redactSensitiveQrData(result: AnalysisResult): AnalysisResult {
  if (result.decoded.contentType !== 'wifi') return result;

  return {
    ...result,
    decoded: {
      ...result.decoded,
      raw: 'WIFI:[sensitive configuration redacted from browser storage]',
      wifi: result.decoded.wifi
        ? { ...result.decoded.wifi, password: result.decoded.wifi.password ? '[redacted]' : null }
        : result.decoded.wifi
    }
  };
}
