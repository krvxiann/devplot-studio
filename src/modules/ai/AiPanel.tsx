import { useMemo, useRef, useState } from 'react';
import { Send, Square } from 'lucide-react';
import { useT } from '@/shared/i18n/I18nProvider';
import { useAiProviderStore } from '@/store/aiProviderStore';
import { useProjectStore } from '@/store/projectStore';
import { useVisualEditorStore } from '@/modules/visual/visualEditorStore';
import { useActivityStore } from '@/store/activityStore';
import { useSettingsStore } from '@/store/settingsStore';
import { runAgent } from './agent/agent';
import { ActivityTimeline } from './ActivityTimeline';
import type { AiMode } from './types';
import { Button, IconButton } from '@/shared/ui';
import { Markdown } from '@/shared/ui/Markdown';

interface ChatItem { id: string; role: 'user' | 'assistant'; content: string }

const MODES: AiMode[] = ['ask', 'suggest', 'edit', 'agent'];

/** AI Agent panel: provider, mode, chat, real Activity Timeline. */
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
  const [aiMode, setAiMode] = useState<AiMode>(settingsMode);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [chat, setChat] = useState<ChatItem[]>([]);
  const cancelledRef = useRef(false);

  const activeProvider = getActiveProvider();
  // NOTE: select a stable reference, derive with useMemo (avoids infinite re-render, React #185)
  const activityEvents = useActivityStore((s) => s.events);
  const activeSkills = useMemo(() => activityEvents.filter((e) => e.kind === 'skill').slice(-12), [activityEvents]);

  async function send() {
    const text = input.trim();
    if (!text || !project || !activeProvider || busy) return;
    const provider = activeProvider; // capture
    const userMsg: ChatItem = { id: `u_${Date.now()}`, role: 'user', content: text };
    setChat((c) => [...c, userMsg]);
    setInput('');                 // clear field immediately (fix: sent text lingered)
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
        currentFile: undefined,
      });
      if (!cancelledRef.current) setChat((c) => [...c, { id: `a_${Date.now()}`, role: 'assistant', content: res.output || '' }]);
    } catch (e) {
      if (!cancelledRef.current) setChat((c) => [...c, { id: `a_${Date.now()}`, role: 'assistant', content: `**Error:** ${e instanceof Error ? e.message : String(e)}` }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* controls */}
      <div className="p-2 border-b border-[var(--dp-border)] flex flex-col gap-1.5 shrink-0">
        <select
          value={activeProviderId ?? ''}
          onChange={(e) => setActive(e.target.value)}
          className="w-full h-7 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]"
        >
          {providers.length === 0 && <option value="">{t('aiProviders.none')}</option>}
          {providers.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.model}</option>)}
        </select>
        <div className="flex gap-1">
          {MODES.map((m) => (
            <button key={m} type="button" onClick={() => setAiMode(m)} className={`flex-1 h-6 rounded-[4px] text-[10px] ${aiMode === m ? 'bg-[var(--dp-accent-dim)] text-[var(--dp-text)]' : 'text-[var(--dp-text-faint)] hover:bg-[var(--dp-bg-3)]'}`}>
              {t(`ai.${m}`)}
            </button>
          ))}
        </div>
        {!activeProvider && <p className="text-[10px] text-[var(--dp-warning)]">{t('aiProviders.configure')}</p>}
      </div>

      {/* activity */}
      <div className="flex-1 min-h-0 overflow-auto p-1">
        <ActivityTimeline />
        {activeSkills.length > 0 && (
          <div className="mt-2 pt-1 border-t border-[var(--dp-border)]">
            <div className="px-1 text-[9px] uppercase tracking-wide text-[var(--dp-text-faint)] mb-0.5">{t('skills.title')}</div>
            {activeSkills.map((s, i) => <div key={i} className="px-1.5 text-[10px] text-[var(--dp-text-dim)] truncate">✓ {s.title}</div>)}
          </div>
        )}
        {/* chat conversation */}
        {chat.length > 0 && (
          <div className="mt-2 flex flex-col gap-1.5 border-t border-[var(--dp-border)] pt-2">
            {chat.map((m) => (
              <div key={m.id} className={m.role === 'user' ? 'self-end max-w-[92%]' : 'self-start max-w-full'}>
                <div className={`rounded-[6px] px-2 py-1.5 border ${m.role === 'user' ? 'bg-[var(--dp-accent-dim)] border-[var(--dp-border)]' : 'bg-[var(--dp-bg-2)] border-[var(--dp-border)]'}`}>
                  {m.role === 'assistant' ? <Markdown text={m.content} /> : <span className="text-[11px] whitespace-pre-wrap">{m.content}</span>}
                </div>
              </div>
            ))}
            {busy && <div className="self-start text-[10px] text-[var(--dp-text-faint)]">…</div>}
          </div>
        )}
      </div>

      {/* input */}
      <div className="p-2 border-t border-[var(--dp-border)] shrink-0">
        <div className="flex gap-1.5 items-end">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
            placeholder={t('ai.placeholder')}
            rows={2}
            className="flex-1 resize-none px-2 py-1.5 text-[12px] rounded-[5px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]"
          />
          {busy ? (
            <IconButton label={t('ai.stop')} size={28} onClick={() => { cancelledRef.current = true; setBusy(false); }}><Square size={13} /></IconButton>
          ) : (
            <Button variant="primary" disabled={!input.trim() || !activeProvider || !project} onClick={() => void send()}><Send size={13} /></Button>
          )}
        </div>
      </div>
    </div>
  );
}
