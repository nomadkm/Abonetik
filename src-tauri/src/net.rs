use std::time::Duration;

use abone_core::models::ExchangeRates;
use reqwest::{redirect::Policy, Client};
use serde::{Deserialize, Serialize};

const RATES_URL: &str = "https://api.frankfurter.dev/v1/latest?base=TRY&symbols=USD,EUR";
const GITHUB_LATEST_URL: &str = "https://api.github.com/repos/nomadkm/Abonetik/releases/latest";

#[derive(Debug, Deserialize)]
struct FrankfurterResp {
    rates: FrankfurterRates,
}

#[derive(Debug, Deserialize)]
struct FrankfurterRates {
    #[serde(rename = "USD")]
    usd: Option<f64>,
    #[serde(rename = "EUR")]
    eur: Option<f64>,
}

#[derive(Debug, Deserialize)]
struct GhRelease {
    tag_name: String,
    body: Option<String>,
    assets: Vec<GhAsset>,
}

#[derive(Debug, Deserialize)]
struct GhAsset {
    name: String,
    browser_download_url: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct UpdateInfo {
    pub available: bool,
    pub current_version: String,
    pub latest_version: String,
    pub notes: String,
    pub download_url: Option<String>,
    pub asset_name: Option<String>,
}

fn build_strict_client(allow_redirects: bool) -> Result<Client, String> {
    let policy = if allow_redirects {
        Policy::limited(4)
    } else {
        Policy::none()
    };
    Client::builder()
        .https_only(true)
        .redirect(policy)
        .connect_timeout(Duration::from_secs(4))
        .timeout(Duration::from_secs(10))
        .user_agent(concat!("Abonetik/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())
}

/// Frankfurter (ECB) üzerinden güvenli HTTPS ile USD/TRY ve EUR/TRY kurlarını çeker.
pub async fn fetch_live_rates() -> Result<ExchangeRates, String> {
    let client = build_strict_client(false)?;
    let resp = client
        .get(RATES_URL)
        .send()
        .await
        .map_err(|e| format!("Kur sunucusuna ulaşılamadı: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("Kur sunucusu hata döndürdü: {}", resp.status()));
    }

    let parsed: FrankfurterResp = resp
        .json()
        .await
        .map_err(|e| format!("Kur verisi okunamadı: {e}"))?;

    let inv_usd = parsed.rates.usd.ok_or("USD kuru bulunamadı")?;
    let inv_eur = parsed.rates.eur.ok_or("EUR kuru bulunamadı")?;

    if !inv_usd.is_finite() || inv_usd <= 0.0 || !inv_eur.is_finite() || inv_eur <= 0.0 {
        return Err("Geçersiz kur değeri alındı.".to_string());
    }

    let usd_to_try = ((1.0 / inv_usd) * 100.0).round() / 100.0;
    let eur_to_try = ((1.0 / inv_eur) * 100.0).round() / 100.0;

    // Anormal / manipüle edilmiş değerlere karşı aralık kontrolü
    if !(1.0..=1000.0).contains(&usd_to_try) || !(1.0..=1000.0).contains(&eur_to_try) {
        return Err("Kur değeri güvenlik aralığının dışında.".to_string());
    }

    Ok(ExchangeRates {
        usd_to_try,
        eur_to_try,
    })
}

fn parse_semver(v: &str) -> (u64, u64, u64) {
    let clean = v.trim().trim_start_matches('v').trim_start_matches('V');
    let mut parts = clean.split('.').map(|p| {
        p.chars()
            .take_while(|c| c.is_ascii_digit())
            .collect::<String>()
            .parse::<u64>()
            .unwrap_or(0)
    });
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

pub fn is_trusted_github_url(url: &str) -> bool {
    url.starts_with("https://github.com/nomadkm/Abonetik/")
        || url.starts_with("https://objects.githubusercontent.com/")
        || url.starts_with("https://release-assets.githubusercontent.com/")
}

/// GitHub Releases API üzerinden yeni sürüm kontrolü yapar.
pub async fn check_github_update() -> Result<UpdateInfo, String> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let client = build_strict_client(false)?;
    let resp = client
        .get(GITHUB_LATEST_URL)
        .send()
        .await
        .map_err(|e| format!("Güncelleme sunucusuna ulaşılamadı: {e}"))?;

    if !resp.status().is_success() {
        return Ok(UpdateInfo {
            available: false,
            current_version: current.clone(),
            latest_version: current,
            notes: String::new(),
            download_url: None,
            asset_name: None,
        });
    }

    let rel: GhRelease = resp
        .json()
        .await
        .map_err(|e| format!("Sürüm bilgisi ayrıştırılamadı: {e}"))?;

    let latest_clean = rel.tag_name.trim_start_matches('v').to_string();
    let available = parse_semver(&latest_clean) > parse_semver(&current);

    let target_ext = if cfg!(target_os = "android") {
        ".apk"
    } else {
        ".exe"
    };

    let matched_asset = rel
        .assets
        .into_iter()
        .find(|a| a.name.to_lowercase().ends_with(target_ext) && is_trusted_github_url(&a.browser_download_url));

    Ok(UpdateInfo {
        available,
        current_version: current,
        latest_version: latest_clean,
        notes: rel.body.unwrap_or_default(),
        download_url: matched_asset.as_ref().map(|a| a.browser_download_url.clone()),
        asset_name: matched_asset.map(|a| a.name),
    })
}

/// Güvenilir GitHub asset URL'inden güncelleme dosyasını bayt olarak indirir (maks 200 MB).
pub async fn download_trusted_asset(url: &str) -> Result<Vec<u8>, String> {
    if !is_trusted_github_url(url) {
        return Err("Güvenilmeyen indirme adresi engellendi.".to_string());
    }

    let client = Client::builder()
        .https_only(true)
        .redirect(Policy::limited(5))
        .connect_timeout(Duration::from_secs(5))
        .timeout(Duration::from_secs(120))
        .user_agent(concat!("Abonetik/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("Güncelleme indirilemedi: {e}"))?;

    if !resp.status().is_success() {
        return Err(format!("İndirme hatası: {}", resp.status()));
    }

    if let Some(len) = resp.content_length() {
        if len > 200 * 1024 * 1024 {
            return Err("Dosya boyutu güvenlik sınırını aşıyor.".to_string());
        }
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("Dosya okunamadı: {e}"))?;
    Ok(bytes.to_vec())
}
