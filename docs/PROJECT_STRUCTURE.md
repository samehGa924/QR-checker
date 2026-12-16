# Project Structure and Review Notes

## Current repository state

The default branch currently contains:

- `README.md`
- `QRGuard-secured-audit.zip`

The ZIP archive contains the Next.js/TypeScript application and supporting files. Its source tree includes `src/app`, `src/components`, `src/lib`, `prisma`, and `docs/SECURITY_TESTING.md`.

## Recommended tracked layout

Extract the archive into the repository so reviewers can browse and diff source files directly:

```text
src/
  app/
  components/
  lib/
prisma/
docs/
  SECURITY_TESTING.md
  PROJECT_STRUCTURE.md
public/
.env.example
package.json
README.md
```

Preserve the archive until the extracted tree has been checked against it. Do not overwrite local work or silently discard files.

## Suggested validation before a public release

- Inspect package scripts and pin or lock dependencies.
- Run the project's lint, type-check, and build scripts.
- Add unit tests for URL normalization, risk scoring, and QR decoding.
- Add security tests for redirect chains, DNS rebinding assumptions, private IP ranges, file uploads, and rate limits.
- Verify SSRF protections are applied to every outbound request and every redirect hop.
- Use synthetic test URLs and do not include credentials or private browsing history.
