/**
 * Shared domain types for QRGuard.
 * Kept framework-agnostic so the analyzer layer can be reused by
 * future modules (link analyzer, email analyzer, file scanner, etc).
 */

export type QRContentType =
  | 'url'
  | 'text'
  | 'wifi'
  | 'email'
  | 'phone'
  | 'sms'
  | 'geo'
  | 'unknown';

export interface WifiPayload {
  ssid: string;
  encryption: string | null;
  password: string | null;
  hidden: boolean;
}

export interface DecodedQR {
  raw: string;
  contentType: QRContentType;
  wifi?: WifiPayload;
  email?: { address: string; subject?: string; body?: string };
  phone?: string;
  sms?: { number: string; body?: string };
  url?: string;
}

/** Result status for a single, individually-explainable security check. */
export type CheckStatus = 'pass' | 'info' | 'warn' | 'fail' | 'unavailable';

export interface CheckResult {
  id: string;
  label: string;
  status: CheckStatus;
  /** Plain-language explanation, written for a non-technical reader. */
  explanation: string;
  /** Optional supporting evidence (e.g. the exact string that triggered it). */
  evidence?: string;
  /** Points added toward the overall risk score (0 if pass/info/unavailable). */
  scoreContribution: number;
}

export type RiskLevel = 'low' | 'moderate' | 'suspicious' | 'dangerous';

/**
 * QRGuard never claims certainty it doesn't have. "confirmedMalicious" is
 * reserved for a real threat-intelligence match, which the MVP does not yet
 * have wired up. Until then, the worst classification heuristics alone can
 * produce is "suspicious".
 */
export type Classification = 'lowRisk' | 'unknown' | 'suspicious' | 'confirmedMalicious';

export interface UrlAnalysis {
  originalUrl: string;
  finalUrl: string | null;
  redirectChain: string[];
  score: number;
  riskLevel: RiskLevel;
  classification: Classification;
  recommendation: string;
  checks: CheckResult[];
}

export interface AnalysisResult {
  decoded: DecodedQR;
  urlAnalysis: UrlAnalysis | null;
  generatedAt: string;
}
