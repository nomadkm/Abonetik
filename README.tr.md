<div align="center">

<img src="ui/logo.png" alt="Abonetik Logo" width="96" height="96" />

# Abonetik

**Hesap istemeyen, veriyi cihazda tutan, Rust & Tauri v2 tabanlı Windows ve Android abonelik takip uygulaması.**

[🇺🇸 English](README.md) | 🇹🇷 **Türkçe**

[![Sürüm](https://img.shields.io/badge/sürüm-1.1.0-2563eb?style=for-the-badge)](https://github.com/nomadkm/Abonetik/releases/latest)
[![Rust](https://img.shields.io/badge/Rust-2024_Edition-000000?style=for-the-badge&logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![Tauri](https://img.shields.io/badge/Tauri-v2-24C8D8?style=for-the-badge&logo=tauri&logoColor=white)](https://v2.tauri.app/)
[![Windows](https://img.shields.io/badge/Windows-x64-0078D6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/nomadkm/Abonetik/releases/latest)
[![Android](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/nomadkm/Abonetik/releases/latest)
[![GitHub](https://img.shields.io/badge/GitHub-nomadkm%2FAbonetik-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/nomadkm/Abonetik)

</div>

---

## Genel Bakış

**Abonetik**, tüm aboneliklerinizi hesap açmadan ve verilerinizi hiçbir bulut sunucusuna göndermeden tek bir yerden yönetmenizi sağlar. Veriler yalnızca kendi cihazınızda saklanır; PC ve Android arasında sıkıştırılmış QR kodlar veya JSON yedekleriyle anında veri aktarımı yapabilirsiniz.

## Özellikler

- **Hesapsız & Yerel Depolama**: Tüm veriler cihazınızda (`abonetik_data.json`) tutulur.
- **PC ↔ Android QR Aktarımı**: Abonelik listenizi `deflate` + Base64 ile sıkıştırıp çoklu QR parçalarına (`ABONE1:...`) böler; Android kamerasıyla doğrudan okutabilirsiniz.
- **JSON Yedekleme & Yerel Paylaşım**: Android'de `MediaStore.Downloads` ile doğrudan `Download/Abonetik` klasörüne kaydeder veya yerel Android paylaşım menüsünü (`FileProvider`) açar.
- **Güvenli Canlı Döviz Kurları**: Her açılışta `https://api.frankfurter.dev` üzerinden `rustls` TLS doğrulaması ve aralık kontrolüyle USD/TRY ve EUR/TRY kurlarını otomatik çeker.
- **GitHub Otomatik Güncelleme**: Açılışta GitHub Releases üzerinden yeni sürüm kontrolü yapar ve uygulama içinde *"Güncelleme yüklensin mi?"* ekranı sunar.
- **Kampanya & Tarih Hesaplama**: Farklı başlangıç tarihleri, ay sonu koruması (31 Ocak → 28 Şubat) ve *"İlk 3 ay 20 TL, sonra 150 TL"* gibi kampanya dönemleri.
- **Ödeme Yöntemi Görselleri**: Kredi Kartı, Banka Kartı (TROY), Papara, Paycell, Nays, Tosla, Apple Pay, Google Play ve Havale/EFT için özel SVG görseller.
- **İnteraktif Pasta Tablosu, Takvim & Bütçe**: Üzerine gelince vurgulanan SVG pasta grafiği, aylık ödeme takvimi ve bütçe limiti ilerleme çubuğu.
- **Sistem Tepsisi & Bildirimler**: Windows'ta sistem tepsisinde çalışma ve bildirim; Android'de `WorkManager` ile arka plan hatırlatıcıları.
- **Türkiye Hazır Şablonları**: Netflix, Spotify, YouTube Premium, BluTV/Max, Exxen, GAİN, TOD, Amazon Prime, Hepsiburada Premium, Trendyol Plus, TurkNet, Turkcell, Vodafone, Türk Telekom ve daha fazlası.

## İndir

Hazır derlenmiş dosyaları [Releases](https://github.com/nomadkm/Abonetik/releases/latest) sayfasından veya `releases/` klasöründen indirebilirsiniz:
- **Windows**: `Abonetik.exe`
- **Android**: `Abonetik.apk` (İmzalı Release APK)

## Kaynak Koddan Derleme

```bash
# Çekirdek testlerini çalıştır
cargo test -p abone-core

# Masaüstü uygulamasını çalıştır
cargo run -p abonetik

# Release .exe derle
cargo build --release -p abonetik

# İmzalı Android APK derle
cargo tauri android build --apk --target aarch64
```
