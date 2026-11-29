import type {
  AiCapabilities, AiProvider, AiProviderConfig, ChatMessage, CompletionOptions, CompletionResult, ConnectionTestResult,
} from '../types';
import { aiHttp, jsonHeaders } from '../transport';

function trimSlash(s: string): string { return s.replace(/\/+$/, ''); }

/** Anthropic Messages API. */
export class AnthropicProvider implements AiProvider {
  readonly id: string;
  readonly kind = 'anthropic' as const;
  readonly name: string;
  readonly config: AiProviderConfig;

  constructor(config: AiProviderConfig) {
    this.config = { ...config, endpoint: config.endpoint || 'https://api.anthropic.com' };
    this.id = config.id;
    this.name = config.name;
  }

  private base(): string { return trimSlash(this.config.endpoint); }

  private headers(): Record<string, string> {
    return {
      'x-api-key': this.config.apiKey ?? '',
      'anthropic-version': '2023-06-01',
    };
  }

  capabilities(): AiCapabilities {
    return { chat: true, streaming: true, toolCalling: this.config.capabilities?.toolCalling ?? true, vision: this.config.capabilities?.vision ?? true, ...this.config.capabilities };
  }

  async listModels(): Promise<string[]> { return []; } // Anthropic has no public model list endpoint in all regions

  async testConnection(): Promise<ConnectionTestResult> {
    if (!this.config.apiKey) return { ok: false, message: 'API key required' };
    try {
      const res = await this.complete([{ role: 'user', content: 'ping' }], { maxTokens: 1 });
      return { ok: true, message: `Connected. ${res.content ? 'Response received.' : 'OK'}`, capabilities: this.capabilities() };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : String(e) };
    }
  }

  async complete(messages: ChatMessage[], options: CompletionOptions = {}): Promise<CompletionResult> {
    const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
    const conv = messages.filter((m) => m.role !== 'system').map((m) => ({
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: m.content,
    }));

    const body: Record<string, unknown> = {
      model: this.config.model,
      max_tokens: options.maxTokens ?? this.config.maxTokens ?? 4096,
      temperature: options.temperature ?? this.config.temperature ?? 0.3,
      messages: conv,
      ...(system ? { system } : {}),
      ...this.config.extraParams,
      ...options.extra,
    };

    const res = await aiHttp({
      method: 'POST',
      url: `${this.base()}/v1/messages`,
      headers: jsonHeaders(this.headers()),
      body: JSON.stringify(body),
    });

    if (res.status >= 400) throw new Error(`Anthropic error ${res.status}: ${res.body.slice(0, 500)}`);

    const data = JSON.parse(res.body) as { content?: { type: string; text?: string }[]; stop_reason?: string };
    const text = (data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join('');
    return { content: text, finishReason: data.stop_reason, raw: data };
  }
}
