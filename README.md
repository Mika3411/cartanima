# Cartanima

Créateur de jeux de cartes, sans coder.

- `npm install`, `npm run dev` : travailler en local
- `npm test` : tests (moteur de duel, éditeur, projets)
- `npm run build`, `npm run preview -- --port 4180 --host 127.0.0.1`, puis `node tests/navigateur.cjs 1280 900` : essai complet dans un navigateur (Playwright requis)

## Organisation

- `src/jeu` : règles du duel (`moteur.js`), dessins, format des projets (`projet.js`)
- `src/ecran` : l'éditeur (`App.js`), les jeux gardés et le compte (`Atelier.js`), l'affichage des gabarits
- `src/gabarits` : les écrans
- `src/stockage.js` : jeux gardés dans le navigateur ; `src/enligne.js` : compte et jeux en ligne ; `src/partage.js` : jeu exporté et fiche auteur

## À savoir

- Le compte est commun avec Escapeloom (même Supabase). Les jeux sont dans `escape-game-private-data`, dossier `users/<id>/cartanima/`.
- Dans un projet, `a` est la place d'une image dans la liste `ART`. Ajouter des images seulement à la fin, sinon les jeux déjà créés changent d'images.
