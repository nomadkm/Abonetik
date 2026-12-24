use std::collections::HashSet;
use std::path::PathBuf;
use std::sync::Mutex;

mod net;

use abone_core::calculator::{
    build_dashboard_summary_with_settings, date_at_cycle, due_notifications, evaluate_subscription,
    DashboardSummary, SubscriptionStatus,
};
use abone_core::models::{AppData, AppSettings, ServiceTemplate, Subscription};
use abone_core::storage::{load_app_data, merge_subscriptions, save_app_data};
use abone_core::templates::turkish_service_templates;
use abone_core::transfer::{
    decode_from_qr_texts, encode_to_qr_chunks, export_to_json, import_from_json, QrChunk,
};
use chrono::{Datelike, Local, NaiveDate};
use serde::Serialize;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_notification::NotificationExt;

#[cfg(desktop)]
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    WindowEvent,
};

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

pub struct AppState {
    pub data: Mutex<AppData>,
    pub file_path: PathBuf,
    pub notified_today: Mutex<HashSet<(uuid::Uuid, chrono::NaiveDate)>>,
}

#[derive(Debug, Serialize)]
pub struct FullViewState {
    pub subscriptions: Vec<SubscriptionWithStatus>,
    pub summary: DashboardSummary,
    pub settings: AppSettings,
    pub templates: Vec<ServiceTemplate>,
    pub is_mobile: bool,
}

#[derive(Debug, Serialize)]
pub struct SubscriptionWithStatus {
    pub subscription: Subscription,
    pub status: SubscriptionStatus,
}

fn build_view_state(data: &AppData) -> FullViewState {
    let today = Local::now().date_naive();
    let mut subscriptions: Vec<SubscriptionWithStatus> = data
        .subscriptions
        .iter()
        .cloned()
        .map(|sub| {
            let status = evaluate_subscription(&sub, today);
            SubscriptionWithStatus {
                subscription: sub,
                status,
            }
        })
        .collect();

    subscriptions.sort_by_key(|item| item.status.days_until);

    let summary = build_dashboard_summary_with_settings(&data.subscriptions, today, &data.settings);
    FullViewState {
        subscriptions,
        summary,
        settings: data.settings.clone(),
        templates: turkish_service_templates(),
        is_mobile: cfg!(any(target_os = "android", target_os = "ios")),
    }
}

#[tauri::command]
fn get_state(state: State<'_, AppState>) -> Result<FullViewState, String> {
    let data = state.data.lock().map_err(|e| e.to_string())?;
    Ok(build_view_state(&data))
}

#[tauri::command]
fn upsert_subscription(
    sub: Subscription,
    state: State<'_, AppState>,
) -> Result<FullViewState, String> {
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    if let Some(pos) = data.subscriptions.iter().position(|s| s.id == sub.id) {
        data.subscriptions[pos] = sub;
    } else {
        data.subscriptions.push(sub);
    }
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok(build_view_state(&data))
}

#[tauri::command]
fn delete_subscription(id: String, state: State<'_, AppState>) -> Result<FullViewState, String> {
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    let parsed = uuid::Uuid::parse_str(&id).map_err(|e| e.to_string())?;
    data.subscriptions.retain(|s| s.id != parsed);
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok(build_view_state(&data))
}

#[tauri::command]
fn toggle_subscription(id: String, state: State<'_, AppState>) -> Result<FullViewState, String> {
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    let parsed = uuid::Uuid::parse_str(&id).map_err(|e| e.to_string())?;
    if let Some(sub) = data.subscriptions.iter_mut().find(|s| s.id == parsed) {
        sub.active = !sub.active;
    }
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok(build_view_state(&data))
}

#[tauri::command]
fn update_settings(
    settings: AppSettings,
    state: State<'_, AppState>,
) -> Result<FullViewState, String> {
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    data.settings = settings;
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok(build_view_state(&data))
}

#[tauri::command]
fn export_json(state: State<'_, AppState>) -> Result<String, String> {
    let data = state.data.lock().map_err(|e| e.to_string())?;
    export_to_json(&data).map_err(|e| e.to_string())
}

