const FILE_PREFIX = '__STEGNO_FILE__:';

export interface DecodedFilePayload {
  name: string;
  type: string;
  size: number;
  blob: Blob;
  url: string;
}

export async function serializeFilePayload(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const b64 = btoa(binary);
  return `${FILE_PREFIX}${JSON.stringify({
    name: file.name,
    type: file.type || 'application/octet-stream',
    data: b64,
  })}`;
}

export function tryParseFilePayload(plaintext: string): DecodedFilePayload | null {
  if (!plaintext.startsWith(FILE_PREFIX)) return null;
  try {
    const parsed = JSON.parse(plaintext.slice(FILE_PREFIX.length)) as {
      name: string;
      type: string;
      data: string;
    };
    const binary = atob(parsed.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: parsed.type || 'application/octet-stream' });
    return {
      name: parsed.name || 'hidden_file',
      type: parsed.type || 'application/octet-stream',
      size: bytes.length,
      blob,
      url: URL.createObjectURL(blob),
    };
  } catch {
    return null;
  }
}
