// Des duels courts : dégâts en trop, pioche sans terrains inutiles, fatigue, et un ordinateur qui réfléchit.
import * as X from '../src/jeu/moteur.js';
const ok = (a, m) => { if (!a) throw Error(m); }, base = { cards: X.CARDS, decks: X.DECKS, levels: X.LEVELS.map((l) => ({ ...l, diff: 'Difficile', special: 'none' })), rules: { ...X.RULES, first: 'me' }, done: [] };
const bete = (atk, life, slot, plus = {}) => ({ ...X.make({ ...X.CARDS.find((c) => c.id === 13), abs: [], fam: 'Neutre', sub: 'Créature', atk, life, spd: 3, ...plus }), slot });
const table = (moi, lui, rules = {}) => { const g = X.newGame({ ...base, rules: { ...base.rules, ...rules } }, 0, X.DECKS[0].list); g.P[0].field = moi; g.P[1].field = lui; return g; };
const attaque = (g, a, b) => { g.att = [a.u]; g.tgt = { [a.u]: b.u }; X.combat(g, 0); while (g.q.length) X.tick(g); };
for (const [over, slot, perdu] of [[true, 1, 4], [true, 2, 0], [false, 1, 0]]) { const a = bete(5, 5, 1), b = bete(1, 1, slot), g = table([a], [b], { over }), n = g.P[1].deck.length; attaque(g, a, b); ok(n - g.P[1].deck.length === perdu, 'dégâts en trop ' + over + slot + ' ' + (n - g.P[1].deck.length)); }
{ const terre = X.CARDS.find((c) => c.type === 'Terrain'), g = table(Array.from({ length: 6 }, () => X.make(terre)), []); g.P[0].hand = []; g.P[0].deck.unshift(X.make(terre)); X.start(g, 0); ok(g.P[0].hand.length === 3 && g.P[0].hand.every((c) => c.type !== 'Terrain'), 'pioche ' + g.P[0].hand.map((c) => c.type)); }
{ const g = table([], []); g.P[0].hand = Array.from({ length: 5 }, () => X.make(X.CARDS[5])); g.turn = X.RULES.tired; const n = g.P[0].deck.length; X.start(g, 0); ok(n - g.P[0].deck.length === 3, 'fatigue ' + (n - g.P[0].deck.length)); }
{ const g = table([bete(9, 9, 0)], [bete(3, 3, 2)]); g.P[0].deck.length = 3; g.P[1].hand = []; const m = X.clever(g, 1); ok(m && m.a && m.v === 'face', 'coup gagnant'); }
{ const p = X.newGame({ ...base, levels: [{ ...base.levels[0], special: 'boss' }] }, 0, X.DECKS[0].list), n = p.P[1].hand.length; ok(X.crea(p.P[1]).length === 2, 'chef'); X.start(p, 1); ok(p.P[1].hand.length === n + 2, 'chef pioche'); }
console.log('duels courts : bon');