#[cfg(target_os = "android")]
fn call_android_main_activity_str(
    method: &str,
    sig: &str,
    arg1: &str,
    arg2: &str,
) -> Result<Option<String>, String> {
    use jni::objects::{JObject, JString, JValue};
    use jni::JavaVM;

    let ctx = ndk_context::android_context();
    let vm = unsafe { JavaVM::from_raw(ctx.vm().cast()) }.map_err(|e| e.to_string())?;
    let mut env = vm.attach_current_thread().map_err(|e| e.to_string())?;
    let context_obj = unsafe { JObject::from_raw(ctx.context().cast()) };

    let class_loader = env
        .call_method(&context_obj, "getClassLoader", "()Ljava/lang/ClassLoader;", &[])
        .map_err(|e| e.to_string())?
        .l()
        .map_err(|e| e.to_string())?;

    let class_name = env
        .new_string("com.abonetik.app.MainActivity")
        .map_err(|e| e.to_string())?;

    let activity_class_obj = env
        .call_method(
            &class_loader,
            "loadClass",
            "(Ljava/lang/String;)Ljava/lang/Class;",
            &[JValue::Object(&class_name)],
        )
        .map_err(|e| e.to_string())?
        .l()
        .map_err(|e| e.to_string())?;

    let activity_class: jni::objects::JClass = activity_class_obj.into();
    let j_arg1 = env.new_string(arg1).map_err(|e| e.to_string())?;
    let j_arg2 = env.new_string(arg2).map_err(|e| e.to_string())?;

    let res = env.call_static_method(
        activity_class,
        method,
        sig,
        &[
            JValue::Object(&context_obj),
            JValue::Object(&j_arg1),
            JValue::Object(&j_arg2),
        ],
    );

    if env.exception_check().unwrap_or(false) {
        let _ = env.exception_clear();
        return Err("Android yerel çağrısı başarısız oldu.".to_string());
    }

    let res = res.map_err(|e| e.to_string())?;

    if sig.ends_with("Ljava/lang/String;") {
        let obj = res.l().map_err(|e| e.to_string())?;
        let j_str = JString::from(obj);
        let rust_str: String = env.get_string(&j_str).map_err(|e| e.to_string())?.into();
        Ok(Some(rust_str))
    } else {
        Ok(None)
    }
}

#[tauri::command]
fn share_json_file(state: State<'_, AppState>) -> Result<bool, String> {
    let json = {
        let data = state.data.lock().map_err(|e| e.to_string())?;
        export_to_json(&data).map_err(|e| e.to_string())?
    };
    let today_str = Local::now().format("%Y-%m-%d").to_string();
    let filename = format!("abonetik-yedek-{today_str}.json");

    #[cfg(target_os = "android")]
    {
        call_android_main_activity_str(
            "shareJsonFile",
            "(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)V",
            &filename,
            &json,
        )?;
        return Ok(true);
    }

    #[cfg(not(target_os = "android"))]
    {
        let _ = (filename, json);
        Ok(false)
    }
}

#[tauri::command]
fn export_json_to_file(_app: AppHandle, state: State<'_, AppState>) -> Result<String, String> {
    let json = {
        let data = state.data.lock().map_err(|e| e.to_string())?;
        export_to_json(&data).map_err(|e| e.to_string())?
    };

    let today_str = Local::now().format("%Y-%m-%d").to_string();
    let filename = format!("abonetik-yedek-{today_str}.json");

    #[cfg(target_os = "android")]
    {
        return call_android_main_activity_str(
            "saveBackupToPublicFolder",
            "(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
            &filename,
            &json,
        )?
        .ok_or_else(|| "Dosya yolu alınamadı.".to_string());
    }

    #[cfg(not(target_os = "android"))]
    {
        let candidate_dirs: Vec<PathBuf> = [
            _app.path().download_dir().ok(),
            _app.path().document_dir().ok(),
            _app.path().app_data_dir().ok(),
        ]
        .into_iter()
        .flatten()
        .collect();

        for dir in candidate_dirs {
            if !dir.exists() {
                let _ = std::fs::create_dir_all(&dir);
            }
            let target = dir.join(&filename);
            if std::fs::write(&target, &json).is_ok() {
                return Ok(target.to_string_lossy().to_string());
            }
        }

        Err("JSON dosyası hiçbir klasöre yazılamadı.".to_string())
    }
}

