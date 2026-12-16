import type { CheckResult } from '@/lib/types';

const KNOWN_SHORTENERS = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly',
  'rebrand.ly', 'cutt.ly', 'shorturl.at', 'rb.gy', 'tiny.cc', 'lnkd.in'
]);

export function checkUrlShortener(url: URL): CheckResult {
  const host = url.hostname.toLowerCase();

  if (KNOWN_SHORTENERS.has(host)) {
    return {
      id: 'url-shortener',
      label: 'URL shortener',
      status: 'warn',
      explanation:
        'This link uses a URL shortening service, which hides the real destination until you click it. This is not proof of danger, but it means the true destination must be checked separately.',
      evidence: host,
      scoreContribution: 10
    };
  }

  return {
    id: 'url-shortener',
    label: 'URL shortener',
    status: 'pass',
    explanation: 'This is not a known URL-shortening service - the destination is directly visible.',
    scoreContribution: 0
  };
}
