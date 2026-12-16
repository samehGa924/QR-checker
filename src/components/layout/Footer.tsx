import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-base-border/80">
      <div className="mx-auto max-w-6xl px-6 py-10 text-sm text-base-faint">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p>QRGuard is a security-analysis tool. It reports risk indicators - it does not guarantee safety.</p>
          <div className="flex gap-6">
            <Link href="/about" className="hover:text-base-muted">About</Link>
            <Link href="/scanner" className="hover:text-base-muted">Scanner</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
