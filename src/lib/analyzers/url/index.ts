import type { UrlAnalysis } from '@/lib/types';
import { checkHttps } from './checks/https';
import { checkIpDisguise } from './checks/ipDisguise';
import { checkSuspiciousCharacters } from './checks/suspiciousChars';
import { checkDomainStructure } from './checks/domainStructure';
import { checkSuspiciousKeywords } from './checks/suspiciousKeywords';
import { checkTyposquatting } from './checks/typosquatting';
import { checkLengthAndEntropy } from './checks/lengthEntropy';
import { checkUrlShortener } from './checks/urlShortener';
import { checkDomainAge } from './checks/domainAge';
import { analyzeRedirects } from './checks/redirects';
import { scoreFromChecks, riskLevelFromScore, classify, recommendationFor } from './riskEngine';

/**
 * Orchestrates every individual URL security check and aggregates them
 * into a single UrlAnalysis. Each check is independent and self-contained
 * (see ./checks/*), so adding a new signal later is just: write the check,
 * import it, push its result into `checks`.
 */
export async function analyzeUrl(rawUrl: string): Promise<UrlAnalysis> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return {
      originalUrl: rawUrl,
      finalUrl: null,
      redirectChain: [],
      score: 40,
      riskLevel: 'moderate',
      classification: 'unknown',
      recommendation: 'This does not look like a valid, well-formed URL. Proceed with caution.',
      checks: [
        {
          id: 'well-formed',
          label: 'Well-formed URL',
          status: 'warn',
          explanation: 'The decoded QR content could not be parsed as a standard URL.',
          scoreContribution: 40
        }
      ]
    };
  }

  const syncChecks = [
    checkHttps(url),
    checkIpDisguise(url),
    checkSuspiciousCharacters(url),
    checkDomainStructure(url),
    checkSuspiciousKeywords(url),
    checkTyposquatting(url),
    checkLengthAndEntropy(url),
    checkUrlShortener(url)
  ];

  const [domainAge, redirectResult] = await Promise.all([
    checkDomainAge(url.hostname),
    analyzeRedirects(url.toString())
  ]);

  // Threat intelligence is a placeholder module: unavailable until an API
  // key is configured. Never fabricated.
  const threatIntel = buildThreatIntelPlaceholder();

  const checks = [...syncChecks, domainAge, redirectResult.check, threatIntel];

  const score = scoreFromChecks(checks);
  const riskLevel = riskLevelFromScore(score);
  const classification = classify(checks, score);
  const recommendation = recommendationFor(riskLevel, classification);

  return {
    originalUrl: rawUrl,
    finalUrl: redirectResult.finalUrl,
    redirectChain: redirectResult.chain,
    score,
    riskLevel,
    classification,
    recommendation,
    checks
  };
}

function buildThreatIntelPlaceholder() {
  const configured = Boolean(process.env.THREAT_INTEL_API_KEY && process.env.THREAT_INTEL_API_URL);
  return {
    id: 'threat-intel',
    label: 'Threat intelligence match',
    status: 'unavailable' as const,
    explanation: configured
      ? 'Threat intelligence provider is configured but not yet integrated in this MVP.'
      : 'Not checked against threat intelligence feeds - no provider is configured for this deployment yet. This is planned for a future version.',
    scoreContribution: 0
  };
}
