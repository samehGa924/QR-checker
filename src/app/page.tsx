import { LinkButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RiskGauge } from '@/components/ui/RiskGauge';
import { TOOLS } from '@/lib/analyzers/registry';

export default function LandingPage() {
  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="scan-grid absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-6 pb-24 pt-20 md:grid-cols-2 md:items-center md:pt-28">
          <div className="animate-fadeUp">
            <span className="inline-flex items-center gap-2 rounded-full border border-base-border bg-base-surface px-3 py-1 text-xs font-medium text-brand">
              <span className="h-1.5 w-1.5 rounded-full bg-brand animate-pulseSoft" />
              QR code security, decoded
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-tight text-balance md:text-5xl">
              Know what a QR code does <span className="text-brand">before</span> you scan it.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-base-muted">
              QR codes hide their destination until it&apos;s too late. QRGuard decodes the code, checks the
              link behind it, and explains the risk in plain language - no security background required.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/scanner">Scan a QR code</LinkButton>
              <LinkButton href="/about" variant="secondary">How it works</LinkButton>
            </div>
            <p className="mt-6 text-xs text-base-faint">
              Free MVP. Checks run instantly - nothing is scanned in your browser, and QRGuard never opens a
              link for you.
            </p>
          </div>

          <div className="flex justify-center md:justify-end">
            <Card className="w-full max-w-sm p-8">
              <p className="mb-6 text-center text-xs font-medium uppercase tracking-wider text-base-faint">
                Example result
              </p>
              <div className="flex justify-center">
                <RiskGauge score={78} level="dangerous" />
              </div>
              <p className="mt-6 text-center text-sm text-base-muted">
                &ldquo;paypa1-secure-verify.tk&rdquo; - flagged for look-alike domain and no HTTPS.
              </p>
            </Card>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-12 max-w-xl">
          <h2 className="font-display text-2xl font-semibold md:text-3xl">Three steps, no jargon</h2>
          <p className="mt-3 text-base-muted">From image to plain-language verdict in seconds.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <Card key={step.title} className="p-6">
              <span className="font-display text-sm text-brand">{step.eyebrow}</span>
              <h3 className="mt-3 font-display text-lg font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-base-muted">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-semibold md:text-3xl">A growing security toolkit</h2>
            <p className="mt-3 max-w-lg text-base-muted">
              QRGuard starts with QR codes. The same analysis engine will power more tools soon.
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <Card
              key={tool.id}
              className={`p-6 ${tool.status === 'comingSoon' ? 'opacity-60' : 'hover:border-brand/40 transition-colors'}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold">{tool.shortName}</h3>
                {tool.status === 'comingSoon' ? (
                  <span className="rounded-full border border-base-border px-2 py-0.5 text-[10px] uppercase tracking-wider text-base-faint">
                    Coming soon
                  </span>
                ) : (
                  <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] uppercase tracking-wider text-brand">
                    Available
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-base-muted">{tool.description}</p>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}

const STEPS = [
  {
    eyebrow: '01',
    title: 'Upload the QR image',
    body: 'Drop in a photo or screenshot. QRGuard decodes it locally on the server - the image is never stored.'
  },
  {
    eyebrow: '02',
    title: 'We check what it points to',
    body: 'URLs are checked for HTTPS, domain tricks, look-alike spelling, redirects, and more - each check explained.'
  },
  {
    eyebrow: '03',
    title: 'Get a plain-language verdict',
    body: 'A 0-100 risk score, a clear recommendation, and the reasoning behind it - not just a red or green light.'
  }
];
