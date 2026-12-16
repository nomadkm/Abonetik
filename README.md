# Abonetik

Hesap gerektirmeyen, veriyi tamamen cihazda tutan, **Rust + Tauri v2** tabanlı masaüstü (Windows) ve **Android** abonelik takip uygulaması.

## Özellikler
- **Yerel & Hesapsız**: Veriler cihazda `abonetik_data.json` olarak saklanır.
- **QR & Dosya Aktarımı**: PC ve Android arasında sıkıştırılmış çoklu-QR (`ABONE1:...`) veya JSON dosyası ile anında veri aktarımı.
- **Canlı Döviz Kurları**: Açılışta `api.frankfurter.dev` üzerinden `rustls` HTTPS doğrulamasıyla USD/TRY ve EUR/TRY kurlarını otomatik çeker.
- **Otomatik Güncelleme**: GitHub Releases üzerinden yeni sürüm kontrolü yapar ve uygulama içinde güncelleme onayı sunar.
- **Kampanya & Tarih Takibi**: Başlangıç tarihi seçimi, ay sonu taşma koruması ve *"3 ay 20 TL, sonra 150 TL"* gibi kampanya dönemleri.
- **Ödeme Yöntemi Görselleri**: Kredi Kartı, Banka Kartı (TROY), Papara, Paycell, Nays, Tosla, Apple Pay, Google Play, Havale/EFT için özel SVG görseller.
- **Pasta Tablosu, Takvim & Bütçe**: İnteraktif SVG pasta grafiği, aylık ödeme takvimi ve bütçe limiti ilerleme çubuğu.
- **Bildirim & Sistem Tepsisi**: Windows sistem tepsisi ve Android `WorkManager` arka plan ödeme hatırlatıcıları.

## Hazır Derlenmiş Dosyalar
- `releases/Abonetik.exe` (Windows x64)
- `releases/Abonetik.apk` (Android imzalı Release APK)

## Geliştirme
```bash
# Çekirdek testleri
cargo test -p abone-core

# Masaüstü çalıştırma
cargo run -p abonetik
```
