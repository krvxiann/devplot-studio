import { useState } from 'react';
import { useVisualEditorStore } from './visualEditorStore';
import { useT } from '@/shared/i18n/I18nProvider';

/** Right-panel inspector: Layout / Typography / Appearance / Advanced. */
export function PropertiesInspector() {
  const t = useT();
  const el = useVisualEditorStore((s) => s.selected);

  if (!el) {
    return (
      <div className="p-3">
        <p className="text-[12px] text-[var(--dp-text-dim)]">{t('workspace.noSelection')}</p>
        <p className="text-[11px] text-[var(--dp-text-faint)] mt-1">{t('workspace.noSelectionHint')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 p-2.5 text-[12px]">
      {/* header */}
      <div className="flex items-center gap-1.5">
        <span className="dp-font-mono text-[11px] px-1.5 py-0.5 rounded bg-[var(--dp-bg-2)] border border-[var(--dp-border)]">{el.tag}</span>
        <span className="truncate text-[var(--dp-text-dim)]">{el.name}</span>
      </div>

      <Section title={t('inspector.layout')}>
        <Row><Lbl>Display</Lbl><StyleSelect prop="display" value={el.computed.display} options={['block','inline','inline-block','flex','grid','none','inline-flex','inline-grid','contents']} /></Row>
        <Row><Lbl>Position</Lbl><StyleSelect prop="position" value={el.computed.position} options={['static','relative','absolute','fixed','sticky']} /></Row>
        <BoxRow label="Width" prop="width" value={el.computed.width} />
        <BoxRow label="Height" prop="height" value={el.computed.height} />
        <Pair label="Min W" prop="minWidth" value={el.computed.minWidth} label2="Max W" prop2="maxWidth" value2={el.computed.maxWidth} />
        <Pair label="Min H" prop="minHeight" value={el.computed.minHeight} label2="Max H" prop2="maxHeight" value2={el.computed.maxHeight} />
        <Box4 label="Margin" props={['marginTop','marginRight','marginBottom','marginLeft']} values={[el.computed.marginTop, el.computed.marginRight, el.computed.marginBottom, el.computed.marginLeft]} />
        <Box4 label="Padding" props={['paddingTop','paddingRight','paddingBottom','paddingLeft']} values={[el.computed.paddingTop, el.computed.paddingRight, el.computed.paddingBottom, el.computed.paddingLeft]} />
        <BoxRow label="Top" prop="top" value={el.computed.top} />
        <BoxRow label="Right" prop="right" value={el.computed.right} />
        <BoxRow label="Bottom" prop="bottom" value={el.computed.bottom} />
        <BoxRow label="Left" prop="left" value={el.computed.left} />
        <BoxRow label="Gap" prop="gap" value={el.computed.gap} />
        <BoxRow label="Overflow" prop="overflow" value={el.computed.overflow} />
        <BoxRow label="Z-Index" prop="zIndex" value={el.computed.zIndex} />
        {el.computed.display.includes('flex') || el.computed.display.includes('grid') ? (
          <>
            <BoxRow label="Direction" prop="flexDirection" value={el.computed.flexDirection} />
            <BoxRow label="Justify" prop="justifyContent" value={el.computed.justifyContent} />
            <BoxRow label="Align" prop="alignItems" value={el.computed.alignItems} />
            <BoxRow label="Wrap" prop="flexWrap" value={el.computed.flexWrap} />
            <BoxRow label="Grid Cols" prop="gridTemplateColumns" value={el.computed.gridTemplateColumns} />
            <BoxRow label="Grid Rows" prop="gridTemplateRows" value={el.computed.gridTemplateRows} />
          </>
        ) : null}
      </Section>

      <Section title={t('inspector.typography')}>
        <BoxRow label="Font" prop="fontFamily" value={el.computed.fontFamily} />
        <Pair label="Size" prop="fontSize" value={el.computed.fontSize} label2="Weight" prop2="fontWeight" value2={el.computed.fontWeight} />
        <Pair label="Line H" prop="lineHeight" value={el.computed.lineHeight} label2="Spacing" prop2="letterSpacing" value2={el.computed.letterSpacing} />
        <Row><Lbl>Align</Lbl><StyleSelect prop="textAlign" value={el.computed.textAlign} options={['left','center','right','justify','start','end']} /></Row>
        <BoxRow label="Decoration" prop="textDecoration" value={el.computed.textDecoration} />
        <ColorRow label="Color" prop="color" value={el.computed.color} />
        <TextRow />
      </Section>

      <Section title={t('inspector.appearance')}>
        <ColorRow label="Background" prop="backgroundColor" value={el.computed.backgroundColor} />
        <Pair label="Opacity" prop="opacity" value={el.computed.opacity} label2="Radius" prop2="borderRadius" value2={el.computed.borderRadius} />
        <BoxRow label="Border" prop="border" value={el.computed.border} />
        <BoxRow label="Border Color" prop="borderColor" value={el.computed.borderColor} />
        <BoxRow label="Shadow" prop="boxShadow" value={el.computed.boxShadow} />
        <BoxRow label="Filter" prop="filter" value={el.computed.filter} />
        <BoxRow label="Transform" prop="transform" value={el.computed.transform} />
      </Section>

      <Section title={t('inspector.advanced')}>
        <ClassesRow classes={el.classes} />
        <Row><Lbl>ID</Lbl><IdRow value={el.id} /></Row>
        <AttributesRow attributes={el.attributes} />
        <CustomCssRow />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border border-[var(--dp-border)] rounded-[6px]">
      <button type="button" onClick={() => setOpen((o) => !o)} className="w-full flex items-center gap-1 px-2 h-7 text-[11px] font-medium uppercase tracking-wide text-[var(--dp-text-dim)]">
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />} {title}
      </button>
      {open && <div className="px-2 pb-2 flex flex-col gap-1.5">{children}</div>}
    </div>
  );
}
import { ChevronDown, ChevronRight } from 'lucide-react';

function Row({ children }: { children: React.ReactNode }) { return <div className="flex items-center gap-1.5">{children}</div>; }
function Lbl({ children }: { children: React.ReactNode }) { return <span className="w-16 shrink-0 text-[var(--dp-text-dim)] text-[11px] truncate">{children}</span>; }

function StyleInput({ prop, value, className = '' }: { prop: string; value: string; className?: string }) {
  const setStyle = useVisualEditorStore((s) => s.setStyle);
  const [v, setV] = useState(value);
  const [focused, setFocused] = useState(false);
  return (
    <input
      value={focused ? v : value}
      onFocus={() => { setFocused(true); setV(value); }}
      onBlur={() => { setFocused(false); if (v !== value) setStyle(prop, v); }}
      onChange={(e) => setV(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') { setStyle(prop, v); (e.target as HTMLInputElement).blur(); } }}
      className={`flex-1 min-w-0 h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] dp-font-mono ${className}`}
    />
  );
}

function StyleSelect({ prop, value, options }: { prop: string; value: string; options: string[] }) {
  const setStyle = useVisualEditorStore((s) => s.setStyle);
  const opts = value && !options.includes(value) ? [value, ...options] : options;
  return (
    <select value={value} onChange={(e) => setStyle(prop, e.target.value)} className="flex-1 min-w-0 h-6 px-1 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]">
      {opts.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function BoxRow({ label, prop, value }: { label: string; prop: string; value: string }) {
  return <Row><Lbl>{label}</Lbl><StyleInput prop={prop} value={value} /></Row>;
}

function Pair({ label, prop, value, label2, prop2, value2 }: { label: string; prop: string; value: string; label2: string; prop2: string; value2: string }) {
  return (
    <div className="flex gap-1.5">
      <div className="flex-1 flex items-center gap-1"><Lbl>{label}</Lbl><StyleInput prop={prop} value={value} /></div>
      <div className="flex-1 flex items-center gap-1"><Lbl>{label2}</Lbl><StyleInput prop={prop2} value={value2} /></div>
    </div>
  );
}

function Box4({ label, props, values }: { label: string; props: [string, string, string, string]; values: [string, string, string, string] }) {
  return (
    <div>
      <Lbl>{label}</Lbl>
      <div className="grid grid-cols-4 gap-1 mt-1">
        {props.map((p, i) => <StyleInput key={p} prop={p} value={values[i]} />)}
      </div>
    </div>
  );
}

function ColorRow({ label, prop, value }: { label: string; prop: string; value: string }) {
  const setStyle = useVisualEditorStore((s) => s.setStyle);
  return (
    <Row>
      <Lbl>{label}</Lbl>
      <input type="color" value={toHex(value)} onChange={(e) => setStyle(prop, e.target.value)} className="w-7 h-6 rounded border border-[var(--dp-border-strong)] bg-transparent shrink-0" />
      <StyleInput prop={prop} value={value} />
    </Row>
  );
}

function toHex(v: string): string {
  const m = v.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (m) { const h = (n: number) => n.toString(16).padStart(2, '0'); return `#${h(+m[1])}${h(+m[2])}${h(+m[3])}`; }
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#000000';
}

function TextRow() {
  const setText = useVisualEditorStore((s) => s.setText);
  const text = useVisualEditorStore((s) => s.selected?.text ?? '');
  const [v, setV] = useState(text);
  return (
    <div>
      <Lbl>Text</Lbl>
      <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => setText(v)} onKeyDown={(e) => { if (e.key === 'Enter') setText(v); }}
        className="w-full h-6 px-1.5 mt-1 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
    </div>
  );
}

function ClassesRow({ classes }: { classes: string[] }) {
  const addClass = useVisualEditorStore((s) => s.addClass);
  const removeClass = useVisualEditorStore((s) => s.removeClass);
  const [v, setV] = useState('');
  return (
    <div>
      <Lbl>Classes</Lbl>
      <div className="flex flex-wrap gap-1 mt-1">
        {classes.map((c) => (
          <span key={c} className="flex items-center gap-1 px-1.5 h-5 rounded bg-[var(--dp-bg-2)] border border-[var(--dp-border)] text-[10px] dp-font-mono">
            {c}<button type="button" onClick={() => removeClass(c)} className="text-[var(--dp-text-faint)]">×</button>
          </span>
        ))}
      </div>
      <input value={v} placeholder="add class + Enter" onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { addClass(v.trim()); setV(''); } }}
        className="w-full h-6 px-1.5 mt-1 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)]" />
    </div>
  );
}

function IdRow({ value }: { value: string }) {
  const setId = useVisualEditorStore((s) => s.setId);
  const [v, setV] = useState(value);
  return <input value={v} onChange={(e) => setV(e.target.value)} onBlur={() => setId(v)} className="flex-1 min-w-0 h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] dp-font-mono" />;
}

function AttributesRow({ attributes }: { attributes: Record<string, string> }) {
  const setAttribute = useVisualEditorStore((s) => s.setAttribute);
  const entries = Object.entries(attributes).filter(([k]) => k !== 'class' && k !== 'id' && k !== 'style');
  return (
    <div>
      <Lbl>Attributes</Lbl>
      <div className="flex flex-col gap-1 mt-1">
        {entries.map(([k, val]) => (
          <div key={k} className="flex gap-1">
            <span className="w-20 shrink-0 truncate text-[10px] text-[var(--dp-text-faint)] dp-font-mono">{k}</span>
            <input defaultValue={val} onBlur={(e) => setAttribute(k, e.target.value)} className="flex-1 min-w-0 h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] dp-font-mono" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomCssRow() {
  const setStyle = useVisualEditorStore((s) => s.setStyle);
  const [prop, setProp] = useState('');
  const [val, setVal] = useState('');
  return (
    <div>
      <Lbl>Custom CSS</Lbl>
      <div className="flex gap-1 mt-1">
        <input value={prop} placeholder="property" onChange={(e) => setProp(e.target.value)} className="flex-1 min-w-0 h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] dp-font-mono" />
        <input value={val} placeholder="value" onChange={(e) => setVal(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && prop) { setStyle(prop, val); setProp(''); setVal(''); } }}
          className="flex-1 min-w-0 h-6 px-1.5 text-[11px] rounded-[4px] bg-[var(--dp-bg-2)] border border-[var(--dp-border-strong)] dp-font-mono" />
      </div>
      <p className="text-[10px] text-[var(--dp-text-faint)] mt-1">Произвольное CSS-значение, Enter.</p>
    </div>
  );
}
