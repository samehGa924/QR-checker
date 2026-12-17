import dns from 'node:dns/promises';
import net from 'node:net';
import http from 'node:http';
import https from 'node:https';
import tls from 'node:tls';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  '0.0.0.0',
  'metadata.google.internal'
]);

function isBlockedIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true;
  const [a, b, c] = parts as [number, number, number, number];

  if (a === 0 || a === 10 || a === 127 || a >= 224) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true;
  if (a === 192 && b === 88 && c === 99) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  return false;
}

function isBlockedIPv6(ip: string): boolean {
  const value = ip.toLowerCase().split('%')[0] ?? ip.toLowerCase();
  if (value === '::' || value === '::1') return true;
  // Block IPv4-mapped IPv6 unless it can be reliably classified as public.
  if (value.startsWith('::ffff:')) {
    const mapped = value.slice('::ffff:'.length);
    return net.isIP(mapped) !== 4 || isBlockedIPv4(mapped);
  }
  // Link-local, unique-local, multicast, and non-global transition/compatible ranges.
  return value.startsWith('fe8') || value.startsWith('fe9') ||
    value.startsWith('fea') || value.startsWith('feb') ||
    value.startsWith('fc') || value.startsWith('fd') ||
    value.startsWith('ff') || value.startsWith('::');
}

export interface SsrfCheckResult {
  safe: boolean;
  reason?: string;
}

export interface ResolvedTarget {
  url: URL;
  hostname: string;
  addresses: Array<{ address: string; family: number }>;
}

export async function resolveAndValidate(targetUrl: string): Promise<ResolvedTarget | SsrfCheckResult> {
  let url: URL;
  try {
    url = new URL(targetUrl);
  } catch {
    return { safe: false, reason: 'Malformed URL.' };
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { safe: false, reason: 'Only HTTP and HTTPS destinations are supported.' };
  }
  if (url.username || url.password) {
    return { safe: false, reason: 'URLs containing embedded credentials are blocked.' };
  }
  if (!url.hostname) return { safe: false, reason: 'Missing destination hostname.' };

  const hostname = url.hostname.replace(/^\[|\]$/g, '').toLowerCase().replace(/\.$/, '');
  if (BLOCKED_HOSTNAMES.has(hostname)) {
    return { safe: false, reason: 'Target host is blocked.' };
  }

  const literalFamily = net.isIP(hostname);
  let addresses: Array<{ address: string; family: number }>;
  if (literalFamily) {
    addresses = [{ address: hostname, family: literalFamily }];
  } else {
    try {
      addresses = await dns.lookup(hostname, { all: true, verbatim: true });
    } catch {
      return { safe: false, reason: 'Domain could not be resolved.' };
    }
  }

  if (addresses.length === 0) return { safe: false, reason: 'Domain could not be resolved.' };
  for (const item of addresses) {
    const blocked = item.family === 4 ? isBlockedIPv4(item.address) : item.family === 6 ? isBlockedIPv6(item.address) : true;
    if (blocked) return { safe: false, reason: 'Destination resolves to a private, special-use, or internal IP address.' };
  }

  return { url, hostname, addresses };
}

export async function assertSafeToFetch(targetUrl: string): Promise<SsrfCheckResult> {
  const result = await resolveAndValidate(targetUrl);
  return 'safe' in result ? result : { safe: true };
}

/**
 * Perform a request only to an address validated in this request.
 * The original hostname remains in Host and TLS SNI/certificate validation.
 * Redirects are deliberately manual; callers must validate each Location.
 */
export async function safeFetch(
  targetUrl: string,
  options: { method?: 'HEAD' | 'GET'; timeoutMs?: number } = {}
): Promise<Response> {
  const resolved = await resolveAndValidate(targetUrl);
  if ('safe' in resolved) throw new Error(resolved.reason ?? 'Blocked destination');

  const { url, hostname, addresses } = resolved;
  const method = options.method ?? 'HEAD';
  const timeoutMs = options.timeoutMs ?? 4000;
  const address = addresses[0];
  if (!address) throw new Error('No validated destination address');

  return await new Promise<Response>((resolve, reject) => {
    let settled = false;
    const finishError = (error: Error) => {
      if (!settled) {
        settled = true;
        reject(error);
      }
    };

    const requestOptions: http.RequestOptions | https.RequestOptions = {
      protocol: url.protocol,
      hostname,
      port: url.port || (url.protocol === 'https:' ? 443 : 80),
      method,
      path: `${url.pathname}${url.search}`,
      headers: {
        Host: url.host,
        'User-Agent': 'QRGuard-SecurityScanner/0.1',
        Connection: 'close'
      },
      lookup: (_host, _options, callback) => callback(null, address.address, address.family),
      timeout: timeoutMs,
      ...(url.protocol === 'https:' ? {
        servername: hostname,
        checkServerIdentity: (name: string, cert: tls.PeerCertificate) => tls.checkServerIdentity(name, cert)
      } : {})
    };

    const transport = url.protocol === 'https:' ? https : http;
    const request = transport.request(requestOptions, (response) => {
      const headers = new Headers();
      for (const [name, value] of Object.entries(response.headers)) {
        if (Array.isArray(value)) value.forEach((part) => headers.append(name, part));
        else if (value !== undefined) headers.set(name, String(value));
      }
      response.resume();
      if (settled) return;
      settled = true;
      resolve(new Response(null, { status: response.statusCode ?? 502, headers }));
    });
    request.on('timeout', () => request.destroy(new Error('Outbound request timed out')));
    request.on('error', finishError);
    request.end();
  });
}
