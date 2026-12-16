import type { CheckResult } from '@/lib/types';

const URGENCY_KEYWORDS = [
  'verify', 'suspend', 'urgent', 'confirm-account', 'unlock', 'security-alert',
  'update-billing', 'reactivate', 'limited-access', 'restricted', 'validate'
];

const CREDENTIAL_KEYWORDS = ['login', 'signin', 'password', 'account-update', 'secure-login', 'webscr'];

export function checkSuspiciousKeywords(url: URL): CheckResult {
  const haystack = `${url.hostname}${url.pathname}${url.search}`.toLowerCase();

  const urgencyHits = URGENCY_KEYWORDS.filter((kw) => haystack.includes(kw));
  const credentialHits = CREDENTIAL_KEYWORDS.filter((kw) => haystack.includes(kw));
  const hits = [...urgencyHits, ...credentialHits];

  if (hits.length === 0) {
    return {
      id: 'suspicious-keywords',
      label: 'Suspicious wording',
      status: 'pass',
      explanation: 'No pressure or credential-harvesting language was found in the link.',
      scoreContribution: 0
    };
  }

  return {
    id: 'suspicious-keywords',
    label: 'Suspicious wording',
    status: hits.length > 1 ? 'fail' : 'warn',
    explanation:
      'The link contains wording commonly used in phishing pages to create urgency or request login details.',
    evidence: hits.join(', '),
    scoreContribution: Math.min(8 * hits.length, 20)
  };
}
