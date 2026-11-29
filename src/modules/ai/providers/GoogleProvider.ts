import type {
  AiCapabilities, AiProvider, AiProviderConfig, ChatMessage, CompletionOptions, CompletionResult, ConnectionTestResult,
} from '../types';
import { aiHttp, jsonHeaders } from '../transport';

function trimSlash(s: string): string { return s.replace(/\/+$/, ''); }

/** Google AI (Gemini) `generateContent`. */
export class GoogleProvider implements AiProvider {
  readonly id: string;
  readonly kind = 'google' as const;
  readonly name: string;
  readonly config: AiProviderConfig;

  constructor(config: AiProviderConfig) {
    this.config = { ...config, endpoint: config.endpoint || 'https://generativelanguage.googleapis.com' };
    this.id = config.id;
    this.name = config.name;
  }

  private base(): string { return trimSlash(this.config.endpoint); }

  capabilities(): AiCapabilities {
    return { chat: true, streaming: true, toolCalling: this.config.capabilities?.toolCalling ?? true, vision: this.config.capabilities?.vision ?? true, ...this.config.capabilities };
  }

  async listModels(): Promise<string[]> {
    try {
      const res = await aiHttp({ method: 'GET', url: `${this.base()}/v1beta/models?key=${encodeURIComponent(this.config.apiKey ?? '')}`, headers: [] });
      if (res.status >= 400) return [];
      const data = JSON.parse(res.body) as { models?: { name: string }[] };
      return (data.models ?? []).map((m) => m.name.replace(/^models\//, ''));
    } catch { return []; }
  }

  async testConnection(): Promise<ConnectionTestResult> {
    if (!this.config.apiKey) return { ok: false, message: 'API key required' };
    const models = await this.listModels();
    return { ok: models.length > 0, message: models.length ? `Connected. ${models.length} model(s).` : 'Could not list models', models, capabilities: this.capabilities() };
  }

  async complete(messages: ChatMessage[], options: CompletionOptions = {}): Promise<CompletionResult> {
    const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const contents = messages.filter((m) => m.role !== 'system').map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const body: Record<string, unknown> = {
      contents,
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      generationConfig: {
        temperature: options.temperature ?? this.config.temperature ?? 0.3,
        ...(options.maxTokens ?? this.config.maxTokens ? { maxOutputTokens: options.maxTokens ?? this.config.maxTokens } : {}),
      },
      ...this.config.extraParams,
      ...options.extra,
    };

    const url = `${this.base()}/v1beta/models/${encodeURIComponent(this.config.model)}:generateContent?key=${encodeURIComponent(this.config.apiKey ?? '')}`;
    const res = await aiHttp({ method: 'POST', url, headers: jsonHeaders(), body: JSON.stringify(body) });

    if (res.status >= 400) throw new Error(`Google AI error ${res.status}: ${res.body.slice(0, 500)}`);

    const data = JSON.parse(res.body) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('');
    return { content: text, raw: data };
  }
}
