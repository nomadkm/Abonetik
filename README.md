<div align="center">
  <img src="src-tauri/icons/128x128.png" alt="Abonetik Logo" width="110" />
  <h1>Abonetik</h1>
  <p><strong>Rust & Tauri Tabanlı, Ultra Hafif, Çapraz Platform (Windows & Android) Dijital Abonelik Yönetim Uygulaması</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Rust-1.80+-000000?style=for-the-badge&logo=rust&logoColor=white" alt="Rust" />
    <img src="https://img.shields.io/badge/Tauri-v2-24C8D8?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri v2" />
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20Android-0078D6?style=for-the-badge" alt="Platform" />
    <img src="https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="Frontend" />
  </p>
</div>

---

## 📖 Proje Hakkında

**Abonetik**, günümüzde giderek artan dijital servis aboneliklerinizi (video/müzik yayın platformları, bulut depolama hizmetleri, yazılım lisansları, oyun üyelikleri ve diğer düzenli ödemeler) tek bir merkezden takip etmenizi, toplam maliyetlerinizi analiz etmenizi ve yaklaşan yenileme tarihlerini kaçırmamanızı sağlayan modern bir finansal takip uygulamasıdır.

Piyasadaki benzer çözümlerin aksine **Abonetik**:
* **Bulut Bağımlılığı ve Hesap Zorunluluğu İçermez:** Verileriniz hiçbir uzak sunucuya gönderilmez; tamamen kendi cihazınızda yerel olarak saklanır ve işlenir.
* **Sıfır Ağır Frontend Çerçevesi:** React, Angular veya Vue gibi yüzlerce megabaytlık `node_modules` bağımlılıkları yerine saf **HTML5, CSS3 ve Vanilla JavaScript** (`ui/`) ile geliştirilmiştir. Bu sayede açılış süresi milisaniyelerle ölçülür ve RAM tüketimi minimum seviyede kalır.
* **Modüler Rust Çekirdeği (`abone-core`):** Tüm finansal hesaplamalar, tarih döngüleri, şablon yönetimi ve veri doğrulama işlemleri platformdan bağımsız saf bir Rust kütüphanesi içerisinde izole edilmiştir.

---

## ✨ Temel Özellikler

### 1. Hazır Abonelik Şablonları (`templates`)
* Popüler dijital platformlar için önceden yapılandırılmış servis şablonları sayesinde isim, kategori ve varsayılan periyot bilgilerini tek tek girmenize gerek kalmaz.
* Listeden servisi seçip güncel tutarı ve ödeme gününü girerek saniyeler içinde yeni abonelik kaydı oluşturabilirsiniz.

### 2. Akıllı Maliyet & Periyot Normalizasyonu (`calculator`)
* Haftalık, aylık, 3 aylık, 6 aylık veya yıllık gibi farklı faturalandırma döngülerine sahip tüm aboneliklerinizi ortak bir paydada normalize eder.
* **Anlık Maliyet Projeksiyonu:** Aylık ortalama yükünüzü, yıllık toplam harcamanızı ve yaklaşan dönemdeki net ödeme tutarlarınızı otomatik olarak hesaplar.
* **Tarih & Yenileme Takibi:** Bir sonraki fatura kesim tarihini ve ödeme gününe kalan süreyi dinamik olarak takip eder.

### 3. Yerel Bildirim ve Hatırlatıcı Sistemi
* İstenmeyen otomatik yenilemelerin ve sürpriz ekstrelerin önüne geçmek için ödeme tarihinden önce yerel sistem bildirimleri gönderir.
* **Çapraz Platform Bildirim Mimarisi:** Masaüstünde Windows bildirim merkezini (`tauri-plugin-notification`), Android tarafında ise yerel Kotlin köprüsü (`MainActivity.kt`) üzerinden Android bildirim kanallarını kullanır.

### 4. Yedekleme ve Veri Taşınabilirliği (`transfer`)
* Cihaz değişikliği veya format durumlarında verilerinizi kaybetmemeniz için tüm abonelik listenizi tek tıkla dışa aktarabilirsiniz (Export).
* Dışa aktarılan yedek dosyalarını Windows ve Android cihazlarınız arasında kolayca içe aktararak (Import) verilerinizi senkronize tutabilirsiniz.

### 5. Çevrimdışı ve Yüksek Performanslı Depolama (`storage`)
* İnternet bağlantısına ihtiyaç duymadan %100 çevrimdışı çalışır.
* Rust'ın bellek güvenliği ve hızlı I/O performansı sayesinde binlerce kayıtlı abonelik arasında bile gecikmesiz filtreleme ve listeleme sunar.

---

## 🏗️ Sistem Mimarisi ve Dizin Yapısı

**Abonetik**, iş mantığını kullanıcı arayüzünden ve işletim sistemi katmanından tamamen ayıran **Cargo Workspace** mimarisi üzerine inşa edilmiştir:

