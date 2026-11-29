import * as monaco from 'monaco-editor';

// Wire Monaco web workers via Vite `?worker` for offline use.
// Falls back gracefully to main-thread if workers can't load.
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker?worker';
import cssWorker from 'monaco-editor/language/css/css.worker?worker';
import htmlWorker from 'monaco-editor/language/html/html.worker?worker';
import tsWorker from 'monaco-editor/language/typescript/ts.worker?worker';

let configured = false;

export function setupMonaco(): void {
  if (configured) return;
  configured = true;

  (self as unknown as { MonacoEnvironment: monaco.Environment }).MonacoEnvironment = {
    getWorker(_workerId: string, label: string) {
      if (label === 'json') return new jsonWorker();
      if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
      if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
      if (label === 'typescript' || label === 'javascript') return new tsWorker();
      return new editorWorker();
    },
  };

  // dark, minimal theme matching app
  monaco.editor.defineTheme('devplot-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#0e0e10',
      'editor.foreground': '#e4e4e7',
      'editorLineNumber.foreground': '#52525b',
      'editorLineNumber.activeForeground': '#a1a1aa',
      'editor.lineHighlightBackground': '#141417',
      'editor.selectionBackground': '#6e8bff33',
      'editorCursor.foreground': '#6e8bff',
      'editorGutter.background': '#0e0e10',
      'editorWidget.background': '#141417',
      'editorWidget.border': '#26262b',
      'focusBorder': '#6e8bff',
    },
  });
}

export { monaco };
