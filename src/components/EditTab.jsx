import { useMemo, useState } from 'react';
import Editor from './Editor.jsx';
import Tree from './Tree.jsx';
import { stringify, sortKeysDeep, stats, formatBytes } from '../lib/json.js';
import { copyText, download, pickFile } from '../lib/util.js';
import { SAMPLE } from '../lib/samples.js';

export default function EditTab({ doc, setDoc, parsed, notify, indent, setIndent }) {
  const [showTree, setShowTree] = useState(true);
  const [openDepth, setOpenDepth] = useState(2);
  const info = useMemo(() => (parsed.ok ? stats(parsed.value) : null), [parsed]);
  const bytes = useMemo(() => new Blob([doc]).size, [doc]);

  const guard = (fn) => () => {
    if (!parsed.ok) return notify(parsed.empty ? 'Nothing to do — editor is empty' : 'Fix the JSON first', 'error');
    fn();
  };
  const format = guard(() => setDoc(stringify(parsed.value, indent)));
  const minify = guard(() => setDoc(JSON.stringify(parsed.value)));
  const sortKeys = guard(() => setDoc(stringify(sortKeysDeep(parsed.value), indent)));

  const keys = [
    { key: 'Mod-Shift-f', run: format },
    { key: 'Mod-Shift-m', run: minify },
  ];

  return (
    <section className="tab tab-edit">
      <div className="toolbar">
        <div className="group">
          <button className="btn btn-yellow" onClick={format} title="Ctrl/Cmd+Shift+F">Format</button>
          <select className="select" value={indent} onChange={(e) => setIndent(e.target.value)} aria-label="Indent">
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tabs</option>
          </select>
          <button className="btn btn-pink" onClick={minify} title="Ctrl/Cmd+Shift+M">Minify</button>
          <button className="btn" onClick={sortKeys}>Sort keys</button>
        </div>
        <div className="group">
          <button className="btn" onClick={async () => {
            const f = await pickFile();
            if (f) { setDoc(f.text); notify(`Loaded ${f.name}`); }
          }}>Open</button>
          <button className="btn" onClick={() => setDoc(JSON.stringify(SAMPLE, null, 2))}>Sample</button>
          <button className="btn" onClick={async () => (await copyText(doc)) ? notify('Copied to clipboard') : notify('Copy failed', 'error')}>Copy</button>
          <button className="btn" onClick={() => download(doc, 'data.json')}>Save</button>
          <button className="btn" onClick={() => setDoc('')}>Clear</button>
          <button className={`btn ${showTree ? 'btn-cyan' : ''}`} onClick={() => setShowTree(!showTree)} aria-pressed={showTree}>
            Tree
          </button>
        </div>
      </div>

      <div className={`workspace ${showTree ? 'split' : ''}`}>
        <div className="panel">
          <div className="panel-head">
            <span className="label">Editor</span>
            <span className="hint">Tab indents · brackets auto-close · Ctrl/Cmd+F search</span>
          </div>
          <div className="panel-body">
            <Editor value={doc} onChange={setDoc} keys={keys} />
          </div>
        </div>
        {showTree && (
          <div className="panel">
            <div className="panel-head">
              <span className="label">Tree</span>
              <span className="seg" role="group" aria-label="Expand depth">
                {[1, 2, 3, Infinity].map((d) => (
                  <button key={d} className={openDepth === d ? 'on' : ''} onClick={() => setOpenDepth(d)}>
                    {d === Infinity ? 'All' : d}
                  </button>
                ))}
              </span>
            </div>
            <div className="panel-body scroll">
              {parsed.ok ? (
                <Tree key={openDepth} value={parsed.value} openDepth={openDepth} />
              ) : (
                <div className="empty">{parsed.empty ? 'Paste or type JSON to see the tree.' : 'Invalid JSON — the tree will return once it parses.'}</div>
              )}
            </div>
          </div>
        )}
      </div>

      <footer className="status">
        {parsed.ok ? (
          <span className="pill pill-ok">● Valid</span>
        ) : parsed.empty ? (
          <span className="pill">○ Empty</span>
        ) : (
          <span className="pill pill-err" title={parsed.error}>
            ✕ {parsed.line ? `Ln ${parsed.line}, Col ${parsed.col}: ` : ''}{parsed.error}
          </span>
        )}
        <span className="stat">{formatBytes(bytes)}</span>
        {info && (
          <>
            <span className="stat">{info.keys} keys</span>
            <span className="stat">{info.nodes} nodes</span>
            <span className="stat">depth {info.depth}</span>
          </>
        )}
      </footer>
    </section>
  );
}
