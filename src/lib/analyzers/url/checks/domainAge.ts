import type { CheckResult } from '@/lib/types';

/**
 * Domain-age lookup (WHOIS/RDAP). QRGuard ships with NO domain-age
 * provider configured by default. Rather than fabricate an age or silently
 * skip the check, we surface it as "unavailable" so users understand this
 * signal was not used to compute their score.
 *
 * To enable: set DOMAIN_AGE_API_URL and DOMAIN_AGE_API_KEY, then implement
 * the fetch call below against your chosen WHOIS/RDAP provider.
 */
export async function checkDomainAge(hostname: string): Promise<CheckResult> {
  const apiUrl = process.env.DOMAIN_AGE_API_URL;
  const apiKey = process.env.DOMAIN_AGE_API_KEY;

  if (!apiUrl || !apiKey) {
    return {
      id: 'domain-age',
      label: 'Domain age',
      status: 'unavailable',
      explanation:
        'Domain registration age could not be checked because no WHOIS/RDAP provider is configured for this deployment.',
      scoreContribution: 0
    };
  }

  try {
    // Left intentionally minimal - wire this up to your chosen provider.
    // Not implemented in the MVP; falls through to "unavailable" on purpose
    // rather than fabricating a result.
    void hostname;
    return {
      id: 'domain-age',
      label: 'Domain age',
      status: 'unavailable',
      explanation: 'Domain age provider is configured but the integration has not been implemented yet.',
      scoreContribution: 0
    };
  } catch {
    return {
      id: 'domain-age',
      label: 'Domain age',
      status: 'unavailable',
      explanation: 'Domain age lookup failed.',
      scoreContribution: 0
    };
  }
}
