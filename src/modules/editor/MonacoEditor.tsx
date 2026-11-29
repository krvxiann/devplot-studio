import { useEffect, useRef } from 'react';
import { setupMonaco, monaco } from './monacoSetup';
import { useSettingsStore } from '@/store/settingsStore';

interface MonacoEditorProps {
  path: string;
  language: string;
  value: string;
  onChange: (value: string) => void;
  onSave?: () => void;
  readOnly?: boolean;
}

/** Thin React wrapper over Monaco. Models keyed by path for multi-file + undo. */
export default function MonacoEditor({ path, language, value, onChange, onSave, readOnly }: MonacoEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const modelRef = useRef<monaco.editor.ITextModel | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const editorSettings = useSettingsStore((s) => s.editor);

  useEffect(() => {
    setupMonaco();
    const el = containerRef.current!;
    const editor = monaco.editor.create(el, {
      theme: 'devplot-dark',
      automaticLayout: true,
      fontSize: editorSettings.fontSize,
      fontFamily: editorSettings.fontFamily,
      tabSize: editorSettings.tabSize,
      wordWrap: editorSettings.wordWrap ? 'on' : 'off',
      minimap: { enabled: editorSettings.minimap },
      scrollBeyondLastLine: false,
      smoothScrolling: true,
      renderWhitespace: 'selection',
      bracketPairColorization: { enabled: true },
      readOnly,
      fixedOverflowWidgets: true,
    });
    editorRef.current = editor;

    // Ctrl+S save
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => onSaveRef.current?.());

    const sub = editor.onDidChangeModelContent(() => {
      const model = editor.getModel();
      if (model) onChangeRef.current(model.getValue());
    });

    return () => {
      sub.dispose();
      editor.dispose();
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // react to settings changes
  useEffect(() => {
    editorRef.current?.updateOptions({
      fontSize: editorSettings.fontSize,
      fontFamily: editorSettings.fontFamily,
      tabSize: editorSettings.tabSize,
      wordWrap: editorSettings.wordWrap ? 'on' : 'off',
      minimap: { enabled: editorSettings.minimap },
      readOnly,
    });
  }, [editorSettings, readOnly]);

  // model per path
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const uri = monaco.Uri.file(path);
    let model = monaco.editor.getModel(uri);
    if (!model) {
      model = monaco.editor.createModel(value, language, uri);
    } else if (model.getValue() !== value) {
      model.setValue(value);
    }
    monaco.editor.setModelLanguage(model, language);
    modelRef.current = model;
    editor.setModel(model);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, language]);

  // external value changes (e.g. visual editor wrote source) -> sync without losing cursor unnecessarily
  useEffect(() => {
    const model = modelRef.current;
    if (!model) return;
    if (model.getValue() !== value) {
      const pos = editorRef.current?.getPosition();
      model.setValue(value);
      if (pos) editorRef.current?.setPosition(pos);
    }
  }, [value]);

  return <div ref={containerRef} className="w-full h-full" />;
}
