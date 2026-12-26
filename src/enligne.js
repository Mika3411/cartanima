// Compte et jeux gardés en ligne. Le compte est le même que celui d'Escapeloom (même Supabase).
// Chaque compte range ses jeux dans son dossier privé : users/<id>/cartanima/<jeu>/
import { createClient } from '@supabase/supabase-js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, CLE = import.meta.env.VITE_SUPABASE_KEY, DOSSIER = 'escape-game-private-data';
const client = createClient(URL_, CLE, { auth: { storageKey: 'cartanima-compte', detectSessionInUrl: true } });
const boite = () => client.storage.from(DOSSIER);

const dire = (e) => {
  const m = (e && e.message) || '';
  return new Error(/invalid login/i.test(m) ? 'Email ou mot de passe incorrect.' : /not confirmed/i.test(m) ? 'Clique d’abord sur le lien reçu par email.' : /already registered/i.test(m) ? 'Tu as déjà un compte. Touche « J’ai déjà un compte ».' : /password/i.test(m) ? 'Ce mot de passe est trop simple. Mets au moins 8 caractères, avec des lettres et des chiffres.' : /rate|seconds/i.test(m) ? 'Trop d’essais. Attends une minute.' : /email/i.test(m) ? 'Cet email n’est pas bon.' : 'Ça n’a pas marché. Vérifie ta connexion internet et réessaie.');
};
const compte = (u) => (u ? { id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.name) || '' } : null);

export const session = async () => { const { data } = await client.auth.getSession(); return compte(data.session && data.session.user); };
export async function connecter(email, password) { const { data, error } = await client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password }); if (error) throw dire(error); return compte(data.user); }
export async function inscrire(name, email, password) {
  const { data, error } = await client.auth.signUp({ email: email.trim().toLowerCase(), password, options: { data: { name: name.trim(), accountType: 'personal', language: 'fr', origine: 'cartanima' } } });
  if (error) throw dire(error);
  if (data.user && data.user.identities && !data.user.identities.length) throw dire({ message: 'already registered' });
  return data.session ? compte(data.user) : null; // null : il faut d'abord confirmer l'email
}
export async function motDePasseOublie(email) { const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase()); if (error) throw dire(error); }
export const deconnecter = () => client.auth.signOut({ scope: 'local' });

const lireFichier = async (chemin) => { const { data, error } = await boite().download(chemin, {}, { cache: 'no-store' }); if (error) throw error; return data; };
const poser = async (chemin, corps, type) => { const { error } = await boite().upload(chemin, new Blob([corps], { type }), { upsert: true, contentType: type, cacheControl: '0' }); if (error) throw error; };
const tout = async (dossier) => { const l = []; for (let i = 0; ; i += 100) { const { data, error } = await boite().list(dossier, { limit: 100, offset: i }); if (error) throw error; l.push(...data); if (data.length < 100) return l; } };
const parLots = async (l, fn) => { const out = []; for (let i = 0; i < l.length; i += 6) out.push(...await Promise.all(l.slice(i, i + 6).map(fn))); return out; };
const racine = (uid, id) => `users/${uid}/cartanima${id ? '/' + id : ''}`;

const empreinte = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
const parcourir = (x, fn) => (typeof x === 'string' ? fn(x) : Array.isArray(x) ? x.map((v) => parcourir(v, fn)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, parcourir(v, fn)])) : x);

export async function lister(uid) {
  const dossiers = (await tout(racine(uid))).filter((d) => !d.id);
  return (await parLots(dossiers, async (d) => { try { return JSON.parse(await (await lireFichier(`${racine(uid, d.name)}/fiche.json`)).text()); } catch (e) { if (/not found|400|404/i.test(`${e.message} ${e.status || ''} ${(e.originalError && e.originalError.status) || ''}`)) return null; throw e; } })).filter(Boolean);
}
export async function ficheEnLigne(uid, id) { return (await tout(racine(uid, id))).some((f) => f.name === 'fiche.json') ? JSON.parse(await (await lireFichier(`${racine(uid, id)}/fiche.json`)).text()) : null; }

// Les images, sons et vidéos partent une seule fois chacun, à part du jeu
export async function envoyer(uid, fiche, contenu) {
  const ici = racine(uid, fiche.id), medias = new Map();
  parcourir(contenu, (t) => { if (t.length > 2000 && t.startsWith('data:')) medias.set(t, ''); return t; });
  for (const t of medias.keys()) medias.set(t, 'media-' + await empreinte(t));
  const deja = new Set(medias.size ? (await tout(ici)).map((f) => f.name) : []);
  await parLots([...medias].filter(([, n]) => !deja.has(n)), ([t, n]) => poser(`${ici}/${n}`, t, 'text/plain'));
  await poser(`${ici}/jeu.json`, JSON.stringify(parcourir(contenu, (t) => (medias.has(t) ? '@' + medias.get(t) : t))), 'application/json');
  await poser(`${ici}/fiche.json`, JSON.stringify(fiche), 'application/json');
}
export async function recevoir(uid, id) {
  const ici = racine(uid, id), jeu = JSON.parse(await (await lireFichier(`${ici}/jeu.json`)).text()), noms = new Map();
  parcourir(jeu, (t) => { if (/^@media-[0-9a-f]{40}$/.test(t)) noms.set(t, ''); return t; });
  await parLots([...noms.keys()], async (n) => { noms.set(n, await (await lireFichier(`${ici}/${n.slice(1)}`)).text()); });
  return parcourir(jeu, (t) => (noms.has(t) ? noms.get(t) : t));
}
export async function effacer(uid, id) { const ici = racine(uid, id), l = (await tout(ici)).map((f) => `${ici}/${f.name}`); for (let i = 0; i < l.length; i += 100) { const { error } = await boite().remove(l.slice(i, i + 100)); if (error) throw error; } }
