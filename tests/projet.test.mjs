import fs from 'node:fs';
import { charger } from './aide.mjs';
let q = null; const X = charger((f) => { q = f; return 1; }, () => { q = null; }), ok = (a, m) => { if (!a) throw Error(m); };
const base = new X.Component().state, copie = (x) => JSON.parse(JSON.stringify(x)), rate = (x) => { try { X.lireProjet(x, base); return false; } catch { return true; } };
for (const [nom, p0] of [['exemple', X.jeuExemple()], ['vide', X.jeuVide()]]) {
  const p = X.lireProjet({ ...X.packProjet(base), ...p0 }, base), deux = X.lireProjet(copie(X.packProjet(p)), base);
  ok(JSON.stringify(X.packProjet(p)) === JSON.stringify(X.packProjet(deux)), 'aller-retour ' + nom);
  for (const d of p.decks) ok(Object.values(d.list).reduce((a, b) => a + b, 0) >= 20, 'deck trop petit ' + d.name);
  ok(!/https?:/.test(X.ficheAuteur({ ...p, title: '<b>x</b>' }, 'Moi')) && X.ficheAuteur({ ...p, title: '<b>x</b>' }, 'Moi').includes('&lt;b&gt;'), 'fiche');
  // le jeu ouvert, on joue un duel entier contre l'ordinateur
  const c = new X.Component(); c.ouvrir({ id: 'a', when: 1 }, copie(X.packProjet(p)), null); ok(c.state.tab === 'cards' && c.state.pid === 'a', 'ouvert');
  const v = c.renderVals(); ok(!/undefined|NaN/.test(JSON.stringify([v.now, v.path, v.jeux])), 'valeurs');
  const G = (n) => { let g = X.newGame(p, 0, X.fill(p, {}, p.decks[0].list, p.rules.limit)), k = 0; const run = () => { let i = 0; g.busy = true; while (g.busy && !g.over) { if (i++ > 900) throw Error('boucle'); X.tick(g); if (!g.q.length && g.phase !== 'block') g.busy = false; } }; if (g.busy) run(); while (!g.over) { if (k++ > 300) throw Error('long'); if (g.phase === 'block') { g.blk = X.pickBlk(g, 0); g.phase = 'main'; X.combat(g, 1); run(); continue; } let m; while (!g.over && (m = X.think(g, 0))) { X.play(g, 0, m.u, m.t, m.slot); X.judge(g); run(); } if (g.over) break; g.att = X.pickAtt(g, 0); if (g.att.length) { g.blk = X.pickBlk(g, 1); X.combat(g, 0); run(); } if (g.over) break; X.finish(g); g.q.push({ k: 'start', s: 1 }); run(); } return g.won ? 1 : 0; };
  let w = 0; for (let i = 0; i < 100; i++) w += G(i); console.log(nom, 'gagné', w + '%'); ok(w > 25 && w < 98, 'équilibre ' + nom + ' ' + w);
}
// numéros : une nouvelle carte ne reprend jamais un numéro déjà pris
{ const p = copie(X.packProjet(base)); p.cards[0].id = 5000; p.fams[1].id = 'f7000'; X.reserveIds(p); ok(X.nextId() > 7000, 'numéros'); }
// parties : un duel en cours revient tel quel, sauf si le jeu a changé
{ const c = new X.Component(); c.ouvrir({ id: 'a', when: 1 }, X.packProjet(base), null); c.fresh(1); c.duel(); if (c.state.toss) c.setState({ toss: false }); c.setState((s) => ({ g: { ...s.g, busy: false } })); c.keep(true); ok(c.state.saves[1].g, 'duel gardé');
  const sac = copie(X.packParties(c.state)); ok(sac.saves[1].same === true, 'même jeu'); const d = new X.Component(); d.ouvrir({ id: 'a', when: 1 }, copie(X.packProjet(c.state)), sac, 'test'); ok(d.state.scene === 'duel' && d.state.g.turn === c.state.g.turn && d.state.slot === 1, 'duel repris');
  c.edit(() => ({ atk: 9 })); ok(copie(X.packParties(c.state)).saves[1].same === false, 'jeu changé'); }
// fichiers abîmés ou douteux
for (const x of [null, 3, [], {}, { cards: [] }, { ...X.packProjet(base), cards: [{ id: 'x' }] }, { ...X.packProjet(base), rules: 3 }, { ...X.packProjet(base), levels: [null] }]) ok(rate(x), 'accepté à tort');
{ const p = copie(X.packProjet(base)); p.cards[0].img = 'https://mal.example/x.png'; p.decks[0].list[99999] = 4; p.levels[0].deck = 777; const r = X.lireProjet(p, base); ok(!r.cards[0].img && !r.decks[0].list[99999] && r.levels[0].deck === r.decks[0].id, 'nettoyage'); }
// un jeu déjà créé reçoit les images de son modèle, sans toucher à celles de l'auteur
{ const p = X.lireProjet(copie(X.packProjet(base)), base), m = copie(X.packProjet(p)); m.cards.forEach((c) => { c.img = 'images/x.webp'; }); m.levels[0].board = { ...m.levels[0].board, fond: m.levels[0].board.bg, bg: 'mine', img: 'images/p.webp' }; m.decks[0].fond = m.decks[0].back; m.decks[0].back = 'mine'; m.decks[0].backImg = 'images/d.webp';
  p.cards[0].img = 'data:image/png;base64,AA'; const r = X.ajouterImages(p, m); ok(r.cards[0].img.startsWith('data:') && r.cards[1].img === 'images/x.webp' && r.levels[0].board.img === 'images/p.webp' && r.decks[0].backImg === 'images/d.webp', 'images du modèle'); }
// un modèle amélioré : les règles changent, ce que l'auteur a changé reste
{ const m = (f) => X.lireProjet(JSON.parse(fs.readFileSync(new URL('../public/modeles/' + f + '.json', import.meta.url))).projet, base), avant = m('lune-avant'), neuf = m('lune'), s = copie(X.packProjet(avant)); s.cards[4].name = 'Mon loup'; s.cards[4].atk = 9; s.levels[1].before = 'À moi'; s.decks[1].list = { 1: 20 };
  const r = X.majModele(s, avant, neuf); ok(r.cards[4].name === 'Mon loup' && r.cards[4].atk === 9 && r.levels[1].before === 'À moi' && r.decks[1].list[1] === 20 && Object.keys(r.decks[1].list).length === 1, 'choix gardés'); ok(r.rules.aim === 'lane' && !r.rules.keep && r.cards[0].abs.length === 1 && r.levels[2].diff === 'Difficile' && JSON.stringify(r.decks[4].list) === JSON.stringify(neuf.decks[4].list), 'modèle mis à jour'); }
console.log('projet OK');
