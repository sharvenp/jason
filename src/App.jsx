import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Logo from './components/Logo.jsx';
import EditTab from './components/EditTab.jsx';
import SchemaTab from './components/SchemaTab.jsx';
import CompareTab from './components/CompareTab.jsx';
import { parse } from './lib/json.js';
import { usePersisted } from './lib/util.js';

const TABS = [
  { id: 'edit', label: 'Edit' },
  { id: 'schema', label: 'Schema' },
  { id: 'compare', label: 'Compare' },
];

const tabFromHash = () => {
  const h = location.hash.slice(1);
  return TABS.some((t) => t.id === h) ? h : 'edit';
};

export default function App() {
  const [tab, setTabState] = useState(tabFromHash);
  const [doc, setDoc] = usePersisted('jason.doc', '');
  const [indent, setIndent] = usePersisted('jason.indent', '2');
  const [toast, setToast] = useState(null);
  const timer = useRef();

  const parsed = useMemo(() => parse(doc), [doc]);

  const setTab = (id) => {
    setTabState(id);
    history.replaceState(null, '', `#${id}`);
  };
  useEffect(() => {
    const on = () => setTabState(tabFromHash());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);

  const notify = useCallback((msg, kind = 'ok') => {
    clearTimeout(timer.current);
    setToast({ msg, kind });
    timer.current = setTimeout(() => setToast(null), 1800);
  }, []);

  return (
    <div className="app">
      <header className="header">
        <a className="brand" href="./" aria-label="jason home">
          <Logo size={38} />
          <span className="wordmark">jason</span>
        </a>
        <nav className="tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`tab-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <span className="tagline">JSON, no nonsense.</span>
        <span className="made-by" title="This app was written by Claude, an AI model by Anthropic">Made by Claude</span>
      </header>

      <main className="main">
        {tab === 'edit' && (
          <EditTab doc={doc} setDoc={setDoc} parsed={parsed} notify={notify} indent={indent} setIndent={setIndent} />
        )}
        {tab === 'schema' && <SchemaTab parsed={parsed} notify={notify} goEdit={() => setTab('edit')} />}
        {tab === 'compare' && <CompareTab doc={doc} indent={indent} notify={notify} />}
      </main>

      {toast && (
        <div className={`toast ${toast.kind === 'error' ? 'toast-err' : ''}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  );
}