#[tauri::command]
fn import_json(
    json_content: String,
    replace_existing: bool,
    state: State<'_, AppState>,
) -> Result<(usize, FullViewState), String> {
    let incoming = import_from_json(&json_content).map_err(|e| e.to_string())?;
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    let count = if replace_existing {
        let len = incoming.len();
        data.subscriptions = incoming;
        len
    } else {
        merge_subscriptions(&mut data.subscriptions, incoming)
    };
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok((count, build_view_state(&data)))
}

#[tauri::command]
fn generate_qr(state: State<'_, AppState>) -> Result<Vec<QrChunk>, String> {
    let data = state.data.lock().map_err(|e| e.to_string())?;
    encode_to_qr_chunks(&data.subscriptions).map_err(|e| e.to_string())
}

#[tauri::command]
fn import_qr(
    qr_texts: Vec<String>,
    replace_existing: bool,
    state: State<'_, AppState>,
) -> Result<(usize, FullViewState), String> {
    let incoming = decode_from_qr_texts(&qr_texts).map_err(|e| e.to_string())?;
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    let count = if replace_existing {
        let len = incoming.len();
        data.subscriptions = incoming;
        len
    } else {
        merge_subscriptions(&mut data.subscriptions, incoming)
    };
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok((count, build_view_state(&data)))
}

#[derive(Debug, Serialize)]
pub struct CalendarEvent {
    pub day: u32,
    pub name: String,
    pub color_hex: String,
    pub amount: f64,
    pub currency: String,
    pub in_campaign: bool,
}

#[tauri::command]
fn get_month_calendar(
    year: i32,
    month: u32,
    state: State<'_, AppState>,
) -> Result<Vec<CalendarEvent>, String> {
    let data = state.data.lock().map_err(|e| e.to_string())?;
    let month_start = NaiveDate::from_ymd_opt(year, month, 1).ok_or("Geçersiz ay")?;
    let next_month = if month == 12 {
        NaiveDate::from_ymd_opt(year + 1, 1, 1)
    } else {
        NaiveDate::from_ymd_opt(year, month + 1, 1)
    }
    .ok_or("Geçersiz ay")?;

    let mut events = Vec::new();
    for sub in data.subscriptions.iter().filter(|s| s.active) {
        let mut idx = 0u32;
        while idx < 10_000 {
            let d = date_at_cycle(sub.start_date, sub.billing_cycle, idx);
            if d >= next_month {
                break;
            }
            if d >= month_start {
                let st = evaluate_subscription(sub, d);
                events.push(CalendarEvent {
                    day: d.day(),
                    name: sub.name.clone(),
                    color_hex: sub.color_hex.clone(),
                    amount: st.effective_price,
                    currency: sub.currency.clone(),
                    in_campaign: st.in_campaign,
                });
            }
            idx += 1;
        }
    }
    events.sort_by_key(|e| e.day);
    Ok(events)
}

#[tauri::command]
async fn refresh_exchange_rates(state: State<'_, AppState>) -> Result<FullViewState, String> {
    let rates = net::fetch_live_rates().await?;
    let mut data = state.data.lock().map_err(|e| e.to_string())?;
    data.settings.exchange_rates = rates;
    save_app_data(&state.file_path, &data).map_err(|e| e.to_string())?;
    Ok(build_view_state(&data))
}

#[tauri::command]
async fn check_for_updates() -> Result<net::UpdateInfo, String> {
    net::check_github_update().await
}

