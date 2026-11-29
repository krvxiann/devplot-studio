import type { AiProvider, AiProviderConfig, AiProviderKind } from './types';
import { LmStudioProvider, OpenAICompatibleProvider, OpenAIProvider, OpenRouterProvider } from './providers/OpenAICompatibleProvider';
import { AnthropicProvider } from './providers/AnthropicProvider';
import { GoogleProvider } from './providers/GoogleProvider';

export function createProvider(config: AiProviderConfig): AiProvider {
  switch (config.kind) {
    case 'lm-studio': return new LmStudioProvider(config);
    case 'openai': return new OpenAIProvider(config);
    case 'openrouter': return new OpenRouterProvider(config);
    case 'anthropic': return new AnthropicProvider(config);
    case 'google': return new GoogleProvider(config);
    case 'openai-compatible':
    case 'custom':
    default:
      return new OpenAICompatibleProvider(config, config.kind);
  }
}

/** Sensible defaults per kind. */
export function defaultConfigForKind(kind: AiProviderKind, id: string): AiProviderConfig {
  const base = { id, kind, name: kind, model: '', endpoint: '', enabled: true };
  switch (kind) {
    case 'lm-studio': return { ...base, name: 'LM Studio', endpoint: 'http://localhost:1234/v1', model: 'local-model' };
    case 'openai': return { ...base, name: 'OpenAI', endpoint: 'https://api.openai.com/v1', model: 'gpt-4o-mini' };
    case 'anthropic': return { ...base, name: 'Anthropic', endpoint: 'https://api.anthropic.com', model: 'claude-3-5-sonnet-latest' };
    case 'google': return { ...base, name: 'Google AI', endpoint: 'https://generativelanguage.googleapis.com', model: 'gemini-1.5-flash' };
    case 'openrouter': return { ...base, name: 'OpenRouter', endpoint: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini' };
    case 'openai-compatible': return { ...base, name: 'OpenAI-compatible', endpoint: 'http://localhost:1234/v1', model: 'local-model' };
    case 'custom': return { ...base, name: 'Custom', endpoint: '', model: '' };
    default: return base;
  }
}
