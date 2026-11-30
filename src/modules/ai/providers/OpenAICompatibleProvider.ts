import type {
  AiCapabilities, AiProvider, AiProviderConfig, AiProviderKind, ChatMessage,
  CompletionOptions, CompletionResult, ConnectionTestResult,
} from '../types';
import { aiHttp, jsonHeaders, isLocalEndpoint } from '../transport';

function trimSlash(s: string): string { return s.replace(/\/+$/, ''); }

/** OpenAI-compatible `/chat/completions`. Covers LM Studio, OpenAI, OpenRouter, custom. */
export class OpenAICompatibleProvider implements AiProvider {
  readonly id: string;
  readonly kind: AiProviderKind;
  readonly name: string;
  readonly config: AiProviderConfig;

  constructor(config: AiProviderConfig, kind: AiProviderKind = 'openai-compatible') {
    this.config = config;
    this.id = config.id;
    this.kind = kind;
    this.name = config.name;
  }

  protected baseUrl(): string { return trimSlash(this.config.endpoint || 'http://localhost:1234/v1'); }

  protected authHeaders(): Record<string, string> {
    const h: Record<string, string> = {};
    if (this.config.apiKey) h['Authorization'] = `Bearer ${this.config.apiKey}`;
    return h;
  }

  capabilities(): AiCapabilities {
    const local = isLocalEndpoint(this.baseUrl());
    return {
      chat: true,
      streaming: true,
      toolCalling: this.config.capabilities?.toolCalling ?? !local, // don't assume locals support tools
      vision: this.config.capabilities?.vision ?? false,
      contextWindow: this.config.capabilities?.contextWindow,
      ...this.config.capabilities,
    };
  }

  async listModels(): Promise<string[]> {
    try {
      const res = await aiHttp({ method: 'GET', url: `${this.baseUrl()}/models`, headers: jsonHeaders(this.authHeaders()) });
      if (res.status >= 400) return [];
      const data = JSON.parse(res.body) as { data?: { id: string }[]; models?: { id?: string; name?: string }[] };
      const list: { id?: string; name?: string }[] = (data.data ?? data.models ?? []) as { id?: string; name?: string }[];
      return list.map((m) => m.id ?? m.name ?? '').filter(Boolean);
    } catch {
      return [];
    }
  }

  async testConnection(): Promise<ConnectionTestResult> {
    // Do NOT rely on listModels swallowing errors: a failed request must report ok=false.
    try {
      const res = await aiHttp({ method: 'GET', url: `${this.baseUrl()}/models`, headers: jsonHeaders(this.authHeaders()) });
      if (res.status >= 400) {
        return { ok: false, message: `HTTP ${res.status}: ${res.body.slice(0, 200)}`, capabilities: this.capabilities() };
      }
      let models: string[] = [];
      try {
        const data = JSON.parse(res.body) as { data?: { id?: string }[]; models?: { id?: string; name?: string }[] };
        const list = (data.data ?? data.models ?? []) as { id?: string; name?: string }[];
        models = list.map((m) => m.id ?? m.name ?? '').filter(Boolean);
      } catch { /* empty body / unexpected shape -> still connected */ }
      return { ok: true, message: `Connected. ${models.length} model(s).`, models, capabilities: this.capabilities() };
    } catch (e) {
      return { ok: false, message: e instanceof Error ? e.message : String(e) };
    }
  }

  async complete(messages: ChatMessage[], options: CompletionOptions = {}): Promise<CompletionResult> {
    const body: Record<string, unknown> = {
      model: this.config.model,
      messages: messages.map((m) => ({
        role: m.role,
        content: m.content,
        ...(m.toolCalls && m.toolCalls.length ? { tool_calls: m.toolCalls.map((tc) => ({ id: tc.id, type: 'function', function: { name: tc.name, arguments: tc.arguments } })) } : {}),
        ...(m.toolCallId ? { tool_call_id: m.toolCallId } : {}),
        ...(m.name ? { name: m.name } : {}),
      })),
      temperature: options.temperature ?? this.config.temperature ?? 0.3,
      ...(options.maxTokens ?? this.config.maxTokens ? { max_tokens: options.maxTokens ?? this.config.maxTokens } : {}),
      ...(options.stop ? { stop: options.stop } : {}),
      ...this.config.extraParams,
      ...options.extra,
    };

    if (options.tools && options.tools.length && this.capabilities().toolCalling) {
      body.tools = options.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } }));
      body.tool_choice = options.toolChoice ?? 'auto';
    }

    const res = await aiHttp({
      method: 'POST',
      url: `${this.baseUrl()}/chat/completions`,
      headers: jsonHeaders(this.authHeaders()),
      body: JSON.stringify(body),
    });

    if (res.status >= 400) throw new Error(`Provider ${this.name} error ${res.status}: ${res.body.slice(0, 500)}`);

    const data = JSON.parse(res.body) as {
      choices?: { message?: { content?: string; tool_calls?: { id: string; function: { name: string; arguments: string } }[] }; finish_reason?: string }[];
    };
    const choice = data.choices?.[0];
    const msg = choice?.message;
    return {
      content: msg?.content ?? '',
      toolCalls: msg?.tool_calls?.map((tc) => ({ id: tc.id, name: tc.function.name, arguments: tc.function.arguments })),
      finishReason: choice?.finish_reason,
      raw: data,
    };
  }
}

export class LmStudioProvider extends OpenAICompatibleProvider {
  constructor(config: AiProviderConfig) { super({ ...config, endpoint: config.endpoint || 'http://localhost:1234/v1' }, 'lm-studio'); }
  capabilities(): AiCapabilities { return { ...super.capabilities(), chat: true, streaming: true, toolCalling: this.config.capabilities?.toolCalling ?? false }; }
}

export class OpenAIProvider extends OpenAICompatibleProvider {
  constructor(config: AiProviderConfig) { super({ ...config, endpoint: config.endpoint || 'https://api.openai.com/v1' }, 'openai'); }
}

export class OpenRouterProvider extends OpenAICompatibleProvider {
  constructor(config: AiProviderConfig) { super({ ...config, endpoint: config.endpoint || 'https://openrouter.ai/api/v1' }, 'openrouter'); }
}
