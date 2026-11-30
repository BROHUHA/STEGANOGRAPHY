
/**
 * Client-side Audio Steganography (16-bit PCM WAV LSB).
 * - Decoding parses the RIFF/WAVE 'data' chunk directly (bit-exact, no resampling).
 * - Encoding accepts WAV directly or decodes MP3/M4A/OGG via AudioContext and exports lossless 16-bit WAV.
 */

const DELIMITER = '<<<END>>>';

export interface AudioInfo {
  sampleRate: number;
  channels: number;
  totalSamples: number;
  durationSec: number;
  maxChars: number;
}

export interface AudioEncodeResult {
  success: boolean;
  blob?: Blob;
  url?: string;
  capacityUsed?: number;
  info?: AudioInfo;
  error?: string;
}

export interface AudioDecodeResult {
  success: boolean;
  message?: string;
  error?: string;
}

function parseWavPcm16(buffer: ArrayBuffer): {
  sampleRate: number;
  channels: number;
  samples: Int16Array;
} | null {
  if (buffer.byteLength < 44) return null;
  const view = new DataView(buffer);

  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3)
  );
  const wave = String.fromCharCode(
    view.getUint8(8),
    view.getUint8(9),
    view.getUint8(10),
    view.getUint8(11)
  );
  if (riff !== 'RIFF' || wave !== 'WAVE') return null;

  let offset = 12;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let audioFormat = 0;

  while (offset + 8 <= buffer.byteLength) {
    const chunkId = String.fromCharCode(
      view.getUint8(offset),
      view.getUint8(offset + 1),
      view.getUint8(offset + 2),
      view.getUint8(offset + 3)
    );
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;

    if (chunkId === 'fmt ' && chunkSize >= 16) {
      audioFormat = view.getUint16(dataStart, true);
      channels = view.getUint16(dataStart + 2, true);
      sampleRate = view.getUint32(dataStart + 4, true);
      bitsPerSample = view.getUint16(dataStart + 14, true);
    } else if (chunkId === 'data') {
      if (audioFormat !== 1 || bitsPerSample !== 16 || channels === 0) {
        return null;
      }
      const sampleCount = Math.floor(chunkSize / 2);
      const samples = new Int16Array(sampleCount);
      for (let i = 0; i < sampleCount; i++) {
        samples[i] = view.getInt16(dataStart + i * 2, true);
      }
      return { sampleRate, channels, samples };
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  return null;
}

async function decodeAnyAudioToPcm16(file: File): Promise<{
  sampleRate: number;
  channels: number;
  samples: Int16Array;
}> {
  const buffer = await file.arrayBuffer();
  const parsed = parseWavPcm16(buffer);
  if (parsed) return parsed;

  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const audioBuf = await ctx.decodeAudioData(buffer.slice(0));
    const channels = audioBuf.numberOfChannels;
    const len = audioBuf.length;
    const samples = new Int16Array(len * channels);

    for (let i = 0; i < len; i++) {
      for (let ch = 0; ch < channels; ch++) {
        const s = Math.max(-1, Math.min(1, audioBuf.getChannelData(ch)[i]));
        samples[i * channels + ch] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
      }
    }
    return { sampleRate: audioBuf.sampleRate, channels, samples };
  } finally {
    await ctx.close();
  }
}

function encodeWavPcm16(samples: Int16Array, sampleRate: number, channels: number): Blob {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (off: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM fmt chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, samples[i], true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export async function inspectAudioFile(file: File): Promise<AudioInfo> {
  const { sampleRate, channels, samples } = await decodeAnyAudioToPcm16(file);
  const maxChars = Math.max(0, Math.floor(samples.length / 8) - DELIMITER.length);
  return {
    sampleRate,
    channels,
    totalSamples: samples.length,
    durationSec: samples.length / (sampleRate * channels),
    maxChars,
  };
}

export async function encodeAudioMessage(
  file: File,
  encryptedMessage: string
): Promise<AudioEncodeResult> {
  try {
    const { sampleRate, channels, samples } = await decodeAnyAudioToPcm16(file);
    const fullMsg = encryptedMessage + DELIMITER;
    const totalBits = fullMsg.length * 8;

    if (totalBits > samples.length) {
      return {
        success: false,
        error: `Message too large. Max ${Math.floor(samples.length / 8)} characters for this audio.`,
      };
    }

    let bitIdx = 0;
    for (let i = 0; i < fullMsg.length; i++) {
      const code = fullMsg.charCodeAt(i) & 0xff;
      for (let b = 7; b >= 0; b--) {
        const bit = (code >> b) & 1;
        samples[bitIdx] = (samples[bitIdx] & ~1) | bit;
        bitIdx++;
      }
    }

    const blob = encodeWavPcm16(samples, sampleRate, channels);
    const url = URL.createObjectURL(blob);
    const maxChars = Math.max(0, Math.floor(samples.length / 8) - DELIMITER.length);

    return {
      success: true,
      blob,
      url,
      capacityUsed: (totalBits / samples.length) * 100,
      info: {
        sampleRate,
        channels,
        totalSamples: samples.length,
        durationSec: samples.length / (sampleRate * channels),
        maxChars,
      },
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Could not encode audio.',
    };
  }
}

const DELIMITER_CODES = [60, 60, 60, 69, 78, 68, 62, 62, 62]; // "<<<END>>>"

export async function decodeAudioMessage(file: File): Promise<AudioDecodeResult> {
  try {
    const buffer = await file.arrayBuffer();
    const parsed = parseWavPcm16(buffer);
    if (!parsed) {
      return {
        success: false,
        error: 'Please select an uncompressed 16-bit PCM .WAV file.',
      };
    }

    const { samples } = parsed;
    let currentByte = 0;
    let bitCount = 0;
    const out: number[] = [];
    let matchIdx = 0;
    const YIELD_EVERY = 400_000;

    for (let i = 0; i < samples.length; i++) {
      if (i > 0 && i % YIELD_EVERY === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }

      currentByte = (currentByte << 1) | (samples[i] & 1);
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

    return { success: false, error: 'No hidden message found in this audio.' };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Audio decoding failed.',
    };
  }
}
