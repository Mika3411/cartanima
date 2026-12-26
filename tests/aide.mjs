// Charge l'éditeur sans navigateur : setState est immédiat et les minuteries sont pilotées par le test.
import { build } from 'esbuild';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const racine = fileURLToPath(new URL('../src/', import.meta.url));
const faux = "export class DCLogic { props = {}; state = {}; setState(p) { const v = typeof p === 'function' ? p(this.state) : p; this.state = { ...this.state, ...v }; } }";
const { outputFiles } = await build({
  stdin: { contents: "export * from './ecran/App.js'; export * from './jeu/moteur.js'; export * from './jeu/dessins.js'; export * from './jeu/projet.js'; export * from './partage.js';", resolveDir: racine }, bundle: true, write: false, format: 'iife', globalName: 'X', external: ['../enligne.js'],
  plugins: [{ name: 'faux', setup(b) { b.onLoad({ filter: /moteur-affichage\.js$/ }, () => ({ contents: faux })); b.onLoad({ filter: /enligne\.js$/ }, () => ({ contents: '' })); } }],
});
export const charger = (minuterie = () => 1, arret = () => {}) => new Function('setTimeout', 'clearTimeout', outputFiles[0].text + ';return X')(minuterie, arret);
export const gabarit = fs.readFileSync(racine + 'gabarits/Main.html', 'utf8');
export const manquants = (v) => [...new Set([...gabarit.matchAll(/\{\{\s*([\w$]+)/g)].map((m) => m[1]))].filter((x) => x.length > 2 && !(x in v)).filter((x) => !new RegExp(`as="${x}"`).test(gabarit));
