/**
 * Client-side Image Steganography using HTML5 Canvas ImageData.
 * Compatible with core/steganography.py ("<<<END>>>" delimiter, 8-bit ASCII/UTF-8 bytes in RGB).
 */

export type StegoMethod = 'LSB' | 'LSB_MATCH' | 'PVD';

export interface EncodeResult {
  success: boolean;
  blob?: Blob;
  dataUrl?: string;
  messageLength?: number;
  width?: number;
  height?: number;
  capacityUsed?: number;
  psnr?: number;
  method?: StegoMethod;
  error?: string;
}

export interface DecodeResult {
  success: boolean;
  message?: string;
  error?: string;
}

const DELIMITER = '<<<END>>>';

export async function loadImageToCanvas(
  file: File
): Promise<{ canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; imageData: ImageData }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read image'));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Ensure opaque alpha (255) so browsers do not premultiply and alter RGB LSBs on export
    const data = imageData.data;
    for (let i = 3; i < data.length; i += 4) {
      data[i] = 255;
    }

    return { canvas, ctx, imageData };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function getMaxChars(width: number, height: number): number {
  const maxBits = width * height * 3;
  return Math.max(0, Math.floor(maxBits / 8) - DELIMITER.length);
}

function stringToBits(str: string): Uint8Array {
  const bits = new Uint8Array(str.length * 8);
  let idx = 0;
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i) & 0xff;
    for (let b = 7; b >= 0; b--) {
      bits[idx++] = (code >> b) & 1;
    }
  }
  return bits;
}

function calculatePsnr(orig: Uint8ClampedArray, mod: Uint8ClampedArray): number {
  let sumSq = 0;
  let count = 0;
  for (let i = 0; i < orig.length; i += 4) {
    for (let c = 0; c < 3; c++) {
      const diff = orig[i + c] - mod[i + c];
      sumSq += diff * diff;
      count++;
    }
  }
  const mse = sumSq / count;
  if (mse === 0) return 100;
  return 20 * Math.log10(255 / Math.sqrt(mse));
}

export async function encodeMessage(
  file: File,
  encryptedMessage: string,
  method: StegoMethod = 'LSB'
): Promise<EncodeResult> {
  try {
    const { canvas, ctx, imageData } = await loadImageToCanvas(file);
    const origCopy = new Uint8ClampedArray(imageData.data);
    const data = imageData.data;

    const fullMsg = encryptedMessage + DELIMITER;
    const bits = stringToBits(fullMsg);
    const maxBits = canvas.width * canvas.height * 3;

    if (bits.length > maxBits) {
      return {
        success: false,
        error: `Message too large. Max ${Math.floor(maxBits / 8)} characters`,
      };
    }

    if (method === 'LSB') {
      let bitIdx = 0;
      for (let i = 0; i < data.length && bitIdx < bits.length; i += 4) {
        for (let c = 0; c < 3 && bitIdx < bits.length; c++) {
          data[i + c] = (data[i + c] & 0xfe) | bits[bitIdx++];
        }
      }
    } else if (method === 'LSB_MATCH') {
      let bitIdx = 0;
      for (let i = 0; i < data.length && bitIdx < bits.length; i += 4) {
        for (let c = 0; c < 3 && bitIdx < bits.length; c++) {
          const val = data[i + c];
          const bit = bits[bitIdx++];
          if ((val & 1) !== bit) {
            const delta = Math.random() < 0.5 ? -1 : 1;
            data[i + c] = Math.max(0, Math.min(255, val + delta));
          }
        }
      }
    } else if (method === 'PVD') {
      // Matches core/steganography.py _encode_pvd (uses blue channel in OpenCV BGR, index +2 in RGBA)
      const w = canvas.width;
      const h = canvas.height;
      let bitIdx = 0;
      for (let y = 0; y < h - 1 && bitIdx < bits.length; y += 2) {
        for (let x = 0; x < w - 1 && bitIdx < bits.length; x += 2) {
          const p1 = (y * w + x) * 4 + 2;
          const p2 = ((y + 1) * w + x) * 4 + 2;
          const diff = Math.abs(data[p1] - data[p2]);
          if (diff >= 8) {
            const count = Math.min(3, bits.length - bitIdx);
            let val = 0;
            for (let b = 0; b < count; b++) {
              val = (val << 1) | bits[bitIdx++];
            }
            data[p1] = (data[p1] & 0xf8) | val;
          }
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
    const psnr = calculatePsnr(origCopy, data);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to export PNG'))),
        'image/png'
      );
    });
    const dataUrl = canvas.toDataURL('image/png');

    return {
      success: true,
      blob,
      dataUrl,
      messageLength: encryptedMessage.length,
      width: canvas.width,
      height: canvas.height,
      capacityUsed: (bits.length / maxBits) * 100,
      psnr,
      method,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Encoding failed',
    };
  }
}

const DELIMITER_CODES = [60, 60, 60, 69, 78, 68, 62, 62, 62]; // "<<<END>>>"

export async function decodeMessage(file: File): Promise<DecodeResult> {
  try {
    const { imageData } = await loadImageToCanvas(file);
    const data = imageData.data;

    let currentByte = 0;
    let bitCount = 0;
    const out: number[] = [];
    let matchIdx = 0;
    const YIELD_EVERY = 200_000;

    for (let i = 0; i < data.length; i += 4) {
      if (i > 0 && i % YIELD_EVERY === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }

      for (let c = 0; c < 3; c++) {
        currentByte = (currentByte << 1) | (data[i + c] & 1);
        bitCount++;
        if (bitCount === 8) {
          out.push(currentByte);
          if (currentByte === DELIMITER_CODES[matchIdx]) {
            matchIdx++;
            if (matchIdx === DELIMITER_CODES.length) {
              const msgBytes = out.slice(0, -DELIMITER_CODES.length);
              let message = '';
              const CHUNK = 0x8000;
              for (let k = 0; k < msgBytes.length; k += CHUNK) {
                message += String.fromCharCode(...msgBytes.slice(k, k + CHUNK));
              }
              return { success: true, message };
            }
          } else {
            matchIdx = currentByte === DELIMITER_CODES[0] ? 1 : 0;
          }
          currentByte = 0;
          bitCount = 0;
        }
      }
    }

    return { success: false, error: 'No hidden message found' };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Decoding failed',
    };
  }
}
