// Un « projet » = tout ce que l'auteur crée. Une « partie » = où en est le joueur.
import { AFF, CARDS, DECKS, FAMS, KINDS, LEVELS, RULES, fill, newGame, seenId } from './moteur.js';

export const PROJET = ['title', 'cards', 'decks', 'levels', 'rules', 'fams', 'kinds', 'aff', 'fonts', 'snd', 'tips', 'easy'];
const TYPES = ['Créature', 'Terrain', 'Sort', 'Enchantement', 'Objet'];
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x, d = 0) => (Number.isFinite(x) ? x : d);
const text = (x, d = '', max = 4000) => (typeof x === 'string' ? x.slice(0, max) : d);
// Un jeu importé ne doit rien aller chercher sur un autre site : on enlève les adresses web
const sansLiens = (x) => (typeof x === 'string' ? (/^\s*(https?:|\/\/|javascript:)\S*$/i.test(x) ? '' : x) : Array.isArray(x) ? x.map(sansLiens) : isObj(x) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, sansLiens(v)])) : x);

export const packProjet = (s) => Object.fromEntries(PROJET.map((k) => [k, s[k]]));

// Les nouveaux numéros doivent passer après tous ceux déjà utilisés
export function reserveIds(x) {
  if (Array.isArray(x)) { x.forEach(reserveIds); return; }
  if (!isObj(x)) return;
  for (const k in x) {
    const v = x[k];
    if ((k === 'id' || k === 'u') && v !== null) { const n = typeof v === 'number' ? v : +(/\d+$/.exec(v) || [0])[0]; if (Number.isSafeInteger(n) && n < 1e12) seenId(n); } else if (typeof v === 'object') reserveIds(v);
  }
}

// Vérifie un projet lu dans un fichier ou en ligne. Renvoie un projet sûr, ou lève une erreur.
export function lireProjet(brut, base) {
  const raw = sansLiens(brut);
  const bad = () => { throw new Error('Ce fichier n’est pas un jeu Cartanima.'); };
  if (!isObj(raw) || !['cards', 'decks', 'levels', 'fams', 'kinds'].every((k) => Array.isArray(raw[k]) && raw[k].length && raw[k].every(isObj)) || !isObj(raw.rules)) bad();
  const fams = raw.fams.filter((f) => f.id !== undefined), kinds = raw.kinds.filter((k) => k.id !== undefined);
  if (!fams.length || !kinds.length) bad();
  const cards = raw.cards.filter((c) => Number.isFinite(c.id) && TYPES.includes(c.type)).map((c) => ({
    ...c, name: text(c.name, 'Carte', 80), cost: num(c.cost), pip: num(c.pip), atk: num(c.atk), life: num(c.life), a: num(c.a), rar: num(c.rar, 1),
    fam: fams.some((f) => f.id === c.fam) ? c.fam : fams[0].id, sub: kinds.some((k) => k.id === c.sub) ? c.sub : (kinds.find((k) => k.base === c.type) || kinds[0]).id, kw: Array.isArray(c.kw) ? c.kw : [], abs: Array.isArray(c.abs) ? c.abs : [],
  }));
  if (!cards.length) bad();
  const has = (id) => cards.some((c) => c.id === +id);
  const decks = raw.decks.filter((d) => Number.isFinite(d.id)).map((d) => ({ ...d, name: text(d.name, 'Deck', 80), list: Object.fromEntries(Object.entries(isObj(d.list) ? d.list : {}).filter(([id, n]) => has(id) && Number.isInteger(n) && n > 0 && n < 100)) }));
  if (!decks.length) bad();
  const levels = raw.levels.filter((l) => Number.isFinite(l.id)).map((l) => ({ ...l, name: text(l.name, 'Niveau', 80), foe: text(l.foe, 'Adversaire', 80), before: text(l.before), after: text(l.after), a: num(l.a), grow: num(l.grow), fam: fams.some((f) => f.id === l.fam) ? l.fam : fams[0].id, deck: decks.some((d) => d.id === l.deck) ? l.deck : decks[0].id }));
  if (!levels.length) bad();
  const p = {
    title: text(raw.title, 'Mon jeu', 40), cards, decks, levels, fams, kinds, rules: { ...RULES, ...raw.rules, net: false },
    aff: { fam: isObj(raw.aff && raw.aff.fam) ? raw.aff.fam : {}, type: isObj(raw.aff && raw.aff.type) ? raw.aff.type : {} }, fonts: { ...base.fonts, ...(isObj(raw.fonts) ? raw.fonts : {}) },
    snd: { ...base.snd, ...(isObj(raw.snd) ? raw.snd : {}), ev: { ...base.snd.ev, ...(isObj(raw.snd && raw.snd.ev) ? raw.snd.ev : {}) }, files: isObj(raw.snd && raw.snd.files) ? raw.snd.files : {} },
    tips: { ...base.tips, ...(isObj(raw.tips) ? raw.tips : {}) }, easy: raw.easy !== false,
  };
  newGame(p, 0, fill(p, {}, p.decks[0].list, p.rules.limit)); // le premier duel doit pouvoir commencer
  return p;
}

