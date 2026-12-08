// Ödeme yöntemine göre kart veya online ödeme sistemi SVG görselleri
window.PaymentVisuals = {
  getSvg(methodType, lastFour = "") {
    const four = lastFour ? `•••• ${lastFour}` : "•••• ••••";
    switch (methodType) {
      case "credit_card":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Kredi Kartı">
          <defs>
            <linearGradient id="ccGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#1e293b"/>
              <stop offset="100%" stop-color="#4f46e5"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#ccGrad)"/>
          <rect x="12" y="20" width="18" height="13" rx="3" fill="#fbbf24"/>
          <circle cx="90" cy="24" r="8" fill="#ef4444" opacity="0.9"/>
          <circle cx="100" cy="24" r="8" fill="#f59e0b" opacity="0.85"/>
          <text x="12" y="54" fill="#e2e8f0" font-size="10" font-family="monospace">${four}</text>
          <text x="12" y="66" fill="#94a3b8" font-size="7" font-family="sans-serif">KREDİ KARTI</text>
        </svg>`;

      case "debit_card":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Banka Kartı">
          <defs>
            <linearGradient id="dcGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#0f766e"/>
              <stop offset="100%" stop-color="#0284c7"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#dcGrad)"/>
          <rect x="12" y="20" width="18" height="13" rx="3" fill="#e2e8f0"/>
          <text x="82" y="27" fill="#ffffff" font-size="10" font-weight="bold" font-family="sans-serif">TROY</text>
          <text x="12" y="54" fill="#f1f5f9" font-size="10" font-family="monospace">${four}</text>
          <text x="12" y="66" fill="#bae6fd" font-size="7" font-family="sans-serif">BANKA KARTI</text>
        </svg>`;

      case "papara":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Papara">
          <defs>
            <linearGradient id="papGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#18181b"/>
              <stop offset="100%" stop-color="#7c3aed"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#papGrad)"/>
          <circle cx="96" cy="18" r="24" fill="#a855f7" opacity="0.22"/>
          <text x="14" y="34" fill="#ffffff" font-size="16" font-weight="800" font-family="sans-serif">papara</text>
          <text x="14" y="58" fill="#d8b4fe" font-size="8.5" font-family="sans-serif">Online Cüzdan / Kart</text>
        </svg>`;

      case "paycell":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Paycell">
          <rect width="120" height="76" rx="10" fill="#0f2942"/>
          <rect x="0" y="0" width="120" height="10" rx="4" fill="#ffd100"/>
          <text x="14" y="38" fill="#ffd100" font-size="15" font-weight="800" font-family="sans-serif">PAYCELL</text>
          <text x="14" y="58" fill="#93c5fd" font-size="8.5" font-family="sans-serif">Online Ödeme Sistemi</text>
        </svg>`;

      case "nays":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Nays">
          <defs>
            <linearGradient id="naysGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ec4899"/>
              <stop offset="100%" stop-color="#8b5cf6"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#naysGrad)"/>
          <text x="14" y="38" fill="#ffffff" font-size="17" font-weight="800" font-family="sans-serif">nays</text>
          <text x="14" y="58" fill="#fce7f3" font-size="8.5" font-family="sans-serif">Dijital Finans Uygulaması</text>
        </svg>`;

      case "tosla":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Tosla">
          <rect width="120" height="76" rx="10" fill="#ef4444"/>
          <circle cx="100" cy="56" r="22" fill="#f97316" opacity="0.45"/>
          <text x="14" y="38" fill="#ffffff" font-size="16" font-weight="800" font-family="sans-serif">tosla</text>
          <text x="14" y="58" fill="#fee2e2" font-size="8.5" font-family="sans-serif">Online Ödeme</text>
        </svg>`;

      case "apple_pay":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Apple Pay">
          <rect width="120" height="76" rx="10" fill="#111827"/>
          <rect x="2" y="2" width="116" height="72" rx="8" fill="none" stroke="#374151" stroke-width="1.5"/>
          <text x="16" y="37" fill="#ffffff" font-size="14" font-weight="700" font-family="sans-serif"> Pay</text>
          <text x="16" y="57" fill="#9ca3af" font-size="8.5" font-family="sans-serif">App Store / Apple Pay</text>
        </svg>`;

      case "google_play":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Google Play">
          <rect width="120" height="76" rx="10" fill="#1e293b"/>
          <polygon points="18,20 38,32 18,44" fill="#34d399"/>
          <polygon points="18,20 30,27 24,32" fill="#60a5fa"/>
          <polygon points="18,44 30,37 24,32" fill="#f87171"/>
          <text x="44" y="36" fill="#ffffff" font-size="11" font-weight="700" font-family="sans-serif">Google Play</text>
          <text x="16" y="60" fill="#94a3b8" font-size="8.5" font-family="sans-serif">Uygulama İçi Ödeme</text>
        </svg>`;

      case "bank_transfer":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Havale EFT">
          <rect width="120" height="76" rx="10" fill="#064e3b"/>
          <path d="M20 28 L34 18 L48 28 Z M22 30 H26 V42 H22 Z M32 30 H36 V42 H32 Z M42 30 H46 V42 H42 Z M18 44 H50 V48 H18 Z" fill="#6ee7b7"/>
          <text x="56" y="34" fill="#ecfdf5" font-size="11" font-weight="700" font-family="sans-serif">HAVALE</text>
          <text x="56" y="46" fill="#a7f3d0" font-size="10" font-weight="600" font-family="sans-serif">/ EFT</text>
          <text x="16" y="64" fill="#6ee7b7" font-size="8" font-family="sans-serif">Otomatik Banka Talimatı</text>
        </svg>`;

      default:
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Online Ödeme">
          <rect width="120" height="76" rx="10" fill="#312e81"/>
          <circle cx="28" cy="32" r="11" fill="none" stroke="#a5b4fc" stroke-width="2"/>
          <ellipse cx="28" cy="32" rx="5" ry="11" fill="none" stroke="#a5b4fc" stroke-width="1.5"/>
          <line x1="17" y1="32" x2="39" y2="32" stroke="#a5b4fc" stroke-width="1.5"/>
          <text x="46" y="36" fill="#ffffff" font-size="11" font-weight="700" font-family="sans-serif">ONLINE</text>
          <text x="16" y="60" fill="#c7d2fe" font-size="8.5" font-family="sans-serif">Dijital Ödeme Sistemi</text>
        </svg>`;
    }
  },

  labelTr(methodType) {
    const map = {
      credit_card: "Kredi Kartı",
      debit_card: "Banka Kartı",
      papara: "Papara",
      paycell: "Paycell",
      nays: "Nays",
      tosla: "Tosla",
      apple_pay: "Apple Pay / App Store",
      google_play: "Google Play",
      bank_transfer: "Havale / EFT",
      online_other: "Online Ödeme",
    };
    return map[methodType] || "Ödeme";
  },
};
