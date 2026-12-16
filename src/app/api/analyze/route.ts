import { NextRequest, NextResponse } from 'next/server';
import { decodeQrFromBuffer } from '@/lib/qr/decode';
import { detectContentType } from '@/lib/qr/detectContentType';
import { uploadLimits, validateUploadedFile } from '@/lib/security/fileValidation';
import { analyzeRateLimiter, getClientKey } from '@/lib/security/rateLimit';
import { analyzeUrl } from '@/lib/analyzers/url';
import type { AnalysisResult } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const contentLength = Number(req.headers.get('content-length') ?? '0');
  // Reject oversized requests before Next parses the multipart body into memory.
  if (Number.isFinite(contentLength) && contentLength > uploadLimits.MAX_UPLOAD_BYTES + 64 * 1024) {
    return NextResponse.json({ error: 'Request is too large.' }, { status: 413 });
  }

  const clientKey = getClientKey(req.headers);
  const rate = analyzeRateLimiter.check(clientKey);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait a moment and try again.' },
      { status: 429, headers: { 'Retry-After': Math.ceil(rate.retryAfterMs / 1000).toString() } }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid upload. Please send a multipart form with an "image" field.' }, { status: 400 });
  }

  const file = formData.get('image');
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: 'No image file was provided.' }, { status: 400 });
  }

  let buffer: Buffer;
  try {
    const arrayBuffer = await file.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  } catch {
    return NextResponse.json({ error: 'The uploaded image could not be read.' }, { status: 400 });
  }

  const validation = validateUploadedFile({
    type: file.type,
    size: buffer.byteLength,
    buffer
  });

  if (!validation.valid) {
    return NextResponse.json({ error: validation.reason }, { status: 400 });
  }

  let decoded;
  try {
    decoded = await decodeQrFromBuffer(buffer);
  } catch {
    return NextResponse.json({ error: 'The image could not be read. Please try a clearer photo or screenshot.' }, { status: 400 });
  }

  if (!decoded) {
    return NextResponse.json(
      { error: 'No QR code was found in this image. Try a clearer, well-lit photo with the whole code visible.' },
      { status: 422 }
    );
  }

  const parsed = detectContentType(decoded.data);

  const result: AnalysisResult = {
    decoded: parsed,
    urlAnalysis: parsed.contentType === 'url' && parsed.url ? await analyzeUrl(parsed.url) : null,
    generatedAt: new Date().toISOString()
  };

  return NextResponse.json(result, { status: 200, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET() {
  return NextResponse.json({ error: 'Method not allowed. Use POST with an image upload.' }, { status: 405 });
}
