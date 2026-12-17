import type { CheckResult } from '@/lib/types';
import { safeFetch } from '@/lib/security/ssrfGuard';

const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 4000;

export interface RedirectAnalysis {
  check: CheckResult;
  finalUrl: string | null;
  chain: string[];
}

async function requestHeadersOnly(url: string, method: 'HEAD' | 'GET'): Promise<Response> {
  return safeFetch(url, { method, timeoutMs: FETCH_TIMEOUT_MS });
}

export async function analyzeRedirects(originalUrl: string): Promise<RedirectAnalysis> {
  const chain = [originalUrl];
  const seen = new Set([originalUrl]);
  let current = originalUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    let response: Response;
    try {
      response = await requestHeadersOnly(current, 'HEAD');
    } catch {
      // GET fallback is also DNS-pinned and its response body is not consumed.
      try {
        response = await requestHeadersOnly(current, 'GET');
      } catch {
        return unavailable(chain, 'The destination could not be reached safely, so its final destination is unknown.');
      }
    }

    const isRedirect = response.status >= 300 && response.status < 400;
    const location = response.headers.get('location');
    if (!isRedirect || !location) {
      return { finalUrl: current, chain, check: buildCheck(chain) };
    }

    let nextUrl: URL;
    try {
      nextUrl = new URL(location, current);
    } catch {
      return unavailable(chain, 'The destination returned an invalid redirect location.');
    }

    if (!['http:', 'https:'].includes(nextUrl.protocol) || nextUrl.username || nextUrl.password) {
      return unavailable(chain, 'The destination returned a redirect to an unsupported or credential-bearing URL.');
    }

    const next = nextUrl.toString();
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

    if (hop === MAX_REDIRECTS) {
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

    // Validate and pin the next hop before allowing a request to it.
    try {
      // safeFetch performs resolve-and-check immediately before the actual connection.
      // This preliminary validation gives a clear early exit; safeFetch repeats it
      // and pins the returned answer to its socket, preventing a second DNS answer.
      const { assertSafeToFetch } = await import('@/lib/security/ssrfGuard');
      const safety = await assertSafeToFetch(next);
      if (!safety.safe) {
        return unavailable(chain, 'The link redirects to a private, special-use, or blocked destination.');
      }
    } catch {
      return unavailable(chain, 'The redirect destination could not be validated.');
    }

    seen.add(next);
    chain.push(next);
    current = next;
  }

  return unavailable(chain, 'The redirect chain could not be safely completed.');
}

function unavailable(chain: string[], explanation: string): RedirectAnalysis {
  return {
    finalUrl: null,
    chain,
    check: { id: 'redirects', label: 'Redirect chain', status: 'unavailable', explanation, scoreContribution: 0 }
  };
}

function buildCheck(chain: string[]): CheckResult {
  const hops = chain.length - 1;
  if (hops === 0) {
    return { id: 'redirects', label: 'Redirect chain', status: 'pass', explanation: 'The link goes directly to its destination with no redirects.', scoreContribution: 0 };
  }
  if (hops <= 2) {
    return { id: 'redirects', label: 'Redirect chain', status: 'info', explanation: `The link redirects ${hops} time(s) before reaching its final destination. This is common and not inherently dangerous.`, evidence: chain.join(' → '), scoreContribution: 4 * hops };
  }
  return { id: 'redirects', label: 'Redirect chain', status: 'warn', explanation: `The link redirects ${hops} times before reaching its final destination. Long redirect chains are sometimes used to evade filters.`, evidence: chain.join(' → '), scoreContribution: 8 + 4 * hops };
}
