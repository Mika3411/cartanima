// Essai complet dans un vrai navigateur, avec un faux serveur de comptes. Usage : node tests/navigateur.cjs [largeur] [hauteur] [adresse]
const { chromium } = require('playwright'), fs = require('fs');
const W = +process.argv[2] || 1280, H = +process.argv[3] || 900, U = process.argv[4] || 'http://127.0.0.1:4180/', UID = '11111111-2222-3333-4444-555555555555';
const ok = (a, m) => { if (!a) throw Error('RATÉ : ' + m); console.log('ok', m); };
const disque = new Map(); // le faux stockage en ligne
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), user = { id: UID, email: 'essai@exemple.fr', aud: 'authenticated', role: 'authenticated', user_metadata: { name: 'Essai' }, identities: [{}] };
const jeton = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: UID, exp: 4e9, role: 'authenticated' }) + '.x', sess = { access_token: jeton, refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4e9, user };
async function serveur(route) {
  const r = route.request(), p = new URL(r.url()).pathname, m = r.method(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, json = (s, o) => route.fulfill({ status: s, headers: h, contentType: 'application/json', body: JSON.stringify(o) });
  if (m === 'OPTIONS') return route.fulfill({ status: 200, headers: h });
  if (p.endsWith('/token')) { const c = r.postDataJSON(); return c.password === 'bonmotdepasse1' ? json(200, sess) : json(400, { code: 'invalid_credentials', msg: 'Invalid login credentials' }); }
  if (p.endsWith('/signup')) return json(200, { ...user, identities: [{}] });
  if (p.endsWith('/recover') || p.endsWith('/logout')) return json(200, {});
  const o = p.replace(/^\/storage\/v1\/object\//, '').replace(/^(list|authenticated|info)\//, ''), k = decodeURIComponent(o.replace('escape-game-private-data', '').replace(/^\//, ''));
  if (p.includes('/object/list/')) { const { prefix, offset } = r.postDataJSON(), q = prefix + '/', seen = {}; for (const f of disque.keys()) if (f.startsWith(q)) { const [a, ...reste] = f.slice(q.length).split('/'); seen[a] = reste.length ? null : 'x'; } return json(200, offset ? [] : Object.entries(seen).map(([name, id]) => ({ name, id }))); }
  if (m === 'DELETE') { r.postDataJSON().prefixes.forEach((x) => disque.delete(x)); return json(200, []); }
  if (m === 'GET') return disque.has(k) ? route.fulfill({ status: 200, headers: h, body: disque.get(k) }) : json(400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
  const brut = r.postDataBuffer(), t = brut.toString('latin1'), lim = t.slice(0, t.indexOf('\r\n')), part = t.split(lim).find((x) => /name=""/.test(x)) || t.split(lim).at(-2), corps = part.slice(part.indexOf('\r\n\r\n') + 4, -2);
  if (!k.startsWith('users/' + UID + '/cartanima/')) return json(403, { message: 'interdit' }); disque.set(k, Buffer.from(corps, 'latin1')); return json(200, { Key: k, Id: 'x' });
}
(async () => {
  const b = await chromium.launch(), pb = [];
  const page = async (ctx) => { await ctx.route('**/*.supabase.co/**', serveur); await ctx.route('**/fonts.g*/**', (r) => r.abort()); const p = await ctx.newPage(); p.on('requestfailed', (r) => r.url().startsWith('file:') && pb.push('absent ' + r.url())); p.on('pageerror', (e) => pb.push(String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && !/ERR_FAILED|status of 40[03]/.test(m.text()) && pb.push(m.text().slice(0, 300))); return p; };
  const ctx = await b.newContext({ viewport: { width: W, height: H }, acceptDownloads: true }), p = await page(ctx), but = (n, q = p) => q.getByRole('button', { name: n, exact: true });
  const vue = async (n, q = p) => { await q.waitForTimeout(350); await q.screenshot({ path: `/tmp/n${W}-${n}.png` }); const [a, c] = await q.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); if (a > c) throw Error(n + ' déborde ' + a); };
  const etat = (t, q = p) => q.getByRole('status').filter({ hasText: t }).first().waitFor({ timeout: 15000 });
  await p.goto(U); await but('Partir de l’exemple').waitFor(); await vue('vide');
  await but('Partir de l’exemple').click(); await but('Decks').waitFor(); await vue('cartes');
  // on change le nom, on ajoute une image et un son, puis on ferme brutalement la page
  await but('Outils').click(); await but('Exporter jeu').last().click(); await p.locator('#titre').fill('Mon jeu à moi'); await etat('Enregistré'); await vue('export');
  await p.waitForTimeout(900); await p.reload(); await but('Mes jeux').waitFor(); await but('Outils').click(); await but('Exporter jeu').last().click(); ok(await p.locator('#titre').inputValue() === 'Mon jeu à moi', 'le nom reste après rechargement');
  await but('Cartes').click(); const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 2400; c.height = 1800; const x = c.getContext('2d'); for (let i = 0; i < 900; i++) { x.fillStyle = `hsl(${i * 7} 80% 50%)`; x.fillRect(Math.random() * 2400, Math.random() * 1800, 200, 200); } return c.toDataURL('image/png').split(',')[1]; });
  await but('Complet').click(); const imgs = p.locator('input[type=file][accept="image/*"]'); await imgs.first().setInputFiles({ name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await p.waitForTimeout(1800);
  ok(await p.evaluate(() => [...document.querySelectorAll('image,img')].some((i) => (i.getAttribute('href') || i.src).startsWith('data:image/webp'))), 'image importée et réduite');
  await but('Histoire').click(); const son = p.locator('input[type=file][accept="audio/*"]').last(); await p.getByLabel('Ajouter une voix ou un son').first().setInputFiles({ name: 'v.wav', mimeType: 'audio/wav', buffer: Buffer.alloc(9000, 1) }); await but('Enlever le son').waitFor(); ok(true, 'voix ajoutée'); await vue('histoire'); await but('Simple').click(); await p.waitForTimeout(1000);
  const dl = async (fn) => { const [d] = await Promise.all([p.waitForEvent('download'), fn()]); const f = `/tmp/dl-${W}-` + d.suggestedFilename(); await d.saveAs(f); return f; };
  const fj = await dl(() => but('Exporter JSON').first().click()), ff = await dl(() => but('Fiche auteur HTML').click()); await but('Outils').click(); await but('Exporter jeu').last().click();
  const fh = await dl(() => but('Exporter jeu').last().click()); console.log('tailles', [fj, ff, fh].map((f) => f + ' ' + (fs.statSync(f).size / 1e6).toFixed(2) + ' Mo').join(', '));
  // compte
  await but('Mes jeux').click(); await but('Créer un compte').waitFor(); await vue('liste');
  await but('Créer un compte').click(); await p.getByLabel('Email').fill('essai@exemple.fr'); await p.getByLabel('Mot de passe').fill('court'); await but('Créer mon compte').click(); await p.getByText('au moins 8 caractères').waitFor(); await vue('compte');
  await p.getByLabel('Mot de passe').fill('bonmotdepasse1'); await but('Créer mon compte').click(); await p.getByText('Un email est parti').waitFor(); await p.getByLabel('Mot de passe').fill('faux'); await but('Me connecter').click(); await p.getByText('Email ou mot de passe incorrect').waitFor(); await p.getByLabel('Mot de passe').fill('bonmotdepasse1'); await but('Me connecter').click();
  await p.getByText(/\. En ligne\./).first().waitFor({ timeout: 15000 }); ok([...disque.keys()].some((k) => k.endsWith('jeu.json')) && [...disque.keys()].some((k) => k.includes('media-')), 'jeu et images envoyés en ligne'); await vue('membre');
  // autre appareil
  const ctx2 = await b.newContext({ viewport: { width: W, height: H } }), p2 = await page(ctx2); await p2.goto(U); await but('Se connecter', p2).click(); await p2.getByLabel('Email').fill('essai@exemple.fr'); await p2.getByLabel('Mot de passe').fill('bonmotdepasse1'); await but('Me connecter', p2).click(); await but('Ouvrir', p2).first().click({ timeout: 15000 });
  await but('Decks', p2).waitFor(); ok(await p2.evaluate(() => [...document.querySelectorAll('image,img')].some((i) => (i.getAttribute('href') || i.src).startsWith('data:image/webp'))), 'le jeu arrive sur l’autre appareil avec son image');
  await but('Outils', p2).click(); await but('Exporter jeu', p2).last().click(); await p2.locator('#titre').fill('Changé ailleurs'); await etat('Enregistré en ligne', p2);
  // changé des deux côtés : on garde les deux
  await but('Ouvrir').first().click(); await but('Outils').click(); await but('Exporter jeu').last().click(); await p.locator('#titre').fill('Changé ici'); await etat('Enregistré en ligne'); await but('Mes jeux').click(); await p.getByText('Changé ailleurs (copie)').waitFor(); await p.getByText('Changé ici').first().waitFor(); ok(true, 'conflit : les deux versions sont gardées');
  // copier, supprimer, importer
  await but('Copier').first().click(); await p.waitForTimeout(600); let n = await p.locator('article').count(); ok(n === 3, 'copie'); await but('Supprimer').first().click(); await but('Oui, supprimer').click(); await p.waitForTimeout(800); ok(await p.locator('article').count() === 2, 'suppression');
  await p.getByLabel('Importer un jeu JSON').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await p.getByText('n’est pas un jeu Cartanima').waitFor(); await p.getByLabel('Importer un jeu JSON').setInputFiles(fj); await but('Decks').waitFor(); ok(true, 'import JSON');
  await but('Mes jeux').click(); await but('Partir de presque rien').click(); await but('Tester').click(); await vue('vide-test'); await but('Mes jeux').click(); await but('Se déconnecter').click(); await p.waitForTimeout(300); ok(await p.locator('article').count() === 0, 'déconnexion : les jeux du compte ne se voient plus');
  // le jeu exporté, ouvert comme un fichier, sans internet
  const ctx3 = await b.newContext({ viewport: { width: W, height: H } }); const j = await page(ctx3); await j.goto('file://' + fh); await but('Choisir mon deck', j).waitFor(); ok(await j.title() === 'Mon jeu à moi' && !(await but('Cartes', j).count()) && !(await but('Mes jeux', j).count()), 'jeu exporté : le joueur ne voit pas l’éditeur'); await vue('jeu', j);
  ok(await j.evaluate(() => [...document.querySelectorAll('img')].every((i) => i.naturalWidth) && [...document.querySelectorAll('image')].every((i) => i.getAttribute('href').startsWith('data:'))), 'images dans le jeu exporté');
  await but('Choisir mon deck', j).click(); await but('Commencer le duel', j).click(); await j.waitForTimeout(1200); const t = j.getByRole('dialog').getByRole('button', { name: 'Jouer' }); if (await t.count()) await t.click(); await j.waitForTimeout(5000); await vue('jeu-duel', j); await but('Finir mon tour', j).click(); await j.waitForTimeout(6000);
  await j.reload(); await j.waitForTimeout(1200); ok(await but('Finir mon tour', j).count() === 1 || await j.getByText('bloquer').count() > 0, 'la partie du joueur reprend après fermeture'); await vue('jeu-repris', j);
  if (pb.length) throw Error('erreurs : ' + [...new Set(pb)].join(' | ')); console.log('TOUT EST BON', W); await b.close();
})().catch((e) => { console.log(String(e).slice(0, 900)); process.exit(1); });
