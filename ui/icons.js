// Özel tasarlanmış crisp SVG ikonlar (emoji yerine tutarlı 1.75px stroke seti)
window.AppIcons = {
  svg(path, cls = "ico") {
    return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
  },

  dashboard: () =>
    AppIcons.svg(`<path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/>`),

  list: () =>
    AppIcons.svg(`<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18"/><path d="M7 15h4"/>`),

  calendar: () =>
    AppIcons.svg(`<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/>`),

  templates: () =>
    AppIcons.svg(`<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/>`),

  qr: () =>
    AppIcons.svg(`<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 21h3M21 14v3"/>`),

  settings: () =>
    AppIcons.svg(`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>`),

  bell: () =>
    AppIcons.svg(`<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>`),

  theme: () =>
    AppIcons.svg(`<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`),

  plus: () =>
    AppIcons.svg(`<path d="M12 5v14M5 12h14"/>`),

  close: () =>
    AppIcons.svg(`<path d="M18 6L6 18M6 6l12 12"/>`),

  camera: () =>
    AppIcons.svg(`<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>`),

  download: () =>
    AppIcons.svg(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>`),

  upload: () =>
    AppIcons.svg(`<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>`),

  share: () =>
    AppIcons.svg(`<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>`),

  copy: () =>
    AppIcons.svg(`<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`),

  tag: () =>
    AppIcons.svg(`<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>`),

  edit: () =>
    AppIcons.svg(`<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>`),

  trash: () =>
    AppIcons.svg(`<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>`),

  pause: () =>
    AppIcons.svg(`<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>`),

  play: () =>
    AppIcons.svg(`<polygon points="6 3 20 12 6 21 6 3"/>`),

  chevronLeft: () =>
    AppIcons.svg(`<polyline points="15 18 9 12 15 6"/>`),

  chevronRight: () =>
    AppIcons.svg(`<polyline points="9 18 15 12 9 6"/>`),

  alert: () =>
    AppIcons.svg(`<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>`),

  shield: () =>
    AppIcons.svg(`<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>`),
};

// Ödeme yöntemine göre kart veya online ödeme sistemi SVG görselleri
window.PaymentVisuals = {
  getSvg(methodType, lastFour = "") {
    const four = lastFour ? `•••• ${lastFour}` : "•••• ••••";
    switch (methodType) {
      case "credit_card":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Kredi Kartı">
          <defs>
            <linearGradient id="ccGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#18181b"/>
              <stop offset="100%" stop-color="#1d4ed8"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#ccGrad)"/>
          <rect x="12" y="20" width="18" height="13" rx="3" fill="#fbbf24"/>
          <circle cx="90" cy="24" r="8" fill="#ef4444" opacity="0.9"/>
          <circle cx="100" cy="24" r="8" fill="#f59e0b" opacity="0.85"/>
          <text x="12" y="54" fill="#e2e8f0" font-size="10" font-family="monospace">${four}</text>
          <text x="12" y="66" fill="#93c5fd" font-size="7" font-family="sans-serif">KREDİ KARTI</text>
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
              <stop offset="100%" stop-color="#6d28d9"/>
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
          <rect x="0" y="0" width="120" height="9" rx="4" fill="#ffd100"/>
          <text x="14" y="38" fill="#ffd100" font-size="15" font-weight="800" font-family="sans-serif">PAYCELL</text>
          <text x="14" y="58" fill="#93c5fd" font-size="8.5" font-family="sans-serif">Online Ödeme Sistemi</text>
        </svg>`;

      case "nays":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Nays">
          <defs>
            <linearGradient id="naysGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ec4899"/>
              <stop offset="100%" stop-color="#7c3aed"/>
            </linearGradient>
          </defs>
          <rect width="120" height="76" rx="10" fill="url(#naysGrad)"/>
          <text x="14" y="38" fill="#ffffff" font-size="17" font-weight="800" font-family="sans-serif">nays</text>
          <text x="14" y="58" fill="#fce7f3" font-size="8.5" font-family="sans-serif">Dijital Finans</text>
        </svg>`;

      case "tosla":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Tosla">
          <rect width="120" height="76" rx="10" fill="#dc2626"/>
          <circle cx="100" cy="56" r="22" fill="#f97316" opacity="0.45"/>
          <text x="14" y="38" fill="#ffffff" font-size="16" font-weight="800" font-family="sans-serif">tosla</text>
          <text x="14" y="58" fill="#fee2e2" font-size="8.5" font-family="sans-serif">Online Ödeme</text>
        </svg>`;

      case "apple_pay":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Apple Pay">
          <rect width="120" height="76" rx="10" fill="#111827"/>
          <rect x="2" y="2" width="116" height="72" rx="8" fill="none" stroke="#374151" stroke-width="1.5"/>
          <text x="16" y="37" fill="#ffffff" font-size="14" font-weight="700" font-family="sans-serif">Apple Pay</text>
          <text x="16" y="57" fill="#9ca3af" font-size="8.5" font-family="sans-serif">App Store</text>
        </svg>`;

      case "google_play":
        return `<svg viewBox="0 0 120 76" class="pay-visual" aria-label="Google Play">
          <rect width="120" height="76" rx="10" fill="#18181b"/>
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
          <rect width="120" height="76" rx="10" fill="#1e293b"/>
          <circle cx="28" cy="32" r="11" fill="none" stroke="#60a5fa" stroke-width="2"/>
          <ellipse cx="28" cy="32" rx="5" ry="11" fill="none" stroke="#60a5fa" stroke-width="1.5"/>
          <line x1="17" y1="32" x2="39" y2="32" stroke="#60a5fa" stroke-width="1.5"/>
          <text x="46" y="36" fill="#ffffff" font-size="11" font-weight="700" font-family="sans-serif">ONLINE</text>
          <text x="16" y="60" fill="#93c5fd" font-size="8.5" font-family="sans-serif">Dijital Ödeme Sistemi</text>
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
