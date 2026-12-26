// Petit moteur d'affichage : lit les gabarits (sc-for, sc-if, {{valeurs}}, dc-import) et les affiche avec React.
import React from 'react';
import { createRoot } from 'react-dom/client';

const h = React.createElement, comps = {};
// Dans un jeu exporté, les images sont rangées dans la page : on remplace leur adresse par l'image elle-même.
const photo = (v) => (window.CARTANIMA_IMAGES && typeof v === 'string' ? v.replace(/(?:images\/[\w-]+\.webp|logo[\w-]*\.png)/g, (k) => window.CARTANIMA_IMAGES[k] || k) : v);
const get = (scope, path) => { let v = scope; for (const k of path) { if (v == null) return undefined; v = v[k]; } return v; };
const NAMES = { class: 'className', for: 'htmlFor', maxlength: 'maxLength', tabindex: 'tabIndex', colspan: 'colSpan', readonly: 'readOnly', autocomplete: 'autoComplete', inputmode: 'inputMode', spellcheck: 'spellCheck',
  onclick: 'onClick', onchange: 'onChange', onfocus: 'onFocus', onblur: 'onBlur', onkeydown: 'onKeyDown', onmouseenter: 'onMouseEnter', onmouseleave: 'onMouseLeave', oninput: 'onInput', onpointerdown: 'onPointerDown', onpointermove: 'onPointerMove', onpointerup: 'onPointerUp', onpointercancel: 'onPointerCancel', onpointerleave: 'onPointerLeave', autoplay: 'autoPlay', playsinline: 'playsInline' };
const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
// texte avec des {{trous}} -> fonction(scope)
const hole = (text) => {
  const one = /^\s*\{\{\s*([\w$.]+)\s*\}\}\s*$/.exec(text);
  if (one) { const p = one[1].split('.'); return (s) => get(s, p); }
  if (!text.includes('{{')) return () => text;
  const parts = text.split(/\{\{\s*([\w$.]+)\s*\}\}/).map((x, i) => (i % 2 ? x.split('.') : x));
  return (s) => parts.map((x, i) => { if (!(i % 2)) return x; const v = get(s, x); return v == null ? '' : String(v); }).join('');
};
const css = (text) => {
  // découpe aux « ; » hors parenthèses (url(data:...;base64,...))
  const list = []; let deep = 0, from = 0;
  for (let i = 0; i <= text.length; i++) { const c = text[i]; if (c === '(') deep++; else if (c === ')') deep--; else if (i === text.length || (c === ';' && !deep)) { list.push(text.slice(from, i)); from = i + 1; } }
  const out = {};
  for (const d of list) { const i = d.indexOf(':'); if (i < 0) continue; const k = d.slice(0, i).trim(), key = k.startsWith('--') ? k : camel(k), v = d.slice(i + 1).trim(); if (!v) continue; delete out[key]; out[key] = v; }
  return out;
};
const kids = (node) => { const list = [...node.childNodes].map(compile).filter(Boolean); return (s) => list.map((f) => f(s)); };
const compile = (n) => {
  if (n.nodeType === 3) { if (!n.data.trim() && n.data.includes('\n')) return null; const one = /^\{\{\s*([\w$.]+)\s*\}\}$/.exec(n.data), f = hole(n.data); return one ? (s) => { const v = f(s); return v == null || typeof v === 'boolean' ? null : typeof v === 'object' ? v : String(v); } : f; }
  if (n.nodeType !== 1) return null;
  const tag = n.localName.toLowerCase(), at = (k) => n.getAttribute(k);
  if (tag === 'helmet') return null;
  if (tag === 'sc-if') { const f = hole(at('value')), c = kids(n); return (s) => (f(s) ? h(React.Fragment, null, ...c(s)) : null); }
  if (tag === 'sc-for') { const f = hole(at('list')), as = at('as'), c = kids(n); return (s) => { const l = f(s); return Array.isArray(l) ? h(React.Fragment, null, ...l.map((x, i) => h(React.Fragment, { key: i }, ...c({ ...s, [as]: x, $index: i })))) : null; }; }
  if (tag === 'dc-import') { const name = at('name'), ps = [...n.attributes].filter((a) => a.name !== 'name' && !a.name.startsWith('hint-')).map((a) => [a.name, hole(a.value)]); return (s) => { const p = {}; for (const [k, f] of ps) p[k] = f(s); return h(comps[name], p); }; }
  const ps = [];
  for (const a of n.attributes) {
    if (a.name.startsWith('hint-')) continue;
    const f = hole(a.value);
    if (a.name === 'style') { const fixed = !a.value.includes('{{') && css(a.value); ps.push(['style', fixed ? () => fixed : (s) => css(photo(String(f(s))))]); }
    else ps.push([NAMES[a.name.toLowerCase()] || (/^(aria|data)-/.test(a.name) ? a.name : camel(a.name)), /^(href|src)$/.test(a.name) ? (s) => photo(f(s)) : f]);
  }
  const field = (tag === 'input' && !/checkbox|radio|file/.test(at('type') || '')) || tag === 'textarea', c = kids(n), type = n.namespaceURI.includes('svg') ? n.localName : tag;
  return (s) => { const p = {}; for (const [k, f] of ps) p[k] = f(s); if (field && 'value' in p && p.value == null) p.value = ''; return h(type, p, ...c(s)); };
};

export class DCLogic extends React.Component {
  constructor(props) { super(props); this.state = {}; }
  render() { return null; }
}

// Associe un gabarit et sa logique sous un nom, utilisable ensuite avec <dc-import name="...">.
export function define(name, html, Logic) {
  const box = document.createElement('template');
  box.innerHTML = html;
  const list = kids(box.content);
  comps[name] = class extends Logic {
    render() { return h(React.Fragment, null, ...list({ ...this.props, ...this.renderVals() })); }
  };
}

export const start = (name) => createRoot(document.getElementById('app')).render(h(comps[name]));
