import { EditorView } from '@codemirror/view';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

const theme = EditorView.theme({
  '&': { height: '100%', fontSize: '13.5px', backgroundColor: '#fff', color: '#000' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.6' },
  '.cm-content': { caretColor: '#000' },
  '.cm-cursor': { borderLeft: '2px solid #000' },
  '.cm-gutters': { backgroundColor: 'var(--paper)', color: '#000', borderRight: '3px solid #000' },
  '.cm-lineNumbers .cm-gutterElement': { fontWeight: 700, opacity: 0.55 },
  '.cm-activeLine': { backgroundColor: '#fff7cc' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--yellow)', opacity: 1 },
  '.cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, ::selection':
    { backgroundColor: '#a6eef2 !important' },
  '.cm-matchingBracket, &.cm-focused .cm-matchingBracket': { backgroundColor: 'var(--lime)', outline: '2px solid #000' },
  '.cm-nonmatchingBracket': { backgroundColor: 'var(--pink)' },
  '.cm-foldPlaceholder': { background: 'var(--yellow)', border: '2px solid #000', color: '#000', padding: '0 6px', fontWeight: 700 },
  '.cm-tooltip': { border: '3px solid #000', boxShadow: '4px 4px 0 #000', backgroundColor: '#fff' },
  '.cm-tooltip-lint': { fontFamily: 'var(--mono)' },
  '.cm-diagnostic-error': { borderLeft: '5px solid var(--red)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--red)' },
  '.cm-panels': { backgroundColor: 'var(--paper)', borderTop: '3px solid #000' },
  '.cm-searchMatch': { backgroundColor: 'var(--yellow)', outline: '1px solid #000' },
});

const highlight = HighlightStyle.define([
  { tag: t.propertyName, color: '#c2185b', fontWeight: '700' },
  { tag: t.string, color: '#0b7a3e' },
  { tag: t.number, color: '#1f4fd8' },
  { tag: [t.bool, t.null], color: '#7c3aed', fontWeight: '700' },
  { tag: [t.brace, t.squareBracket, t.separator, t.punctuation], color: '#000', fontWeight: '700' },
  { tag: t.invalid, color: '#fff', backgroundColor: 'var(--red)' },
]);

export const brutalTheme = [theme, syntaxHighlighting(highlight)];