#[tauri::command]
async fn install_update(url: String, app: AppHandle) -> Result<String, String> {
    let bytes = net::download_trusted_asset(&url).await?;

    #[cfg(target_os = "windows")]
    {
        let current_exe = std::env::current_exe().map_err(|e| e.to_string())?;
        let tmp_exe = std::env::temp_dir().join("abonetik_update.exe");
        std::fs::write(&tmp_exe, &bytes).map_err(|e| e.to_string())?;

        let cur_str = current_exe.to_string_lossy().replace('\'', "''");
        let tmp_str = tmp_exe.to_string_lossy().replace('\'', "''");
        let script = format!(
            "Start-Sleep -Milliseconds 1500; Move-Item -Path '{}' -Destination '{}' -Force; Start-Process -FilePath '{}'",
            tmp_str, cur_str, cur_str
        );
        std::process::Command::new("powershell")
            .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
            .creation_flags(0x08000000)
            .spawn()
            .map_err(|e| e.to_string())?;

        app.exit(0);
        Ok("Güncelleme başlatıldı, uygulama yeniden açılıyor...".to_string())
    }

    #[cfg(target_os = "android")]
    {
        let _ = app;
        let cache_dir_str = call_android_main_activity_str(
            "getCacheDirPath",
            "(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
            "",
            "",
        )?
        .ok_or_else(|| "Android cache dizini alınamadı.".to_string())?;

        let cache_dir = PathBuf::from(cache_dir_str);
        if !cache_dir.exists() {
            std::fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
        }
        let apk_path = cache_dir.join("abonetik-update.apk");
        std::fs::write(&apk_path, &bytes).map_err(|e| e.to_string())?;

        let result = call_android_main_activity_str(
            "installApkFromCache",
            "(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;",
            "abonetik-update.apk",
            "",
        )?
        .unwrap_or_else(|| "ERROR:Yanıt alınamadı".to_string());

        return if result == "OK" {
            Ok("APK yükleyici açıldı.".to_string())
        } else if result == "PERMISSION_REQUIRED" {
            Ok("Lütfen açılan ekranda 'Bu kaynaktan izin ver' seçeneğini açın, ardından tekrar Güncellemeyi Yükle'ye basın.".to_string())
        } else {
            Err(result.trim_start_matches("ERROR:").to_string())
        };
    }

    #[cfg(not(any(target_os = "windows", target_os = "android")))]
    {
        let _ = (bytes, app);
        Err("Bu platformda otomatik yükleme desteklenmiyor.".to_string())
    }
}

#[tauri::command]
fn check_and_notify(app: AppHandle, state: State<'_, AppState>) -> Result<usize, String> {
    let (enabled, subs) = {
        let data = state.data.lock().map_err(|e| e.to_string())?;
        (data.settings.notifications_enabled, data.subscriptions.clone())
    };
    if !enabled {
        return Ok(0);
    }
    send_due_notifications(&app, &subs, true)
}

#[cfg(target_os = "windows")]
fn ensure_windows_aumid() {
    // Unpackaged .exe'lerin Windows 10/11 Toast bildirimi gösterebilmesi için HKCU AUMID kaydı
    let _ = std::process::Command::new("reg")
        .args([
            "add",
            r"HKCU\Software\Classes\AppUserModelId\com.abonetik.app",
            "/v",
            "DisplayName",
            "/t",
            "REG_SZ",
            "/d",
            "Abonetik",
            "/f",
        ])
        .creation_flags(0x08000000) // CREATE_NO_WINDOW
        .output();
}

fn show_notification(app: &AppHandle, title: &str, body: &str) {
    #[cfg(target_os = "android")]
    {
        if call_android_main_activity_str(
            "showLocalNotification",
            "(Landroid/content/Context;Ljava/lang/String;Ljava/lang/String;)V",
            title,
            body,
        )
        .is_ok()
        {
            return;
        }
    }

    if app
        .notification()
        .builder()
        .title(title)
        .body(body)
        .show()
        .is_ok()
    {
        return;
    }

    // Windows unpackaged .exe fallback: PowerShell WinRT Toast
    #[cfg(target_os = "windows")]
    {
        let esc = |s: &str| s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('\'', "''");
        let ps_script = format!(
            "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null; \
             [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null; \
             $xml = New-Object Windows.Data.Xml.Dom.XmlDocument; \
             $xml.LoadXml('<toast><visual><binding template=\"ToastText02\"><text id=\"1\">{}</text><text id=\"2\">{}</text></binding></visual></toast>'); \
             $toast = [Windows.UI.Notifications.ToastNotification]::new($xml); \
             [Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('{{1AC14E77-02E7-4E5D-B744-2EB1AE5198B7}}\\WindowsPowerShell\\v1.0\\powershell.exe').Show($toast);",
            esc(title),
            esc(body)
        );
        let _ = std::process::Command::new("powershell")
            .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ps_script])
            .creation_flags(0x08000000)
            .spawn();
    }
}

