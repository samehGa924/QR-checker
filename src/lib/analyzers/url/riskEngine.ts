import type { CheckResult, Classification, RiskLevel } from '@/lib/types';

export function scoreFromChecks(checks: CheckResult[]): number {
  const raw = checks.reduce((sum, c) => sum + c.scoreContribution, 0);
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function riskLevelFromScore(score: number): RiskLevel {
  if (score <= 20) return 'low';
  if (score <= 40) return 'moderate';
  if (score <= 70) return 'suspicious';
  return 'dangerous';
}

/**
 * Classification is deliberately more conservative than the numeric score.
 * Without a real threat-intelligence match, we NEVER claim "confirmedMalicious" -
 * only heuristics-backed "suspicious", or "unknown" when checks were
 * inconclusive/unavailable.
 */
export function classify(checks: CheckResult[], score: number): Classification {
  const hasThreatIntelMatch = checks.some((c) => c.id === 'threat-intel' && c.status === 'fail');
  if (hasThreatIntelMatch) return 'confirmedMalicious';

  const unavailableCount = checks.filter((c) => c.status === 'unavailable').length;
  const conclusiveCount = checks.length - unavailableCount;

  if (conclusiveCount === 0) return 'unknown';
  if (score >= 41) return 'suspicious';
  if (score <= 20) return 'lowRisk';
  return 'unknown';
}

export function recommendationFor(level: RiskLevel, classification: Classification): string {
  if (classification === 'confirmedMalicious') {
    return 'Do not open this link. It matches a known threat.';
  }
  switch (level) {
    case 'low':
      return 'Low risk based on available checks. No significant risk indicators were found, but this is not a guarantee that the link is safe.';
    case 'moderate':
      return 'Proceed with caution. Double-check the sender or source before entering any information.';
    case 'suspicious':
      return 'Proceed with caution - or better, avoid it. Several risk indicators were found.';
    case 'dangerous':
      return 'Do not open this link. Multiple strong risk indicators were found.';
    default:
      return 'Proceed with caution.';
  }
}
