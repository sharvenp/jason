export function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v; // string | boolean | object
}

export function isContainer(v) {
  return v !== null && typeof v === 'object';
}

/** Parse text; returns { ok, value } or { ok: false, error, line, col }. */
export function parse(text) {
  if (!text.trim()) return { ok: false, empty: true, error: 'Empty document' };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    const msg = String(e.message || e);
    let pos = null;
    const m = msg.match(/position (\d+)/);
    if (m) pos = Number(m[1]);
    let line = null, col = null;
    const lc = msg.match(/line (\d+) column (\d+)/);
    if (lc) { line = Number(lc[1]); col = Number(lc[2]); }
    else if (pos != null) {
      const before = text.slice(0, pos).split('\n');
      line = before.length;
      col = before[before.length - 1].length + 1;
    }
    return { ok: false, error: msg, line, col };
  }
}

export function stringify(value, indent) {
  const ind = indent === 'tab' ? '\t' : Number(indent);
  return JSON.stringify(value, null, ind);
}

export function sortKeysDeep(v) {
  if (Array.isArray(v)) return v.map(sortKeysDeep);
  if (isContainer(v)) {
    const out = {};
    for (const k of Object.keys(v).sort((a, b) => a.localeCompare(b))) out[k] = sortKeysDeep(v[k]);
    return out;
  }
  return v;
}

export function stats(value) {
  let keys = 0, nodes = 0, depth = 0;
  const walk = (v, d) => {
    nodes++;
    depth = Math.max(depth, d);
    if (Array.isArray(v)) v.forEach((x) => walk(x, d + 1));
    else if (isContainer(v)) for (const k in v) { keys++; walk(v[k], d + 1); }
  };
  walk(value, 0);
  return { keys, nodes, depth };
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
export function joinPath(base, seg) {
  if (typeof seg === 'number') return `${base}[${seg}]`;
  if (seg.startsWith('[')) return base + seg;
  return IDENT.test(seg) ? `${base}.${seg}` : `${base}[${JSON.stringify(seg)}]`;
}

export function formatBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

export function preview(v, max = 80) {
  const s = v === undefined ? 'undefined' : JSON.stringify(v);
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
