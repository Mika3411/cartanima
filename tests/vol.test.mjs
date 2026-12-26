// Une créature qui vole : on ne peut pas l'attaquer sans Vol, et le jeu dit pourquoi.
import fs from 'node:fs';
import { charger } from './aide.mjs';
let q = null; const X = charger((f) => { q = f; return 1; }, () => { q = null; }), ok = (a, m) => { if (!a) throw Error(m); }, brut = JSON.parse(fs.readFileSync(new URL('../public/modeles/lune.json', import.meta.url))).projet;
const bete = (id, slot) => ({ ...X.make(brut.cards.find((c) => c.id === id)), slot });
const partie = (moi, lui) => { const c = new X.Component(); c.ouvrir({ id: 'a', when: 1 }, brut, null); const s = X.lireProjet(brut, c.state), g = X.newGame({ ...s, rules: { ...s.rules, first: 'me' } }, 2, s.decks[0].list); g.P[0].field = moi; g.P[1].field = lui; c.setState({ g, scene: 'duel', toss: null }); return { c, v: () => c.renderVals() }; };
{ const { c, v } = partie([bete(17, 1)], [bete(18, 1), bete(5, 4)]), lui = (i) => v().rows[0].cells[i].c;
  ok(lui(1).badge === 'Vol', 'badge ' + lui(1).badge); v().rows[1].cells[1].c.act(); ok(/vole : hors d’atteinte/.test(c.state.g.msg), c.state.g.msg); ok(lui(1).badge === 'Hors d’atteinte' && lui(1).ring !== '#ff6b5e', 'visée');
  lui(1).act(); ok(/seule une créature avec Vol/.test(c.state.g.msg) && c.state.g.askT, c.state.g.msg); ok(v().seenEdges.some((x) => /^Vol : seule/.test(x.t)), 'explication');
  lui(4).act(); ok(/trop loin/.test(c.state.g.msg), c.state.g.msg); ok(v().foe.ring === '#ff6b5e', 'adversaire'); v().hitFace(); ok(!c.state.g.askT && c.state.g.q.length, 'attaque'); }
{ const { c, v } = partie([bete(18, 1)], [bete(18, 1)]); v().rows[1].cells[1].c.act(); ok(v().rows[0].cells[1].c.ring === '#ff6b5e', 'Vol contre Vol'); ok(!/hors/.test(c.state.g.msg), c.state.g.msg); }
console.log('vol : bon');