```text
abonetik/
├── Cargo.toml                      # Rust Workspace kök yapılandırması
├── Cargo.lock                      # Bağımlılık sürüm kilidi
├── crates/
│   └── abone-core/                 # Platformdan bağımsız çekirdek Rust kütüphanesi
│       ├── Cargo.toml
│       └── src/
│           ├── lib.rs              # Kütüphane dışa aktarımları ve genel API
│           ├── models.rs           # Abonelik, periyot, kategori ve durum veri yapıları
│           ├── calculator.rs       # Maliyet normalizasyonu ve sonraki ödeme tarihi motoru
│           ├── storage.rs          # Yerel dosya sistemi okuma/yazma ve kalıcılık katmanı
│           ├── templates.rs        # Hazır dijital servis şablonları veritabanı
│           └── transfer.rs         # Veri serileştirme, doğrulama, içe/dışa aktarma motoru
├── src-tauri/                      # Tauri uygulama kabuğu ve yerel sistem entegrasyonları
│   ├── Cargo.toml                  # Tauri ve eklenti bağımlılıkları
│   ├── tauri.conf.json             # Pencere, paket kimliği ve derleme ayarları
│   ├── capabilities/
│   │   └── default.json            # Tauri güvenlik izinleri ve yetki sınırları
│   ├── src/
│   │   ├── main.rs                 # Masaüstü (Windows) giriş noktası
│   │   └── lib.rs                  # Frontend <-> Rust IPC komut köprüleri (invoke handlers)
│   └── gen/
│       └── android/                # Android Gradle projesi ve Kotlin uygulama katmanı
│           └── app/src/main/java/com/abonetik/app/
│               └── MainActivity.kt # Android WebView ve yerel bildirim/sistem köprüsü
└── ui/                             # Sıfır bağımlılıklı kullanıcı arayüzü katmanı
    ├── index.html                  # Ana uygulama iskeleti ve modal yapıları
    ├── styles.css                  # Responsive (masaüstü & mobil uyumlu) modern tasarım
    ├── app.js                      # Durum yönetimi, Tauri IPC çağrıları ve DOM kontrolü
    ├── icons.js                    # Özel vektör ikon kütüphanesi
    └── logo.png                    # Uygulama logosu
```

---

## 📥 Son Kullanıcı Kurulumu (İndir & Kullan)

Kaynak kodlarla uğraşmadan uygulamayı doğrudan cihazınıza kurmak için **[GitHub Releases](https://github.com/nomadkm/Abonetik/releases)** sayfasından en güncel sürümü (`v1.0.0`) indirebilirsiniz:

### 🪟 Windows Kurulumu
1. Releases sayfasındaki **Assets** bölümünden `.exe` (NSIS kurulum sihirbazı) veya `.msi` paketini indirin.
2. İndirilen dosyayı çalıştırarak kurulumu tamamlayın.
3. Başlat menüsünden veya masaüstü kısayolundan **Abonetik**'i başlatın.

### 🤖 Android Kurulumu
1. Releases sayfasındaki **Assets** bölümünden `.apk` dosyasını telefonunuza indirin.
2. İndirilen `.apk` dosyasına dokunun.
3. Android güvenlik uyarısı çıkarsa **Ayarlar -> Bu kaynaktan izin ver** seçeneğini etkinleştirip kurulumu onaylayın.

---

## 💻 Geliştirici Kurulumu ve Derleme Rehberi

Projeyi kendi bilgisayarınızda incelemek, geliştirmek veya kaynak koddan derlemek için aşağıdaki adımları izleyin.

### Ön Koşullar
* **Rust & Cargo:** [rustup.rs](https://rustup.rs/) üzerinden en güncel kararlı (stable) sürüm.
* **Tauri CLI:**
  ```bash
  cargo install tauri-cli
  ```
* **Windows Derlemesi İçin:** Microsoft C++ Build Tools ve WebView2 Runtime (Windows 10/11'de yerleşik gelir).
* **Android Derlemesi İçin:** Android Studio, Android SDK, Android NDK ve `JAVA_HOME` / `ANDROID_HOME` ortam değişkenlerinin tanımlı olması.

### 1. Depoyu Klonlayın
```bash
git clone https://github.com/nomadkm/Abonetik.git
cd Abonetik
```

### 2. Geliştirme Modunda Çalıştırın (Masaüstü)
Arayüzdeki (`ui/`) veya Rust çekirdeğindeki değişiklikleri anlık olarak test etmek için:
```bash
cargo tauri dev
```

### 3. Üretim (Release) Paketlerini Derleyin

* **Windows Kurulum Dosyası (.exe / .msi) Oluşturma:**
  ```bash
  cargo tauri build
  ```
  *Çıktı konumu:* `target/release/bundle/nsis/` ve `target/release/bundle/msi/`

* **Android Uygulama Paketi (.apk) Oluşturma:**
  ```bash
  cargo tauri android build
  ```
  *Çıktı konumu:* `target/aarch64-linux-android/release/` veya `src-tauri/gen/android/app/build/outputs/apk/`

---

## 🔒 Güvenlik ve Gizlilik

* **Tam Veri Mahremiyeti:** Abonetik hiçbir analitik aracı, telemetri servisi veya üçüncü taraf izleyici barındırmaz.
* **Yetki İzolasyonu:** Tauri v2'nin katı `capabilities` güvenlik modeli sayesinde arayüz katmanı yalnızca `src-tauri/capabilities/default.json` dosyasında açıkça izin verilen yerel komutlara erişebilir.
* **Açık Kaynak Şeffaflığı:** Tüm hesaplama ve depolama mantığı `crates/abone-core` altında açık olarak incelenebilir.

---

## 🤝 Katkıda Bulunma

Hata bildirimleri, yeni servis şablonu önerileri ve özellik talepleri için **Issues** sekmesini kullanabilir veya doğrudan **Pull Request** gönderebilirsiniz:

1. Depoyu forklayın (`Fork`).
2. Yeni bir özellik dalı oluşturun (`git checkout -b feature/yeni-ozellik`).
3. Değişikliklerinizi test edip commit edin (`git commit -m "feat: yeni özellik eklendi"`).
4. Dalınızı uzak depoya gönderin (`git push origin feature/yeni-ozellik`).
5. Bir Pull Request açın.

---

## 📄 Lisans

Bu proje açık kaynaklı olarak geliştirilmektedir. Kullanım ve dağıtım koşulları için depo içerisindeki lisans bilgilerine başvurabilirsiniz.
