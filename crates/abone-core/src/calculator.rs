use chrono::{Datelike, Duration, NaiveDate};
use serde::{Deserialize, Serialize};

use crate::models::{AppSettings, BillingCycle, ExchangeRates, Subscription};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SubscriptionStatus {
    pub subscription_id: String,
    pub next_billing_date: NaiveDate,
    pub days_until: i64,
    pub effective_price: f64,
    pub monthly_equivalent: f64,
    pub in_campaign: bool,
    pub campaign_cycles_left: u32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PieSlice {
    pub id: String,
    pub name: String,
    pub category_label: String,
    pub monthly_amount: f64,
    pub percentage: f64,
    pub color_hex: String,
    pub in_campaign: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DashboardSummary {
    pub active_count: usize,
    pub total_monthly: f64,
    pub total_yearly: f64,
    pub upcoming_within_7_days: usize,
    pub active_campaigns_count: usize,
    pub budget_limit: Option<f64>,
    pub budget_usage_pct: Option<f64>,
    pub budget_exceeded: bool,
    pub pie_slices: Vec<PieSlice>,
}

/// Verilen tutarı kaynak para biriminden hedef para birimine çevirir.
pub fn convert_currency(amount: f64, from: &str, to: &str, rates: &ExchangeRates) -> f64 {
    if from.eq_ignore_ascii_case(to) {
        return amount;
    }
    let in_try = match from.to_uppercase().as_str() {
        "USD" => amount * rates.usd_to_try,
        "EUR" => amount * rates.eur_to_try,
        _ => amount,
    };
    match to.to_uppercase().as_str() {
        "USD" => {
            if rates.usd_to_try > 0.0 {
                in_try / rates.usd_to_try
            } else {
                in_try
            }
        }
        "EUR" => {
            if rates.eur_to_try > 0.0 {
                in_try / rates.eur_to_try
            } else {
                in_try
            }
        }
        _ => in_try,
    }
}

/// Verilen tarihe ay ekler; hedef ayda o gün yoksa ayın son gününe sabitler (örn. 31 Ocak + 1 ay -> 28 Şubat).
pub fn add_months_clamped(date: NaiveDate, months: u32) -> NaiveDate {
    let total_months = (date.year() as i32) * 12 + (date.month0() as i32) + (months as i32);
    let target_year = total_months.div_euclid(12);
    let target_month0 = total_months.rem_euclid(12) as u32;
    let target_month = target_month0 + 1;

    let max_day = days_in_month(target_year, target_month);
    let day = date.day().min(max_day);
    NaiveDate::from_ymd_opt(target_year, target_month, day).unwrap_or(date)
}

fn days_in_month(year: i32, month: u32) -> u32 {
    let next_month = if month == 12 {
        NaiveDate::from_ymd_opt(year + 1, 1, 1)
    } else {
        NaiveDate::from_ymd_opt(year, month + 1, 1)
    };
    next_month
        .and_then(|d| d.pred_opt())
        .map(|d| d.day())
        .unwrap_or(28)
}

/// Başlangıç tarihinden itibaren `cycle_index` (0, 1, 2...) kadar döngü ilerler.
pub fn date_at_cycle(start_date: NaiveDate, cycle: BillingCycle, cycle_index: u32) -> NaiveDate {
    match cycle {
        BillingCycle::Weekly => start_date + Duration::days((cycle_index as i64) * 7),
        BillingCycle::Monthly => add_months_clamped(start_date, cycle_index),
        BillingCycle::Quarterly => add_months_clamped(start_date, cycle_index * 3),
        BillingCycle::Yearly => add_months_clamped(start_date, cycle_index * 12),
        BillingCycle::CustomDays(days) => {
            let step = days.max(1) as i64;
            start_date + Duration::days((cycle_index as i64) * step)
        }
    }
}

/// `today` tarihine göre aboneliğin bir sonraki fatura tarihini ve kaçıncı döngüde olduğunu döndürür.
pub fn next_billing_info(sub: &Subscription, today: NaiveDate) -> (NaiveDate, u32) {
    if today <= sub.start_date {
        return (sub.start_date, 0);
    }

    let mut idx: u32 = 1;
    // Güvenlik sınırı: sonsuz döngüye girmemek için makul üst limit
    while idx < 50_000 {
        let candidate = date_at_cycle(sub.start_date, sub.billing_cycle, idx);
        if candidate >= today {
            return (candidate, idx);
        }
        idx += 1;
    }
    (today, idx)
}

/// Bir abonelik için mevcut durum, kampanya ve aylık maliyet hesaplar.
pub fn evaluate_subscription(sub: &Subscription, today: NaiveDate) -> SubscriptionStatus {
    let (next_date, cycle_idx) = next_billing_info(sub, today);
    let days_until = (next_date - today).num_days();

    let (in_campaign, campaign_cycles_left, effective_price) = match &sub.campaign {
        Some(camp) if camp.enabled && camp.duration_cycles > 0 => {
            // Kampanya başlangıç tarihinden bu yana kaç döngü geçtiğini hesapla
            let elapsed_since_camp = if next_date < camp.start_date {
                0
            } else {
                let mut count = 0u32;
                while count <= camp.duration_cycles {
                    let d = date_at_cycle(camp.start_date, sub.billing_cycle, count);
                    if d >= next_date {
                        break;
                    }
                    count += 1;
                }
                // Eğer next_date tam kampanya başlangıcından sonraki N. döngüdeyse:
                let _ = cycle_idx;
                count
            };

            if elapsed_since_camp < camp.duration_cycles {
                let left = camp.duration_cycles - elapsed_since_camp;
                (true, left, camp.promo_price)
            } else {
                (false, 0, sub.price)
            }
        }
        _ => (false, 0, sub.price),
    };

    let monthly_equivalent = effective_price * sub.billing_cycle.monthly_factor();

    SubscriptionStatus {
        subscription_id: sub.id.to_string(),
        next_billing_date: next_date,
        days_until,
        effective_price,
        monthly_equivalent,
        in_campaign,
        campaign_cycles_left,
    }
}

/// Tüm aktif abonelikler için özet ve pasta grafiği verisini oluşturur.
pub fn build_dashboard_summary(subs: &[Subscription], today: NaiveDate) -> DashboardSummary {
    build_dashboard_summary_with_settings(subs, today, &AppSettings::default())
}

pub fn build_dashboard_summary_with_settings(
    subs: &[Subscription],
    today: NaiveDate,
    settings: &AppSettings,
) -> DashboardSummary {
    let active_subs: Vec<&Subscription> = subs.iter().filter(|s| s.active).collect();
    let mut statuses: Vec<(&Subscription, f64, SubscriptionStatus)> = active_subs
        .iter()
        .map(|s| {
            let st = evaluate_subscription(s, today);
            let converted_monthly = convert_currency(
                st.monthly_equivalent,
                &s.currency,
                &settings.default_currency,
                &settings.exchange_rates,
            );
            (*s, converted_monthly, st)
        })
        .collect();

    let total_monthly: f64 = statuses.iter().map(|(_, m, _)| *m).sum();
    let total_yearly = total_monthly * 12.0;

    let upcoming_within_7_days = statuses
        .iter()
        .filter(|(_, _, st)| st.days_until >= 0 && st.days_until <= 7)
        .count();

    let active_campaigns_count = statuses.iter().filter(|(_, _, st)| st.in_campaign).count();

    // Pasta grafiği için büyükten küçüğe sırala
    statuses.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));

    let pie_slices = statuses
        .into_iter()
        .map(|(sub, converted_monthly, st)| {
            let pct = if total_monthly > 0.0 {
                (converted_monthly / total_monthly) * 100.0
            } else {
                0.0
            };
            PieSlice {
                id: sub.id.to_string(),
                name: sub.name.clone(),
                category_label: sub.category.label_tr().to_string(),
                monthly_amount: (converted_monthly * 100.0).round() / 100.0,
                percentage: (pct * 10.0).round() / 10.0,
                color_hex: sub.color_hex.clone(),
                in_campaign: st.in_campaign,
            }
        })
        .collect();

    let rounded_monthly = (total_monthly * 100.0).round() / 100.0;
    let (budget_usage_pct, budget_exceeded) = match settings.monthly_budget {
        Some(limit) if limit > 0.0 => {
            let pct = ((rounded_monthly / limit) * 1000.0).round() / 10.0;
            (Some(pct), rounded_monthly > limit)
        }
        _ => (None, false),
    };

    DashboardSummary {
        active_count: active_subs.len(),
        total_monthly: rounded_monthly,
        total_yearly: (total_yearly * 100.0).round() / 100.0,
        upcoming_within_7_days,
        active_campaigns_count,
        budget_limit: settings.monthly_budget,
        budget_usage_pct,
        budget_exceeded,
        pie_slices,
    }
}

/// Bildirim gönderilmesi gereken abonelikleri döndürür.
pub fn due_notifications(subs: &[Subscription], today: NaiveDate) -> Vec<(Subscription, SubscriptionStatus)> {
    subs.iter()
        .filter(|s| s.active)
        .filter_map(|s| {
            let st = evaluate_subscription(s, today);
            if st.days_until >= 0 && st.days_until <= (s.notify_days_before as i64) {
                Some((s.clone(), st))
            } else {
                None
            }
        })
        .collect()
}
