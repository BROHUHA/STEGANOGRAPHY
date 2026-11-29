# Cross-Platform App & UI Modernization Plan

This document outlines how to convert **Steganography Pro** into a modern **Web App**, **Desktop App** (Windows/macOS/Linux), and **Mobile App** (Android/iOS), with **UI modernization as the top priority**.

---

## 1. Can It Work as a Web, Desktop, and Mobile App?

**Yes.** The current app is built with **PyQt6** (desktop-only) and Python libraries (`opencv-python`, `numpy`, `scipy`, `cryptography`, `Pillow`).

- **As a Web App:** Yes — it works very well as a web app, either:
  1. **100% Client-Side (Recommended):** Image pixel manipulation runs in the browser via HTML5 `<canvas>` (`ImageData` RGBA array), and encryption runs via the native **Web Crypto API**. Images and passwords **never leave the user's device**, and the app works offline as a **PWA (Progressive Web App)**.
  2. **Python Backend + Web Frontend:** Keep `core/` (`steganography.py`, `encryption.py`, `steganalysis.py`) behind a **FastAPI** server and build a modern web UI on top.
- **As a Mobile App (Android & iOS):** Yes — wrapping the modern web UI with **Capacitor** (or building with **Flutter**) gives a native installable app with access to the device gallery, camera, native Share Sheet, and saving directly to the device's `Downloads` / Photos folder.
- **As a Desktop App (Windows, macOS, Linux):** Yes — wrapping the same web UI with **Tauri** (lightweight, ~10 MB) or **Electron** produces a native desktop app with drag-and-drop and direct `Downloads` folder saving.

---

## 2. Architecture Options Comparison

| Criteria | Option A: React / Next.js + PWA + Capacitor + Tauri *(Recommended)* | Option B: FastAPI (Python `core/`) + React/Next.js | Option C: Flutter (Dart) |
| :--- | :--- | :--- | :--- |
| **Web App** | Native, fast, works offline (PWA) | Requires hosting a Python server | Works (CanvasKit, heavier bundle) |
| **Desktop App** | Tauri / Electron (same codebase) | Tauri sidecar or `pywebview` | Native Windows/macOS/Linux |
| **Mobile App** | Capacitor → Android & iOS (same codebase) | Needs internet/API or heavy Python mobile bridge | Native Android & iOS |
| **Privacy** | **100% on-device** (no image upload) | Images uploaded to server (if hosted) | **100% on-device** |
| **UI Quality** | Best-in-class (Tailwind CSS + shadcn/ui + Framer Motion) | Best-in-class | Very good (Material 3 / Cupertino) |
| **Code Reuse** | **1 UI codebase** for Web + Mobile + Desktop | Reuses existing Python `core/` | 1 codebase, but full Dart rewrite |

### Recommendation
Choose **Option A (React / Next.js + Tailwind CSS + shadcn/ui)** with:
- **PWA** for instant Web App + offline support
- **Capacitor** for Android & iOS mobile apps
- **Tauri** for Windows/macOS/Linux desktop apps

---

## 3. UI / UX Modernization Plan (Priority)

The current PyQt6 UI (`gui/main_window.py`) uses a fixed `1280×800` window, a `240px` left sidebar, and a light-only Windows 11 theme (`#F3F3F3`). To make it feel like a modern flagship app across **Desktop, Tablet, and Mobile**, the UI should be redesigned around these principles:

### A. Responsive Navigation & Layout
- **Desktop (`>= 768px`):** Collapsible sleek sidebar + top bar with Theme Toggle (Dark/Light) and quick stats.
- **Mobile (`< 768px`):** Sticky **Bottom Navigation Bar** with 4 tabs (`Encrypt`, `Decrypt`, `Analyze`, `Batch`) and thumb-friendly action buttons.
- **Visual Language:** Modern dark-first security aesthetic (deep slate/zinc surfaces, subtle borders, glassmorphic preview cards, smooth transitions, crisp typography like `Inter` / `Geist`).

### B. Screen-by-Screen UI Upgrades
1. **Encrypt Screen (`EncryptWidget` replacement):**
   - **Drag-and-Drop + Mobile Picker:** Tap to pick from Gallery/Files or drop an image, with instant thumbnail preview and image dimensions.
   - **Live Capacity Meter:** Progress bar showing exact character/byte capacity used as the user types their secret message (based on `width × height × 3` bits for LSB).
   - **Password Strength & Visibility Toggle:** Real-time strength meter + show/hide eye icon.
   - **Algorithm Selector Cards:** Visual cards for `LSB` (Standard), `LSB Matching` (Histogram Preserved), and `PVD` (Advanced) with short badges explaining speed vs. stealth.
   - **Result Sheet:** Displays PSNR quality score, file size, one-tap **Save to Downloads**, and **Share** (on mobile).
2. **Decrypt Screen (`DecryptWidget` replacement):**
   - **Auto-Detect & Preview:** Drop/select a PNG image, enter password, and reveal the hidden message in a clean copyable card.
   - **Quick Actions:** One-tap **Copy to Clipboard** and **Export as `.txt`**.
