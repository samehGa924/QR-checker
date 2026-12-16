import type { CheckResult } from '@/lib/types';

export function checkHttps(url: URL): CheckResult {
  if (url.protocol === 'https:') {
    return {
      id: 'https',
      label: 'Secure connection (HTTPS)',
      status: 'pass',
      explanation: 'This link uses HTTPS, which encrypts data sent between your browser and the site.',
      scoreContribution: 0
    };
  }

  if (url.protocol === 'http:') {
    return {
      id: 'https',
      label: 'Secure connection (HTTPS)',
      status: 'warn',
      explanation:
        'This link uses HTTP, not HTTPS. Data sent to this site (like passwords) is not encrypted in transit.',
      scoreContribution: 12
    };
  }

  return {
    id: 'https',
    label: 'Secure connection (HTTPS)',
    status: 'fail',
    explanation: `This QR code uses an uncommon protocol ("${url.protocol}"), not a standard web link.`,
    scoreContribution: 15
  };
}
