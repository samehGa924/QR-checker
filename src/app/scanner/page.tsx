import { UploadZone } from '@/components/scanner/UploadZone';

export const metadata = { title: 'QR Scanner - QRGuard' };

export default function ScannerPage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl font-semibold">Scan a QR code</h1>
        <p className="mt-3 text-base-muted">
          Upload an image containing a QR code. We&apos;ll decode it and, if it points to a link, check that
          link for common phishing and security red flags.
        </p>
      </div>

      <UploadZone />

      <p className="mt-8 text-center text-xs text-base-faint">
        Images are decoded in memory to read the QR code and are not stored or shared.
      </p>
    </div>
  );
}