fn send_due_notifications(app: &AppHandle, subs: &[Subscription], force: bool) -> Result<usize, String> {
    let today = Local::now().date_naive();
    let due = due_notifications(subs, today);
    let state = app.state::<AppState>();
    let mut sent_count = 0usize;

    for (sub, st) in due {
        if !force
            && let Ok(mut cache) = state.notified_today.lock()
            && !cache.insert((sub.id, today))
        {
            continue;
        }
        let when_str = match st.days_until {
            0 => "BUGÜN".to_string(),
            1 => "YARIN".to_string(),
            d => format!("{d} gün sonra"),
        };
        let body = format!(
            "{} ödemesi {} ({:.2} {}). Ödeme: {}",
            sub.name,
            when_str,
            st.effective_price,
            sub.currency,
            sub.payment_method.method_type.label_tr()
        );
        show_notification(app, "Abonetik — Yaklaşan Ödeme", &body);
        sent_count += 1;
    }
    Ok(sent_count)
}

#[cfg(desktop)]
fn setup_desktop_tray(app: &tauri::App) -> tauri::Result<()> {
    let show_item = MenuItem::with_id(app, "show", "Abonetik'i Aç", true, None::<&str>)?;
    let check_item = MenuItem::with_id(
        app,
        "check_notify",
        "Yaklaşan Ödemeleri Kontrol Et",
        true,
        None::<&str>,
    )?;
    let quit_item = MenuItem::with_id(app, "quit", "Çıkış", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show_item, &check_item, &quit_item])?;

    let mut builder = TrayIconBuilder::new()
        .menu(&menu)
        .tooltip("Abonetik — Abonelik Takip")
        .show_menu_on_left_click(false);

    if let Some(icon) = app.default_window_icon() {
        builder = builder.icon(icon.clone());
    }

    builder
        .on_menu_event(|app, event| match event.id.as_ref() {
            "show" => {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
            "check_notify" => {
                let state = app.state::<AppState>();
                let subs = state
                    .data
                    .lock()
                    .map(|d| d.subscriptions.clone())
                    .unwrap_or_default();
                let sent = send_due_notifications(app, &subs, true).unwrap_or(0);
                if sent == 0 {
                    show_notification(app, "Abonetik", "Yaklaşan ödeme bulunmuyor.");
                }
            }
            "quit" => {
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                let app = tray.app_handle();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.set_focus();
                }
            }
        })
        .build(app)?;

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let data_dir = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| PathBuf::from("."));
            let file_path = data_dir.join("abonetik_data.json");
            let loaded = load_app_data(&file_path).unwrap_or_default();

            #[cfg(target_os = "windows")]
            ensure_windows_aumid();

            app.manage(AppState {
                data: Mutex::new(loaded),
                file_path,
                notified_today: Mutex::new(HashSet::new()),
            });

            #[cfg(desktop)]
            {
                setup_desktop_tray(app)?;

                // Tepsideyken ve arka planda yaklaşan ödeme bildirimlerini periyodik kontrol et
                let handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_secs(3));
                    loop {
                        let to_notify = {
                            let state = handle.state::<AppState>();
                            state.data.lock().ok().and_then(|data| {
                                if data.settings.notifications_enabled {
                                    Some(data.subscriptions.clone())
                                } else {
                                    None
                                }
                            })
                        };
                        if let Some(subs) = to_notify {
                            let _ = send_due_notifications(&handle, &subs, false);
                        }
                        std::thread::sleep(std::time::Duration::from_secs(30 * 60));
                    }
                });
            }

            Ok(())
        })
        .on_window_event(|_window, _event| {
            #[cfg(desktop)]
            if let WindowEvent::CloseRequested { api, .. } = _event {
                let minimize = {
                    let state = _window.app_handle().state::<AppState>();
                    state
                        .data
                        .lock()
                        .map(|d| d.settings.minimize_to_tray)
                        .unwrap_or(true)
                };
                if minimize {
                    let _ = _window.hide();
                    api.prevent_close();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            upsert_subscription,
            delete_subscription,
            toggle_subscription,
            update_settings,
            export_json,
            export_json_to_file,
            share_json_file,
            import_json,
            generate_qr,
            import_qr,
            get_month_calendar,
            refresh_exchange_rates,
            check_for_updates,
            install_update,
            check_and_notify
        ])
        .run(tauri::generate_context!())
        .expect("Abonetik başlatılırken hata oluştu");
}
