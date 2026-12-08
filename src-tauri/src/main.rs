// Windows'ta Release derlemesinde ekstra konsol penceresi açılmasını engeller
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    abonetik_lib::run()
}
