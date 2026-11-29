import { loadImageToCanvas } from './steganography';

export interface AnalysisReport {
  chiSquare: {
    score: number;
    suspicious: boolean;
    message: string;
  };
  lsb: {
    randomness: number;
    suspicious: boolean;
    message: string;
  };
  entropy: {
    value: number;
    expected: string;
    suspicious: boolean;
    message: string;
  };
  verdict: string;
  confidence: number;
  dimensions: { width: number; height: number };
}

export async function analyzeImage(file: File): Promise<AnalysisReport> {
  const { canvas, imageData } = await loadImageToCanvas(file);
  const data = imageData.data;
  const pixelCount = canvas.width * canvas.height;
  const rgbCount = pixelCount * 3;

  // 1. Chi-square test across RGB byte values
  const observed = new Float64Array(256);
  const grayHist = new Float64Array(256);
  let lsbOnes = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    observed[r]++;
    observed[g]++;
    observed[b]++;

    lsbOnes += (r & 1) + (g & 1) + (b & 1);

    const gray = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
    grayHist[gray]++;
  }

  const expected = rgbCount / 256;
  let chiSquareSum = 0;
  for (let v = 0; v < 256; v++) {
    const diff = observed[v] - expected;
    chiSquareSum += (diff * diff) / (expected + 1e-10);
  }
  const chiScore = chiSquareSum / 255;
  const chiSuspicious = chiScore > 50;

  // 2. LSB balance / randomness (50% 0s & 1s indicates high LSB entropy)
  const onesRatio = lsbOnes / rgbCount;
  const lsbBalance = (1 - Math.abs(0.5 - onesRatio) * 2) * 100;
  const lsbSuspicious = lsbBalance > 96;

  // 3. Shannon entropy on grayscale histogram
  let entropy = 0;
  for (let v = 0; v < 256; v++) {
    if (grayHist[v] > 0) {
      const p = grayHist[v] / pixelCount;
      entropy -= p * Math.log2(p);
    }
  }
  const entropySuspicious = entropy < 7.3 || entropy > 7.9;

  const suspiciousCount =
    Number(chiSuspicious) + Number(lsbSuspicious) + Number(entropySuspicious);

  return {
    chiSquare: {
      score: chiScore,
      suspicious: chiSuspicious,
      message: chiSuspicious ? 'Suspicious pixel distribution' : 'Normal distribution',
    },
    lsb: {
      randomness: lsbBalance,
      suspicious: lsbSuspicious,
      message: lsbSuspicious ? 'High LSB uniformity (possible payload)' : 'Natural LSB pattern',
    },
    entropy: {
      value: entropy,
      expected: '7.30 – 7.90',
      suspicious: entropySuspicious,
      message: entropySuspicious ? 'Abnormal grayscale entropy' : 'Normal entropy range',
    },
    verdict:
      suspiciousCount >= 2
        ? 'Likely Contains Hidden Data'
        : 'No Obvious Steganography Detected',
    confidence: (suspiciousCount / 3) * 100,
    dimensions: { width: canvas.width, height: canvas.height },
  };
}
