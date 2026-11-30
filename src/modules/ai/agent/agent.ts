import type { AiProvider, ChatMessage, AiMode, AiToolCall } from '../types';
import { AGENT_TOOLS, executeTool, createRestorePoint } from './tools';
import { useActivityStore } from '@/store/activityStore';
import { buildProjectContext } from '../projectContext';
import { listSkills } from '@/modules/skills/skillRegistry';
import { resolveSkills } from '@/modules/skills/skillResolver';
import { buildSkillsContext } from '@/modules/skills/skillContextBuilder';
import type { Skill, SkillActivation } from '@/modules/skills/types';

export interface AgentRunInput {
  provider: AiProvider;
  prompt: string;
  root: string;
  mode?: AiMode;
  maxSteps?: number;
  manualSkillIds?: string[];
  selected?: string;
  currentFile?: string;
  confirmDestructive?: boolean;
}

export interface AgentRunResult {
  output: string;
  steps: number;
  skills: SkillActivation[];
  toolCalls: number;
}

const SYSTEM_PREAMBLE = `You are the DevPlot Studio AI Agent: a senior frontend engineer working on a real local web project.
You operate on REAL files inside the project and a REAL preview. You are NOT a chat code generator.`;

/** Explicit tool guidance so even models without native tool calling use tools. */
const AGENT_TOOL_GUIDANCE = `# Use tools to actually build — do not just write code in chat

You MUST act on the project through TOOLS. Do NOT paste whole files or "here is the code" in your reply; use tools to read/write/edit files, create folders, and update the real preview DOM. Then verify.

## Tools
- list_files, read_file, create_file, edit_file, delete_file, rename_file, create_folder, search, analyze_structure
- create_component, apply_dom (drive real preview DOM), start_preview, reload_preview, check_errors
- editing real files automatically reloads the preview; call reload_preview if needed; call check_errors to verify.

## Workflow for creating a site
1. analyze_structure / list_files; read relevant files (don't dump everything).
2. create_folder + create_file for real files (index.html, style.css, app.js, components, assets).
3. Keep markup semantic, CSS in stylesheets, JS in app.js; keep existing project structure.
4. Prefer targeted edit_file over rewriting whole files; reuse components; no data loss.
5. reload_preview + check_errors; verify; then summarize what you did (no emojis, concise).`;

/** Appended when the provider has NO native tool calling. */
const TEXT_PROTOCOL = `# Tool-calling fallback (this model has no native tools)

To run tools, output a fenced JSON block and nothing else after it:

\`\`\`json
{ "actions": [ { "tool": "create_file", "args": { "path": "index.html", "contents": "<!doctype html>..." } } ] }
\`\`\`

- "tool" must be one of: list_files, read_file, create_file, edit_file, delete_file, rename_file, create_folder, search, analyze_structure, create_component, apply_dom, start_preview, reload_preview, check_errors.
- Provide correct "args". I will execute the actions and reply with results; then you continue. When done, output NO json block, just a short final summary. Do not put code in prose instead of actions.`;

const OUTPUT_STYLE = `# Output style\n- no emojis, no decorative symbols, plain text + standard Markdown, maximally clear and precise.\n- Reply in the SAME language the user writes in (e.g. Russian if the user writes Russian, English if English).\n- Keep the final summary short; do not paste whole files; the work happens through tools.`;

