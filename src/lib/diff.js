import { typeOf, isContainer, joinPath } from './json.js';

/*
 * Key-smart structural diff.
 *  - Objects are compared by key, so key order never matters.
 *  - Arrays can be compared by index, as unordered multisets, or "smart":
 *    objects matched by an identity key (auto-detected or user-supplied, e.g. "id"),
 *    primitive arrays compared as multisets, everything else by index.
 */

export const ID_CANDIDATES = ['id', '_id', 'uuid', 'key', 'uid', 'slug', 'name', 'code'];

export function canonical(v) {
  if (Array.isArray(v)) return '[' + v.map(canonical).join(',') + ']';
  if (isContainer(v)) {
    return '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + canonical(v[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}

const deepEqual = (a, b) => canonical(a) === canonical(b);

function findIdKey(a, b, preferred) {
  const all = [...a, ...b];
  if (!all.length || !all.every((x) => typeOf(x) === 'object')) return null;
  const candidates = preferred ? [preferred] : ID_CANDIDATES;
  for (const k of candidates) {
    const ok = [a, b].every((arr) => {
      const seen = new Set();
      return arr.every((x) => {
        const v = x[k];
        if (v === undefined || isContainer(v)) return false;
        const id = canonical(v);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });
    });
    if (ok) return k;
  }
  return null;
}

/**
 * @param {*} a
 * @param {*} b
 * @param {{ arrays: 'index'|'key'|'unordered', idKey?: string, ignoreCase?: boolean }} opts
 * @returns {{ kind: 'added'|'removed'|'changed'|'type', path: string, from?: *, to?: * }[]}
 */
export function diff(a, b, opts = { arrays: 'key' }) {
  const out = [];
  const eq = (x, y) => {
    if (opts.ignoreCase && typeof x === 'string' && typeof y === 'string') return x.toLowerCase() === y.toLowerCase();
    return x === y;
  };

  const walk = (x, y, path) => {
    const tx = typeOf(x), ty = typeOf(y);
    const numeric = (t) => t === 'integer' || t === 'number';
    if (tx !== ty && !(numeric(tx) && numeric(ty))) {
      out.push({ kind: 'type', path, from: x, to: y });
      return;
    }
    if (tx === 'object') return walkObject(x, y, path);
    if (tx === 'array') return walkArray(x, y, path);
    if (!eq(x, y)) out.push({ kind: 'changed', path, from: x, to: y });
  };

  const walkObject = (x, y, path) => {
    const keys = new Set([...Object.keys(x), ...Object.keys(y)]);
    for (const k of keys) {
      const p = joinPath(path, k);
      const inX = Object.prototype.hasOwnProperty.call(x, k);
      const inY = Object.prototype.hasOwnProperty.call(y, k);
      if (inX && !inY) out.push({ kind: 'removed', path: p, from: x[k] });
      else if (!inX && inY) out.push({ kind: 'added', path: p, to: y[k] });
      else walk(x[k], y[k], p);
    }
  };

  const walkArray = (x, y, path) => {
    if (opts.arrays === 'key') {
      const idKey = findIdKey(x, y, opts.idKey?.trim() || null);
      if (idKey) {
        const label = (v) => `[${idKey}=${typeof v === 'string' ? JSON.stringify(v) : v}]`;
        const mapY = new Map(y.map((v) => [canonical(v[idKey]), v]));
        const seen = new Set();
        for (const item of x) {
          const id = canonical(item[idKey]);
          seen.add(id);
          const p = joinPath(path, label(item[idKey]));
          if (!mapY.has(id)) out.push({ kind: 'removed', path: p, from: item });
          else walk(item, mapY.get(id), p);
        }
        for (const item of y) {
          const id = canonical(item[idKey]);
          if (!seen.has(id)) out.push({ kind: 'added', path: joinPath(path, label(item[idKey])), to: item });
        }
        return;
      }
      // No identity key: arrays of primitives behave like sets, anything else by index.
    }

    const primitiveOnly = opts.arrays === 'key' && [...x, ...y].every((v) => !isContainer(v));
    if (opts.arrays === 'unordered' || primitiveOnly) {
      const pool = new Map();
      y.forEach((v, i) => {
        const c = canonical(v);
        if (!pool.has(c)) pool.set(c, []);
        pool.get(c).push(i);
      });
      const removed = [];
      x.forEach((v, i) => {
        const bucket = pool.get(canonical(v));
        if (bucket && bucket.length) bucket.shift();
        else removed.push(i);
      });
      for (const i of removed) out.push({ kind: 'removed', path: joinPath(path, i), from: x[i] });
      for (const idxs of pool.values()) for (const i of idxs) out.push({ kind: 'added', path: joinPath(path, i), to: y[i] });
      return;
    }

    const n = Math.max(x.length, y.length);
    for (let i = 0; i < n; i++) {
      const p = joinPath(path, i);
      if (i >= y.length) out.push({ kind: 'removed', path: p, from: x[i] });
      else if (i >= x.length) out.push({ kind: 'added', path: p, to: y[i] });
      else walk(x[i], y[i], p);
    }
  };

  walk(a, b, '$');
  return out;
}

export { deepEqual };
