import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  '0.0.0.0',
  'metadata.google.internal',
  'metadata.google.internal.'
]);

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return true;
  const [a, b] = parts as [number, number, number, number];

  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT/shared space
  if (a === 169 && b === 254) return true; // link-local / common metadata range
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true; // protocol assignments / special use
  if (a === 192 && b === 0 && parts[2] === 2) return true;
  if (a === 192 && b === 88 && parts[2] === 99) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmarking
  if (a === 198 && b === 51 && parts[2] === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && parts[2] === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast/reserved
  return false;
}

function isBlockedIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return true;
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
  if (lower.startsWith('::ffff:')) {
    const embedded = lower.slice('::ffff:'.length);
    return net.isIP(embedded) === 4 ? isBlockedIPv4(embedded) : true;
  }
  return false;
}

export interface SsrfCheckResult {
  safe: boolean;
  reason?: string;
}

export async function assertSafeToFetch(targetUrl: string): Promise<SsrfCheckResult> {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return { safe: false, reason: 'Malformed URL.' };
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { safe: false, reason: `Unsupported protocol: ${parsed.protocol}` };
  }
  if (parsed.username || parsed.password) {
    return { safe: false, reason: 'URLs containing embedded credentials are not analyzed.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (!hostname || BLOCKED_HOSTNAMES.has(hostname)) {
    return { safe: false, reason: 'Target host is blocked.' };
  }

  const family = net.isIP(hostname);
  if (family) {
    const blocked = family === 6 ? isBlockedIPv6(hostname) : isBlockedIPv4(hostname);
    return blocked ? { safe: false, reason: 'Target IP is private, special-use, or internal.' } : { safe: true };
  }

  try {
    const records = await dns.lookup(hostname, { all: true, verbatim: true });
    if (records.length === 0) return { safe: false, reason: 'Domain could not be resolved.' };

    for (const record of records) {
      const blocked = record.family === 6 ? isBlockedIPv6(record.address) : isBlockedIPv4(record.address);
      if (blocked) return { safe: false, reason: 'Domain resolves to a private, special-use, or internal IP address.' };
    }
    return { safe: true };
  } catch {
    return { safe: false, reason: 'Domain could not be resolved.' };
  }
}
