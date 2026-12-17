/**
 * Central registry of security-analysis modules/tools QRGuard offers.
 * Adding a future tool (Suspicious Link Analyzer, Phishing Email Analyzer,
 * Suspicious File Scanner, Website Security Checker) means adding one
 * entry here - the landing page, nav, and tools grid all render from
 * this list, so no other UI file needs to change.
 */

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  description: string;
  href: string;
  status: 'available' | 'comingSoon';
  icon: 'qr' | 'link' | 'mail' | 'file' | 'globe';
}

export const TOOLS: ToolDefinition[] = [
  {
    id: 'qr-scanner',
    name: 'QR Code Security Scanner',
    shortName: 'QR Scanner',
    description: 'Upload a QR code image and get a plain-language risk assessment before you scan it.',
    href: '/scanner',
    status: 'available',
    icon: 'qr'
  },
  {
    id: 'link-analyzer',
    name: 'Suspicious Link Analyzer',
    shortName: 'Link Analyzer',
    description: 'Paste any link to check it for phishing, redirects, and domain red flags.',
    href: '/tools/link-analyzer',
    status: 'comingSoon',
    icon: 'link'
  },
  {
    id: 'email-analyzer',
    name: 'Phishing Email Analyzer',
    shortName: 'Email Analyzer',
    description: 'Paste email content or headers to check for phishing and spoofing indicators.',
    href: '/tools/email-analyzer',
    status: 'comingSoon',
    icon: 'mail'
  },
  {
    id: 'file-scanner',
    name: 'Suspicious File Scanner',
    shortName: 'File Scanner',
    description: 'Check a downloaded file for risk signals before you open it.',
    href: '/tools/file-scanner',
    status: 'comingSoon',
    icon: 'file'
  },
  {
    id: 'website-checker',
    name: 'Website Security Checker',
    shortName: 'Website Checker',
    description: 'Get a full security posture report for any website domain.',
    href: '/tools/website-checker',
    status: 'comingSoon',
    icon: 'globe'
  }
];
