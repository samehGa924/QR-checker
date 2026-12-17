import type { DecodedQR, QRContentType, WifiPayload } from '@/lib/types';

/**
 * Classifies raw QR payload text into a known content type and extracts
 * structured fields. This is intentionally conservative: if a format
 * doesn't clearly match a known scheme, we fall back to "text" or
 * "unknown" rather than guessing.
 */
export function detectContentType(raw: string): DecodedQR {
  const trimmed = raw.trim();

  if (/^wifi:/i.test(trimmed)) {
    return { raw, contentType: 'wifi', wifi: parseWifi(trimmed) };
  }

  if (/^mailto:/i.test(trimmed)) {
    return { raw, contentType: 'email', email: parseMailto(trimmed) };
  }

  if (/^tel:/i.test(trimmed)) {
    return { raw, contentType: 'phone', phone: trimmed.replace(/^tel:/i, '').trim() };
  }

  if (/^smsto:|^sms:/i.test(trimmed)) {
    return { raw, contentType: 'sms', sms: parseSms(trimmed) };
  }

  if (/^geo:/i.test(trimmed)) {
    return { raw, contentType: 'geo' };
  }

  if (isLikelyUrl(trimmed)) {
    const normalized = normalizeUrl(trimmed);
    return { raw, contentType: 'url', url: normalized };
  }

  if (trimmed.length === 0) {
    return { raw, contentType: 'unknown' };
  }

  return { raw, contentType: 'text' };
}

function isLikelyUrl(value: string): boolean {
  if (/^https?:\/\//i.test(value)) return true;
  // Bare domains without a scheme, e.g. "example.com/path"
  const bareDomainPattern = /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/[^\s]*)?$/i;
  return bareDomainPattern.test(value) && !value.includes(' ');
}

function normalizeUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  return `http://${value}`;
}

function parseWifi(value: string): WifiPayload {
  // Format: WIFI:T:WPA;S:mynetwork;P:mypass;H:true;;
  const body = value.replace(/^wifi:/i, '');
  const fields: Record<string, string> = {};
  let current = '';
  let key = '';
  let escaped = false;

  for (const char of body) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }
    if (char === '\\') {
      escaped = true;
      continue;
    }
    if (char === ':' && key === '') {
      key = current;
      current = '';
      continue;
    }
    if (char === ';') {
      if (key) fields[key.toUpperCase()] = current;
      key = '';
      current = '';
      continue;
    }
    current += char;
  }

  return {
    ssid: fields['S'] ?? '',
    encryption: fields['T'] ?? null,
    password: fields['P'] ?? null,
    hidden: (fields['H'] ?? '').toLowerCase() === 'true'
  };
}

function parseMailto(value: string): { address: string; subject?: string; body?: string } {
  try {
    const url = new URL(value);
    const address = url.pathname;
    const subject = url.searchParams.get('subject') ?? undefined;
    const body = url.searchParams.get('body') ?? undefined;
    return { address, subject, body };
  } catch {
    return { address: value.replace(/^mailto:/i, '') };
  }
}

function parseSms(value: string): { number: string; body?: string } {
  const withoutScheme = value.replace(/^smsto:|^sms:/i, '');
  const [number, body] = withoutScheme.split(':');
  return { number: (number ?? '').trim(), body: body ? decodeURIComponent(body) : undefined };
}