3. **Steganalysis Dashboard (`AnalysisWidget` replacement):**
   - Replace plain text output with **visual metric cards & gauges**:
     - **Chi-Square Score** gauge (`suspicious > 50`)
     - **LSB Randomness %** bar (`suspicious > 45%`)
     - **Shannon Entropy** range indicator (`7.3 – 7.9` normal band)
     - **Overall Verdict Banner** (`Clean` vs `Likely Contains Hidden Data` with confidence percentage).
4. **Batch Processing (`BatchWidget` replacement):**
   - Multi-image queue with per-image status pills (`Pending`, `Encoding`, `Done`, `Error`), overall progress bar, and **Download All as ZIP** (Web/Desktop) or batch save to `Downloads`.

---

## 4. Core Logic & Compatibility Notes

To ensure the new app works seamlessly and remains compatible with images created by the existing Python version:

1. **Encryption Format (`core/encryption.py`):**
   - Current implementation uses `PBKDF2HMAC` (SHA-256, `100,000` iterations, `16-byte` random salt) + `Fernet` (AES-128-CBC + HMAC-SHA256), encoded as `base64(salt + fernet_token)`.
   - In the Web/JS version, implement the exact same `PBKDF2` + `Fernet` format using the Web Crypto API (`crypto.subtle`) so **images encrypted in the old desktop app can be decrypted in the new Web/Mobile app and vice versa**.
2. **Steganography (`core/steganography.py`):**
   - Current encoding appends `"<<<END>>>"` and embeds 8-bit characters into RGB channels, saving as **lossless PNG** (`cv2.IMWRITE_PNG_COMPRESSION, 0`).
   - **Important for Mobile & Web:** Lossy formats (JPEG/WebP) or messaging apps that compress photos (WhatsApp/iMessage standard photo send) will **destroy hidden LSB data**. The UI should always export lossless **PNG** and display a brief reminder when sharing on mobile (*"Send as File/Document to preserve hidden data"*).
   - **Performance & Bug Fix Opportunity:** The current Python `decode_message` iterates pixel-by-pixel in nested loops and only reads `LSB` (`& 1`). Moving to typed arrays (`Uint8ClampedArray` in JS or vectorized NumPy in Python) will make encoding/decoding **10–50× faster** on large phone photos (12MP–48MP).
3. **Output Location:**
   - **Web App:** Browser downloads directly to the user's `Downloads` folder.
   - **Desktop (Tauri/Electron):** Saves directly to the OS `Downloads` directory (`app.getPath('downloads')`).
   - **Mobile (Capacitor):** Uses `@capacitor/filesystem` (`Directory.Documents` or `Downloads` on Android) + `@capacitor/share` for native sharing.

---

## 5. Recommended Tech Stack

- **Frontend / UI:** Next.js (App Router, static export) or Vite + React + TypeScript
- **Styling & Components:** Tailwind CSS + `shadcn/ui` + `lucide-react` icons
- **Image & Crypto Engine (Client-Side):**
  - HTML5 Canvas `ImageData` (`Uint8ClampedArray`) for LSB / LSB-Matching / PVD + Steganalysis
  - Web Crypto API (`crypto.subtle`) for PBKDF2 + AES/Fernet
  - `jszip` for Batch Processing ZIP downloads
- **Web / Offline:** `next-pwa` or `vite-plugin-pwa`
- **Mobile Wrapper:** Capacitor (`@capacitor/android`, `@capacitor/ios`, `@capacitor/filesystem`, `@capacitor/share`)
- **Desktop Wrapper:** Tauri v2 (or Electron)

---

## 6. Phased Implementation Roadmap

### Phase 1: UI Design & Web App MVP (Priority)
- Scaffold the React/Next.js + Tailwind + `shadcn/ui` project in a `/web` (or `/app`) directory.
- Build the responsive shell (Desktop sidebar + Mobile bottom nav + Dark/Light mode).
- Build all 4 redesigned screens (`Encrypt`, `Decrypt`, `Steganalysis`, `Batch`) with mock/initial handlers.

### Phase 2: Client-Side Steganography & Crypto Engine
- Port `PasswordEncryption` (PBKDF2 + Fernet compatible) to TypeScript using Web Crypto API.
- Port `Steganography` (`LSB`, `LSB_MATCH`, `PVD` + `"<<<END>>>"` delimiter) using `Uint8ClampedArray` on `<canvas>`.
- Port `Steganalysis` (`chi_square_test`, `lsb_analysis`, `entropy_analysis`, `full_analysis`) to TypeScript.
- Cross-test: Encrypt an image in the Python app and decrypt it in the Web App (and vice versa).

### Phase 3: PWA & Mobile App (Android / iOS)
- Configure PWA manifest & service worker so the Web App is installable and works offline.
- Initialize Capacitor (`npx cap init`), add Android/iOS platforms, and wire native file save (`Downloads`) and native Share Sheet.
- Test on mobile viewports and real devices (including high-res 12MP+ camera images).

### Phase 4: Desktop App (Windows / macOS / Linux)
- Wrap the static web build with **Tauri v2** (or Electron).
- Configure native `Downloads` folder saving and file-association / drag-and-drop support.
- Build installers (`.exe` / `.msi` for Windows, `.dmg` for macOS, `.AppImage` for Linux).
