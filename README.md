# QR-checker

A cybersecurity-focused QR-code and URL analysis application. The project examines decoded QR content and evaluates URL risk indicators to help users identify suspicious links before opening them.

> **Important:** Risk scoring is a heuristic aid, not a guarantee that a URL is safe or malicious. Do not use it as the sole basis for security decisions.

## Current implementation

The source archive in [QRGuard-secured-audit.zip](QRGuard-secured-audit.zip) contains a Next.js application with:

- QR decoding and content-type detection.
- URL analysis checks for suspicious keywords, URL length and entropy, shorteners, HTTPS, suspicious characters, typosquatting, IP-literal disguises, domain structure, redirects, and domain age.
- A risk aggregation engine and findings presentation.
- API-based analysis flow.
- Security-related helpers for rate limiting, file validation, and SSRF protections.
- Prisma schema and frontend components.

The repository currently stores this implementation in a ZIP archive. The source is not yet individually browsable from the default branch. Extracting it into normal Git-tracked files is recommended for code review, contributions, and CI.


## SSRF remediation patch

A proposed code-level remediation is available in [security-patch/](security-patch/README.md). It pins outbound redirect requests to the exact IPv4 address that passed validation, preventing a second DNS lookup from changing the connection destination. The patch deliberately fails closed for IPv6 pending complete classification and dedicated tests. It is a replacement patch for the source archive, not yet integrated into the ZIP itself; see the patch README for limitations and validation scope.
\n## Technology

- Next.js / React
- TypeScript
- Tailwind CSS
- Prisma
- QR decoding and URL analysis modules

Refer to the package manifest and source archive for exact dependency versions and scripts.

## Inspecting the packaged source

The repository currently stores the implementation in `QRGuard-secured-audit.zip`. The archive has not been extracted into this repository, so the source tree and runtime behavior cannot be reviewed from the current GitHub file listing.

Inspect the archive before running its contents:

**Linux / macOS**
```bash
unzip -l QRGuard-secured-audit.zip
mkdir -p extracted-source
unzip -q QRGuard-secured-audit.zip -d extracted-source
find extracted-source -maxdepth 4 -type f -print
```

**Windows PowerShell**
```powershell
Expand-Archive -LiteralPath .\QRGuard-secured-audit.zip -DestinationPath .\extracted-source
Get-ChildItem .\extracted-source -Recurse -File
```

Review dependency manifests and scripts before installing packages or starting the application. Do not commit `.env` files, API keys, private URLs, or user-uploaded QR samples containing personal information. After verification, publish the actual source tree and documented setup/test commands so reviewers can inspect the implementation directly.

## Security considerations

- Treat all decoded QR content and submitted URLs as untrusted input.
- URL fetching and redirect handling require strict SSRF protections, including validation after every redirect and blocking private, loopback, link-local, and reserved address ranges.
- Apply request-size limits and validate uploaded file types using content inspection, not only file extensions or client-provided MIME types.
- Rate-limit expensive analysis endpoints.
- Avoid logging submitted URLs if they may contain credentials or sensitive query parameters.
- Explain why a URL received a risk score; do not present heuristic scores as definitive verdicts.

## Running the project

The source archive contains the application files. Extract it locally, inspect the package scripts, configure the environment using the supplied example file, and follow the project's documented setup. Do not commit real secrets or production credentials.

## Validation and evidence

Before claiming the application is production-ready, add automated tests for QR parsing, URL normalization, redirect handling, SSRF controls, file validation, rate limiting, and risk scoring. Document the actual commands and results from a clean environment.

## Responsible use

Use the application for defensive analysis and educational purposes. A low risk score does not establish that a destination is safe.
