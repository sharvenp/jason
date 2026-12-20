import { typeOf, joinPath } from './json.js';

/*
 * Schema inference. We fold every value into a "shape" node that records which
 * types were seen, how often each object key appears, and what array items look like.
 * Arrays of objects are merged, so optional fields are detected automatically.
 */

const FORMATS = [
  ['date-time', /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/],
  ['date', /^\d{4}-\d{2}-\d{2}$/],
  ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/],
  ['uri', /^[a-z][a-z\d+.-]*:\/\/\S+$/i],
  ['uuid', /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i],
];
const detectFormat = (s) => (FORMATS.find(([, re]) => re.test(s)) || [null])[0];

const newNode = () => ({
  count: 0,
  types: new Map(), // type -> count
  objCount: 0,
  props: new Map(), // key -> { present, node }
  items: null,
  minLen: Infinity,
  maxLen: 0,
  formats: new Set(),
  examples: [],
  min: Infinity,
  max: -Infinity,
});

function fold(node, value) {
  node.count++;
  const t = typeOf(value);
  node.types.set(t, (node.types.get(t) || 0) + 1);
  if (t === 'object') {
    node.objCount++;
    for (const [k, v] of Object.entries(value)) {
      let p = node.props.get(k);
      if (!p) node.props.set(k, (p = { present: 0, node: newNode() }));
      p.present++;
      fold(p.node, v);
    }
  } else if (t === 'array') {
    node.items ||= newNode();
    node.minLen = Math.min(node.minLen, value.length);
    node.maxLen = Math.max(node.maxLen, value.length);
    for (const v of value) fold(node.items, v);
  } else {
    if (t === 'string') node.formats.add(detectFormat(value));
    if (t === 'integer' || t === 'number') {
      node.min = Math.min(node.min, value);
      node.max = Math.max(node.max, value);
    }
    if (node.examples.length < 3 && !node.examples.some((e) => e === value)) node.examples.push(value);
  }
}

export function infer(value) {
  const root = newNode();
  fold(root, value);
  return root;
}

const typeList = (node) => [...node.types.keys()];
const formatOf = (node) => (node.formats.size === 1 ? [...node.formats][0] : null);

/** Flatten into rows for the field table. */
export function fields(root) {
  const rows = [];
  const walk = (node, path, depth, presence) => {
    rows.push({
      path,
      depth,
      types: typeList(node),
      typeCounts: Object.fromEntries(node.types),
      presence,
      format: formatOf(node),
      examples: node.examples,
      len: node.items ? [node.minLen, node.maxLen] : null,
      range: node.min <= node.max ? [node.min, node.max] : null,
    });
    for (const [k, p] of node.props) walk(p.node, joinPath(path, k), depth + 1, p.present / node.objCount);
    if (node.items && node.items.count) walk(node.items, path + '[]', depth + 1, null);
  };
  walk(root, '$', 0, 1);
  return rows;
}

/** Emit a JSON Schema (draft 2020-12). */
export function toJsonSchema(root) {
  const conv = (node) => {
    let types = typeList(node);
    if (types.includes('integer') && types.includes('number')) types = types.filter((t) => t !== 'integer');
    const s = {};
    if (types.length === 1) s.type = types[0];
    else if (types.length > 1) s.type = types;
    const f = formatOf(node);
    if (f && types.includes('string')) s.format = f;
    if (node.objCount) {
      s.properties = {};
      const req = [];
      for (const [k, p] of node.props) {
        s.properties[k] = conv(p.node);
        if (p.present === node.objCount) req.push(k);
      }
      if (req.length) s.required = req;
    }
    if (node.items) s.items = node.items.count ? conv(node.items) : {};
    return s;
  };
  return { $schema: 'https://json-schema.org/draft/2020-12/schema', ...conv(root) };
}

/** Emit TypeScript type declarations. */
export function toTypeScript(root, rootName = 'Root') {
  const decls = [];
  const used = new Set();
  const nameFor = (base) => {
    let n = (base.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : '')) || 'Item');
    n = n[0].toUpperCase() + n.slice(1);
    if (/^\d/.test(n)) n = 'T' + n;
    let out = n, i = 2;
    while (used.has(out)) out = n + i++;
    used.add(out);
    return out;
  };
  const conv = (node, hint) => {
    const parts = [];
    for (const t of node.types.keys()) {
      if (t === 'object') {
        const name = nameFor(hint);
        const lines = [...node.props].map(([k, p]) => {
          const key = /^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k);
          const opt = p.present < node.objCount ? '?' : '';
          return `  ${key}${opt}: ${conv(p.node, k)};`;
        });
        decls.push(`export interface ${name} {\n${lines.join('\n')}\n}`);
        parts.push(name);
      } else if (t === 'array') {
        const inner = node.items && node.items.count ? conv(node.items, singular(hint)) : 'unknown';
        parts.push(/[|&]/.test(inner) ? `(${inner})[]` : `${inner}[]`);
      } else {
        const ts = t === 'integer' ? 'number' : t;
        if (!parts.includes(ts)) parts.push(ts);
      }
    }
    return parts.length ? parts.join(' | ') : 'unknown';
  };
  const top = conv(root, rootName);
  if (!root.types.has('object') || root.types.size > 1) decls.push(`export type ${rootName} = ${top};`);
  return decls.reverse().join('\n\n') + '\n';
}

function singular(s) {
  if (/ies$/i.test(s)) return s.slice(0, -3) + 'y';
  if (/s$/i.test(s) && !/ss$/i.test(s)) return s.slice(0, -1);
  return s + 'Item';
}