/** Autonomous agent loop with tool calling (native) OR text-action fallback + DevPlot Skills + Activity Timeline. */
export async function runAgent(input: AgentRunInput): Promise<AgentRunResult> {
  const { provider, prompt, root } = input;
  const mode = input.mode ?? 'agent';
  const maxSteps = input.maxSteps ?? 12;
  const activity = useActivityStore.getState();

  // ---- DevPlot Skills ----
  const availableSkills = await listSkills();
  const activations = resolveSkills(prompt, availableSkills, input.manualSkillIds ?? []);
  const chosenSkills = activations
    .map((a) => availableSkills.find((s) => s.id === a.skillId))
    .filter((s): s is Skill => Boolean(s));
  const skillsBlock = await buildSkillsContext(chosenSkills, { includeReferences: true });
  for (const a of activations) activity.add({ kind: 'skill', title: `Skill: ${a.name}`, detail: a.reason, status: 'done', skills: [a.name] });

  // ---- project context ----
  const projectContext = await buildProjectContext(root, prompt, { selected: input.selected, currentFile: input.currentFile });

  const allowTools = mode === 'edit' || mode === 'agent';
  const nativeTools = provider.capabilities().toolCalling && allowTools;

  const system = [
    SYSTEM_PREAMBLE,
    `Mode: ${mode}.`,
    allowTools ? AGENT_TOOL_GUIDANCE : 'In this mode, propose changes but do not apply them.',
    allowTools && !nativeTools ? TEXT_PROTOCOL : '',
    OUTPUT_STYLE,
    projectContext,
    skillsBlock,
  ].filter(Boolean).join('\n\n');

  const messages: ChatMessage[] = [{ role: 'system', content: system }, { role: 'user', content: prompt }];

  let toolCalls = 0;
  let output = '';
  let nudged = false;

  // restore point before autonomous mass changes
  if (mode === 'agent') {
    const restoreId = activity.add({ kind: 'restore', title: 'Creating restore point', status: 'running' });
    const dest = await createRestorePoint(root, 'ai').catch(() => '');
    activity.update(restoreId, { status: 'done', detail: dest });
  }

  for (let step = 0; step < maxSteps; step++) {
    const thinkId = activity.add({ kind: 'thinking', title: 'Thinking', status: 'running' });
    let res;
    try {
      res = await provider.complete(messages, {
        tools: nativeTools ? AGENT_TOOLS : undefined,
        toolChoice: nativeTools ? 'auto' : 'none',
      });
    } catch (e) {
      activity.update(thinkId, { status: 'error', detail: e instanceof Error ? e.message : String(e) });
      throw e;
    }
    activity.update(thinkId, { status: 'done' });

    if (res.content) output = res.content;

    // normalize tool calls: native OR text-protocol fallback
    const calls: AiToolCall[] = nativeTools
      ? (res.toolCalls ?? [])
      : (allowTools ? parseTextActions(res.content) : []);

    if (!calls.length || !allowTools) {
      // Retry-for-action: a no-native-tools model that wrote prose instead of actions gets one corrective nudge.
      if (allowTools && !nativeTools && !calls.length && !nudged) {
        nudged = true;
        messages.push({ role: 'assistant', content: res.content ?? '' });
        messages.push({
          role: 'user',
          content: 'You did NOT run any tools. Do not describe the project or paste code. Output a fenced ```json {"actions":[{"tool":"...","args":{...}}]}``` block to actually make the changes, then continue.',
        });
        continue;
      }
      if (res.content) activity.add({ kind: 'message', title: 'Response', detail: res.content.slice(0, 200), status: 'done' });
      break;
    }

    if (nativeTools) {
      messages.push({ role: 'assistant', content: res.content ?? '', toolCalls: calls });
    } else {
      messages.push({ role: 'assistant', content: res.content ?? '' });
    }

    const resultLines: string[] = [];
    for (const call of calls) {
      toolCalls++;
      const id = activity.add({ kind: 'tool-start', title: call.name, detail: call.arguments?.slice(0, 160), status: 'running' });
      const result = await executeTool(call.name, call.arguments ?? '{}', root);
      const isError = result.startsWith('ERROR');
      activity.update(id, { kind: 'tool-end', status: isError ? 'error' : 'done', detail: result.slice(0, 200) });
      if (nativeTools) {
        messages.push({ role: 'tool', toolCallId: call.id, name: call.name, content: result });
      } else {
        resultLines.push(`### tool ${call.name} result\n${result}`);
      }
    }
    if (!nativeTools && resultLines.length) {
      messages.push({ role: 'user', content: `Tool results:\n\n${resultLines.join('\n\n')}\n\nContinue. If done, output no json block.` });
    }
  }

  return { output, steps: maxSteps, skills: activations, toolCalls };
}

/** Parse ```json {"actions":[...]}``` (or raw JSON) into tool calls. */
function parseTextActions(content: string): AiToolCall[] {
  const out: AiToolCall[] = [];
  const candidates: string[] = [];
  const fence = content.match(/```json\s*([\s\S]*?)```/i) ?? content.match(/```\s*([\s\S]*?)```/);
  if (fence) candidates.push(fence[1]);
  const raw = content.trim();
  if (raw.startsWith('{')) candidates.push(raw);

  for (const cand of candidates) {
    try {
      const obj = JSON.parse(cand.trim()) as { actions?: { tool?: string; name?: string; args?: unknown; arguments?: unknown }[] };
      const actions = obj.actions ?? [];
      let i = 0;
      for (const a of actions) {
        const name = a.tool ?? a.name;
        if (!name) continue;
        const args = a.args ?? a.arguments ?? {};
        out.push({ id: `txt_${Date.now()}_${i++}`, name, arguments: typeof args === 'string' ? args : JSON.stringify(args) });
      }
    } catch { /* ignore non-JSON */ }
  }
  return out;
}
