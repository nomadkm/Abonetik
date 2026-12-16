<div align="center">

<img src="ui/logo.png" alt="Abonetik Logo" width="96" height="96" />

# Abonetik

**Account-free, local-first subscription tracker for Windows & Android — built with Rust & Tauri v2.**

🇺🇸 **English** | [🇹🇷 Türkçe](README.tr.md)

[![Version](https://img.shields.io/badge/version-1.1.0-2563eb?style=for-the-badge)](https://github.com/nomadkm/Abonetik/releases/latest)
[![Rust](https://img.shields.io/badge/Rust-2024_Edition-000000?style=for-the-badge&logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![Tauri](https://img.shields.io/badge/Tauri-v2-24C8D8?style=for-the-badge&logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Windows](https://img.shields.io/badge/Windows-x64-0078D6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/nomadkm/Abonetik/releases/latest)
[![Android](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/nomadkm/Abonetik/releases/latest)
[![GitHub](https://img.shields.io/badge/GitHub-nomadkm%2FAbonetik-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/nomadkm/Abonetik)

</div>

---

## Overview

**Abonetik** lets you track all your recurring subscriptions in one place without creating an account or sending your personal data to any cloud server. Everything stays locally on your device, and you can seamlessly transfer your subscriptions between PC and Android using compressed QR codes or JSON backups.

## Features

- **Local-First & Account-Free**: All data is stored locally on your device (`abonetik_data.json`). Zero telemetry, zero sign-up.
- **PC ↔ Android QR Transfer**: Compresses your subscription list with `deflate` + Base64 and splits it into multi-part QR codes (`ABONE1:...`) that can be scanned directly from the Android camera or pasted as text.
- **JSON Backup & Native Android Share**: Export directly to `Download/Abonetik` on Android (via `MediaStore.Downloads`) or share via the native Android share sheet (`FileProvider`).
- **Live & Secure FX Rates**: Automatically fetches USD/TRY and EUR/TRY rates on startup via `https://api.frankfurter.dev` using `rustls` TLS verification, strict timeouts, and range validation.
- **GitHub Auto-Updater**: Checks GitHub Releases on launch and prompts inside the app to download and install new `.exe` or `.apk` updates from trusted GitHub URLs.
- **Campaign & Date Math**: Supports custom start dates with end-of-month clamping (e.g., Jan 31 → Feb 28) and promotional pricing (e.g., *"20 TRY for the first 3 months, then 150 TRY"*).
- **Payment Method Visuals**: Custom SVG visuals for Credit Cards, Debit Cards (TROY), Papara, Paycell, Nays, Tosla, Apple Pay, Google Play, and Bank Transfer.
- **Interactive Donut Chart, Calendar & Budget**: Hoverable SVG spending chart, monthly payment calendar, and monthly budget limit progress bar.
- **System Tray & Background Notifications**: Minimize to tray with periodic checks on Windows, plus `WorkManager` background reminders on Android.
- **Turkish Service Templates**: 19 ready-to-use templates for popular services in Turkey (Netflix, Spotify, YouTube Premium, BluTV/Max, Exxen, GAİN, TOD, Amazon Prime, Hepsiburada Premium, Trendyol Plus, TurkNet, Turkcell, Vodafone, etc.).

## Download

Grab the latest pre-built binaries from the [Releases](https://github.com/nomadkm/Abonetik/releases/latest) page or the `releases/` folder:
- **Windows**: `Abonetik.exe`
- **Android**: `Abonetik.apk` (Signed Release APK)

## Build from Source

```bash
# Run core unit tests
cargo test -p abone-core

# Run Windows desktop app
cargo run -p abonetik

# Build Release .exe
cargo build --release -p abonetik

# Build Signed Android APK
cargo tauri android build --apk --target aarch64
```
