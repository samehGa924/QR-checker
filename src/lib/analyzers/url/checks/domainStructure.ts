import type { CheckResult } from '@/lib/types';

const SUSPICIOUS_TLDS = new Set([
  'zip', 'mov', 'tk', 'ml', 'ga', 'cf', 'gq', 'work', 'click', 'link', 'top', 'xyz', 'country'
]);

export function checkDomainStructure(url: URL): CheckResult {
  const host = url.hostname;
  const labels = host.split('.');
  const tld = labels[labels.length - 1]?.toLowerCase() ?? '';
  const subdomainCount = Math.max(0, labels.length - 2);

  const issues: string[] = [];
  let contribution = 0;

  if (SUSPICIOUS_TLDS.has(tld)) {
    issues.push(`Uses the ".${tld}" top-level domain, which is frequently abused for scams`);
    contribution += 12;
  }

  if (subdomainCount >= 3) {
    issues.push('Unusually deep subdomain structure, often used to bury a fake brand name');
    contribution += 12;
  }

  // Brand name stuffed into a subdomain of an unrelated domain,
  // e.g. "paypal.com.verify-account.net"
  const knownBrands = ['paypal', 'google', 'apple', 'microsoft', 'amazon', 'facebook', 'bank', 'netflix'];
  const nonFinalLabels = labels.slice(0, -2);
  const brandInSubdomain = knownBrands.find((brand) =>
    nonFinalLabels.some((label) => label.toLowerCase().includes(brand))
  );
  if (brandInSubdomain) {
    issues.push(`Contains the brand name "${brandInSubdomain}" as a subdomain of a different root domain`);
    contribution += 25;
  }

  if (issues.length > 0) {
    return {
      id: 'domain-structure',
      label: 'Domain structure',
      status: contribution >= 25 ? 'fail' : 'warn',
      explanation: issues.join('. ') + '.',
      evidence: host,
      scoreContribution: Math.min(contribution, 35)
    };
  }

  return {
    id: 'domain-structure',
    label: 'Domain structure',
    status: 'pass',
    explanation: 'The domain structure looks conventional.',
    scoreContribution: 0
  };
}
