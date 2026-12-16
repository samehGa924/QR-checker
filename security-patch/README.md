# SSRF remediation patch

These files are replacement candidates for the matching files in the application source archive:

- `src/lib/security/ssrfGuard.ts`
- `src/lib/analyzers/url/checks/redirects.ts`

The key change is DNS pinning: each redirect hop resolves the hostname once, validates all returned IPv4 answers, and connects to the selected IPv4 address while retaining the original hostname for the HTTP Host header and TLS SNI. Every redirect hop repeats this process. A DNS answer that changes after validation cannot change the IP used for that request.

**Compatibility/security trade-off:** this patch deliberately fails closed for IPv6 until a complete special-purpose-range classifier and connection-pinning tests are implemented. Public IPv6-only destinations will therefore be reported as unavailable rather than fetched.

The unit tests cover literal address classification and malformed/unsupported URLs. They do not simulate DNS rebinding against a live server and do not constitute a penetration test. Before merging into the application archive, run the full application TypeScript, lint, build, and dependency-audit checks.
