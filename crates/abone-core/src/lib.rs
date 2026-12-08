pub mod calculator;
pub mod models;
pub mod storage;
pub mod templates;
pub mod transfer;

#[cfg(test)]
mod tests {
    use chrono::NaiveDate;
    use uuid::Uuid;

    use crate::calculator::{add_months_clamped, build_dashboard_summary, evaluate_subscription};
    use crate::models::{
        BillingCycle, Campaign, Category, PaymentMethod, PaymentMethodType, Subscription,
    };
    use crate::templates::turkish_service_templates;
    use crate::transfer::{decode_from_qr_texts, encode_to_qr_chunks};

    fn sample_sub(start: NaiveDate, campaign: Option<Campaign>) -> Subscription {
        Subscription {
            id: Uuid::new_v4(),
            name: "Örnek Servis".to_string(),
            category: Category::Entertainment,
            price: 150.0,
            currency: "TRY".to_string(),
            billing_cycle: BillingCycle::Monthly,
            start_date: start,
            payment_method: PaymentMethod {
                method_type: PaymentMethodType::Papara,
                label: "Papara Sanal".to_string(),
                last_four: None,
            },
            campaign,
            notify_days_before: 2,
            active: true,
            color_hex: "#E50914".to_string(),
            notes: None,
        }
    }

    #[test]
    fn test_add_months_clamped_end_of_month() {
        let jan31 = NaiveDate::from_ymd_opt(2026, 1, 31).unwrap();
        let feb = add_months_clamped(jan31, 1);
        assert_eq!(feb, NaiveDate::from_ymd_opt(2026, 2, 28).unwrap());
    }

    #[test]
    fn test_campaign_3_months_20_lira() {
        let start = NaiveDate::from_ymd_opt(2026, 1, 15).unwrap();
        let sub = sample_sub(
            start,
            Some(Campaign {
                enabled: true,
                promo_price: 20.0,
                duration_cycles: 3,
                start_date: start,
                note: Some("3 aylık 20 TL".to_string()),
            }),
        );

        // 1. ay (15 Ocak): kampanyada, 20 TL
        let st1 = evaluate_subscription(&sub, NaiveDate::from_ymd_opt(2026, 1, 15).unwrap());
        assert!(st1.in_campaign);
        assert_eq!(st1.effective_price, 20.0);
        assert_eq!(st1.campaign_cycles_left, 3);

        // 3. ay (10 Mart -> sonraki fatura 15 Mart, yani 2. indeks, kalan 1): kampanyada, 20 TL
        let st3 = evaluate_subscription(&sub, NaiveDate::from_ymd_opt(2026, 3, 10).unwrap());
        assert!(st3.in_campaign);
        assert_eq!(st3.effective_price, 20.0);
        assert_eq!(st3.campaign_cycles_left, 1);

        // 4. ay (10 Nisan -> sonraki fatura 15 Nisan): kampanya bitmiş, normal fiyat 150 TL
        let st4 = evaluate_subscription(&sub, NaiveDate::from_ymd_opt(2026, 4, 10).unwrap());
        assert!(!st4.in_campaign);
        assert_eq!(st4.effective_price, 150.0);
    }

    #[test]
    fn test_qr_roundtrip_and_pie_summary() {
        let start = NaiveDate::from_ymd_opt(2026, 2, 1).unwrap();
        let s1 = sample_sub(start, None);
        let mut s2 = sample_sub(start, None);
        s2.name = "Spotify".to_string();
        s2.price = 50.0;

        let chunks = encode_to_qr_chunks(&[s1.clone(), s2.clone()]).unwrap();
        assert!(!chunks.is_empty());
        assert!(chunks[0].svg.contains("<svg"));

        let raw_texts: Vec<String> = chunks.into_iter().map(|c| c.raw_text).collect();
        let decoded = decode_from_qr_texts(&raw_texts).unwrap();
        assert_eq!(decoded.len(), 2);

        let summary = build_dashboard_summary(&decoded, start);
        assert_eq!(summary.active_count, 2);
        assert_eq!(summary.total_monthly, 200.0);
        assert_eq!(summary.pie_slices[0].percentage, 75.0);
        assert_eq!(summary.pie_slices[1].percentage, 25.0);
    }

    #[test]
    fn test_turkish_templates_available() {
        let templates = turkish_service_templates();
        assert!(templates.len() >= 15);
        assert!(templates.iter().any(|t| t.id == "netflix"));
        assert!(templates.iter().any(|t| t.id == "blutv_max"));
        assert!(templates.iter().any(|t| t.id == "hepsiburada_premium"));
    }
}
