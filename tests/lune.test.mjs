// Le jeu « Qui a volé la Lune ? » : tout existe, l'histoire va au bout et chaque niveau se gagne sans être donné.
import fs from 'node:fs';
import { charger } from './aide.mjs';
const X = charger(), ok = (a, m) => { if (!a) throw Error(m); }, brut = JSON.parse(fs.readFileSync(new URL('../public/modeles/lune.json', import.meta.url))).projet, base = new X.Component().state, s = X.lireProjet(brut, base);
ok(s.levels.length === 5 && s.cards.length === 29, 'compte');
for (const d of s.decks) { const n = Object.values(d.list).reduce((a, b) => a + b, 0); ok(n >= 24 && n <= 40, d.name + ' ' + n); for (const [id, k] of Object.entries(d.list)) ok(s.cards.find((c) => c.id === +id && (c.type === 'Terrain' || k <= 4)), d.name + ' carte ' + id); }
const images = s.levels.flatMap((l) => [l.a, ...l.cine.slides.map((d) => d.a)]).concat(s.cards.map((c) => c.a)); for (const a of images) ok((X.ART[a].pic || '').startsWith('images/'), 'image ' + a);
let l = s.levels[0], vu = 1; while (l.t1) { l = s.levels.find((x) => x.id === l.t1); vu++; } ok(vu === 5, 'histoire ' + vu);
const c = new X.Component(); c.ouvrir({ id: 'a', when: 1 }, brut, null); ok(!/undefined|NaN/.test(JSON.stringify(c.renderVals().now)), 'écran'); console.log('bilan', c.renderVals().score, c.renderVals().checks.filter((x) => x.state !== 'Bon').map((x) => x.label).join(' | '));
const N = +process.argv[2] || 120, taux = [];
for (let i = 0; i < 5; i++) { let w = 0, T = 0; for (let k = 0; k < N; k++) {
  const done = s.levels.slice(0, i).map((x) => x.id); s.loot = Object.fromEntries(done.map((d) => [d, X.drawLoot(s, s.levels[d - 1])])); let d = {}; for (let j = 0; j <= i; j++) d = X.fill(s, d, X.owned(s, done.slice(0, j)), X.limitOf(s, done.slice(0, j)));
  const g = X.newGame(s, i, d); let n = 0; const run = () => { let z = 0; g.busy = true; while (g.busy && !g.over) { if (z++ > 900) throw Error('boucle'); X.tick(g); if (!g.q.length && g.phase !== 'block') g.busy = false; } }; if (g.busy) run();
  while (!g.over) { if (n++ > 300) throw Error('duel sans fin'); if (g.phase === 'block') { g.blk = X.pickBlk(g, 0); g.phase = 'main'; X.combat(g, 1); run(); continue; }
    const f = g.diff; g.diff = 'Normal'; let m; while (!g.over && (m = X.think(g, 0))) { X.play(g, 0, m.u, m.t, m.slot); X.judge(g); run(); } if (g.over) break; g.att = X.pickAtt(g, 0); g.diff = f; if (g.att.length) { g.blk = X.pickBlk(g, 1); X.combat(g, 0); run(); } if (g.over) break; X.finish(g); g.q.push({ k: 'start', s: 1 }); run(); }
  w += g.won ? 1 : 0; T += g.turn; } taux.push(Math.round(w / N * 100)); console.log('niveau', i + 1, taux[i] + '%', 'tours', (T / N).toFixed(1)); }
ok(taux.every((t) => t >= 30 && t <= 97) && taux[0] > taux[4], 'difficulté ' + taux);
