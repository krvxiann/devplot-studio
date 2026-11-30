import { useState } from 'react';
import { Plus, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import { useAiProviderStore } from '@/store/aiProviderStore';
import { createProvider } from './providerRegistry';
import { useT } from '@/shared/i18n/I18nProvider';
import { Button } from '@/shared/ui';
import type { AiProviderKind, ConnectionTestResult } from './types';

const KINDS: AiProviderKind[] = ['lm-studio', 'openai-compatible', 'openai', 'anthropic', 'google', 'openrouter', 'custom'];

export function AiProvidersSettings() {
  const t = useT();
  const providers = useAiProviderStore((s) => s.providers);
  const activeProviderId = useAiProviderStore((s) => s.activeProviderId);
  const addProvider = useAiProviderStore((s) => s.addProvider);
  const updateProvider = useAiProviderStore((s) => s.updateProvider);
  const removeProvider = useAiProviderStore((s) => s.removeProvider);
  const setActive = useAiProviderStore((s) => s.setActive);

  const [tests, setTests] = useState<Record<string, ConnectionTestResult>>({});

  async function fetchModels(id: string) {
    const cfg = providers.find((p) => p.id === id);
    if (!cfg) return;
    const models = await createProvider(cfg).listModels();
    setTests((s) => ({ ...s, [id]: { ok: models.length > 0, message: `${models.length} model(s)`, models } }));
  }

  async function test(id: string) {
    const cfg = providers.find((p) => p.id === id);
    if (!cfg) return;
    const provider = createProvider(cfg);
    const result = await provider.testConnection();
    setTests((s) => ({ ...s, [id]: result }));
  }

  return (
    <div className="max-w-xl flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[14px] font-medium">{t('settings.aiProviders')}</h2>
        <Button variant="default" onClick={() => addProvider('lm-studio')}><Plus size={13} /> {t('common.create')}</Button>
      </div>
      <p className="text-[11px] text-[var(--dp-text-faint)]">{t('aiProviders.hint')}</p>

      {providers.length === 0 && <p className="text-[12px] text-[var(--dp-text-faint)]">{t('aiProviders.none')}</p>}

      {providers.map((p) => (
        <div key={p.id} className="border border-[var(--dp-border)] rounded-[8px] p-3 flex flex-col gap-2 bg-[var(--dp-bg-1)]">
          <div className="flex items-center gap-2">
            <input type="radio" checked={activeProviderId === p.id} onChange={() => setActive(p.id)} aria-label="active" />
            <input value={p.name} onChange={(e) => updateProvider(p.id, { name: e.target.value })} className="flex-1 h-7 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
            <select value={p.kind} onChange={(e) => updateProvider(p.id, { kind: e.target.value as AiProviderKind })} className="h-7 px-1 text-[11px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]">
              {KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <button type="button" onClick={() => removeProvider(p.id)} className="text-[var(--dp-text-faint)] hover:text-[var(--dp-error)]"><Trash2 size={14} /></button>
          </div>
          <Field label="Endpoint" value={p.endpoint} onChange={(v) => updateProvider(p.id, { endpoint: v })} />
          <Field label="API Key" value={p.apiKey ?? ''} type="password" onChange={(v) => updateProvider(p.id, { apiKey: v })} />
          <ModelPicker id={p.id} model={p.model} models={tests[p.id]?.models ?? []} onChange={(v) => updateProvider(p.id, { model: v })} onFetch={() => void fetchModels(p.id)} />
          <div className="flex items-center gap-2">
            <Button variant="default" onClick={() => void test(p.id)}>{t('aiProviders.test')}</Button>
            {tests[p.id] && (tests[p.id].ok ? <span className="flex items-center gap-1 text-[11px] text-[var(--dp-success)]"><CheckCircle2 size={12} />{tests[p.id].message}</span> : <span className="flex items-center gap-1 text-[11px] text-[var(--dp-error)]"><XCircle size={12} />{tests[p.id].message}</span>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <label className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-[11px] text-[var(--dp-text-dim)]">{label}</span>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="flex-1 h-7 px-2 text-[11px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
    </label>
  );
}


function ModelPicker({ id: _id, model, models, onChange, onFetch }: { id: string; model: string; models: string[]; onChange: (v: string) => void; onFetch: () => void }) {
  return (
    <label className="flex items-center gap-2">
      <span className="w-20 shrink-0 text-[11px] text-[var(--dp-text-dim)]">Model</span>
      <select value={model} onChange={(e) => onChange(e.target.value)} className="flex-1 min-w-0 h-7 px-1.5 text-[11px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]">
        {model && !models.includes(model) && <option value={model}>{model}</option>}
        {models.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
      <button type="button" onClick={onFetch} className="h-7 px-2 text-[11px] rounded-[5px] border border-[var(--dp-border-strong)] hover:bg-[var(--dp-bg-3)] shrink-0">Fetch</button>
    </label>
  );
}