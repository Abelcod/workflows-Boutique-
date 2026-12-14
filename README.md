# Bruktawit Boutique — Inventory & POS Manager

Offline-first bilingual (**English / Amharic**) boutique inventory and POS sales application in **ETB**, built with React, Vite, Tailwind CSS, Zustand, and Capacitor for Android.

## Features

- **Multi-Shop Inventory & POS:** Fast SKU generation, photo capture & compression, custom categories, custom sale-price numpad with cost/base warnings.
- **Bilingual Display (EN / አማርኛ):** Dual mode (English with subtle Amharic underneath) or Single mode (English-only or Amharic-only), formatted in **ETB**.
- **Admin & Sales Roles:** PIN-protected Admin mode; Sales mode hides supplier cost prices, profits, shop deletion, and backup controls.
- **Multi-Channel Sync & Approvals:** Sync between Admin and Sales devices via **Hotspot LAN**, **WhatsApp JSON**, or **Offline QR / Sync Code**, with pending stock-edit approval workflow and automatic rollback calculation.
- **On-Device Notifications:** Native Android status-bar notifications for scheduled sync reminders, Admin approval updates, and post-sale low/out-of-stock alerts, with sound, vibration, and quiet hours controls.

---

## Generating the Android APK via GitHub Actions

This repository includes an automated workflow (`.github/workflows/android-apk.yml`) that builds an installable Android APK in the cloud—no Android Studio required.

### 1. Push to GitHub

Push this project to your GitHub repository on the `main` branch:

```bash
git init
git add .
git commit -m "Initial commit: Bruktawit Boutique"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Download the Debug APK (Zero Setup)

1. Open your repository on GitHub and go to the **Actions** tab.
2. Click the latest **Build Android APK** run (or click **Run workflow** to trigger a manual build anytime).
3. Once it turns green (~3–4 minutes), scroll down to **Artifacts** and download **`BruktawitBoutique-v1.0.0-debug-apk`**.
4. Unzip the downloaded archive to get the `.apk` file, transfer it to your Android phone, tap it, allow **Install unknown apps** if prompted, and install.

### 3. Direct Phone Downloads via GitHub Releases (Recommended)

Push a version tag to automatically attach the `.apk` directly to a **GitHub Release** (no unzipping needed on your phone):

```bash
git tag v1.0.0
git push origin v1.0.0
```

Then open the **Releases** page of your GitHub repository directly on your Android phone and tap the `.apk` asset to download and install.

---

## Optional: Signed Release APK Setup

Every run always builds an installable **Debug APK**. If you also want a production-signed **Release APK**, create a signing keystore once and save 4 secrets in GitHub.

### Step 1: Generate a Keystore (Run Once Locally)

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore bruktawit-release.jks \
  -alias bruktawit \
  -keyalg RSA -keysize 2048 -validity 10000
```

> Keep `bruktawit-release.jks` and your passwords in a safe private backup. Never commit `.jks` or `.keystore` files to Git.

### Step 2: Convert Keystore to Base64

- **macOS / Linux:**
  ```bash
  base64 -w 0 bruktawit-release.jks > keystore.b64
  ```
- **Windows (PowerShell):**
  ```powershell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("bruktawit-release.jks")) | Set-Content keystore.b64
  ```

### Step 3: Add GitHub Repository Secrets

In GitHub, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret Name | Value |
| --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Entire contents of `keystore.b64` |
| `ANDROID_KEYSTORE_PASSWORD` | Your keystore password |
| `ANDROID_KEY_ALIAS` | `bruktawit` (or your chosen alias) |
| `ANDROID_KEY_PASSWORD` | Your key password |

The next workflow run will automatically produce both the Debug APK and the signed Release APK.

---

## Local Development

```bash
npm install
npm run dev
```

To sync web changes into the local Android project for Android Studio:

```bash
npm run build:android
```
