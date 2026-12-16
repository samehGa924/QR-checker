import http from 'node:http';
import https from 'node:https';
import type { LookupFunction } from 'node:net';
import type { CheckResult } from '@/lib/types';
import { resolveSafeAddress } from '@/lib/security/ssrfGuard';

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 4000;
type HeaderResponse = { statusCode: number; location: string | undefined };

/** Connect to the validated IP while preserving the URL hostname for Host and TLS SNI. */
async function requestHeadersOnly(url: string, method: 'HEAD' | 'GET'): Promise<HeaderResponse> {
  const parsed = new URL(url);
  const validation = await resolveSafeAddress(url);
  if (!validation.safe || !validation.address) throw new Error(validation.reason ?? 'Unsafe target.');

  const transport = parsed.protocol === 'https:' ? https : http;
  const pinned = validation.address;
  const pinnedLookup: LookupFunction = (_hostname, options, callback) => {
    const done = callback as unknown as (
      error: NodeJS.ErrnoException | null,
      address: string | Array<{ address: string; family: number }>,
      family?: number
    ) => void;
    if (typeof options === 'object' && options !== null && options.all) {
      done(null, [{ address: pinned.address, family: pinned.family }]);
    } else {
      done(null, pinned.address, pinned.family);
    }
  };

  return new Promise((resolve, reject) => {
    const request = transport.request(parsed, {
      method,
      headers: { 'User-Agent': 'QRGuard-SecurityScanner/0.1' },
      lookup: pinnedLookup,
      timeout: FETCH_TIMEOUT_MS,
    }, (response) => {
      const result = {
        statusCode: response.statusCode ?? 0,
        location: typeof response.headers.location === 'string' ? response.headers.location : undefined,
      };
      // Redirect analysis only needs headers; never drain an untrusted response body.
      response.destroy();
      resolve(result);
    });
    request.setTimeout(FETCH_TIMEOUT_MS, () => request.destroy(new Error('Request timed out.')));
    request.once('error', reject);
    request.end();
  });
}

export interface RedirectAnalysis { check: CheckResult; finalUrl: string | null; chain: string[] }

export async function analyzeRedirects(originalUrl: string): Promise<RedirectAnalysis> {
  const chain = [originalUrl];
  const seen = new Set<string>([originalUrl]);
  let current = originalUrl;
  for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
    let response: HeaderResponse;
    try {
      try { response = await requestHeadersOnly(current, 'HEAD'); }
      catch { response = await requestHeadersOnly(current, 'GET'); }
    } catch {
      return unavailable(chain, 'The destination could not be reached safely, so the final destination is unknown.');
    }
    const isRedirect = response.statusCode >= 300 && response.statusCode < 400;
    if (!isRedirect || !response.location) return { finalUrl: current, chain, check: buildCheck(chain) };
    let next: string;
    try { next = new URL(response.location, current).toString(); }
    catch { return unavailable(chain, 'The destination returned an invalid redirect location.'); }
    if (seen.has(next)) {
      chain.push(next);
      return { finalUrl: null, chain, check: {
        id: 'redirects', label: 'Redirect chain', status: 'warn',
        explanation: 'The link entered a redirect loop, so analysis stopped early.', scoreContribution: 12
      }};
    }
    seen.add(next);
    chain.push(next);
    current = next;
  }
  return { finalUrl: null, chain, check: {
    id: 'redirects', label: 'Redirect chain', status: 'warn',
    explanation: `The link exceeded the maximum of ${MAX_REDIRECTS} redirect hops, so analysis stopped early for safety.`,
    scoreContribution: 12
  }};
}
function unavailable(chain: string[], explanation: string): RedirectAnalysis {
  return { finalUrl: null, chain, check: { id: 'redirects', label: 'Redirect chain', status: 'unavailable', explanation, scoreContribution: 0 }};
}
function buildCheck(chain: string[]): CheckResult {
  const hops = chain.length - 1;
  if (hops === 0) return { id: 'redirects', label: 'Redirect chain', status: 'pass', explanation: 'The link goes directly to its destination with no redirects.', scoreContribution: 0 };
  if (hops <= 2) return { id: 'redirects', label: 'Redirect chain', status: 'info', explanation: `The link redirects ${hops} time(s) before reaching its final destination. This is common and not inherently dangerous.`, evidence: chain.join(' → '), scoreContribution: 4 * hops };
  return { id: 'redirects', label: 'Redirect chain', status: 'warn', explanation: `The link redirects ${hops} times before reaching its final destination. Long redirect chains are sometimes used to evade filters.`, evidence: chain.join(' → '), scoreContribution: 8 + 4 * hops };
}
