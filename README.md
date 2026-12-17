# QRGuard

QRGuard is a cybersecurity web app that helps everyday users understand what a QR code
actually does *before* they scan it. This is the MVP: QR code decoding + URL security
analysis, with a modular architecture designed to grow into a broader "check before you
click" toolkit (link analyzer, phishing email analyzer, file scanner, website checker).

## What the MVP does

1. You upload an image containing a QR code.
2. The server decodes it (pure-JS `jsqr` + `jimp` - no native deps, nothing is executed).
3. The decoded content is classified: URL, plain text, Wi-Fi config, email, phone number,
   SMS, geo-location, or unknown.
4. If it's a URL, QRGuard runs it through independent security checks and combines them
   into a single 0-100 risk score, a risk level, and a plain-language explanation.
5. Results are shown with a clear recommendation - never a bare "malicious" label without
   evidence.

## Tech stack

- **Frontend:** Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend:** Next.js API route (Node.js runtime) - `src/app/api/analyze/route.ts`
- **Database:** PostgreSQL via Prisma (`prisma/schema.prisma`) - scaffolded for the next
  version's scan history/accounts; the MVP itself is stateless and keeps the current
  result in the browser's `sessionStorage` only.

## Project structure

```
src/
  app/                     Routes (App Router)
    page.tsx               Landing page
    scanner/page.tsx        Upload flow
    results/page.tsx        Results page (reads last scan from sessionStorage)
    about/page.tsx
    api/analyze/route.ts     POST endpoint: decode + analyze
  components/
    ui/                      Button, Card, RiskGauge (design system primitives)
    layout/                  Navbar, Footer
    scanner/                 UploadZone
    results/                 ResultsView, FindingsList
  lib/
    types.ts                 Shared domain types
    qr/decode.ts              QR decoding (jsQR + Jimp)
    qr/detectContentType.ts   Classifies decoded payload (url/wifi/email/...)
    analyzers/
      registry.ts             Central list of tools (current + "coming soon") -
                               add a future module here and it appears in the nav/UI
                               automatically
      url/
        index.ts               Orchestrates all URL checks -> UrlAnalysis
        riskEngine.ts           Score aggregation, risk level, classification
        checks/                 One file per independent check (https, domain
                                 structure, typosquatting, entropy, shorteners,
                                 redirects, ip-disguise, keywords, domain age)
    security/
      fileValidation.ts        MIME + magic-byte + size validation for uploads
      ssrfGuard.ts              Blocks private/internal IP ranges before any
                                 outbound fetch (redirect analysis)
      rateLimit.ts              In-memory sliding-window limiter for the API route
```

Adding a **new analyzer module** (e.g. the Suspicious Link Analyzer) means: add a folder
under `lib/analyzers/`, add an entry to `lib/analyzers/registry.ts`, and add a route under
`app/tools/<name>/`. The landing page, nav, and tools grid already render from the
registry, so nothing else needs to change.

## URL security checks implemented in the MVP

| Check | What it looks at |
|---|---|
| HTTPS | Whether the link is encrypted in transit |
| IP disguise | Raw IP address used instead of a domain name |
| Suspicious characters | Punycode, homoglyphs, `@` tricks, excess hyphens/encoding |
| Domain structure | Risky TLDs, deep subdomains, brand names stuffed into subdomains |
| Suspicious keywords | Urgency/credential-harvesting wording in the URL |
| Typosquatting | Levenshtein distance against a brand watch-list |
| Length & entropy | Unusually long URLs or randomly-generated-looking domains |
| URL shortener | Known shortening services (destination hidden until clicked) |
| Redirect chain | Follows redirects **server-side only**, with an SSRF guard on every hop |
| Domain age | **Not implemented in the MVP.** Reports `unavailable` unless a WHOIS/RDAP provider is configured via env vars - see `.env.example` |
| Threat intelligence | **Not implemented in the MVP.** Reserved for a future Safe Browsing/VirusTotal-style integration; always reports `unavailable` today |

QRGuard never fabricates a result for a check it can't actually run - see
`lib/analyzers/url/checks/domainAge.ts` and the `threat-intel` placeholder in
`lib/analyzers/url/index.ts` for the pattern to follow when wiring up a real provider.

### Classification vs. score

The 0-100 score drives the visual risk level, but the separate `classification` field is
deliberately conservative: without a real threat-intelligence match, the worst thing
heuristics alone can produce is `suspicious` - never `confirmedMalicious`. See
`lib/analyzers/url/riskEngine.ts`.

## Security measures

- Uploads are validated by MIME type, size (default 5MB), **and** magic bytes (so a
  renamed file can't slip through) - `lib/security/fileValidation.ts`.
- Uploaded files are only ever read as pixel data; nothing is executed or written to disk.
- The `/api/analyze` route is rate-limited per IP (`lib/security/rateLimit.ts`; swap the
  in-memory store for Redis in a multi-instance deployment).
- Outbound redirect-following requests are guarded against SSRF: every hop's resolved IP
  is checked against private/loopback/link-local ranges before it's fetched
  (`lib/security/ssrfGuard.ts`).
- QRGuard never opens a scanned link automatically in a user's browser - redirect analysis
  happens server-side only, and the results page only ever *displays* the destination URL
  as text.
- No API keys are referenced from client code; optional providers (domain age, threat
  intel) are read from server-only environment variables.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional - the MVP runs fine with no keys set
npm run dev
```

Then open http://localhost:3000 and go to **Scan a QR code**.

> Note: `DATABASE_URL` in `.env.example` is only needed once you start using
> `prisma/schema.prisma` (e.g. `npx prisma migrate dev`) for scan history. The MVP does
> not require a database to run.

## Known MVP limitations (by design, clearly surfaced in the UI)

- Domain age and threat-intelligence checks are not wired to a live provider - they report
  `unavailable` rather than a fake result.
- No persistence yet: results live in `sessionStorage` for the current browser tab.
- The typosquatting and suspicious-TLD lists are small, illustrative starting sets, not
  exhaustive feeds.


## Developer

**Sameh Gamil Mohammed**  
Contact: samehgamil880@gmail.com

## Security disclaimer

QRGuard does not guarantee that a URL or QR code is safe. Results are based on available security signals and should be treated as decision support, not a guarantee.

## Security hardening applied

- Strict PNG, JPEG and WebP signature checks, including RIFF + WEBP validation.
- Image dimension/pixel limits to reduce decompression-bomb memory risk.
- Early Content-Length rejection for oversized uploads; production should also enforce request-body limits at the reverse proxy/platform.
- Bounded in-memory rate-limit buckets and explicit proxy-trust configuration.
- Expanded SSRF filtering for private, loopback, link-local and special-use ranges, plus credential-bearing URL rejection.
- Redirect-loop detection, manual redirects, per-hop SSRF validation and response-body cancellation.
- Security headers including CSP, nosniff, frame protection, referrer policy and permissions policy.
- Low-risk wording no longer implies that a link is guaranteed safe.
