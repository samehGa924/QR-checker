import type { CheckResult } from '@/lib/types';
import { assertSafeToFetch } from '@/lib/security/ssrfGuard';

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 4000;

export interface RedirectAnalysis {
  check: CheckResult;
  finalUrl: string | null;
  chain: string[];
}

async function requestHeadersOnly(url: string, method: 'HEAD' | 'GET'): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method,
      redirect: 'manual',
      signal: controller.signal,
      headers: { 'User-Agent': 'QRGuard-SecurityScanner/0.1' }
    });
    // A GET fallback may expose a streaming body. We never consume it.
    await response.body?.cancel().catch(() => undefined);
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

export async function analyzeRedirects(originalUrl: string): Promise<RedirectAnalysis> {
  const chain: string[] = [originalUrl];
  const seen = new Set<string>([originalUrl]);
  let current = originalUrl;

  for (let hop = 0; hop < MAX_REDIRECTS; hop++) {
    const ssrf = await assertSafeToFetch(current);
    if (!ssrf.safe) {
      return unavailable(chain, `Could not safely check where this link leads (${ssrf.reason ?? 'blocked target'}).`);
    }

    let response: Response;
    try {
      response = await requestHeadersOnly(current, 'HEAD');
    } catch {
      try {
        response = await requestHeadersOnly(current, 'GET');
      } catch {
        return unavailable(chain, 'The destination server could not be reached, so the final destination is unknown.');
      }
    }

    const isRedirect = response.status >= 300 && response.status < 400;
    const location = response.headers.get('location');
    if (!isRedirect || !location) return { finalUrl: current, chain, check: buildCheck(chain) };

    let next: string;
    try {
      next = new URL(location, current).toString();
    } catch {
      return unavailable(chain, 'The destination returned an invalid redirect location.');
    }

    if (seen.has(next)) {
      chain.push(next);
      return {
        finalUrl: null,
        chain,
        check: {
          id: 'redirects', label: 'Redirect chain', status: 'warn',
          explanation: 'The link entered a redirect loop, so analysis stopped early.', scoreContribution: 12
        }
      };
    }

    seen.add(next);
    chain.push(next);
    current = next;
  }

  return {
    finalUrl: null,
    chain,
    check: {
      id: 'redirects', label: 'Redirect chain', status: 'warn',
      explanation: `The link exceeded the maximum of ${MAX_REDIRECTS} redirect hops, so analysis stopped early for safety.`,
      scoreContribution: 12
    }
  };
}

function unavailable(chain: string[], explanation: string): RedirectAnalysis {
  return { finalUrl: null, chain, check: { id: 'redirects', label: 'Redirect chain', status: 'unavailable', explanation, scoreContribution: 0 } };
}

function buildCheck(chain: string[]): CheckResult {
  const hops = chain.length - 1;
  if (hops === 0) return { id: 'redirects', label: 'Redirect chain', status: 'pass', explanation: 'The link goes directly to its destination with no redirects.', scoreContribution: 0 };
  if (hops <= 2) return { id: 'redirects', label: 'Redirect chain', status: 'info', explanation: `The link redirects ${hops} time(s) before reaching its final destination. This is common and not inherently dangerous.`, evidence: chain.join(' → '), scoreContribution: 4 * hops };
  return { id: 'redirects', label: 'Redirect chain', status: 'warn', explanation: `The link redirects ${hops} times before reaching its final destination. Long redirect chains are sometimes used to evade filters.`, evidence: chain.join(' → '), scoreContribution: 8 + 4 * hops };
}