// ---- Partie du joueur ----
export const packParties = (s) => ({ slot: s.slot, saves: s.saves.map((v) => (v ? { ...v, ref: undefined, same: [s.cards, s.levels, s.rules].every((o, k) => v.ref && o === v.ref[k]) } : null)) });
export const lireParties = (raw, p) => {
  const l = isObj(raw) && Array.isArray(raw.saves) ? raw.saves : [];
  return { slot: [0, 1, 2].includes(raw && raw.slot) ? raw.slot : 0, saves: [0, 1, 2].map((i) => { const v = l[i]; if (!isObj(v) || !Array.isArray(v.done) || !isObj(v.mine) || !Array.isArray(v.mds)) return null; const { same, ...rest } = v; return { ...rest, ref: same ? [p.cards, p.levels, p.rules] : [] }; }) };
};

// ---- Départs ----
export const jeuExemple = () => ({ title: 'Le duel des quatre royaumes', cards: CARDS, decks: DECKS, levels: LEVELS, rules: { ...RULES, net: false }, fams: FAMS, kinds: KINDS, aff: AFF });
export function jeuVide() {
  const keep = [1, 2, 5, 6, 9, 11, 12, 13], card = (id) => CARDS.find((c) => c.id === id);
  const lv = { ...LEVELS[0], id: 1, name: 'Niveau 1', foe: 'Mon adversaire', deck: 2, cine: { on: false, kind: 'slides', slides: [] }, loot: { ...LEVELS[0].loot, mode: 'none' }, before: 'Écris ici ce que dit ton adversaire avant le duel.', after: 'Écris ici ce qu’il dit quand il a perdu.', c1: '', t1: 0, c2: '', t2: 0 };
  return {
    title: 'Mon jeu', cards: keep.map(card), levels: [lv], rules: { ...RULES, net: false }, fams: FAMS, kinds: KINDS, aff: AFF,
    decks: [{ id: 1, back: 'gold', name: 'Deck du joueur', list: { 1: 7, 2: 7, 5: 3, 6: 3, 9: 2, 11: 3, 12: 2, 13: 3 } }, { id: 2, back: 'leaf', name: 'Deck de l’adversaire', list: { 1: 6, 2: 6, 5: 2, 6: 2, 11: 3, 12: 1, 13: 3 } }],
  };
}

// Donne à un jeu déjà créé les images arrivées depuis dans son modèle. Ce que l'auteur a choisi lui-même ne bouge pas.
export function ajouterImages(s, modele) {
  const du = (liste, x) => (liste || []).find((y) => y.id === x.id) || {}, img = (x, y) => (!x.img && y.img && x.a === y.a ? { ...x, img: y.img } : x);
  return {
    cards: s.cards.map((c) => img(c, du(modele.cards, c))),
    decks: s.decks.map((d) => { const m = du(modele.decks, d); return !d.backImg && m.backImg && d.back === m.fond ? { ...d, back: 'mine', backImg: m.backImg } : d; }),
    levels: s.levels.map((l) => {
      const m = du(modele.levels, l), n = img(l, m), b = l.board || {}, f = m.board || {}, vues = (m.cine && m.cine.slides) || [];
      return { ...n, board: !b.img && f.img && b.bg === f.fond ? { ...b, bg: 'mine', img: f.img } : l.board, cine: l.cine && l.cine.slides ? { ...l.cine, slides: l.cine.slides.map((d) => img(d, vues.find((v) => v.text === d.text) || {})) } : l.cine };
    }),
  };
}

// Met à jour un jeu créé depuis un modèle : ce que l'auteur n'a pas touché (pareil qu'avant) prend la nouvelle valeur, le reste ne bouge pas.
const net = (x) => (Array.isArray(x) ? x.map(net) : isObj(x) ? Object.fromEntries(Object.keys(x).filter((k) => k !== 'fond' && x[k] !== undefined && x[k] !== '').sort().map((k) => [k, net(x[k])])) : x);
const pareil = (a, b) => JSON.stringify(net(a)) === JSON.stringify(net(b));
const fusion = (mien, avant, neuf) => { const r = { ...mien }; for (const k of new Set([...Object.keys(avant), ...Object.keys(neuf)])) if (pareil(mien[k], avant[k]) && !pareil(mien[k], neuf[k])) r[k] = neuf[k]; return r; };
export function majModele(s, avant, neuf) {
  const x = { ...s, ...ajouterImages(s, neuf) }, liste = (k) => [...x[k].map((y) => { const a = avant[k].find((z) => z.id === y.id), n = neuf[k].find((z) => z.id === y.id); return a && n ? fusion(y, a, n) : y; }), ...neuf[k].filter((n) => !avant[k].some((a) => a.id === n.id) && !x[k].some((y) => y.id === n.id))];
  return { cards: liste('cards'), decks: liste('decks'), levels: liste('levels'), rules: fusion(x.rules, avant.rules, neuf.rules) };
}
