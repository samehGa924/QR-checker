import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set(['localhost', 'localhost.localdomain', 'metadata.google.internal']);

export interface SafeAddress { address: string; family: 4 | 6 }
export interface SsrfCheckResult { safe: boolean; reason?: string; address?: SafeAddress }

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) return true;
  const [a, b, c] = parts as [number, number, number, number];
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true;\n  if (a === 192 && b === 31 && c === 196) return true;\n  if (a === 192 && b === 52 && c === 193) return true;\n  if (a === 192 && b === 175 && c === 48) return true;
  if (a === 192 && b === 88 && c === 99) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}

function isBlockedIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('::ffff:')) {
    const embedded = lower.slice('::ffff:'.length);
    return net.isIP(embedded) === 4 ? isBlockedIPv4(embedded) : true;
  }
  // Fail closed until a complete IANA special-purpose IPv6 classifier exists.
  return true;
}

function isBlockedAddress(address: string, family: number): boolean {
  if (family === 4) return isBlockedIPv4(address);
  if (family === 6) return isBlockedIPv6(address);
  return true;
}

/** Resolve once, validate every answer, and return the exact address to pin. */
export async function resolveSafeAddress(targetUrl: string): Promise<SsrfCheckResult> {
  let parsed: URL;
  try { parsed = new URL(targetUrl); }
  catch { return { safe: false, reason: 'Malformed URL.' }; }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    return { safe: false, reason: `Unsupported protocol: ${parsed.protocol}` };
  }
  if (parsed.username || parsed.password) {
    return { safe: false, reason: 'URLs containing embedded credentials are not analyzed.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\\[|\\]$/g, '').replace(/\\.$/, '');
  if (!hostname || BLOCKED_HOSTNAMES.has(hostname)) return { safe: false, reason: 'Target host is blocked.' };

  const family = net.isIP(hostname);
  if (family) {
    if (isBlockedAddress(hostname, family)) return { safe: false, reason: 'Target IP is private, special-use, or unsupported.' };
    return { safe: true, address: { address: hostname, family: family as 4 | 6 } };
  }

  try {
    const records = await dns.lookup(hostname, { all: true, verbatim: true });
    if (records.length === 0) return { safe: false, reason: 'Domain could not be resolved.' };
    if (records.some((record) => isBlockedAddress(record.address, record.family))) {
      return { safe: false, reason: 'Domain resolves to a private, special-use, or unsupported IP address.' };
    }
    const selected = records.find((record) => record.family === 4);
    if (!selected) return { safe: false, reason: 'No supported public IPv4 address was returned.' };
    return { safe: true, address: { address: selected.address, family: 4 } };
  } catch {
    return { safe: false, reason: 'Domain could not be resolved.' };
  }
}

export async function assertSafeToFetch(targetUrl: string): Promise<SsrfCheckResult> {
  const result = await resolveSafeAddress(targetUrl);
  return result.safe ? { safe: true } : { safe: false, reason: result.reason };
}
