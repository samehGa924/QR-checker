import jsQR from 'jsqr';
import Jimp from 'jimp';

export interface RawDecodeResult {
  data: string;
}

/**
 * Decodes a QR code from raw image bytes using jsQR (pure JS, no native
 * dependencies). We deliberately never "execute" the uploaded file - it is
 * only ever read as pixel data.
 */
export async function decodeQrFromBuffer(buffer: Buffer): Promise<RawDecodeResult | null> {
  const image = await Jimp.read(buffer);
  const { width, height } = image.bitmap;

  // jsQR expects an RGBA Uint8ClampedArray
  const clamped = new Uint8ClampedArray(
    image.bitmap.data.buffer,
    image.bitmap.data.byteOffset,
    image.bitmap.data.byteLength
  );

  const result = jsQR(clamped, width, height, {
    inversionAttempts: 'attemptBoth'
  });

  if (!result || !result.data) return null;
  return { data: result.data };
}
