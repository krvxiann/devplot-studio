import { invoke } from '@tauri-apps/api/core';

interface AiHttpRequest { method: string; url: string; headers: [string, string][]; body?: string }
interface AiHttpResponse { status: number; body: string }

/** HTTP via Rust to avoid CORS + keep keys off the webview network layer. */
export async function aiHttp(req: AiHttpRequest, retries = 2): Promise<AiHttpResponse> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await invoke<AiHttpResponse>('ai_http', { request: req });
      // retry transient upstream/rate-limit statuses
      if (attempt < retries && (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504)) {
        await delay(400 * (attempt + 1));
        continue;
      }
      return res;
    } catch (e) {
      lastErr = e;
      if (attempt < retries) { await delay(400 * (attempt + 1)); continue; }
      throw e;
    }
  }
  throw lastErr ?? new Error('ai_http failed');
}

function delay(ms: number): Promise<void> { return new Promise((r) => setTimeout(r, ms)); }

export function jsonHeaders(extra: Record<string, string> = {}): [string, string][] {
  return [['Content-Type', 'application/json'], ...Object.entries(extra)];
}

/** Whether local-only providers can be reached (offline-capable). */
export function isLocalEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '::1' || u.hostname.endsWith('.local');
  } catch {
    return false;
  }
}
