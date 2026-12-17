import { Card } from '@/components/ui/Card';
import { LinkButton } from '@/components/ui/Button';
import { TOOLS } from '@/lib/analyzers/registry';

export const metadata = { title: 'About - QRGuard' };

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-display text-3xl font-semibold">About QRGuard</h1>
      <p className="mt-4 leading-relaxed text-base-muted">
        QR codes hide their destination until you scan them - which is exactly why they&apos;ve become a
        popular phishing tool (&ldquo;quishing&rdquo;). QRGuard decodes a QR code and inspects what it points
        to before you ever open it, then explains the result in plain language instead of a raw technical
        report.
      </p>

      <h2 className="mt-10 font-display text-xl font-semibold">How scoring works</h2>
      <p className="mt-3 leading-relaxed text-base-muted">
        Every URL is run through a set of independent checks - HTTPS usage, domain structure, look-alike
        spelling, suspicious keywords, link length and randomness, redirect behavior, and more. Each check
        contributes points toward a single 0-100 risk score.
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {RISK_LEVELS.map((level) => (
          <Card key={level.label} className="p-4">
            <span className="text-xs font-semibold" style={{ color: level.color }}>
              {level.range}
            </span>
            <p className="mt-1 text-sm font-medium">{level.label}</p>
          </Card>
        ))}
      </div>

      <h2 className="mt-10 font-display text-xl font-semibold">What we won&apos;t do</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-base-muted">
        <li>We won&apos;t label something &ldquo;malicious&rdquo; without real evidence - only a confirmed match against threat intelligence earns that label.</li>
        <li>We won&apos;t fabricate a check result. If a signal (like domain age or threat-intel matching) isn&apos;t configured, it&apos;s shown as &ldquo;unavailable,&rdquo; not silently skipped or faked.</li>
        <li>We won&apos;t open a suspicious link for you. QRGuard only ever fetches a link server-side, briefly, to see where it leads.</li>
      </ul>

      <h2 className="mt-10 font-display text-xl font-semibold">Where this is headed</h2>
      <p className="mt-3 leading-relaxed text-base-muted">
        QR analysis is the first module in a broader toolkit. The same risk-scoring engine is built to power:
      </p>
      <ul className="mt-3 space-y-2">
        {TOOLS.filter((t) => t.status === 'comingSoon').map((tool) => (
          <li key={tool.id} className="text-sm text-base-muted">
            <span className="font-medium text-base-text">{tool.name}</span> - {tool.description}
          </li>
        ))}
      </ul>

      <div className="mt-10">
        <LinkButton href="/scanner">Try the QR scanner</LinkButton>
      </div>
    </div>
  );
}

const RISK_LEVELS = [
  { range: '0-20', label: 'Safe / Low risk', color: '#34D399' },
  { range: '21-40', label: 'Moderate risk', color: '#FBBF24' },
  { range: '41-70', label: 'Suspicious', color: '#FB923C' },
  { range: '71-100', label: 'Dangerous', color: '#F0555A' }
];
