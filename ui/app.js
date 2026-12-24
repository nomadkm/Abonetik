const invoke = window.__TAURI__?.core?.invoke;

let appState = null;
let qrChunks = [];
let qrPageIndex = 0;
let camStream = null;
let camScanTimer = null;
let scannedQrParts = new Set();
let calYear = new Date().getFullYear();
let calMonth = new Date().getMonth() + 1;
let calSelectedDay = new Date().getDate();
let calEventsByDay = {};
let pendingUpdateUrl = null;

const TAB_META = {
  dashboard: ["Genel Bakış", "Aylık harcama dağılımı ve yaklaşan yenilemeler"],
  list: ["Abonelikler", "Tüm aktif ve duraklatılmış servisleriniz"],
  calendar: ["Ödeme Takvimi", "Ay günlerine göre planlanmış çekimler"],
  templates: ["Türkiye Şablonları", "Popüler servisleri tek tıkla ekleyin"],
  transfer: ["QR & Dosya Aktarımı", "Cihazlar arası hesapsız veri paylaşımı"],
  settings: ["Ayarlar", "Bildirim, bütçe ve döviz kuru tercihleri"],
};

const CYCLE_LABELS = {
  weekly: "Haftalık",
  monthly: "Aylık",
  quarterly: "3 Aylık",
  yearly: "Yıllık",
};

function injectIcons() {
  if (!window.AppIcons) return;
  document.querySelectorAll("[data-icon]").forEach((el) => {
    const name = el.getAttribute("data-icon");
    if (AppIcons[name]) el.innerHTML = AppIcons[name]();
  });
  document.querySelectorAll("[data-icon-inline]").forEach((el) => {
    const name = el.getAttribute("data-icon-inline");
    if (AppIcons[name]) {
      el.innerHTML = AppIcons[name]() + `<span>${el.textContent}</span>`;
    }
  });
}

function formatMoney(amount, currency = "TRY") {
  const symbols = { TRY: "₺", USD: "$", EUR: "€" };
  const sym = symbols[currency] || currency;
  return `${Number(amount || 0).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${sym}`;
}

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add("hidden"), 3200);
}

function cycleText(cycle) {
  if (typeof cycle === "string") return CYCLE_LABELS[cycle] || cycle;
  if (cycle && typeof cycle === "object" && cycle.custom_days) {
    return `${cycle.custom_days} Günde Bir`;
  }
  return "Aylık";
}

function daysBadge(days) {
  if (days === 0) return `<span class="days-pill days-urgent">Bugün</span>`;
  if (days === 1) return `<span class="days-pill days-urgent">Yarın</span>`;
  if (days <= 5) return `<span class="days-pill days-soon">${days} gün</span>`;
  return `<span class="days-pill days-ok">${days} gün</span>`;
}

async function refreshState() {
  if (!invoke) {
    showToast("Tauri çekirdeği bulunamadı.");
    return;
  }
  appState = await invoke("get_state");
  applyTheme(appState.settings.theme || "dark");
  renderAll();

  // Açılışta güvenli HTTPS üzerinden kurları ve GitHub güncellemelerini sessizce kontrol et
  invoke("refresh_exchange_rates")
    .then((nextState) => {
      appState = nextState;
      renderAll();
    })
    .catch(() => {});

  checkUpdates(true);
}

