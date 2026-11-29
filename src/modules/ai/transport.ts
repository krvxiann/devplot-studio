import { invoke } from '@tauri-apps/api/core';

interface AiHttpRequest { method: string; url: string; headers: [string, string][]; body?: string }
interface AiHttpResponse { status: number; body: string }

/** HTTP via Rust to avoid CORS + keep keys off the webview network layer. */
export async function aiHttp(req: AiHttpRequest): Promise<AiHttpResponse> {
  return invoke<AiHttpResponse>('ai_http', { request: req });
}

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
