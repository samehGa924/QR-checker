import type { Metadata } from 'next';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';

// Use local system font stacks so production builds do not depend on
// fetching Google Fonts during CI or deployment.
export const metadata: Metadata = {
  title: 'QRGuard - Know before you scan',
  description:
    'QRGuard analyzes QR codes for phishing and security risks before you interact with them, and explains the result in plain language.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-base-bg font-body text-base-text antialiased flex flex-col">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
