import { useMemo, useState } from 'react';
import Editor from './Editor.jsx';
import { parse, preview, stringify } from '../lib/json.js';
import { diff, canonical } from '../lib/diff.js';
import { usePersisted } from '../lib/util.js';

const KINDS = {
  added: { label: 'Added', sym: '+', cls: 'k-added' },
  removed: { label: 'Removed', sym: '−', cls: 'k-removed' },
  changed: { label: 'Changed', sym: '~', cls: 'k-changed' },
  type: { label: 'Type', sym: '≠', cls: 'k-type' },
};

export default function CompareTab({ doc, indent, notify }) {
  const [a, setA] = usePersisted('jason.cmpA', '');
  const [b, setB] = usePersisted('jason.cmpB', '');
  const [arrays, setArrays] = usePersisted('jason.cmpArrays', 'key');
  const [idKey, setIdKey] = usePersisted('jason.cmpIdKey', '');
  const [ignoreCase, setIgnoreCase] = usePersisted('jason.cmpCase', false);
  const [hidden, setHidden] = useState(new Set());

  const pa = useMemo(() => parse(a), [a]);
  const pb = useMemo(() => parse(b), [b]);
  const changes = useMemo(
    () => (pa.ok && pb.ok ? diff(pa.value, pb.value, { arrays, idKey, ignoreCase }) : null),
    [pa, pb, arrays, idKey, ignoreCase],
  );
  const counts = useMemo(() => {
    const c = { added: 0, removed: 0, changed: 0, type: 0 };
    changes?.forEach((d) => c[d.kind]++);
    return c;
  }, [changes]);
  const sameText = pa.ok && pb.ok && a.trim() === b.trim();
  const sameCanon = pa.ok && pb.ok && canonical(pa.value) === canonical(pb.value);

  const toggle = (k) => {
    const s = new Set(hidden);
    s.has(k) ? s.delete(k) : s.add(k);
    setHidden(s);
  };
  const fmtBoth = () => {
    if (pa.ok) setA(stringify(pa.value, indent));
    if (pb.ok) setB(stringify(pb.value, indent));
  };

  return (
    <section className="tab tab-compare">
      <div className="toolbar">
        <div className="group">
          <span className="tlabel">Arrays</span>
          <span className="seg" role="group" aria-label="Array matching">
            <button className={arrays === 'key' ? 'on' : ''} onClick={() => setArrays('key')} title="Match objects by an identity key (id, _id, key…); treat primitive arrays as sets">Smart</button>
            <button className={arrays === 'unordered' ? 'on' : ''} onClick={() => setArrays('unordered')} title="Ignore array order entirely">Unordered</button>
            <button className={arrays === 'index' ? 'on' : ''} onClick={() => setArrays('index')} title="Compare position by position">By index</button>
          </span>
          {arrays === 'key' && (
            <input className="input input-sm" value={idKey} onChange={(e) => setIdKey(e.target.value)} placeholder="id key (auto)" aria-label="Identity key" />
          )}
          <label className="check">
            <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} />
            <span>Ignore string case</span>
          </label>
        </div>
        <div className="group">
          <button className="btn" onClick={() => { setA(doc); notify('Editor → A'); }}>Editor → A</button>
          <button className="btn" onClick={() => { setB(doc); notify('Editor → B'); }}>Editor → B</button>
          <button className="btn" onClick={() => { setA(b); setB(a); }}>Swap</button>
          <button className="btn btn-yellow" onClick={fmtBoth}>Format both</button>
        </div>
      </div>

      <div className="compare-editors">
        <div className="panel">
          <div className="panel-head bg-pink"><span className="label">A · Original</span>{!pa.ok && !pa.empty && <span className="pill pill-err">invalid</span>}</div>
          <div className="panel-body"><Editor value={a} onChange={setA} label="JSON A" /></div>
        </div>
        <div className="panel">
          <div className="panel-head bg-lime"><span className="label">B · Changed</span>{!pb.ok && !pb.empty && <span className="pill pill-err">invalid</span>}</div>
          <div className="panel-body"><Editor value={b} onChange={setB} label="JSON B" /></div>
        </div>
      </div>

      <div className="panel results">
        <div className="panel-head">
          <span className="label">Differences</span>
          {changes && changes.length > 0 && (
            <span className="group">
              {Object.entries(KINDS).map(([k, m]) => (
                <button
                  key={k}
                  className={`chip ${m.cls} ${hidden.has(k) ? 'off' : ''}`}
                  onClick={() => toggle(k)}
                  aria-pressed={!hidden.has(k)}
                >
                  {m.sym} {counts[k]} {m.label}
                </button>
              ))}
            </span>
          )}
        </div>
        <div className="panel-body scroll">
          {!pa.ok || !pb.ok ? (
            <div className="empty">
              {pa.empty && pb.empty ? (
                'Paste JSON into A and B (or use Editor → A / B) to compare.'
              ) : (
                <>
                  {!pa.ok && <p><b>A:</b> {pa.empty ? 'waiting for JSON…' : pa.error}</p>}
                  {!pb.ok && <p><b>B:</b> {pb.empty ? 'waiting for JSON…' : pb.error}</p>}
                </>
              )}
            </div>
          ) : changes.length === 0 ? (
            <div className="identical">
              <b>✓ Identical</b>
              <span>
                {sameText ? 'Byte-for-byte the same.' : sameCanon
                  ? 'Same data — only formatting or key order differ.'
                  : 'No differences under the current array / case rules.'}
              </span>
            </div>
          ) : (
            <ul className="difflist">
              {changes.filter((d) => !hidden.has(d.kind)).map((d, i) => (
                <li key={i} className={KINDS[d.kind].cls}>
                  <span className="sym">{KINDS[d.kind].sym}</span>
                  <code className="dpath">{d.path}</code>
                  <span className="dvals">
                    {'from' in d && <code className="from">{preview(d.from, 120)}</code>}
                    {'from' in d && 'to' in d && <span className="arrow">→</span>}
                    {'to' in d && <code className="to">{preview(d.to, 120)}</code>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
