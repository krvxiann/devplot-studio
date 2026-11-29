export type DiagnosticKind =
  | 'js-error'
  | 'unhandledrejection'
  | 'console-warning'
  | 'console-error'
  | 'build-error'
  | 'missing-asset'
  | 'broken-link'
  | 'html-problem'
  | 'css-problem'
  | 'preview-error';

export interface Diagnostic {
  id: string;
  kind: DiagnosticKind;
  message: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  stack?: string;
  source: 'preview' | 'build' | 'html' | 'css' | 'link' | 'asset';
  timestamp: number;
}
