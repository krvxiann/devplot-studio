import type { AiProvider, ChatMessage, AiMode } from '../types';
import { AGENT_TOOLS, executeTool, createRestorePoint } from './tools';
import { useActivityStore } from '@/store/activityStore';
import { buildProjectContext } from '../projectContext';
import { listSkills } from '@/modules/skills/skillRegistry';
import { resolveSkills } from '@/modules/skills/skillResolver';
import { buildSkillsContext } from '@/modules/skills/skillContextBuilder';
import type { SkillActivation } from '@/modules/skills/types';

export interface AgentRunInput {
  provider: AiProvider;
  prompt: string;
  root: string;
  mode?: AiMode;
  maxSteps?: number;
  manualSkillIds?: string[];
  /** selected element context */
  selected?: string;
  currentFile?: string;
  /** approve destructive ops */
  confirmDestructive?: boolean;
}

export interface AgentRunResult {
  output: string;
  steps: number;
  skills: SkillActivation[];
  toolCalls: number;
}

const SYSTEM_PREAMBLE = `You are the DevPlot Studio AI Agent: a senior frontend engineer working on a real local web project.
Use tools to inspect and edit real files inside the project. Verify your work. Keep changes minimal and safe.`;

/** Autonomous agent loop with tool calling + DevPlot Skills + Activity Timeline. */
export async function runAgent(input: AgentRunInput): Promise<AgentRunResult> {
  const { provider, prompt, root } = input;
  const mode = input.mode ?? 'agent';
  const maxSteps = input.maxSteps ?? 12;
  const activity = useActivityStore.getState();

  // ---- DevPlot Skills resolution ----
  const availableSkills = await listSkills();
  const activations = resolveSkills(prompt, availableSkills, input.manualSkillIds ?? []);
  const chosenSkills = activations.map((a) => availableSkills.find((s) => s.id === a.skillId)).filter(Boolean);
  const skillsBlock = await buildSkillsContext(chosenSkills as NonNullable<typeof chosenSkills[number]>[], { includeReferences: true });
  for (const a of activations) {
    activity.add({ kind: 'skill', title: `Skill: ${a.name}`, detail: a.reason, status: 'done', skills: [a.name] });
  }

  // ---- project context ----
  const projectContext = await buildProjectContext(root, prompt, { selected: input.selected, currentFile: input.currentFile });

  const system = [
    SYSTEM_PREAMBLE,
    `Mode: ${mode}.`,
    mode === 'agent' ? 'You may edit files and use tools autonomously.' : mode === 'suggest' ? 'Propose changes; do not apply them.' : '',
    projectContext,
    skillsBlock,
  ].filter(Boolean).join('\n\n');

  const messages: ChatMessage[] = [
    { role: 'system', content: system },
    { role: 'user', content: prompt },
  ];

  const canUseTools = provider.capabilities().toolCalling && mode !== 'ask' && mode !== 'suggest';
  let toolCalls = 0;
  let output = '';

  // restore point before autonomous mass changes
  if (mode === 'agent') {
    const restoreId = activity.add({ kind: 'restore', title: 'Creating restore point', status: 'running' });
    const dest = await createRestorePoint(root, 'ai').catch(() => '');
    activity.update(restoreId, { status: 'done', detail: dest });
  }

  for (let step = 0; step < maxSteps; step++) {
    const thinkId = activity.add({ kind: 'thinking', title: 'Thinking…', status: 'running' });
    const res = await provider.complete(messages, {
      tools: canUseTools ? AGENT_TOOLS : undefined,
      toolChoice: canUseTools ? 'auto' : 'none',
    });
    activity.update(thinkId, { status: 'done' });

    if (res.content) output = res.content;

    const calls = res.toolCalls ?? [];
    if (!calls.length || !canUseTools) {
      if (res.content) activity.add({ kind: 'message', title: 'Response', detail: res.content.slice(0, 200), status: 'done' });
      break;
    }

    // record assistant message with tool calls
    messages.push({ role: 'assistant', content: res.content ?? '', toolCalls: calls });

    for (const call of calls) {
      toolCalls++;
      const id = activity.add({ kind: 'tool-start', title: call.name, detail: call.arguments?.slice(0, 160), status: 'running' });
      const result = await executeTool(call.name, call.arguments ?? '{}', root);
      const isError = result.startsWith('ERROR');
      activity.update(id, { kind: 'tool-end', status: isError ? 'error' : 'done', detail: result.slice(0, 200) });
      messages.push({ role: 'tool', toolCallId: call.id, name: call.name, content: result });
    }
  }

  return { output, steps: maxSteps, skills: activations, toolCalls };
}
