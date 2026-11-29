# STEGANOGRAM

**Client-Side Image & Audio Steganography Suite by 4bin (BROHUHA)**

Hide encrypted text, files, and audio payloads inside lossless media directly in your browser with zero server uploads, or run the Python PyQt6 desktop application locally.

- **Repository:** https://github.com/BROHUHA/STEGANOGRAPHY
- **Live Web App (Vercel):** https://steganography.vercel.app (update with your assigned Vercel domain if different)

---

## About

**STEGANOGRAM** combines password-based cryptography with steganography so confidential data is both encrypted and concealed inside ordinary PNG images or 16-bit PCM WAV audio files.

In the **Web App (`web/`)**, all pixel manipulation, audio sample encoding, and cryptographic operations run 100% client-side using the Web Crypto API, HTML5 Canvas, and Web Audio API. No files, images, or passwords ever leave your device.

---

## Features

### 01. Image Encryption & File-in-Image
- **Text or File Payloads:** Hide plain text messages or any small file (`.txt`, `.pdf`, `.zip`, images) inside a cover image.
- **Steganography Algorithms:**
  - `LSB` (Least Significant Bit) — High capacity, fast, 3 bits per pixel.
  - `LSB Match` — Histogram-preserving (+/-1 parity matching) to resist Chi-Square detection.
  - `PVD Edge` — Pixel Value Differencing for contrast-adaptive embedding.
- **Cryptography:** `PBKDF2-SHA256` (100,000 iterations, 16-byte random salt) + `Fernet` (`AES-128-CBC + HMAC-SHA256`).
- **Quality & Capacity:** Real-time capacity meter, password strength indicator, and PSNR quality readout.

### 02. Decryption & Extraction
- Extracts hidden payloads from lossless PNGs and verifies the password + HMAC signature.
- Automatically detects whether the hidden payload is plain text (copy / `.txt` export) or a hidden file (direct file download).

### 03. Steganalysis
- **Chi-Square Distribution:** Detects abnormal RGB byte uniformity.
- **LSB Uniformity:** Measures 0/1 bit balance in the least-significant-bit plane.
- **Shannon Entropy:** Compares grayscale entropy against natural image ranges (`7.30 - 7.90`).

### 04. Batch Processing
- Embeds the same encrypted message across multiple images with a fresh salt per image and exports a single `stegnogram_batch.zip` archive.

### 05. Audio Steganography (`.WAV`)
- Accepts `.wav`, `.mp3`, `.m4a`, or `.ogg` cover audio, embeds encrypted bits into 16-bit PCM sample LSBs, and exports a lossless `.wav` file.
- Direct bit-exact RIFF/WAVE decoding for extraction.

---

## Transmission & Security Guidelines

- **Keep Files Lossless:** Always export and share encoded images as `.png` and encoded audio as `.wav`.
- **Safe Channels:** AirDrop, Nearby Share, Google Drive, iCloud Drive, Email attachments, or USB transfer.
- **Messaging Apps (WhatsApp / Telegram):** Always send as a **Document / File** rather than a Photo or Voice Note—standard media compression re-encodes pixels/audio and destroys hidden bits.

---

## Getting Started

### Web App (React + TypeScript + Vite)

```bash
git clone https://github.com/BROHUHA/STEGANOGRAPHY.git
cd STEGANOGRAPHY/web
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

### Vercel Deployment
1. Import `BROHUHA/STEGANOGRAPHY` in Vercel.
2. Set **Root Directory** to `web`.
3. Leave Build (`npm run build`) and Output (`dist`) as Vite defaults and deploy.

### Python Desktop App (PyQt6)

```bash
pip install -r requirements.txt
python main.py
```

Encrypted images from the desktop app are saved to your `Downloads` folder (configured in `config.py`).

---

## Project Structure

```text
STEGANOGRAPHY/
├── web/                        # Cross-platform Web App (React, TypeScript, Tailwind)
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── og-cover.png        # Social media Open Graph cover
│   │   └── robots.txt
│   ├── src/
│   │   ├── components/         # DropZone, GuideModal
│   │   ├── hooks/              # useCurtainScroll
│   │   ├── lib/                # crypto, steganography, steganalysis, audioStego, filePayload
│   │   └── views/              # EncryptView, DecryptView, AnalysisView, BatchView, AudioView
│   └── vercel.json
├── core/                       # Python core modules
│   ├── encryption.py
│   ├── steganography.py
│   └── steganalysis.py
├── gui/                        # Python PyQt6 desktop UI
├── config.py
├── main.py
├── requirements.txt
├── implimentation.md
├── LICENSE.md
└── README.md
```

---

## License

MIT License — see [LICENSE.md](LICENSE.md) for details.
