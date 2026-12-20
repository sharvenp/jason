import { useState } from 'react';
import { typeOf } from '../lib/json.js';

const PAGE = 200;

function Leaf({ value }) {
  const t = typeOf(value);
  return <span className={`tv tv-${t}`}>{JSON.stringify(value)}</span>;
}

function Node({ name, value, depth, openDepth, isIndex }) {
  const t = typeOf(value);
  const container = t === 'object' || t === 'array';
  const [open, setOpen] = useState(depth < openDepth);
  const [limit, setLimit] = useState(PAGE);

  const key =
    name === undefined ? null : (
      <>
        <span className={isIndex ? 'tk tk-idx' : 'tk'}>{name}</span>
        <span className="tp">: </span>
      </>
    );

  if (!container) {
    return (
      <div className="tree-row">
        <span className="caret" />
        {key}
        <Leaf value={value} />
      </div>
    );
  }

  const entries = t === 'array' ? value.map((v, i) => [i, v]) : Object.entries(value);
  const meta = t === 'array' ? `[${entries.length}]` : `{${entries.length}}`;
  return (
    <div>
      <button type="button" className="tree-row clickable" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="caret">{entries.length ? (open ? '▾' : '▸') : ''}</span>
        {key}
        <span className={`tmeta tmeta-${t}`}>{meta}</span>
      </button>
      {open && entries.length > 0 && (
        <div className="tree-children">
          {entries.slice(0, limit).map(([k, v]) => (
            <Node key={k} name={k} value={v} depth={depth + 1} openDepth={openDepth} isIndex={t === 'array'} />
          ))}
          {entries.length > limit && (
            <button type="button" className="btn btn-sm more" onClick={() => setLimit(limit + PAGE)}>
              Show {Math.min(PAGE, entries.length - limit)} more ({entries.length - limit} hidden)
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function Tree({ value, openDepth = 2 }) {
  return (
    <div className="tree">
      <Node value={value} depth={0} openDepth={openDepth} />
    </div>
  );
}
