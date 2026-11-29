use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct AiHttpRequest {
    pub method: String,
    pub url: String,
    #[serde(default)]
    pub headers: Vec<(String, String)>,
    #[serde(default)]
    pub body: Option<String>,
}

#[derive(Serialize)]
pub struct AiHttpResponse {
    pub status: u16,
    pub body: String,
}

/// Rust-side HTTP for AI providers. Avoids webview CORS and keeps API keys
/// off the network boundary; keys are passed per-call and never persisted here.
#[tauri::command]
pub async fn ai_http(request: AiHttpRequest) -> Result<AiHttpResponse, String> {
    let client = reqwest::Client::builder()
        .build()
        .map_err(|e| format!("http client: {e}"))?;

    let method = reqwest::Method::from_bytes(request.method.to_uppercase().as_bytes())
        .map_err(|e| format!("bad method: {e}"))?;

    let mut req = client.request(method, &request.url);
    for (k, v) in request.headers {
        req = req.header(k, v);
    }
    if let Some(body) = request.body {
        req = req.body(body);
    }

    let resp = req.send().await.map_err(|e| format!("request failed: {e}"))?;
    let status = resp.status().as_u16();
    let body = resp.text().await.map_err(|e| format!("read body: {e}"))?;
    Ok(AiHttpResponse { status, body })
}
