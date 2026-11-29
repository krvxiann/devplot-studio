export type AiProviderKind =
  | 'lm-studio'
  | 'openai-compatible'
  | 'openai'
  | 'anthropic'
  | 'google'
  | 'openrouter'
  | 'custom';

export type AiMode = 'ask' | 'suggest' | 'edit' | 'agent';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  /** tool call id for role=tool */
  toolCallId?: string;
  /** assistant tool calls (for providers with tool calling) */
  toolCalls?: AiToolCall[];
  name?: string;
}

export interface AiToolDef {
  name: string;
  description: string;
  /** JSON Schema for arguments */
  parameters: Record<string, unknown>;
}

export interface AiToolCall {
  id: string;
  name: string;
  arguments: string; // raw JSON string
}

export interface CompletionResult {
  content: string;
  toolCalls?: AiToolCall[];
  finishReason?: string;
  raw?: unknown;
}

export interface CompletionOptions {
  temperature?: number;
  maxTokens?: number;
  stop?: string[];
  tools?: AiToolDef[];
  toolChoice?: 'auto' | 'none' | 'required';
  /** extra provider-specific params */
  extra?: Record<string, unknown>;
}

export interface AiCapabilities {
  chat: boolean;
  streaming: boolean;
  toolCalling: boolean;
  vision: boolean;
  /** approximate context window in tokens, if known */
  contextWindow?: number;
}

export interface AiProviderConfig {
  id: string;
  kind: AiProviderKind;
  name: string;
  endpoint: string;
  apiKey?: string;
  model: string;
  /** default generation params */
  temperature?: number;
  maxTokens?: number;
  extraParams?: Record<string, unknown>;
  /** user override for capability detection */
  capabilities?: Partial<AiCapabilities>;
  enabled?: boolean;
}

export interface ConnectionTestResult {
  ok: boolean;
  message: string;
  models?: string[];
  capabilities?: AiCapabilities;
}

export interface AiProvider {
  readonly id: string;
  readonly kind: AiProviderKind;
  readonly name: string;
  readonly config: AiProviderConfig;
  capabilities(): AiCapabilities;
  testConnection(): Promise<ConnectionTestResult>;
  listModels(): Promise<string[]>;
  complete(messages: ChatMessage[], options?: CompletionOptions): Promise<CompletionResult>;
}
