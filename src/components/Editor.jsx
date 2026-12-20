import { useEffect, useRef } from 'react';
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';
import { indentUnit } from '@codemirror/language';
import { json, jsonParseLinter } from '@codemirror/lang-json';
import { linter, lintGutter } from '@codemirror/lint';
import { brutalTheme } from './editorTheme.js';

const parseLint = jsonParseLinter();
const safeLint = (view) => (view.state.doc.length ? parseLint(view) : []);

/**
 * Thin CodeMirror 6 wrapper. basicSetup gives us bracket auto-closing,
 * smart indentation, folding, bracket matching, search (Ctrl/Cmd+F) and undo history.
 */
export default function Editor({ value, onChange, readOnly = false, lint = true, keys = [], label }) {
  const host = useRef(null);
  const view = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const keysRef = useRef(keys);
  keysRef.current = keys;

  useEffect(() => {
    const v = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: value,
        extensions: [
          // Custom shortcuts first so they win over defaults.
          keymap.of(
            keysRef.current.map((k) => ({
              key: k.key,
              preventDefault: true,
              run: () => (keysRef.current.find((x) => x.key === k.key)?.run(), true),
            })),
          ),
          basicSetup,
          keymap.of([indentWithTab]),
          indentUnit.of('  '),
          json(),
          brutalTheme,
          ...(lint ? [linter(safeLint, { delay: 250 }), lintGutter()] : []),
          EditorState.readOnly.of(readOnly),
          EditorView.editable.of(!readOnly),
          EditorView.contentAttributes.of({ 'aria-label': label || 'JSON editor' }),
          EditorView.updateListener.of((u) => {
            if (u.docChanged) onChangeRef.current?.(u.state.doc.toString());
          }),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Push external value changes (format, load file, …) into the editor.
  useEffect(() => {
    const v = view.current;
    if (!v) return;
    const cur = v.state.doc.toString();
    if (cur !== value) v.dispatch({ changes: { from: 0, to: cur.length, insert: value } });
  }, [value]);

  return <div className="editor" ref={host} />;
}
