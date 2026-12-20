import { useMemo, useState } from 'react';
import Editor from './Editor.jsx';
import { infer, fields, toJsonSchema, toTypeScript } from '../lib/schema.js';
import { preview } from '../lib/json.js';
import { copyText, download } from '../lib/util.js';

function Notes({ row }) {
  const bits = [];
  if (row.format) bits.push(row.format);
  if (row.len) bits.push(row.len[0] === row.len[1] ? `len ${row.len[0]}` : `len ${row.len[0]}–${row.len[1]}`);
  if (row.range) bits.push(row.range[0] === row.range[1] ? `= ${row.range[0]}` : `${row.range[0]} … ${row.range[1]}`);
  return bits.map((b) => <span key={b} className="note">{b}</span>);
}

export default function SchemaTab({ parsed, notify, goEdit }) {
  const [out, setOut] = useState('schema');
  const [filter, setFilter] = useState('');
  const root = useMemo(() => (parsed.ok ? infer(parsed.value) : null), [parsed]);
  const rows = useMemo(() => (root ? fields(root) : []), [root]);
  const output = useMemo(() => {
    if (!root) return '';
    return out === 'schema' ? JSON.stringify(toJsonSchema(root), null, 2) : toTypeScript(root);
  }, [root, out]);

  if (!parsed.ok) {
    return (
      <section className="tab">
        <div className="card empty-card">
          <h2>{parsed.empty ? 'No JSON yet' : 'That JSON doesn’t parse'}</h2>
          <p>{parsed.empty ? 'Add some JSON in the editor to extract its schema.' : parsed.error}</p>
          <button className="btn btn-yellow" onClick={goEdit}>Go to editor</button>
        </div>
      </section>
    );
  }

  const q = filter.trim().toLowerCase();
  const shown = q ? rows.filter((r) => r.path.toLowerCase().includes(q)) : rows;
  const leafCount = rows.filter((r) => !r.types.includes('object') && !r.types.includes('array')).length;
  const optional = rows.filter((r) => r.presence !== null && r.presence < 1).length;
  const mixed = rows.filter((r) => r.types.length > 1).length;

  return (
    <section className="tab tab-schema">
      <div className="kpis">
        <div className="kpi bg-yellow"><b>{rows.length}</b><span>paths</span></div>
        <div className="kpi bg-cyan"><b>{leafCount}</b><span>leaf fields</span></div>
        <div className="kpi bg-pink"><b>{optional}</b><span>optional</span></div>
        <div className="kpi bg-lime"><b>{mixed}</b><span>mixed types</span></div>
      </div>
      <div className="schema-grid">
        <div className="panel">
          <div className="panel-head">
            <span className="label">Fields</span>
            <input className="input" placeholder="Filter paths…" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
          <div className="panel-body scroll">
            <table className="fields">
              <thead>
                <tr><th>Path</th><th>Type</th><th>Present</th><th>Notes</th><th>Example</th></tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const cut = Math.max(r.path.lastIndexOf('.'), r.path.lastIndexOf('['));
                  const isItems = r.path.endsWith('[]');
                  const head = isItems ? r.path.slice(0, -2) : cut > 0 ? r.path.slice(0, cut) : '';
                  const tail = isItems ? '[]' : cut > 0 ? r.path.slice(cut) : r.path;
                  return (
                    <tr key={r.path}>
                      <td className="path" title={r.path}><span className="muted">{head}</span><b>{tail}</b></td>
                      <td>
                        {r.types.map((t) => (
                          <span key={t} className={`type type-${t}`} title={`${r.typeCounts[t]}×`}>{t}</span>
                        ))}
                      </td>
                      <td>
                        {r.presence === null ? <span className="muted">items</span> : r.presence === 1 ? (
                          <span className="req">required</span>
                        ) : (
                          <span className="bar" title={`${Math.round(r.presence * 100)}% of objects`}>
                            <i style={{ width: `${r.presence * 100}%` }} />
                            <em>{Math.round(r.presence * 100)}%</em>
                          </span>
                        )}
                      </td>
                      <td><Notes row={r} /></td>
                      <td className="ex">{r.examples.map((e) => preview(e, 40)).join(', ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="panel">
          <div className="panel-head">
            <span className="seg" role="group" aria-label="Output format">
              <button className={out === 'schema' ? 'on' : ''} onClick={() => setOut('schema')}>JSON Schema</button>
              <button className={out === 'ts' ? 'on' : ''} onClick={() => setOut('ts')}>TypeScript</button>
            </span>
            <span className="group">
              <button className="btn btn-sm" onClick={async () => (await copyText(output)) ? notify('Copied') : notify('Copy failed', 'error')}>Copy</button>
              <button className="btn btn-sm" onClick={() => download(output, out === 'schema' ? 'schema.json' : 'types.ts', 'text/plain')}>Save</button>
            </span>
          </div>
          <div className="panel-body">
            <Editor value={output} readOnly lint={false} label="Generated schema" />
          </div>
        </div>
      </div>
    </section>
  );
}
