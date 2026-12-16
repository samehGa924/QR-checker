# QRGuard security review (2026-12-16)

## Scope and evidence

This review is based on the source archive `QRGuard-secured-audit.zip` as extracted by the GitHub Actions workflow on the `improvements/readme-project-layout` branch. The latest workflow completed TypeScript and ESLint successfully. The production build then failed inside `next/font/google` while loading the Inter font; the error was `Cannot read properties of null (reading '1')` in Next.js's Google font loader. This appears to be a remote font-fetch/build-environment failure, but it remains a failed production build until reproduced and resolved.

The dependency audit previously reported 7 production-tree vulnerabilities. In the latest run it was skipped because the production build failed first; the workflow has now been adjusted to run the audit whenever dependency installation succeeds, even if a later build step fails. The current archive declares Next.js `14.2.5`, Jimp `0.22.12`, and Zod `^3.23.8`. It does **not** include a `package-lock.json`, so dependency resolution is not reproducible yet. A trial switch to `npm ci` failed because the lockfile is absent; CI has been restored to `npm install` until a reviewed lockfile can be generated and committed.

## Findings requiring remediation

### 1. Runtime dependency audit fails

The audit reported **7 vulnerabilities in the production dependency tree: 1 critical, 2 high, and 4 moderate**.

Notable affected packages and evidence from the run:

- **Next.js 14.2.5**: npm reports the installed version as vulnerable and recommends a patched Next.js 14 release (the audit output identifies 14.2.35 as the available 14.x fix). The report includes multiple advisories, including cache poisoning and denial-of-service issues.
- **PostCSS**: vulnerable versions are pulled in through the Next.js dependency tree; high-severity advisories were reported.
- **Zod**: the resolved version is below 4.6.6 and is affected by a high-severity memory-exhaustion issue. npm's suggested fix moves to Zod 4, which is a major-version change.
- **Jimp / file-type**: the current Jimp dependency pulls a file-type version with a malformed-input infinite-loop advisory. The suggested Jimp remediation is a major-version upgrade.

Do not apply `npm audit fix --force` blindly. Next.js should be updated within the compatible 14.x line and rebuilt. Jimp and Zod require compatibility review and tests before major-version changes. Add a committed lockfile so future audits are reproducible.

### 2. SSRF DNS check is vulnerable to DNS rebinding (design concern)

`src/lib/security/ssrfGuard.ts` resolves a hostname and checks its returned addresses, but `src/lib/analyzers/url/checks/redirects.ts` subsequently calls the normal Fetch API using the hostname. Fetch performs its own resolution. The address used for the actual connection is therefore not pinned to the address that passed validation.

A hostname whose DNS answer changes between validation and connection could potentially resolve to an internal address at connection time. The current check is useful filtering, but it is not a complete SSRF boundary. Remediation should pin the validated address to the outbound connection (while preserving the original hostname for TLS and HTTP Host), or move outbound fetching behind a controlled egress proxy. Revalidate every redirect hop.

### 3. Upload body size enforcement depends on Content-Length

The API route checks the declared `Content-Length` before calling `req.formData()`, then reads the complete uploaded Blob into memory. Requests without a usable Content-Length are not bounded by this early check in application code. The platform or reverse proxy must enforce a hard request-body limit; a streaming parser with an enforced byte counter would provide an application-level bound as well.


### 4. Rate limiting is global per process unless a trusted proxy is configured

`getClientKey()` returns `anonymous` for every request unless `TRUST_PROXY=true`. In a direct deployment, all visitors therefore share one in-memory bucket and can exhaust one another's quota. In multi-instance/serverless deployments, each process has a separate in-memory map, so the limit is not globally enforced. This is an availability and enforcement limitation, not a reliable per-user abuse boundary.

Use a shared rate-limit store (for example Redis or a managed edge rate limiter) and derive the client address only from a reverse proxy that strips client-supplied forwarding headers and injects its own canonical value. Do not simply trust arbitrary `X-Forwarded-For` input.

### 5. IPv6 special-use address filtering is incomplete

`isBlockedIPv6()` blocks loopback, unspecified, link-local, unique-local, and IPv4-mapped addresses, but it does not explicitly reject IPv6 multicast (`ff00::/8`) or all IANA special-purpose ranges. A robust SSRF policy should use a maintained IP-address classification library or an explicit, reviewed allow/deny policy covering special-use ranges, rather than a few string-prefix checks.

## Proposed remediation in this PR branch

A replacement patch is now provided under `security-patch/`. It resolves each redirect hostname once, ignores AAAA records because this patch does not connect over IPv6, rejects any blocked IPv4 answer, and selects a validated IPv4 address, and pins the HTTP(S) connection to that address while preserving the original hostname for Host and TLS SNI. Every redirect hop is resolved and checked independently. IPv6 currently fails closed by design. The patch is not yet integrated into the ZIP archive and must pass full application validation before being treated as merged remediation.

The patch's automated tests cover literal IPv4 allow/deny behavior, fail-closed IPv6, malformed URLs, unsupported schemes, and embedded credentials. They do not prove DNS rebinding resistance against a live network; that guarantee follows from the pinned connection design and still needs integration testing.

## Checks that passed

- TypeScript: passed.
- ESLint: passed.
- Next.js production build: failed in the Google Fonts loader during the latest run; not considered verified.
- Dependency audit: latest run skipped after the build failure; an earlier run reported 7 production dependency vulnerabilities as described above.

## Limitations

- This is a source and dependency review, not a penetration test.
- No live exploit validation was performed.
- The audit reflects the dependency resolution at the time of the workflow run and is not a permanent certification.
- The original application source remains packaged in the ZIP; the workflow inspects an extracted copy and does not replace the archive.
