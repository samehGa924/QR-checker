import type { CheckResult } from '@/lib/types';

function shannonEntropy(input: string): number {
  if (input.length === 0) return 0;
  const freq = new Map<string, number>();
  for (const char of input) freq.set(char, (freq.get(char) ?? 0) + 1);

  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / input.length;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

export function checkLengthAndEntropy(url: URL): CheckResult {
  const href = url.href;
  const path = url.pathname + url.search;
  const entropy = shannonEntropy(url.hostname);

  const issues: string[] = [];
  let contribution = 0;

  if (href.length > 120) {
    issues.push('The link is unusually long');
    contribution += 8;
  }

  if (path.length > 80) {
    issues.push('The path/query portion is unusually long, which can hide a redirect or payload');
    contribution += 8;
  }

  if (entropy > 4.0 && url.hostname.length > 12) {
    issues.push('The domain name looks randomly generated rather than human-chosen');
    contribution += 15;
  }

  if (issues.length === 0) {
    return {
      id: 'length-entropy',
      label: 'Link length & randomness',
      status: 'pass',
      explanation: 'The link length and domain look normal, with no signs of random generation.',
      scoreContribution: 0
    };
  }

  return {
    id: 'length-entropy',
    label: 'Link length & randomness',
    status: contribution >= 15 ? 'warn' : 'info',
    explanation: issues.join('. ') + '.',
    evidence: `length=${href.length}, domain entropy=${entropy.toFixed(2)}`,
    scoreContribution: contribution
  };
}
