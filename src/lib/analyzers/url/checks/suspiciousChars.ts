import type { CheckResult } from '@/lib/types';

// Common Cyrillic/Greek lookalike characters used in homograph attacks
const HOMOGLYPH_PATTERN = /[а-яА-ЯёЁ\u0370-\u03FF]/;

export function checkSuspiciousCharacters(url: URL): CheckResult {
  const host = url.hostname;
  const fullHref = url.href;
  const evidence: string[] = [];

  if (host.startsWith('xn--') || host.includes('.xn--')) {
    evidence.push('Punycode-encoded domain (may render as lookalike letters)');
  }
  if (HOMOGLYPH_PATTERN.test(host)) {
    evidence.push('Non-Latin characters that visually resemble Latin letters');
  }
  if (/@/.test(url.href.replace(url.origin, ''))) {
    evidence.push('"@" symbol in the URL, which can hide the real destination');
  }
  if ((host.match(/-/g) ?? []).length >= 3) {
    evidence.push('Unusually many hyphens in the domain name');
  }
  if (/%[0-9a-f]{2}/i.test(fullHref) && (fullHref.match(/%[0-9a-f]{2}/gi) ?? []).length > 4) {
    evidence.push('Heavily percent-encoded URL, often used to obscure content');
  }

  if (evidence.length > 0) {
    return {
      id: 'suspicious-chars',
      label: 'Suspicious characters',
      status: evidence.length > 1 ? 'fail' : 'warn',
      explanation:
        'The link contains characters or patterns commonly used to disguise a fake domain as a trusted one.',
      evidence: evidence.join('; '),
      scoreContribution: evidence.length > 1 ? 20 : 10
    };
  }

  return {
    id: 'suspicious-chars',
    label: 'Suspicious characters',
    status: 'pass',
    explanation: 'No disguised or lookalike characters were found in the link.',
    scoreContribution: 0
  };
}
