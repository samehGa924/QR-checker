# QRGuard Security Testing Checklist

Run:

```bash
npm run lint
npm run typecheck
npm run build
npm audit
```

Manual cases:
- Valid PNG/JPEG/WebP QR images.
- MIME/signature mismatch and random bytes.
- Oversized file and very large image dimensions.
- QR URLs using `javascript:`, `data:`, `file:` and malformed schemes.
- `localhost`, `127.0.0.1`, `::1`, private IPv4/IPv6 and metadata hosts.
- Redirect to a blocked/private address.
- Redirect loop and more than five redirects.
- URL containing embedded credentials (`https://user:pass@example.com`).
- XSS-looking decoded content such as `<script>alert(1)</script>`; it must render as text.

Note: `npm audit` results depend on the exact dependency lockfile and registry state at install time. Do not run `npm audit fix --force` blindly.
