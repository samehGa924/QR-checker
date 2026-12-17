import type { CheckResult } from '@/lib/types';

const IPV4_PATTERN = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const HEX_OR_OCTAL_IP_PATTERN = /^0x[0-9a-f]+$|^0[0-7]+$/i;

export function checkIpDisguise(url: URL): CheckResult {
  const host = url.hostname;

  const isPlainIPv4 = IPV4_PATTERN.test(host);
  const isIPv6 = host.includes(':');
  const isObfuscated = HEX_OR_OCTAL_IP_PATTERN.test(host.replace(/\./g, ''));

  if (isPlainIPv4 || isIPv6 || isObfuscated) {
    return {
      id: 'ip-disguise',
      label: 'Domain vs. raw IP address',
      status: 'fail',
      explanation:
        'This link points directly to a numeric IP address instead of a named website. Legitimate businesses almost always use a domain name, so this is a common phishing/malware pattern.',
      evidence: host,
      scoreContribution: 25
    };
  }

  return {
    id: 'ip-disguise',
    label: 'Domain vs. raw IP address',
    status: 'pass',
    explanation: 'The link points to a named domain, not a raw IP address.',
    scoreContribution: 0
  };
}
