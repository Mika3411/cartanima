// Revenir à un niveau d'avant ne fait perdre ni cartes, ni victoires, ni deck.
import fs from 'node:fs';
import { charger } from './aide.mjs';
const X = charger(), ok = (a, m) => { if (!a) throw Error(m); }, brut = JSON.parse(fs.readFileSync(new URL('../public/modeles/lune.json', import.meta.url))).projet;
const c = new X.Component(), v = () => c.renderVals(), S = () => c.state, a = () => JSON.stringify(X.owned(S(), S().done)); c.ouvrir({ id: 'a', when: 1 }, brut, null);
const gagner = () => { c.duel(); c.setState({ g: { ...S().g, over: true, won: true, busy: false } }); c.mainButton(); c.setState({ film: null }); v(); };
const aller = (i) => v().path[i].go();
for (let i = 0; i < 3; i++) { gagner(); if (i < 2) v().nexts[0].go(); }
ok(S().at === 2 && S().scene === 'win' && S().done.length === 2, 'départ ' + S().done);
const l3 = JSON.stringify(S().loot[3]); aller(1); // juste après la victoire au niveau 3
ok(S().at === 1 && S().done.join() === '1,2,3', 'victoires ' + S().done); ok(!S().trial, 'partie toujours sauvegardée'); ok(JSON.stringify(S().loot[3]) === l3, 'butin');
ok(X.limitOf(S(), S().done) === 42 && Object.values(S().mine).reduce((x, y) => x + y, 0) === 42, 'deck ' + Object.values(S().mine).reduce((x, y) => x + y, 0));
const fini = a(), mien = { ...S().mine }, k = Object.keys(mien)[0]; mien[k]--; c.setState({ mine: mien }); aller(0); ok(JSON.stringify(S().mine) === JSON.stringify(mien), 'deck choisi gardé'); ok(a() === fini, 'cartes');
gagner(); ok(/déjà gagné/.test(v().grown.head), v().grown.head); v().nexts[0].go(); ok(a() === fini, 'rejouer change les cartes');
aller(4); ok(S().done.length === 4 && S().trial, 'sauter en avant'); aller(1); ok(S().done.length === 4, 'retour après un saut');
console.log('retour : bon');
