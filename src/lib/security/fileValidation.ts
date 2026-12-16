const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_BYTES ?? 5 * 1024 * 1024);
const MAX_IMAGE_PIXELS = Number(process.env.MAX_IMAGE_PIXELS ?? 20_000_000);

export interface FileValidationResult {
  valid: boolean;
  reason?: string;
}

function readUInt16BE(buffer: Buffer, offset: number): number | null {
  if (offset + 2 > buffer.length) return null;
  return buffer.readUInt16BE(offset);
}

function readUInt32BE(buffer: Buffer, offset: number): number | null {
  if (offset + 4 > buffer.length) return null;
  return buffer.readUInt32BE(offset);
}

function readUInt24BE(buffer: Buffer, offset: number): number | null {
  if (offset + 3 > buffer.length) return null;
  return (buffer[offset]! << 16) | (buffer[offset + 1]! << 8) | buffer[offset + 2]!;
}

function detectImage(buffer: Buffer): { mime: string; width: number; height: number } | null {
  // PNG: signature + IHDR dimensions.
  if (
    buffer.length >= 24 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) &&
    buffer.toString('ascii', 12, 16) === 'IHDR'
  ) {
    const width = readUInt32BE(buffer, 16);
    const height = readUInt32BE(buffer, 20);
    if (!width || !height) return null;
    return { mime: 'image/png', width, height };
  }

  // JPEG: SOI followed by a Start Of Frame marker containing dimensions.
  if (buffer.length >= 4 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) return null;
      while (buffer[offset] === 0xff) offset += 1;
      const marker = buffer[offset]!;
      offset += 1;

      if (marker === 0xd9 || marker === 0xda) break;
      const length = readUInt16BE(buffer, offset);
      if (!length || length < 2 || offset + length > buffer.length) return null;

      const isSOF =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);

      if (isSOF) {
        const height = readUInt16BE(buffer, offset + 3);
        const width = readUInt16BE(buffer, offset + 5);
        if (!width || !height) return null;
        return { mime: 'image/jpeg', width, height };
      }
      offset += length;
    }
    return null;
  }

  // WebP: RIFF container + WEBP signature + dimensions from VP8X/VP8/VP8L.
  if (
    buffer.length >= 30 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buffer.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buffer.length >= 30) {
      const width = 1 + (readUInt24BE(buffer, 24) ?? -1);
      const height = 1 + (readUInt24BE(buffer, 27) ?? -1);
      if (width <= 0 || height <= 0) return null;
      return { mime: 'image/webp', width, height };
    }
    if (chunk === 'VP8 ' && buffer.length >= 30 && buffer[23] === 0x9d && buffer[24] === 0x01 && buffer[25] === 0x2a) {
      const width = (buffer.readUInt16LE(26) & 0x3fff);
      const height = (buffer.readUInt16LE(28) & 0x3fff);
      if (!width || !height) return null;
      return { mime: 'image/webp', width, height };
    }
    if (chunk === 'VP8L' && buffer.length >= 25 && buffer[20] === 0x2f) {
      const bits = buffer.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return { mime: 'image/webp', width, height };
    }
    return null;
  }

  return null;
}

export function validateUploadedFile(file: {
  type: string;
  size: number;
  buffer: Buffer;
}): FileValidationResult {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return { valid: false, reason: 'Unsupported file type. Please upload a PNG, JPEG, or WebP image.' };
  }

  if (file.size <= 0) return { valid: false, reason: 'The uploaded file is empty.' };

  if (file.size > MAX_UPLOAD_BYTES) {
    return {
      valid: false,
      reason: `File is too large. Maximum size is ${(MAX_UPLOAD_BYTES / (1024 * 1024)).toFixed(1)}MB.`
    };
  }

  const image = detectImage(file.buffer);
  if (!image || image.mime !== file.type) {
    return { valid: false, reason: 'The file type and image signature do not match a supported image format.' };
  }

  const pixels = image.width * image.height;
  if (!Number.isSafeInteger(pixels) || pixels > MAX_IMAGE_PIXELS) {
    return {
      valid: false,
      reason: `Image dimensions are too large. Maximum decoded image size is ${MAX_IMAGE_PIXELS.toLocaleString()} pixels.`
    };
  }

  return { valid: true };
}

export const uploadLimits = { ALLOWED_MIME_TYPES, MAX_UPLOAD_BYTES, MAX_IMAGE_PIXELS };
