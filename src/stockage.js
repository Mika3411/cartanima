// Les jeux gardés dans ce navigateur (IndexedDB). fiches : la liste. contenus : les projets. parties : les joueurs.
let base;
const ouvrir = () => (base ||= new Promise((ok, no) => {
  const r = indexedDB.open('cartanima', 1);
  r.onupgradeneeded = () => ['fiches', 'contenus', 'parties'].forEach((n) => r.result.createObjectStore(n));
  r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
  r.onerror = () => no(r.error);
  r.onblocked = () => no(new Error('bloqué'));
}).catch((e) => { base = null; throw e; }));

const faire = async (stores, mode, fn) => {
  const db = await ouvrir();
  return new Promise((ok, no) => {
    const t = db.transaction(stores, mode); let out;
    t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || new Error('échec'));
    fn((n) => t.objectStore(n), (v) => { out = v; }, t);
  });
};

export const lister = () => faire(['fiches'], 'readonly', (s, out) => { const r = s('fiches').getAll(); r.onsuccess = () => out(r.result.sort((a, b) => b.when - a.when)); });
export const lire = (id) => faire(['fiches', 'contenus', 'parties'], 'readonly', (s, out) => {
  const x = {}; out(x);
  for (const [k, n] of [['fiche', 'fiches'], ['projet', 'contenus'], ['parties', 'parties']]) { const r = s(n).get(id); r.onsuccess = () => { x[k] = r.result; }; }
});
// « vu » : la date de la version ouverte ici. Si un autre onglet a écrit entre-temps, on n'écrase rien.
export const ecrire = (fiche, projet, vu) => faire(['fiches', 'contenus'], 'readwrite', (s, out, t) => {
  const r = s('fiches').get(fiche.id);
  r.onsuccess = () => { if (vu !== undefined && r.result && r.result.when !== vu) { t.abort(); return; } s('fiches').put(fiche, fiche.id); if (projet) s('contenus').put(projet, fiche.id); };
});
export const ecrireParties = (id, parties) => faire(['parties'], 'readwrite', (s) => { s('parties').put(parties, id); });
export const lireParties = (id) => faire(['parties'], 'readonly', (s, out) => { const r = s('parties').get(id); r.onsuccess = () => out(r.result); });
export const effacer = (id) => faire(['fiches', 'contenus', 'parties'], 'readwrite', (s) => { ['fiches', 'contenus', 'parties'].forEach((n) => s(n).delete(id)); });
// Note que la version « when » est bien arrivée en ligne
export const synchro = (id, owner, when) => faire(['fiches'], 'readwrite', (s) => { const r = s('fiches').get(id); r.onsuccess = () => { if (r.result) s('fiches').put({ ...r.result, owner, sync: when }, id); }; });
