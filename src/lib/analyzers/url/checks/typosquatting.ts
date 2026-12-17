import type { CheckResult } from '@/lib/types';

// A small, illustrative watch-list of frequently-impersonated domains.
// In a future version this would be pulled from a maintained brand-protection feed.
const WATCHED_DOMAINS = [
  'google.com', 'paypal.com', 'apple.com', 'microsoft.com', 'amazon.com',
  'facebook.com', 'instagram.com', 'netflix.com', 'bankofamerica.com', 'chase.com'
];

function levenshtein(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i]![0] = i;
  for (let j = 0; j <= b.length; j++) dp[0]![j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i]![j] = Math.min(
        dp[i - 1]![j]! + 1,
        dp[i]![j - 1]! + 1,
        dp[i - 1]![j - 1]! + cost
      );
    }
  }
  return dp[a.length]![b.length]!;
}

function registrableDomain(hostname: string): string {
  const parts = hostname.split('.');
  return parts.length <= 2 ? hostname : parts.slice(-2).join('.');
}

export function checkTyposquatting(url: URL): CheckResult {
  const domain = registrableDomain(url.hostname.toLowerCase());

  if (WATCHED_DOMAINS.includes(domain)) {
    return {
      id: 'typosquatting',
      label: 'Look-alike domain check',
      status: 'pass',
      explanation: 'The domain exactly matches a well-known brand domain.',
      scoreContribution: 0
    };
  }

  let closest: { brand: string; distance: number } | null = null;
  for (const brand of WATCHED_DOMAINS) {
    const distance = levenshtein(domain, brand);
    if (closest === null || distance < closest.distance) {
      closest = { brand, distance };
    }
  }

  if (closest && closest.distance > 0 && closest.distance <= 2 && domain.length >= brandMinLength(closest.brand)) {
    return {
      id: 'typosquatting',
      label: 'Look-alike domain check',
      status: 'fail',
      explanation: `This domain is very close to "${closest.brand}" (a ${closest.distance}-character difference), a common typosquatting pattern used to impersonate trusted brands.`,
      evidence: domain,
      scoreContribution: 30
    };
  }

  return {
    id: 'typosquatting',
    label: 'Look-alike domain check',
    status: 'pass',
    explanation: 'The domain does not closely resemble any watched brand domain in our list.',
    scoreContribution: 0
  };
}

function brandMinLength(brand: string): number {
  return Math.max(4, brand.length - 3);
}
