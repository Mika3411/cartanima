// Fabrique les fichiers à télécharger : le jeu à partager, le projet et la fiche auteur.
import { cardText } from './jeu/moteur.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const enScript = (x) => JSON.stringify(x).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
export const nomFichier = (titre, fin) => (titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mon-jeu') + fin;

export function telecharger(nom, contenu, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

const prendre = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(url); return r; };
const enData = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });

// Une seule page qui contient tout : le programme, le jeu et ses images
export async function pageDuJeu(id, projet, images) {
  const js = await (await prendre(document.querySelector('script[type="module"][src]').src)).text(), css = await (await prendre(document.querySelector('link[rel="stylesheet"][href*="assets/"]').href)).text();
  const fonts = [...document.querySelectorAll('link[href*="fonts.googleapis"]')].map((l) => l.outerHTML).join('\n');
  const photos = Object.fromEntries(await Promise.all([...images, 'logo.png'].map(async (n) => [n, await enData(await (await prendre(n)).blob())])));
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(projet.title)}</title>
${fonts}
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script>window.CARTANIMA_JEU=${enScript({ id, projet })};window.CARTANIMA_IMAGES=${enScript(photos)};</script>
<script type="module">${js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--')}</script>
</body>
</html>`;
}

export function ficheAuteur(p, auteur) {
  const fam = (id) => (p.fams.find((f) => f.id === id) || {}).name || '', sub = (id) => (p.kinds.find((k) => k.id === id) || {}).name || '', carte = (id) => p.cards.find((c) => c.id === +id), noms = Object.fromEntries(p.fams.map((f) => [f.id, { fname: f.name }]));
  const corps = (c) => (['Créature', 'Objet'].includes(c.type) ? `${c.atk} / ${c.life}` : ''), niveau = (n) => (p.levels[n - 1] ? 'niveau ' + n : 'fin');
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Fiche auteur : ${esc(p.title)}</title>
<style>
body{max-width:900px;margin:0 auto;padding:24px 16px;font:16px/1.5 Arial,sans-serif;color:#17202b;background:#fff}
h1{margin:0;font-size:30px}h2{margin:32px 0 8px;font-size:21px;border-bottom:2px solid #55789c}h3{margin:18px 0 4px;font-size:17px}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{padding:6px 8px;border:1px solid #c9d2dc;text-align:left;vertical-align:top}th{background:#eef2f6}
p{margin:6px 0;white-space:pre-line}tr,h3{break-inside:avoid}
</style>
</head>
<body>
<h1>${esc(p.title)}</h1>
<p>${auteur ? 'Auteur : ' + esc(auteur) + '. ' : ''}${p.cards.length} cartes, ${p.decks.length} decks, ${p.levels.length} niveaux. Fiche du ${new Date().toLocaleDateString('fr-FR')}.</p>
<h2>Histoire</h2>
${p.levels.map((l, i) => `<h3>Niveau ${i + 1} : ${esc(l.name)}</h3>
<p>Adversaire : ${esc(l.foe)} (${esc(l.diff)}), avec le deck « ${esc((p.decks.find((d) => d.id === l.deck) || {}).name)} ».</p>
<p><b>Avant :</b> ${esc(l.before)}</p>
<p><b>Après :</b> ${esc(l.after)}</p>
${[[l.c1, l.t1], [l.c2, l.t2]].filter((c) => c[0]).map(([t, n]) => `<p><b>Choix :</b> ${esc(t)} (${niveau(n)})</p>`).join('\n')}`).join('\n')}
<h2>Cartes</h2>
<table><thead><tr><th>Nom</th><th>Type</th><th>Famille</th><th>Coût</th><th>Attaque / vie</th><th>Texte</th></tr></thead><tbody>
${p.cards.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(sub(c.sub) || c.type)}</td><td>${esc(fam(c.fam))}</td><td>${c.type === 'Terrain' ? '' : c.cost}</td><td>${corps(c)}</td><td>${esc(cardText(c, p.rules.mode, (noms[c.fam] || {}).fname, p.rules.energy))}</td></tr>`).join('\n')}
</tbody></table>
<h2>Decks</h2>
${p.decks.map((d) => `<h3>${esc(d.name)}</h3><p>${Object.entries(d.list).map(([id, n]) => (carte(id) ? `${n} × ${esc(carte(id).name)}` : '')).filter(Boolean).join(', ') || 'Vide'}.</p>`).join('\n')}
</body>
</html>`;
}
