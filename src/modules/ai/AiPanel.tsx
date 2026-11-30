import { useState } from 'react';
import { Send, Square, Trash2, Activity, Copy, Check } from 'lucide-react';
import { useT } from '@/shared/i18n/I18nProvider';
import { useAiProviderStore } from '@/store/aiProviderStore';
import { useProjectStore } from '@/store/projectStore';
import { useVisualEditorStore } from '@/modules/visual/visualEditorStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useAiChatStore } from '@/store/aiChatStore';
import { runAgent } from './agent/agent';
import { ActivityTimeline } from './ActivityTimeline';
import type { AiMode } from './types';
import { Button, IconButton } from '@/shared/ui';
import { Markdown } from '@/shared/ui/Markdown';

const MODES: AiMode[] = ['ask', 'suggest', 'edit', 'agent'];

/** Clean, professional AI dialog. Chat history persisted; Activity separated (not in chat). */
export function AiPanel() {
  const t = useT();
  const providers = useAiProviderStore((s) => s.providers);
  const activeProviderId = useAiProviderStore((s) => s.activeProviderId);
  const setActive = useAiProviderStore((s) => s.setActive);
  const getActiveProvider = useAiProviderStore((s) => s.getActiveProvider);
  const project = useProjectStore((s) => s.current);
  const selected = useVisualEditorStore((s) => s.selected);

  const settingsMode = useSettingsStore((s) => s.ai.mode);
  const maxSteps = useSettingsStore((s) => s.ai.maxSteps);

  // persisted chat history
  const chat = useAiChatStore((s) => s.messages);
  const addMessage = useAiChatStore((s) => s.add);
  const clearChat = useAiChatStore((s) => s.clear);

  const [aiMode, setAiMode] = useState<AiMode>(settingsMode);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const cancelledRef = useState(() => ({ current: false }))[0];

  const activeProvider = getActiveProvider();

  async function send() {
    const text = input.trim();
    if (!text || !project || !activeProvider || busy) return;
    const provider = activeProvider;
    addMessage('user', text);
    setInput('');
    cancelledRef.current = false;
    setBusy(true);
    try {
      const res = await runAgent({
        provider,
        prompt: text,
        root: project.rootPath,
        mode: aiMode,
        maxSteps,
        selected: selected?.outerHTML,
      });
      if (!cancelledRef.current) addMessage('assistant', res.output || '');
    } catch (e) {
      if (!cancelledRef.current) addMessage('assistant', `**Error:** ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0 bg-[var(--dp-bg-1)]">
      {/* controls */}
      <div className="p-2 border-b border-[var(--dp-border)] flex flex-col gap-1.5 shrink-0">
        <select
          value={activeProviderId ?? ''}
          onChange={(e) => setActive(e.target.value)}
          className="w-full h-8 px-2 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]"
        >
          {providers.length === 0 && <option value="">{t('aiProviders.none')}</option>}
          {providers.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.model}</option>)}
        </select>
        <div className="flex gap-1">
          {MODES.map((m) => (
            <button key={m} type="button" onClick={() => setAiMode(m)} className={`flex-1 h-7 rounded-[5px] text-[11px] ${aiMode === m ? 'bg-[var(--dp-accent-dim)] text-[var(--dp-text)]' : 'text-[var(--dp-text-faint)] hover:bg-[var(--dp-bg-3)]'}`}>
              {t(`ai.${m}`)}
            </button>
          ))}
        </div>
        {!activeProvider && <p className="text-[10px] text-[var(--dp-warning)]">{t('aiProviders.configure')}</p>}
      </div>

      {/* chat history (clean; activity is separate) */}
      <div className="flex-1 min-h-0 overflow-auto p-3 space-y-3">
        {chat.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center gap-2 text-[var(--dp-text-faint)] px-4">
            <p className="text-[12px]">{t('ai.placeholder')}</p>
          </div>
        )}
        {chat.map((m) => <Message key={m.id} role={m.role} content={m.content} />)}
        {busy && <div className="text-[11px] text-[var(--dp-text-faint)]">…</div>}
      </div>

      {/* separate activity timeline (collapsible, NOT in chat flow) */}
      <details className="border-t border-[var(--dp-border)] shrink-0 max-h-48 overflow-auto">
        <summary className="px-2 h-7 flex items-center gap-1.5 text-[11px] text-[var(--dp-text-dim)] cursor-pointer select-none">
          <Activity size={12} /> Activity
        </summary>
        <div className="p-1"><ActivityTimeline /></div>
      </details>

      {/* input */}
      <div className="p-2 border-t border-[var(--dp-border)] shrink-0">
        <div className="flex gap-1.5 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
            placeholder={t('ai.placeholder')}
            rows={2}
            className="flex-1 resize-none px-2.5 py-2 text-[12.5px] rounded-[6px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]"
          />
          {busy ? (
            <IconButton label={t('ai.stop')} size={30} onClick={() => { cancelledRef.current = true; setBusy(false); }}><Square size={13} /></IconButton>
          ) : (
            <Button variant="primary" disabled={!input.trim() || !activeProvider || !project} onClick={() => void send()}><Send size={13} /></Button>
          )}
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <span className="text-[10px] text-[var(--dp-text-faint)]">Enter — send · Shift+Enter — newline</span>
          <button type="button" onClick={clearChat} className="flex items-center gap-1 text-[10px] text-[var(--dp-text-faint)] hover:text-[var(--dp-text)]"><Trash2 size={11} /> clear</button>
        </div>
      </div>
    </div>
  );
}

function Message({ role, content }: { role: 'user' | 'assistant'; content: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() { try { await navigator.clipboard.writeText(content); setCopied(true); setTimeout(() => setCopied(false), 1200); } catch { /* ignore */ } }

  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[90%] rounded-[8px] px-3 py-2 bg-[var(--dp-accent-dim)] border border-[var(--dp-border)] text-[12.5px] whitespace-pre-wrap">{content}</div>
      </div>
    );
  }
  return (
    <div className="group flex flex-col gap-1">
      <div className="rounded-[8px] px-3 py-2 bg-[var(--dp-bg-2)] border border-[var(--dp-border)]"><Markdown text={content} /></div>
      <button type="button" onClick={() => void copy()} className="self-start flex items-center gap-1 text-[10px] text-[var(--dp-text-faint)] opacity-0 group-hover:opacity-100 hover:text-[var(--dp-text)]">
        {copied ? <Check size={10} /> : <Copy size={10} />} {copied ? 'copied' : 'copy'}
      </button>
    </div>
  );
}
