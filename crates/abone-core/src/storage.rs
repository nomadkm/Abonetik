use std::fs;
use std::path::Path;

use thiserror::Error;

use crate::models::{AppData, Subscription};

#[derive(Debug, Error)]
pub enum StorageError {
    #[error("Dosya okuma/yazma hatası: {0}")]
    Io(#[from] std::io::Error),
    #[error("Veri ayrıştırma hatası: {0}")]
    Json(#[from] serde_json::Error),
}

pub fn load_app_data(path: &Path) -> Result<AppData, StorageError> {
    if !path.exists() {
        return Ok(AppData::new());
    }
    let content = fs::read_to_string(path)?;
    if content.trim().is_empty() {
        return Ok(AppData::new());
    }
    let data: AppData = serde_json::from_str(&content)?;
    Ok(data)
}

pub fn save_app_data(path: &Path, data: &AppData) -> Result<(), StorageError> {
    if let Some(parent) = path.parent() {
        if !parent.exists() {
            fs::create_dir_all(parent)?;
        }
    }
    let json = serde_json::to_string_pretty(data)?;
    fs::write(path, json)?;
    Ok(())
}

/// İçe aktarılan abonelikleri mevcut listeyle birleştirir (ID eşleşirse günceller, yoksa ekler).
pub fn merge_subscriptions(existing: &mut Vec<Subscription>, incoming: Vec<Subscription>) -> usize {
    let mut added_or_updated = 0;
    for sub in incoming {
        if let Some(pos) = existing.iter().position(|e| e.id == sub.id) {
            existing[pos] = sub;
        } else {
            existing.push(sub);
        }
        added_or_updated += 1;
    }
    added_or_updated
}
