use serde::{Deserialize, Serialize};
use std::sync::Arc;

// ---------------------------------------------------------------------------
// Email (SMTP / IMAP) — Tauri commands
//
// The Tauri backend talks to the Cloudflare email-relay Worker. Passwords are
// stored ONLY in Cloudflare Secrets (never in this binary, never in .env).
// ---------------------------------------------------------------------------

#[derive(Debug, Serialize, Deserialize)]
pub struct EmailAccount {
    pub email: String,
    pub smtp_host: String,
    pub smtp_port: u16,
    pub smtp_secure: bool,
    pub imap_host: String,
    pub imap_port: u16,
    pub imap_secure: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SendEmailRequest {
    pub email: String,
    pub to: String,
    pub subject: String,
    pub body: String,
    pub smtp_host: String,
    pub smtp_port: u16,
    pub smtp_secure: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct SendEmailResult {
    pub success: bool,
    pub message_id: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TestConnectionResult {
    pub success: bool,
    pub smtp: bool,
    pub imap: bool,
}

#[tauri::command]
pub async fn test_email_connection(
    account: EmailAccount,
) -> Result<TestConnectionResult, String> {
    let worker_url = std::env::var("CLOUDFLARE_WORKER_EMAIL_URL")
        .map_err(|_| "CLOUDFLARE_WORKER_EMAIL_URL env var not set".to_string())?;

    let client = reqwest::Client::new();
    let resp = client
        .post(&format!("{}/api/email/test", worker_url))
        .json(&account)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    let body: TestConnectionResult = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;
    Ok(body)
}

#[tauri::command]
pub async fn send_email(
    req: SendEmailRequest,
) -> Result<SendEmailResult, String> {
    let worker_url = std::env::var("CLOUDFLARE_WORKER_EMAIL_URL")
        .map_err(|_| "CLOUDFLARE_WORKER_EMAIL_URL env var not set".to_string())?;

    let client = reqwest::Client::new();
    let resp = client
        .post(&format!("{}/api/email/send", worker_url))
        .json(&req)
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    let body: SendEmailResult = resp
        .json()
        .await
        .map_err(|e| format!("Failed to parse response: {}", e))?;
    Ok(body)
}

#[tauri::command]
pub async fn fetch_emails(
    email: String,
    imap_host: String,
    imap_port: u16,
    imap_secure: bool,
    limit: Option<u16>,
) -> Result<String, String> {
    let worker_url = std::env::var("CLOUDFLARE_WORKER_EMAIL_URL")
        .map_err(|_| "CLOUDFLARE_WORKER_EMAIL_URL env var not set".to_string())?;

    let client = reqwest::Client::new();
    let limit = limit.unwrap_or(50);
    let resp = client
        .get(&format!("{}/api/email/fetch", worker_url))
        .query(&[
            ("email", &email),
            ("imapHost", &imap_host),
            ("imapPort", &imap_port.to_string()),
            ("imapSecure", &imap_secure.to_string()),
            ("limit", &limit.to_string()),
        ])
        .send()
        .await
        .map_err(|e| format!("Request failed: {}", e))?;

    let body = resp
        .text()
        .await
        .map_err(|e| format!("Failed to read response: {}", e))?;
    Ok(body)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            test_email_connection,
            send_email,
            fetch_emails
        ])
        .run(tauri::generate_context!())
        .expect("error while running LX Mail Intelligence");
}
