'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_LINKS = [
  { href: '/scanner', label: 'QR Scanner' },
  { href: '/about', label: 'About' }
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-base-border/80 bg-base-bg/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold">
          <ShieldMark />
          QRGuard
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-3.5 py-2 text-sm font-medium transition-colors ${
                  active ? 'text-brand' : 'text-base-muted hover:text-base-text'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/scanner"
          className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-[#04211D] shadow-glow transition-colors hover:bg-brand-glow"
        >
          Scan a QR code
        </Link>
      </div>
    </header>
  );
}

function ShieldMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 2.5 4 5.5v6c0 5.2 3.4 8.9 8 10 4.6-1.1 8-4.8 8-10v-6L12 2.5Z"
        stroke="#4FD1C5"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M8.5 12.2 11 14.7l4.7-5.4" stroke="#4FD1C5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
