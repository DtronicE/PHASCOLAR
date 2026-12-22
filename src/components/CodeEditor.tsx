import { useEffect, useRef } from 'react';
import { EditorState, Compartment } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { javascript } from '@codemirror/lang-javascript';
import { StreamLanguage, type StringStream } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import type { RuntimeKind, ThemeMode } from '../types/phascolar';

interface CodeEditorProps {
  value: string;
  runtime: RuntimeKind;
  theme: ThemeMode;
  ariaLabel: string;
  onChange: (nextValue: string) => void;
  onRunShortcut: () => void;
}

const ZIG_KEYWORDS = new Set([
  'const',
  'var',
  'fn',
  'pub',
  'export',
  'extern',
  'comptime',
  'return',
  'if',
  'else',
  'while',
  'for',
  'break',
  'continue',
  'struct',
  'enum',
  'union',
  'switch',
  'try',
  'catch',
  'defer',
  'undefined',
  'true',
  'false',
  'null',
]);

const ZIG_TYPES = new Set([
  'u8',
  'u16',
  'u32',
  'u64',
  'usize',
  'i8',
  'i16',
  'i32',
  'i64',
  'isize',
  'f32',
  'f64',
  'bool',
  'void',
]);

const zigLanguage = StreamLanguage.define({
  name: 'zig',
  startState: () => ({}),
  token(stream: StringStream) {
    if (stream.eatSpace()) return null;

    if (stream.match('//')) {
      stream.skipToEnd();
      return 'comment';
    }

    if (stream.peek() === '"') {
      stream.next();
      let escaped = false;
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '"' && !escaped) break;
        escaped = ch === '\\' && !escaped;
      }
      return 'string';
    }

    if (stream.match(/^@?[a-zA-Z_][a-zA-Z0-9_]*/)) {
      const word = stream.current();
      if (word.startsWith('@')) return 'meta';
      if (ZIG_KEYWORDS.has(word)) return 'keyword';
      if (ZIG_TYPES.has(word)) return 'typeName';
      return 'variableName';
    }

    if (stream.match(/^-?(0x[0-9a-fA-F]+|\d+(\.\d+)?)/)) {
      return 'number';
    }

    stream.next();
    return null;
  },
});

const lightThemeExtension = EditorView.theme(
  {
    '&': {
      backgroundColor: '#FFFFFF',
      color: '#0F172A',
    },
    '.cm-content': {
      caretColor: '#0369A1',
      padding: '12px 0',
    },
    '.cm-gutters': {
      backgroundColor: '#F8FAFC',
      color: '#64748B',
      borderRight: '1px solid #E2E8F0',
    },
    '.cm-activeLine': {
      backgroundColor: 'rgba(241, 245, 249, 0.75)',
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#E2E8F0',
      color: '#0F172A',
    },
    '&.cm-focused .cm-selectionBackground, ::selection': {
      backgroundColor: 'rgba(14, 165, 233, 0.2)',
    },
  },
  { dark: false },
);

function getLanguageExtension(runtime: RuntimeKind) {
  switch (runtime) {
    case 'python':
      return python();
    case 'javascript':
      return javascript({ typescript: false });
    case 'zig-wasm':
      return zigLanguage;
  }
}

export function CodeEditor({
  value,
  runtime,
  theme,
  ariaLabel,
  onChange,
  onRunShortcut,
}: CodeEditorProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const languageCompartmentRef = useRef(new Compartment());
  const themeCompartmentRef = useRef(new Compartment());
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRunShortcut);

  onChangeRef.current = onChange;
  onRunRef.current = onRunShortcut;

  useEffect(() => {
    if (!containerRef.current) return;

    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        keymap.of([
          indentWithTab,
          {
            key: 'Mod-Enter',
            run: () => {
              onRunRef.current();
              return true;
            },
          },
        ]),
        languageCompartmentRef.current.of(getLanguageExtension(runtime)),
        themeCompartmentRef.current.of(theme === 'dark' ? oneDark : lightThemeExtension),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            onChangeRef.current(update.state.doc.toString());
          }
        }),
      ],
    });

    const view = new EditorView({
      state,
      parent: containerRef.current,
    });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // Intentionally mounted once per container lifecycle; updates synchronize via effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (value !== current) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: languageCompartmentRef.current.reconfigure(getLanguageExtension(runtime)),
    });
  }, [runtime]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartmentRef.current.reconfigure(
        theme === 'dark' ? oneDark : lightThemeExtension,
      ),
    });
  }, [theme]);

  return <div ref={containerRef} className="h-full w-full overflow-hidden" />;
}