async function checkUpdates(silent = false) {
  if (!invoke) return;
  try {
    const info = await invoke("check_for_updates");
    if (info.available && info.download_url) {
      pendingUpdateUrl = info.download_url;
      document.getElementById("update-version-text").textContent =
        `Mevcut: v${info.current_version}  →  Yeni: v${info.latest_version}`;
      document.getElementById("update-notes").textContent =
        info.notes || "Yeni sürüm ve iyileştirmeler hazır.";
      document.getElementById("update-modal").classList.remove("hidden");
    } else if (!silent) {
      showToast(`Uygulama güncel (v${info.current_version}).`);
    }
  } catch (err) {
    if (!silent) showToast("Güncelleme kontrolü başarısız: " + err);
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

function renderAll() {
  if (!appState) return;
  renderDashboard();
  renderSubscriptions();
  renderCalendar();
  renderTemplates();
  renderSettings();
}

function renderDashboard() {
  const { summary, subscriptions } = appState;
  const cur = appState.settings.default_currency || "TRY";

  document.getElementById("stat-monthly").textContent = formatMoney(summary.total_monthly, cur);
  document.getElementById("stat-yearly").textContent = formatMoney(summary.total_yearly, cur);
  document.getElementById("stat-active").textContent = summary.active_count;
  document.getElementById("stat-campaigns").textContent = `${summary.active_campaigns_count} aktif kampanya`;
  document.getElementById("stat-upcoming").textContent = summary.upcoming_within_7_days;

  const budgetCard = document.getElementById("budget-card");
  if (summary.budget_limit && summary.budget_limit > 0) {
    budgetCard.classList.remove("hidden");
    const pct = summary.budget_usage_pct || 0;
    const fill = document.getElementById("budget-fill");
    fill.style.width = `${Math.min(pct, 100)}%`;
    fill.classList.toggle("exceeded", !!summary.budget_exceeded);
    const titleEl = document.getElementById("budget-title");
    titleEl.innerHTML = summary.budget_exceeded
      ? `${AppIcons.alert()}<span>Aylık Bütçe Limiti Aşıldı</span>`
      : `<span>Aylık Bütçe Durumu</span>`;
    document.getElementById("budget-numbers").textContent = `${formatMoney(summary.total_monthly, cur)} / ${formatMoney(summary.budget_limit, cur)} (%${pct})`;
  } else {
    budgetCard.classList.add("hidden");
  }

  renderPieChart(summary.pie_slices, summary.total_monthly, cur);

  const upEl = document.getElementById("upcoming-list");
  const activeSubs = subscriptions.filter((x) => x.subscription.active).slice(0, 7);
  if (activeSubs.length === 0) {
    upEl.innerHTML = `<p class="muted">Henüz aktif abonelik yok. "Yeni Abonelik" veya "Şablonlar" ile başlayın.</p>`;
    return;
  }

  upEl.innerHTML = activeSubs
    .map(({ subscription: s, status: st }) => {
      return `
        <div class="upcoming-item">
          <div>
            <strong>${escapeHtml(s.name)}</strong>
            <div class="muted small">${st.next_billing_date} • ${PaymentVisuals.labelTr(s.payment_method.method_type)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <strong class="tabular">${formatMoney(st.effective_price, s.currency)}</strong>
            ${daysBadge(st.days_until)}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderPieChart(slices, totalMonthly, currency) {
  const container = document.getElementById("pie-container");
  if (!slices || slices.length === 0 || totalMonthly <= 0) {
    container.innerHTML = `<p class="muted">Pasta tablosu için en az bir aktif abonelik ekleyin.</p>`;
    return;
  }

  const radius = 82;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const circles = slices
    .map((sl, idx) => {
      const len = (sl.percentage / 100) * circumference;
      const strokeDasharray = `${len} ${circumference - len}`;
      const el = `<circle
        class="pie-slice"
        data-idx="${idx}"
        cx="110" cy="110" r="${radius}"
        fill="transparent"
        stroke="${sl.color_hex}"
        stroke-width="33"
        stroke-dasharray="${strokeDasharray}"
        stroke-dashoffset="${-offset}"
      />`;
      offset += len;
      return el;
    })
    .join("");

  const legend = slices
    .map(
      (sl, idx) => `
      <div class="pie-legend-item" data-idx="${idx}">
        <div>
          <span class="pie-dot" style="background:${sl.color_hex}"></span>
          <strong>${escapeHtml(sl.name)}</strong>
          ${sl.in_campaign ? `<span class="small" style="color:var(--success)"> (Kampanya)</span>` : ""}
        </div>
        <div class="tabular">
          <strong>${formatMoney(sl.monthly_amount, currency)}</strong>
          <span class="muted small">(%${sl.percentage})</span>
        </div>
      </div>
    `
    )
    .join("");

  container.innerHTML = `
    <div class="pie-svg-wrap">
      <svg viewBox="0 0 220 220" width="220" height="220" style="transform: rotate(-90deg);">
        ${circles}
      </svg>
      <div class="pie-center-text">
        <span id="pie-center-label">Aylık Toplam</span>
        <strong id="pie-center-value">${formatMoney(totalMonthly, currency)}</strong>
        <small id="pie-center-pct"></small>
      </div>
    </div>
    <div class="pie-legend">${legend}</div>
  `;

  // İnteraktif dilim & legend vurgulama
  const circleEls = container.querySelectorAll(".pie-slice");
  const legendEls = container.querySelectorAll(".pie-legend-item");
  const cLabel = document.getElementById("pie-center-label");
  const cVal = document.getElementById("pie-center-value");
  const cPct = document.getElementById("pie-center-pct");

  const highlight = (activeIdx) => {
    circleEls.forEach((c) => {
      const i = Number(c.dataset.idx);
      c.classList.toggle("highlighted", i === activeIdx);
      c.classList.toggle("dimmed", activeIdx !== null && i !== activeIdx);
    });
    legendEls.forEach((l) => {
      l.classList.toggle("active", Number(l.dataset.idx) === activeIdx);
    });
    if (activeIdx === null) {
      cLabel.textContent = "Aylık Toplam";
      cVal.textContent = formatMoney(totalMonthly, currency);
      cPct.textContent = "";
    } else {
      const sl = slices[activeIdx];
      cLabel.textContent = sl.name;
      cVal.textContent = formatMoney(sl.monthly_amount, currency);
      cPct.textContent = `%${sl.percentage}`;
    }
  };

  circleEls.forEach((c) => {
    c.addEventListener("mouseenter", () => highlight(Number(c.dataset.idx)));
    c.addEventListener("mouseleave", () => highlight(null));
  });
  legendEls.forEach((l) => {
    l.addEventListener("mouseenter", () => highlight(Number(l.dataset.idx)));
    l.addEventListener("mouseleave", () => highlight(null));
  });
}

function renderSubscriptions() {
  const grid = document.getElementById("subscriptions-grid");
  const q = document.getElementById("search-input").value.trim().toLowerCase();
  const cat = document.getElementById("filter-category").value;

  const filtered = appState.subscriptions.filter(({ subscription: s }) => {
    const matchCat = cat === "all" || s.category === cat;
    const matchText =
      !q ||
      s.name.toLowerCase().includes(q) ||
      s.payment_method.label.toLowerCase().includes(q) ||
      PaymentVisuals.labelTr(s.payment_method.method_type).toLowerCase().includes(q);
    return matchCat && matchText;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="muted">Eşleşen abonelik bulunamadı.</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(({ subscription: s, status: st }) => {
      const visual = PaymentVisuals.getSvg(s.payment_method.method_type, s.payment_method.last_four);
      const campHtml = st.in_campaign
        ? `<div class="campaign-pill">${AppIcons.tag()}<span>Kampanya: ${formatMoney(st.effective_price, s.currency)} • ${st.campaign_cycles_left} dönem kaldı (Normal: ${formatMoney(s.price, s.currency)})</span></div>`
        : "";

      return `
        <article class="sub-card ${s.active ? "" : "inactive"}">
          <div class="sub-accent" style="background:${s.color_hex}"></div>
          <div class="sub-top">
            <div>
              <div class="sub-title">${escapeHtml(s.name)}</div>
              <div class="muted small">Başlangıç: ${s.start_date} • ${cycleText(s.billing_cycle)}</div>
            </div>
            <div class="sub-price">
              ${formatMoney(st.effective_price, s.currency)}
              <div class="muted small">Sonraki: ${st.next_billing_date}</div>
            </div>
          </div>

          <div class="sub-meta">
            ${visual}
            <div>
              <div><strong>${PaymentVisuals.labelTr(s.payment_method.method_type)}</strong></div>
              <div class="muted small">${escapeHtml(s.payment_method.label || "Etiket yok")}</div>
              <div style="margin-top:4px;">${daysBadge(st.days_until)}</div>
            </div>
          </div>

          ${campHtml}

          <div class="sub-actions">
            <button class="btn btn-ghost" onclick="toggleSub('${s.id}')">${s.active ? AppIcons.pause() : AppIcons.play()}<span>${s.active ? "Duraklat" : "Aktifleştir"}</span></button>
            <button class="btn btn-ghost" onclick="editSub('${s.id}')">${AppIcons.edit()}<span>Düzenle</span></button>
            <button class="btn btn-danger" onclick="deleteSub('${s.id}')">${AppIcons.trash()}</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function convertAmountForDisplay(amount, fromCurrency, toCurrency) {
  if (!appState || !fromCurrency || fromCurrency === toCurrency) return amount;
  const usd = appState.settings.exchange_rates?.usd_to_try || 35.0;
  const eur = appState.settings.exchange_rates?.eur_to_try || 38.0;
  const inTry =
    fromCurrency === "USD" ? amount * usd : fromCurrency === "EUR" ? amount * eur : amount;
  if (toCurrency === "USD") return usd > 0 ? inTry / usd : inTry;
  if (toCurrency === "EUR") return eur > 0 ? inTry / eur : inTry;
  return inTry;
}

function renderCalendarDayDetail(day) {
  const monthsTr = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];
  const weekdaysTr = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
  const cur = appState?.settings?.default_currency || "TRY";
  const dObj = new Date(calYear, calMonth - 1, day);
  const dayEvents = calEventsByDay[day] || [];

  document.getElementById("cal-detail-title").textContent = `${day} ${monthsTr[calMonth - 1]} ${calYear}`;
  document.getElementById("cal-detail-sub").textContent = `${weekdaysTr[dObj.getDay()]} • ${dayEvents.length} ödeme`;

  const daySum = dayEvents.reduce(
    (acc, ev) => acc + convertAmountForDisplay(ev.amount, ev.currency, cur),
    0
  );
  document.getElementById("cal-detail-total").textContent = formatMoney(daySum, cur);

  const listEl = document.getElementById("cal-detail-list");
  if (dayEvents.length === 0) {
    listEl.innerHTML = `<div class="cal-empty-state">Bu gün için planlanmış bir ödeme yok.</div>`;
    return;
  }

  listEl.innerHTML = dayEvents
    .map(
      (ev) => `
      <div class="cal-detail-item">
        <span class="cal-detail-bar" style="background:${ev.color_hex}"></span>
        <div class="cal-detail-info">
          <strong>${escapeHtml(ev.name)}</strong>
          <span class="muted small">${ev.in_campaign ? "Kampanyalı dönem" : "Standart yenileme"}</span>
        </div>
        <div class="cal-detail-price">
          ${formatMoney(ev.amount, ev.currency)}
        </div>
      </div>
    `
    )
    .join("");
}

window.selectCalendarDay = function (day) {
  calSelectedDay = day;
  document.querySelectorAll("#cal-grid .cal-cell[data-day]").forEach((el) => {
    el.classList.toggle("selected", Number(el.dataset.day) === day);
  });
  renderCalendarDayDetail(day);
};

async function renderCalendar() {
  if (!invoke) return;
  const monthsTr = [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
  ];
  const cur = appState?.settings?.default_currency || "TRY";
  document.getElementById("cal-month-label").textContent = `${monthsTr[calMonth - 1]} ${calYear}`;

  const events = await invoke("get_month_calendar", { year: calYear, month: calMonth });
  const firstDay = new Date(calYear, calMonth - 1, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(calYear, calMonth, 0).getDate();
  const prevMonthDays = new Date(calYear, calMonth - 1, 0).getDate();
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === calYear && today.getMonth() + 1 === calMonth;

  if (calSelectedDay > daysInMonth) calSelectedDay = daysInMonth;
  if (calSelectedDay < 1) calSelectedDay = 1;

  calEventsByDay = {};
  let monthTotal = 0;
  for (const ev of events) {
    if (!calEventsByDay[ev.day]) calEventsByDay[ev.day] = [];
    calEventsByDay[ev.day].push(ev);
    monthTotal += convertAmountForDisplay(ev.amount, ev.currency, cur);
  }

  document.getElementById("cal-sum-count").textContent = events.length;
  document.getElementById("cal-sum-total").textContent = formatMoney(monthTotal, cur);

  let html = "";
  for (let i = startOffset - 1; i >= 0; i--) {
    html += `<div class="cal-cell other-month"><span class="cal-day-num">${prevMonthDays - i}</span></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = isCurrentMonth && today.getDate() === d;
    const isSelected = d === calSelectedDay;
    const dayEvents = calEventsByDay[d] || [];
    const hasEvents = dayEvents.length > 0;

    const visibleChips = dayEvents
      .slice(0, 2)
      .map(
        (ev) =>
          `<div class="cal-chip" style="background:${ev.color_hex}" title="${escapeHtml(ev.name)}: ${formatMoney(ev.amount, ev.currency)}">${escapeHtml(ev.name)}</div>`
      )
      .join("");
    const moreChip =
      dayEvents.length > 2 ? `<div class="cal-more">+${dayEvents.length - 2} daha</div>` : "";
    const dots = dayEvents
      .slice(0, 4)
      .map((ev) => `<span class="cal-dot" style="background:${ev.color_hex}"></span>`)
      .join("");

    html += `<button type="button" class="cal-cell ${isToday ? "today" : ""} ${hasEvents ? "has-events" : ""} ${isSelected ? "selected" : ""}" data-day="${d}" onclick="selectCalendarDay(${d})">
      <div class="cal-cell-top">
        <span class="cal-day-num">${d}</span>
      </div>
      <div class="cal-chips">${visibleChips}${moreChip}</div>
      <div class="cal-dots">${dots}</div>
    </button>`;
  }

  const totalCells = startOffset + daysInMonth;
  const trailing = (7 - (totalCells % 7)) % 7;
  for (let i = 1; i <= trailing; i++) {
    html += `<div class="cal-cell other-month"><span class="cal-day-num">${i}</span></div>`;
  }

  const gridEl = document.getElementById("cal-grid");
  gridEl.classList.remove("animating");
  void gridEl.offsetWidth;
  gridEl.innerHTML = html;
  gridEl.classList.add("animating");

  renderCalendarDayDetail(calSelectedDay);
}

function renderTemplates() {
  const grid = document.getElementById("templates-grid");
  grid.innerHTML = appState.templates
    .map((t) => {
      const campBadge = t.default_campaign
        ? `<div class="small" style="color:var(--success);display:flex;align-items:center;gap:4px;">${AppIcons.tag()}<span>${t.default_campaign.duration_cycles} dönem ${formatMoney(t.default_campaign.promo_price, t.currency)}</span></div>`
        : "";
      return `
        <div class="tpl-card" onclick="openModalFromTemplate('${t.id}')">
          <div>
            <div class="tpl-head">
              <span class="tpl-dot" style="background:${t.color_hex}"></span>
              <strong>${escapeHtml(t.name)}</strong>
            </div>
            <p class="muted small" style="margin-top:6px;">${escapeHtml(t.description_tr)}</p>
          </div>
          <div>
            <strong class="tabular">${formatMoney(t.suggested_price, t.currency)}</strong> <span class="muted small">/ ${cycleText(t.billing_cycle)}</span>
            ${campBadge}
          </div>
        </div>
      `;
    })
    .join("");
}

function renderSettings() {
  const s = appState.settings;
  document.getElementById("set-notifications").checked = s.notifications_enabled;
  document.getElementById("set-tray").checked = s.minimize_to_tray;
  document.getElementById("set-notify-days").value = s.default_notify_days_before;
  document.getElementById("set-currency").value = s.default_currency;
  document.getElementById("set-budget").value = s.monthly_budget ?? "";
  document.getElementById("set-rate-usd").value = s.exchange_rates?.usd_to_try ?? 35.0;
  document.getElementById("set-rate-eur").value = s.exchange_rates?.eur_to_try ?? 38.0;
  const trayRow = document.getElementById("set-tray-row");
  if (trayRow) {
    trayRow.classList.toggle("hidden", !!appState.is_mobile);
  }
}

function openModal(sub = null) {
  const todayStr = new Date().toISOString().slice(0, 10);
  document.getElementById("sub-modal").classList.remove("hidden");

  if (!sub) {
    document.getElementById("modal-title").textContent = "Yeni Abonelik";
    document.getElementById("f-id").value = "";
    document.getElementById("f-name").value = "";
    document.getElementById("f-category").value = "entertainment";
    document.getElementById("f-price").value = "";
    document.getElementById("f-currency").value = appState?.settings?.default_currency || "TRY";
    document.getElementById("f-cycle").value = "monthly";
    document.getElementById("f-start-date").value = todayStr;
    document.getElementById("f-notify-days").value = appState?.settings?.default_notify_days_before ?? 2;
    document.getElementById("f-color").value = "#2563eb";
    document.getElementById("f-pay-type").value = "credit_card";
    document.getElementById("f-pay-label").value = "";
    document.getElementById("f-pay-last4").value = "";
    document.getElementById("f-camp-enabled").checked = false;
    document.getElementById("f-camp-price").value = "20";
    document.getElementById("f-camp-cycles").value = "3";
    document.getElementById("f-camp-start").value = todayStr;
    document.getElementById("f-camp-note").value = "";
  } else {
    document.getElementById("modal-title").textContent = "Aboneliği Düzenle";
    document.getElementById("f-id").value = sub.id;
    document.getElementById("f-name").value = sub.name;
    document.getElementById("f-category").value = sub.category;
    document.getElementById("f-price").value = sub.price;
    document.getElementById("f-currency").value = sub.currency;
    if (typeof sub.billing_cycle === "object" && sub.billing_cycle.custom_days) {
      document.getElementById("f-cycle").value = "custom";
      document.getElementById("f-custom-days").value = sub.billing_cycle.custom_days;
    } else {
      document.getElementById("f-cycle").value = sub.billing_cycle;
    }
    document.getElementById("f-start-date").value = sub.start_date;
    document.getElementById("f-notify-days").value = sub.notify_days_before;
    document.getElementById("f-color").value = sub.color_hex;
    document.getElementById("f-pay-type").value = sub.payment_method.method_type;
    document.getElementById("f-pay-label").value = sub.payment_method.label || "";
    document.getElementById("f-pay-last4").value = sub.payment_method.last_four || "";

    const camp = sub.campaign;
    document.getElementById("f-camp-enabled").checked = !!(camp && camp.enabled);
    document.getElementById("f-camp-price").value = camp ? camp.promo_price : 20;
    document.getElementById("f-camp-cycles").value = camp ? camp.duration_cycles : 3;
    document.getElementById("f-camp-start").value = camp ? camp.start_date : sub.start_date;
    document.getElementById("f-camp-note").value = camp?.note || "";
  }

  toggleCustomDays();
  toggleCampaignFields();
  updatePayPreview();
}

window.openModalFromTemplate = function (tplId) {
  const tpl = appState.templates.find((t) => t.id === tplId);
  if (!tpl) return;
  const todayStr = new Date().toISOString().slice(0, 10);
  openModal({
    id: "",
    name: tpl.name,
    category: tpl.category,
    price: tpl.suggested_price,
    currency: tpl.currency,
    billing_cycle: tpl.billing_cycle,
    start_date: todayStr,
    notify_days_before: appState.settings.default_notify_days_before,
    color_hex: tpl.color_hex,
    payment_method: { method_type: "credit_card", label: "", last_four: null },
    campaign: tpl.default_campaign
      ? {
          enabled: true,
          promo_price: tpl.default_campaign.promo_price,
          duration_cycles: tpl.default_campaign.duration_cycles,
          start_date: todayStr,
          note: tpl.default_campaign.note,
        }
      : null,
  });
};

window.editSub = function (id) {
  const found = appState.subscriptions.find((x) => x.subscription.id === id);
  if (found) openModal(found.subscription);
};

window.toggleSub = async function (id) {
  appState = await invoke("toggle_subscription", { id });
  renderAll();
};

window.deleteSub = async function (id) {
  appState = await invoke("delete_subscription", { id });
  renderAll();
  showToast("Abonelik silindi.");
};

function closeModal() {
  document.getElementById("sub-modal").classList.add("hidden");
}

function toggleCustomDays() {
  const isCustom = document.getElementById("f-cycle").value === "custom";
  document.getElementById("custom-days-wrap").classList.toggle("hidden", !isCustom);
}

function toggleCampaignFields() {
  const enabled = document.getElementById("f-camp-enabled").checked;
  document.getElementById("camp-fields").classList.toggle("hidden", !enabled);
}

function updatePayPreview() {
  const type = document.getElementById("f-pay-type").value;
  const last4 = document.getElementById("f-pay-last4").value.trim();
  document.getElementById("pay-preview").innerHTML = `
    ${PaymentVisuals.getSvg(type, last4)}
    <div class="muted small">Seçilen ödeme yöntemi görseli abonelik kartında gösterilecektir.</div>
  `;
}

function generateUuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderQrChunk() {
  if (!qrChunks.length) return;
  const chunk = qrChunks[qrPageIndex];
  document.getElementById("qr-svg-box").innerHTML = chunk.svg;
  document.getElementById("qr-page-label").textContent = `${chunk.index} / ${chunk.total}`;
}

async function startCameraScan() {
  const camBox = document.getElementById("cam-box");
  const statusEl = document.getElementById("cam-status");
  const video = document.getElementById("qr-video");

  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    video.srcObject = camStream;
    camBox.classList.remove("hidden");
    document.getElementById("btn-stop-cam").classList.remove("hidden");

    if (!("BarcodeDetector" in window)) {
      statusEl.textContent = "Bu WebView'da otomatik QR tarama yok; QR metnini yapıştırarak aktarabilirsiniz.";
      return;
    }

    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    scannedQrParts.clear();
    statusEl.textContent = "QR kod kameraya tutuluyor...";

    camScanTimer = setInterval(async () => {
      if (!camStream || video.readyState < 2) return;
      try {
        const codes = await detector.detect(video);
        for (const code of codes) {
          if (code.rawValue && code.rawValue.startsWith("ABONE1:")) {
            scannedQrParts.add(code.rawValue);
            const parts = Array.from(scannedQrParts);
            document.getElementById("qr-import-text").value = parts.join("\n");
            statusEl.textContent = `${parts.length} QR parçası okundu.`;
          }
        }
      } catch (_) {}
    }, 450);
  } catch (err) {
    showToast("Kamera açılamadı: " + err.message);
  }
}

function stopCameraScan() {
  if (camScanTimer) { clearInterval(camScanTimer); camScanTimer = null; }
  if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; }
  document.getElementById("cam-box").classList.add("hidden");
  document.getElementById("btn-stop-cam").classList.add("hidden");
}

async function triggerNotifyCheck() {
  const count = await invoke("check_and_notify");
  showToast(count > 0 ? `${count} yaklaşan ödeme için bildirim gönderildi.` : "Yaklaşan ödeme bulunmuyor.");
}

document.addEventListener("DOMContentLoaded", () => {
  injectIcons();

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById(`tab-${tab}`).classList.add("active");
      const meta = TAB_META[tab] || ["Abonetik", ""];
      document.getElementById("page-title").textContent = meta[0];
      document.getElementById("page-subtitle").textContent = meta[1];
    });
  });

  document.getElementById("btn-add-sub").addEventListener("click", () => openModal(null));
  document.getElementById("btn-close-modal").addEventListener("click", closeModal);
  document.getElementById("btn-cancel-modal").addEventListener("click", closeModal);

  document.getElementById("f-cycle").addEventListener("change", toggleCustomDays);
  document.getElementById("f-camp-enabled").addEventListener("change", toggleCampaignFields);
  document.getElementById("f-pay-type").addEventListener("change", updatePayPreview);
  document.getElementById("f-pay-last4").addEventListener("input", updatePayPreview);

  document.getElementById("search-input").addEventListener("input", renderSubscriptions);
  document.getElementById("filter-category").addEventListener("change", renderSubscriptions);

  document.getElementById("btn-theme").addEventListener("click", async () => {
    const nextTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    if (appState) {
      appState.settings.theme = nextTheme;
      appState = await invoke("update_settings", { settings: appState.settings });
    }
  });

  document.getElementById("btn-notify-now").addEventListener("click", triggerNotifyCheck);
  document.getElementById("btn-notify-now-side").addEventListener("click", triggerNotifyCheck);

  document.getElementById("sub-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = document.getElementById("f-id").value || generateUuid();
    const cycleVal = document.getElementById("f-cycle").value;
    const billing_cycle =
      cycleVal === "custom"
        ? { custom_days: parseInt(document.getElementById("f-custom-days").value, 10) || 30 }
        : cycleVal;

    const campEnabled = document.getElementById("f-camp-enabled").checked;
    const startDate = document.getElementById("f-start-date").value;
    const existing = appState?.subscriptions?.find((x) => x.subscription.id === id)?.subscription;

    const sub = {
      id,
      name: document.getElementById("f-name").value.trim(),
      category: document.getElementById("f-category").value,
      price: parseFloat(document.getElementById("f-price").value) || 0,
      currency: document.getElementById("f-currency").value,
      billing_cycle,
      start_date: startDate,
      payment_method: {
        method_type: document.getElementById("f-pay-type").value,
        label: document.getElementById("f-pay-label").value.trim(),
        last_four: document.getElementById("f-pay-last4").value.trim() || null,
      },
      campaign: campEnabled
        ? {
            enabled: true,
            promo_price: parseFloat(document.getElementById("f-camp-price").value) || 0,
            duration_cycles: parseInt(document.getElementById("f-camp-cycles").value, 10) || 1,
            start_date: document.getElementById("f-camp-start").value || startDate,
            note: document.getElementById("f-camp-note").value.trim() || null,
          }
        : null,
      notify_days_before: parseInt(document.getElementById("f-notify-days").value, 10) || 2,
      active: existing ? existing.active : true,
      color_hex: document.getElementById("f-color").value,
      notes: existing ? existing.notes : null,
    };

    appState = await invoke("upsert_subscription", { sub });
    closeModal();
    renderAll();
    showToast("Abonelik kaydedildi.");
  });

  document.getElementById("cal-prev").addEventListener("click", () => {
    calMonth--;
    if (calMonth < 1) { calMonth = 12; calYear--; }
    calSelectedDay = 1;
    renderCalendar();
  });

  document.getElementById("cal-next").addEventListener("click", () => {
    calMonth++;
    if (calMonth > 12) { calMonth = 1; calYear++; }
    calSelectedDay = 1;
    renderCalendar();
  });

  document.getElementById("cal-today").addEventListener("click", () => {
    const now = new Date();
    calYear = now.getFullYear();
    calMonth = now.getMonth() + 1;
    calSelectedDay = now.getDate();
    renderCalendar();
  });

  document.getElementById("cal-add-for-day").addEventListener("click", () => {
    const mm = String(calMonth).padStart(2, "0");
    const dd = String(calSelectedDay).padStart(2, "0");
    const dateStr = `${calYear}-${mm}-${dd}`;
    openModal(null);
    document.getElementById("f-start-date").value = dateStr;
    document.getElementById("f-camp-start").value = dateStr;
  });

  document.getElementById("settings-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const budgetRaw = document.getElementById("set-budget").value.trim();
    const monthly_budget = budgetRaw ? parseFloat(budgetRaw) : null;
    const settings = {
      notifications_enabled: document.getElementById("set-notifications").checked,
      minimize_to_tray: document.getElementById("set-tray").checked,
      default_notify_days_before: parseInt(document.getElementById("set-notify-days").value, 10) || 2,
      default_currency: document.getElementById("set-currency").value,
      theme: document.documentElement.getAttribute("data-theme") || "dark",
      monthly_budget: monthly_budget && monthly_budget > 0 ? monthly_budget : null,
      exchange_rates: {
        usd_to_try: parseFloat(document.getElementById("set-rate-usd").value) || 35.0,
        eur_to_try: parseFloat(document.getElementById("set-rate-eur").value) || 38.0,
      },
    };
    appState = await invoke("update_settings", { settings });
    renderAll();
    showToast("Ayarlar kaydedildi.");
  });

  document.getElementById("btn-gen-qr").addEventListener("click", async () => {
    qrChunks = await invoke("generate_qr");
    qrPageIndex = 0;
    document.getElementById("qr-output").classList.remove("hidden");
    renderQrChunk();
  });

  document.getElementById("qr-prev").addEventListener("click", () => {
    if (qrPageIndex > 0) { qrPageIndex--; renderQrChunk(); }
  });

  document.getElementById("qr-next").addEventListener("click", () => {
    if (qrPageIndex < qrChunks.length - 1) { qrPageIndex++; renderQrChunk(); }
  });

  document.getElementById("btn-copy-qr-text").addEventListener("click", async () => {
    const allText = qrChunks.map((c) => c.raw_text).join("\n");
    await navigator.clipboard.writeText(allText);
    showToast("QR aktarım metni panoya kopyalandı.");
  });

  document.getElementById("btn-start-cam").addEventListener("click", startCameraScan);
  document.getElementById("btn-stop-cam").addEventListener("click", stopCameraScan);

  document.getElementById("btn-import-qr").addEventListener("click", async () => {
    const raw = document.getElementById("qr-import-text").value.trim();
    if (!raw) { showToast("Lütfen QR metni girin veya kamerayla tarayın."); return; }
    const qrTexts = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const replaceExisting = document.getElementById("qr-replace-check").checked;
    try {
      const [count, nextState] = await invoke("import_qr", { qrTexts, replaceExisting });
      appState = nextState;
      renderAll();
      showToast(`${count} abonelik QR üzerinden aktarıldı.`);
    } catch (err) {
      showToast("QR Hatası: " + err);
    }
  });

  document.getElementById("btn-export-json").addEventListener("click", async () => {
    const infoEl = document.getElementById("export-path-info");
    try {
      const savedPath = await invoke("export_json_to_file");
      infoEl.textContent = `Kaydedildi: ${savedPath}`;
      infoEl.classList.remove("hidden");
      showToast("JSON yedeği kaydedildi.");
    } catch (err) {
      infoEl.textContent = `Kayıt hatası: ${err}`;
      infoEl.classList.remove("hidden");
      showToast("Kayıt hatası: " + err);
    }
  });

  document.getElementById("btn-share-json").addEventListener("click", async () => {
    try {
      const handled = await invoke("share_json_file");
      if (handled) return;
    } catch (err) {
      showToast("Paylaşım hatası: " + err);
      return;
    }

    const jsonStr = await invoke("export_json");
    const filename = `abonetik-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    if (navigator.share) {
      try {
        const file = new File([jsonStr], filename, { type: "application/json" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: "Abonetik Yedeği", files: [file] });
        } else {
          await navigator.share({ title: "Abonetik Yedeği", text: jsonStr });
        }
        return;
      } catch (_) {}
    }
    await navigator.clipboard.writeText(jsonStr);
    showToast("JSON panoya kopyalandı.");
  });

  document.getElementById("btn-copy-json").addEventListener("click", async () => {
    const jsonStr = await invoke("export_json");
    await navigator.clipboard.writeText(jsonStr);
    showToast("JSON yedeği panoya kopyalandı.");
  });

  document.getElementById("file-import-json").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    try {
      const [count, nextState] = await invoke("import_json", { jsonContent: text, replaceExisting: false });
      appState = nextState;
      renderAll();
      showToast(`${count} abonelik dosyadan içe aktarıldı.`);
    } catch (err) {
      showToast("Dosya Hatası: " + err);
    }
    e.target.value = "";
  });

  document.getElementById("btn-fetch-rates").addEventListener("click", async () => {
    try {
      appState = await invoke("refresh_exchange_rates");
      renderAll();
      showToast(
        `Kurlar güncellendi: 1 USD = ${appState.settings.exchange_rates.usd_to_try} ₺, 1 EUR = ${appState.settings.exchange_rates.eur_to_try} ₺`
      );
    } catch (err) {
      showToast("Kur alınamadı: " + err);
    }
  });

  document.getElementById("btn-check-update").addEventListener("click", () => checkUpdates(false));
  document.getElementById("btn-close-update").addEventListener("click", () => {
    document.getElementById("update-modal").classList.add("hidden");
  });
  document.getElementById("btn-later-update").addEventListener("click", () => {
    document.getElementById("update-modal").classList.add("hidden");
  });
  document.getElementById("btn-install-update").addEventListener("click", async () => {
    if (!pendingUpdateUrl) return;
    const btn = document.getElementById("btn-install-update");
    btn.disabled = true;
    btn.textContent = "İndiriliyor...";
    try {
      const msg = await invoke("install_update", { url: pendingUpdateUrl });
      showToast(msg);
      document.getElementById("update-modal").classList.add("hidden");
    } catch (err) {
      showToast("Güncelleme hatası: " + err);
    } finally {
      btn.disabled = false;
      btn.textContent = "Güncellemeyi Yükle";
    }
  });

  refreshState();
});
