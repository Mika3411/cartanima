// Une créature posée se voit tout de suite, même si son pouvoir attend encore une cible.
import fs from 'node:fs';
import { charger } from './aide.mjs';
let q = null; const X = charger((f) => { q = f; return 1; }, () => { q = null; }), ok = (a, m) => { if (!a) throw Error(m); }, brut = JSON.parse(fs.readFileSync(new URL('../public/modeles/lune.json', import.meta.url))).projet;
const drain = () => { let n = 0; while (q && n++ < 900) { const f = q; q = null; f(); } };
const bete = (id, slot) => ({ ...X.make(brut.cards.find((c) => c.id === id)), slot });
const partie = (id) => { const c = new X.Component(); c.ouvrir({ id: 'a', when: 1 }, brut, null); const s = X.lireProjet(brut, c.state), g = X.newGame({ ...s, rules: { ...s.rules, first: 'me' } }, 2, s.decks[0].list), k = X.make(s.cards.find((x) => x.id === id)); g.P[0].field = [bete(6, 4)]; g.P[1].field = [bete(7, 0)]; g.P[0].hand = [k]; g.P[0].mana = 12; c.setState({ g, scene: 'duel', toss: null }); return { c, v: () => c.renderVals(), k }; };
const sur = (v) => v().rows[1].cells.map((x) => (x.full ? x.c.name : '-'));
const suite = { cible: (v) => v().rows[0].cells[0].c.act(), carte: (v, k) => v().rows[1].cells.find((x) => x.full && x.c.u === k.u).c.act(), bouton: (v) => v().main.go(), ailleurs: (v, k) => { v().rows[1].cells[3].pick(); ok(sur(v)[3] === k.name && sur(v)[2] === '-', 'déplacée'); v().main.go(); } };
let n = 0;
for (const id of brut.cards.filter((x) => brut.kinds.find((t) => t.id === x.sub).base === 'Créature').map((x) => x.id)) for (const [nom, fin] of Object.entries(suite)) {
  const { c, v, k } = partie(id); v().hand[0].act(); v().rows[1].cells[2].pick(); ok(sur(v)[2] === k.name, k.name + ' ne se voit pas');
  if (c.state.g.pend) { ok(!v().hand.length, 'encore en main'); ok(/est en place/.test(c.state.g.msg), c.state.g.msg); fin(v, k); n++; }
  drain(); ok(!c.state.g.pend && X.crea(c.state.g.P[0]).some((x) => x.name === k.name), k.name + ' perdue : ' + nom); ok(c.state.g.who === 0, 'le tour a fini tout seul');
}
ok(n >= 4, 'aucune carte avec cible'); console.log('poser : bon', n);
