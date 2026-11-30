import React, { type ReactNode } from 'react';

/**
 * Safe, dependency-free Markdown renderer.
 * Produces React nodes (never dangerouslySetInnerHTML) -> no HTML injection.
 * Supports: headings, bold/italic/strike, inline code, fenced code, lists,
 * blockquote, hr, links (sanitized), paragraphs.
 */
export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  const blocks = parseBlocks(text ?? '');
  return <div className={['dp-markdown', className].join(' ')}>{blocks.map((b, i) => renderBlock(b, i))}</div>;
}

type Block =
  | { type: 'code'; lang?: string; content: string }
  | { type: 'heading'; level: number; content: string }
  | { type: 'quote'; content: string }
  | { type: 'hr' }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'p'; content: string };

function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // fenced code
    const fence = line.match(/^```(.*)$/);
    if (fence) {
      const lang = fence[1].trim();
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++; // skip closing fence
      blocks.push({ type: 'code', lang: lang || undefined, content: buf.join('\n') });
      continue;
    }

    // blank
    if (line.trim() === '') { i++; continue; }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) { blocks.push({ type: 'heading', level: h[1].length, content: h[2].trim() }); i++; continue; }

    // hr
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) { blocks.push({ type: 'hr' }); i++; continue; }

    // blockquote
    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
      blocks.push({ type: 'quote', content: buf.join('\n') });
      continue;
    }

    // unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*+]\s+/, '')); i++; }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++; }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // paragraph (until blank or block start)
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() !== '' && !isBlockStart(lines[i])) { buf.push(lines[i]); i++; }
    blocks.push({ type: 'p', content: buf.join('\n') });
  }

  return blocks;
}

function isBlockStart(line: string): boolean {
  return /^```/.test(line) || /^#{1,6}\s/.test(line) || /^\s*>\s?/.test(line) || /^\s*[-*+]\s+/.test(line) || /^\s*\d+\.\s+/.test(line) || /^\s*([-*_])(\s*\1){2,}\s*$/.test(line);
}

function renderBlock(b: Block, key: number): ReactNode {
  switch (b.type) {
    case 'code':
      return (
        <pre key={key} className="dp-code"><code className={b.lang ? `language-${b.lang}` : undefined}>{b.content}</code></pre>
      );
    case 'heading': {
      const Tag = `h${Math.min(6, b.level)}` as React.ElementType;
      return <Tag key={key}>{renderInline(b.content, `h${key}`)}</Tag>;
    }
    case 'quote':
      return <blockquote key={key}>{renderInline(b.content, `q${key}`)}</blockquote>;
    case 'hr':
      return <hr key={key} />;
    case 'ul':
      return <ul key={key}>{b.items.map((it, i) => <li key={i}>{renderInline(it, `u${key}_${i}`)}</li>)}</ul>;
    case 'ol':
      return <ol key={key}>{b.items.map((it, i) => <li key={i}>{renderInline(it, `o${key}_${i}`)}</li>)}</ol>;
    case 'p':
    default:
      return <p key={key}>{renderInline(b.content, `p${key}`)}</p>;
  }
}

/** Inline markdown -> React nodes. */
export function renderInline(text: string, keyPrefix = 'i'): ReactNode[] {
  const nodes: ReactNode[] = [];
  const regex = /(`[^`]+`)|(\*\*\*[^*]+\*\*\*)|(\*\*[^*]+\*\*)|(\*[^*\n]+\*)|(~~[^~]+~~)|(\[[^\]]+\]\([^)]+\))/g;
  let last = 0; let m: RegExpExecArray | null; let idx = 0;

  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    const k = `${keyPrefix}_${idx++}`;
    if (tok.startsWith('`')) {
      nodes.push(<code key={k}>{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith('***')) {
      nodes.push(<strong key={k}><em>{tok.slice(3, -3)}</em></strong>);
    } else if (tok.startsWith('**')) {
      nodes.push(<strong key={k}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith('~~')) {
      nodes.push(<s key={k}>{tok.slice(2, -2)}</s>);
    } else if (tok.startsWith('*')) {
      nodes.push(<em key={k}>{tok.slice(1, -1)}</em>);
    } else if (tok.startsWith('[')) {
      const lm = tok.match(/\[([^\]]+)\]\(([^)]+)\)/)!;
      const href = safeHref(lm[2]);
      nodes.push(href ? <a key={k} href={href} target="_blank" rel="noopener noreferrer">{lm[1]}</a> : lm[1]);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function safeHref(url: string): string | null {
  const u = url.trim();
  if (/^\s*javascript:/i.test(u)) return null;
  if (/^\s*data:/i.test(u) && !/^data:image\//i.test(u)) return null;
  if (/^(https?:|mailto:|tel:|#|\/|\.)/i.test(u)) return u;
  if (/^[a-z0-9]/i.test(u)) return u; // relative
  return null;
}
