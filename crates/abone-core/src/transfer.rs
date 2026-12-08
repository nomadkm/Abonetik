use std::io::{Read, Write};

use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use flate2::{read::DeflateDecoder, write::DeflateEncoder, Compression};
use qrcode::{render::svg, QrCode};
use serde::{Deserialize, Serialize};
use thiserror::Error;

use crate::models::{AppData, Subscription};

const QR_PREFIX: &str = "ABONE1:";
/// Tek bir QR kodunda rahat okunabilirlik için maksimum karakter sınırı
const MAX_QR_CHUNK_LEN: usize = 900;

#[derive(Debug, Error)]
pub enum TransferError {
    #[error("JSON serileştirme/okuma hatası: {0}")]
    Json(#[from] serde_json::Error),
    #[error("Sıkıştırma/açma hatası: {0}")]
    Io(#[from] std::io::Error),
    #[error("Base64 çözme hatası: {0}")]
    Base64(#[from] base64::DecodeError),
    #[error("QR kod oluşturma hatası: {0}")]
    Qr(String),
    #[error("Geçersiz aktarım formatı: {0}")]
    InvalidFormat(String),
}

/// Cihazlar arası aktarım paketi (dosya veya QR için)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TransferPayload {
    pub version: u32,
    pub subscriptions: Vec<Subscription>,
}

/// Tek bir QR kodu SVG ve ham metin olarak döner
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QrChunk {
    pub index: usize,
    pub total: usize,
    pub raw_text: String,
    pub svg: String,
}

/// JSON dosyası olarak dışa aktarım
pub fn export_to_json(data: &AppData) -> Result<String, TransferError> {
    Ok(serde_json::to_string_pretty(data)?)
}

/// JSON dosyasından içe aktarım (hem tam AppData hem de sadece TransferPayload veya Vec<Subscription> kabul eder)
pub fn import_from_json(json_str: &str) -> Result<Vec<Subscription>, TransferError> {
    if let Ok(app_data) = serde_json::from_str::<AppData>(json_str) {
        return Ok(app_data.subscriptions);
    }
    if let Ok(payload) = serde_json::from_str::<TransferPayload>(json_str) {
        return Ok(payload.subscriptions);
    }
    let subs: Vec<Subscription> = serde_json::from_str(json_str)?;
    Ok(subs)
}

/// Abonelikleri sıkıştırılmış Base64 metnine çevirir ve gerekirse çoklu QR parçalarına böler.
pub fn encode_to_qr_chunks(subs: &[Subscription]) -> Result<Vec<QrChunk>, TransferError> {
    let payload = TransferPayload {
        version: 1,
        subscriptions: subs.to_vec(),
    };
    let json = serde_json::to_vec(&payload)?;

    let mut encoder = DeflateEncoder::new(Vec::new(), Compression::best());
    encoder.write_all(&json)?;
    let compressed = encoder.finish()?;
    let encoded = URL_SAFE_NO_PAD.encode(&compressed);

    let parts: Vec<&str> = if encoded.is_empty() {
        vec![""]
    } else {
        encoded
            .as_bytes()
            .chunks(MAX_QR_CHUNK_LEN)
            .map(|c| std::str::from_utf8(c).unwrap_or(""))
            .collect()
    };

    let total = parts.len();
    let mut chunks = Vec::with_capacity(total);

    for (i, part) in parts.into_iter().enumerate() {
        let index = i + 1;
        let raw_text = format!("{QR_PREFIX}{index}/{total}:{part}");
        let code = QrCode::new(raw_text.as_bytes())
            .map_err(|e| TransferError::Qr(e.to_string()))?;
        let svg_str = code
            .render::<svg::Color>()
            .min_dimensions(260, 260)
            .dark_color(svg::Color("#0f172a"))
            .light_color(svg::Color("#ffffff"))
            .build();

        chunks.push(QrChunk {
            index,
            total,
            raw_text,
            svg: svg_str,
        });
    }

    Ok(chunks)
}

/// Bir veya birden fazla taranmış QR metnini çözüp abonelik listesine dönüştürür.
pub fn decode_from_qr_texts(texts: &[String]) -> Result<Vec<Subscription>, TransferError> {
    if texts.is_empty() {
        return Err(TransferError::InvalidFormat("QR metni boş.".to_string()));
    }

    let mut parsed_parts: Vec<(usize, usize, &str)> = Vec::new();
    for raw in texts {
        let trimmed = raw.trim();
        let rest = trimmed.strip_prefix(QR_PREFIX).ok_or_else(|| {
            TransferError::InvalidFormat("Bu QR kodu Abonetik formatında değil.".to_string())
        })?;
        let (header, data) = rest.split_once(':').ok_or_else(|| {
            TransferError::InvalidFormat("QR başlık bilgisi eksik.".to_string())
        })?;
        let (idx_str, tot_str) = header.split_once('/').ok_or_else(|| {
            TransferError::InvalidFormat("QR parça numarası geçersiz.".to_string())
        })?;
        let idx: usize = idx_str
            .parse()
            .map_err(|_| TransferError::InvalidFormat("Parça indeksi sayı değil.".to_string()))?;
        let tot: usize = tot_str
            .parse()
            .map_err(|_| TransferError::InvalidFormat("Toplam parça sayı değil.".to_string()))?;

        parsed_parts.push((idx, tot, data));
    }

    let expected_total = parsed_parts[0].1;
    if expected_total == 0 || parsed_parts.iter().any(|(_, t, _)| *t != expected_total) {
        return Err(TransferError::InvalidFormat(
            "QR parçalarının toplam sayısı uyuşmuyor.".to_string(),
        ));
    }

    parsed_parts.sort_by_key(|(idx, _, _)| *idx);
    parsed_parts.dedup_by_key(|(idx, _, _)| *idx);

    if parsed_parts.len() != expected_total {
        return Err(TransferError::InvalidFormat(format!(
            "Eksik QR parçaları var ({}/{} tarandı).",
            parsed_parts.len(),
            expected_total
        )));
    }

    let mut combined = String::new();
    for (expected_idx, (idx, _, data)) in (1..=expected_total).zip(parsed_parts.iter()) {
        if *idx != expected_idx {
            return Err(TransferError::InvalidFormat(format!(
                "{expected_idx}. QR parçası eksik."
            )));
        }
        combined.push_str(data);
    }

    let compressed = URL_SAFE_NO_PAD.decode(combined.as_bytes())?;
    let mut decoder = DeflateDecoder::new(&compressed[..]);
    let mut json_bytes = Vec::new();
    decoder.read_to_end(&mut json_bytes)?;

    let payload: TransferPayload = serde_json::from_slice(&json_bytes)?;
    Ok(payload.subscriptions)
}
