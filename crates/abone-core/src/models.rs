use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Fatura döngüsü (abonelik yenileme periyodu)
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BillingCycle {
    Weekly,
    Monthly,
    Quarterly,
    Yearly,
    CustomDays(u32),
}

impl BillingCycle {
    pub fn label_tr(&self) -> String {
        match self {
            BillingCycle::Weekly => "Haftalık".to_string(),
            BillingCycle::Monthly => "Aylık".to_string(),
            BillingCycle::Quarterly => "3 Aylık".to_string(),
            BillingCycle::Yearly => "Yıllık".to_string(),
            BillingCycle::CustomDays(d) => format!("{d} Günde Bir"),
        }
    }

    /// Aylık eşdeğer çarpanı (örn: yıllık / 12, haftalık * 4.33)
    pub fn monthly_factor(&self) -> f64 {
        match self {
            BillingCycle::Weekly => 52.0 / 12.0,
            BillingCycle::Monthly => 1.0,
            BillingCycle::Quarterly => 1.0 / 3.0,
            BillingCycle::Yearly => 1.0 / 12.0,
            BillingCycle::CustomDays(d) => {
                if *d == 0 {
                    1.0
                } else {
                    30.4375 / (*d as f64)
                }
            }
        }
    }
}

/// Ödeme yöntemi türü (kart veya online ödeme sistemi görseli için)
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum PaymentMethodType {
    /// Kredi Kartı (Visa / Mastercard / Troy)
    CreditCard,
    /// Banka Kartı
    DebitCard,
    /// Papara
    Papara,
    /// Paycell
    Paycell,
    /// Nays
    Nays,
    /// Tosla
    Tosla,
    /// Apple Pay / App Store
    ApplePay,
    /// Google Play
    GooglePlay,
    /// Havale / EFT / Otomatik Talimat
    BankTransfer,
    /// Diğer Online Ödeme
    OnlineOther,
}

impl PaymentMethodType {
    pub fn label_tr(&self) -> &'static str {
        match self {
            PaymentMethodType::CreditCard => "Kredi Kartı",
            PaymentMethodType::DebitCard => "Banka Kartı",
            PaymentMethodType::Papara => "Papara",
            PaymentMethodType::Paycell => "Paycell",
            PaymentMethodType::Nays => "Nays",
            PaymentMethodType::Tosla => "Tosla",
            PaymentMethodType::ApplePay => "Apple Pay / App Store",
            PaymentMethodType::GooglePlay => "Google Play",
            PaymentMethodType::BankTransfer => "Havale / EFT",
            PaymentMethodType::OnlineOther => "Online Ödeme",
        }
    }

    pub fn is_card(&self) -> bool {
        matches!(self, PaymentMethodType::CreditCard | PaymentMethodType::DebitCard)
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct PaymentMethod {
    pub method_type: PaymentMethodType,
    /// Kullanıcının isteğe bağlı etiketi (ör. "Garanti Bonus **** 4512" veya "Papara Sanal Kart")
    pub label: String,
    /// Kartın son 4 hanesi (opsiyonel)
    pub last_four: Option<String>,
}

/// Kampanya bilgisi (ör. "3 ay boyunca 20 TL, sonra 149.99 TL")
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Campaign {
    /// Kampanya aktif mi?
    pub enabled: bool,
    /// Kampanya dönemi boyunca ödenecek tutar
    pub promo_price: f64,
    /// Kampanyanın kaç fatura dönemi (veya ay) süreceği
    pub duration_cycles: u32,
    /// Kampanyanın başlangıç tarihi (genellikle aboneliğin başlangıcı)
    pub start_date: NaiveDate,
    /// Kampanya açıklaması (ör. "İlk 3 ay %70 indirim")
    pub note: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Category {
    Entertainment, // Dizi / Film / Müzik
    Productivity,  // Yazılım / Bulut / Yapay Zeka
    Gaming,        // Oyun
    Telecom,       // İnternet / Telefon
    Shopping,      // E-Ticaret / Teslimat
    Fitness,       // Spor / Sağlık
    Education,     // Eğitim
    Other,         // Diğer
}

impl Category {
    pub fn label_tr(&self) -> &'static str {
        match self {
            Category::Entertainment => "Eğlence & Medya",
            Category::Productivity => "Yazılım & Bulut",
            Category::Gaming => "Oyun",
            Category::Telecom => "İnternet & Hat",
            Category::Shopping => "Alışveriş & Kargo",
            Category::Fitness => "Spor & Sağlık",
            Category::Education => "Eğitim",
            Category::Other => "Diğer",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Subscription {
    pub id: Uuid,
    pub name: String,
    pub category: Category,
    /// Normal (kampanya dışı) dönem fiyatı
    pub price: f64,
    /// Para birimi (varsayılan "TRY")
    pub currency: String,
    /// Fatura döngüsü
    pub billing_cycle: BillingCycle,
    /// Aboneliğin başladığı tarih (kullanıcı seçer)
    pub start_date: NaiveDate,
    /// Ödeme yöntemi
    pub payment_method: PaymentMethod,
    /// Kampanya ayarı
    pub campaign: Option<Campaign>,
    /// Ödeme gününden kaç gün önce bildirim gönderilsin
    pub notify_days_before: u32,
    /// Aktif mi (duraklatılan abonelikler için false)
    pub active: bool,
    /// Şablon kimliği veya renk kodu
    pub color_hex: String,
    /// Notlar
    pub notes: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct ExchangeRates {
    pub usd_to_try: f64,
    pub eur_to_try: f64,
}

impl Default for ExchangeRates {
    fn default() -> Self {
        Self {
            usd_to_try: 35.0,
            eur_to_try: 38.0,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AppSettings {
    pub default_currency: String,
    pub notifications_enabled: bool,
    pub default_notify_days_before: u32,
    pub minimize_to_tray: bool,
    pub theme: String, // "dark" | "light"
    #[serde(default)]
    pub monthly_budget: Option<f64>,
    #[serde(default)]
    pub exchange_rates: ExchangeRates,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            default_currency: "TRY".to_string(),
            notifications_enabled: true,
            default_notify_days_before: 2,
            minimize_to_tray: true,
            theme: "dark".to_string(),
            monthly_budget: None,
            exchange_rates: ExchangeRates::default(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct AppData {
    pub version: u32,
    pub subscriptions: Vec<Subscription>,
    pub settings: AppSettings,
}

impl AppData {
    pub fn new() -> Self {
        Self {
            version: 1,
            subscriptions: Vec::new(),
            settings: AppSettings::default(),
        }
    }
}

/// Türkiye'deki popüler servisler için hazır şablon
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ServiceTemplate {
    pub id: &'static str,
    pub name: &'static str,
    pub category: Category,
    pub suggested_price: f64,
    pub currency: &'static str,
    pub billing_cycle: BillingCycle,
    pub color_hex: &'static str,
    pub description_tr: &'static str,
    pub default_campaign: Option<TemplateCampaign>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TemplateCampaign {
    pub promo_price: f64,
    pub duration_cycles: u32,
    pub note: &'static str,
}
