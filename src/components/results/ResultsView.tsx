'use client';

import { Card } from '@/components/ui/Card';
import { RiskGauge } from '@/components/ui/RiskGauge';
import { FindingsList } from '@/components/results/FindingsList';
import { LinkButton } from '@/components/ui/Button';
import type { AnalysisResult, Classification, RiskLevel } from '@/lib/types';

const CLASSIFICATION_COPY: Record<Classification, string> = {
  lowRisk: 'Low risk based on available checks',
  unknown: 'Unknown - not enough conclusive signal',
  suspicious: 'Suspicious - multiple risk indicators found',
  confirmedMalicious: 'Confirmed malicious - matched a known threat'
};

const LEVEL_BADGE: Record<RiskLevel, string> = {
  low: 'bg-risk-safe/15 text-risk-safe border-risk-safe/30',
  moderate: 'bg-risk-moderate/15 text-risk-moderate border-risk-moderate/30',
  suspicious: 'bg-risk-suspicious/15 text-risk-suspicious border-risk-suspicious/30',
  dangerous: 'bg-risk-dangerous/15 text-risk-dangerous border-risk-dangerous/30'
};

export function ResultsView({ result }: { result: AnalysisResult }) {
  const { decoded, urlAnalysis } = result;

  return (
    <div className="mx-auto max-w-4xl px-6 py-14">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold md:text-3xl">Scan results</h1>
        <LinkButton href="/scanner" variant="secondary">
          Scan another
        </LinkButton>
      </div>

      {urlAnalysis ? (
        <Card className="mb-8 grid gap-8 p-8 md:grid-cols-[220px_1fr] md:items-center">
          <div className="flex justify-center">
            <RiskGauge score={urlAnalysis.score} level={urlAnalysis.riskLevel} />
          </div>
          <div>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-xs font-medium ${LEVEL_BADGE[urlAnalysis.riskLevel]}`}
            >
              {CLASSIFICATION_COPY[urlAnalysis.classification]}
            </span>
            <p className="mt-4 text-lg font-medium leading-snug">{urlAnalysis.recommendation}</p>
            <div className="mt-5 space-y-1 text-sm">
              <p className="text-base-faint">Decoded link</p>
              <p className="break-all font-mono text-sm text-base-muted">{urlAnalysis.originalUrl}</p>
            </div>
            {urlAnalysis.finalUrl && urlAnalysis.finalUrl !== urlAnalysis.originalUrl && (
              <div className="mt-3 space-y-1 text-sm">
                <p className="text-base-faint">Final destination (after redirects)</p>
                <p className="break-all font-mono text-sm text-base-muted">{urlAnalysis.finalUrl}</p>
              </div>
            )}
          </div>
        </Card>
      ) : (
        <Card className="mb-8 p-8">
          <p className="text-sm font-medium uppercase tracking-wider text-base-faint">
            {contentTypeLabel(decoded.contentType)}
          </p>
          <p className="mt-3 text-base-muted">
            This QR code doesn&apos;t point to a link, so no URL security analysis applies. Here&apos;s what it
            contains:
          </p>
        </Card>
      )}

      <Card className="mb-8 p-8">
        <h2 className="mb-4 font-display text-lg font-semibold">Decoded content</h2>
        <DecodedContent result={result} />
      </Card>

      {urlAnalysis && (
        <Card className="p-8">
          <h2 className="mb-2 font-display text-lg font-semibold">Security findings</h2>
          <p className="mb-2 text-sm text-base-muted">
            Each check below is independent. &ldquo;Unavailable&rdquo; means that signal wasn&apos;t used to
            compute the score, not that it passed.
          </p>
          <FindingsList checks={urlAnalysis.checks} />
        </Card>
      )}
    </div>
  );
}

function contentTypeLabel(type: AnalysisResult['decoded']['contentType']): string {
  switch (type) {
    case 'wifi': return 'Wi-Fi network configuration';
    case 'email': return 'Email address';
    case 'phone': return 'Phone number';
    case 'sms': return 'Text message';
    case 'geo': return 'Location coordinates';
    case 'text': return 'Plain text';
    default: return 'Unrecognized content';
  }
}

function DecodedContent({ result }: { result: AnalysisResult }) {
  const { decoded } = result;

  switch (decoded.contentType) {
    case 'url':
      return <Field label="URL" value={decoded.url ?? decoded.raw} mono />;
    case 'wifi':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Network name (SSID)" value={decoded.wifi?.ssid || '—'} />
          <Field label="Encryption" value={decoded.wifi?.encryption || 'None'} />
          <Field label="Password" value={decoded.wifi?.password ? '••••••••' : 'None'} />
          <Field label="Hidden network" value={decoded.wifi?.hidden ? 'Yes' : 'No'} />
        </div>
      );
    case 'email':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Address" value={decoded.email?.address || '—'} mono />
          {decoded.email?.subject && <Field label="Subject" value={decoded.email.subject} />}
        </div>
      );
    case 'phone':
      return <Field label="Phone number" value={decoded.phone || '—'} mono />;
    case 'sms':
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Number" value={decoded.sms?.number || '—'} mono />
          {decoded.sms?.body && <Field label="Message" value={decoded.sms.body} />}
        </div>
      );
    default:
      return <Field label="Raw content" value={decoded.raw} mono />;
  }
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-base-faint">{label}</p>
      <p className={`mt-1 break-all text-sm text-base-text ${mono ? 'font-mono' : ''}`}>{value}</p>
    </div>
  );
}
