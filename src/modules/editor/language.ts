/** Map file extension -> Monaco language id. */
const MAP: Record<string, string> = {
  html: 'html', htm: 'html', xhtml: 'html',
  css: 'css', scss: 'scss', sass: 'scss', less: 'less',
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
  ts: 'typescript', mts: 'typescript', cts: 'typescript', tsx: 'typescript',
  json: 'json', jsonc: 'json', json5: 'json',
  md: 'markdown', markdown: 'markdown',
  xml: 'xml', svg: 'xml', xsl: 'xml',
  yaml: 'yaml', yml: 'yaml',
  toml: 'ini', ini: 'ini',
  sh: 'shell', bash: 'shell', zsh: 'shell',
  py: 'python', rs: 'rust', go: 'go', java: 'java', c: 'c', h: 'c', cpp: 'cpp', cc: 'cpp', hpp: 'cpp',
  cs: 'csharp', php: 'php', rb: 'ruby', sql: 'sql', graphql: 'graphql', gql: 'graphql',
  txt: 'plaintext', log: 'plaintext',
};

export function languageFor(path: string): string {
  const name = path.split(/[\\/]/).pop() ?? '';
  if (name.toLowerCase() === 'dockerfile') return 'dockerfile';
  const ext = name.includes('.') ? name.split('.').pop()!.toLowerCase() : '';
  return MAP[ext] ?? 'plaintext';
}

export function isBinaryExt(path: string): boolean {
  const ext = (path.split('.').pop() ?? '').toLowerCase();
  return ['png','jpg','jpeg','gif','webp','avif','ico','bmp','woff','woff2','ttf','otf','eot','mp4','webm','mp3','wav','ogg','pdf','zip','gz','exe','dll','wasm'].includes(ext);
}
