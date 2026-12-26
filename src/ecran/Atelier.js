// Tout ce qui garde le travail : la liste « Mes jeux », l'enregistrement, le compte, les fichiers.
import { DCLogic } from './moteur-affichage.js';
import * as local from '../stockage.js';
import { fill } from '../jeu/moteur.js';
import { PROJET, jeuExemple, majModele, jeuVide, lireParties, lireProjet, packParties, packProjet, reserveIds } from '../jeu/projet.js';
import { ficheAuteur, nomFichier, pageDuJeu, telecharger } from '../partage.js';

const memo = { lire: (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, ecrire: (k, v) => { try { localStorage.setItem(k, v); } catch { /* navigation privée */ } } };
const pas = { get: () => { try { return sessionStorage.getItem('cartanima-ouvert') || ''; } catch { return ''; } }, set: (v) => { try { sessionStorage.setItem('cartanima-ouvert', v); } catch { /* navigation privée */ } } };
const quand = (t) => { const d = new Date(t), h = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); return d.toDateString() === new Date().toDateString() ? 'aujourd’hui à ' + h : 'le ' + d.toLocaleDateString('fr-FR') + ' à ' + h; };
const ETATS = { ok: ['Enregistré', '#8fdcb0'], ligne: ['Enregistré en ligne', '#8fdcb0'], wait: ['Enregistrement…', '#ffd24a'], err: ['Pas enregistré', '#ff9d94'], horsLigne: ['Enregistré ici, pas en ligne', '#ffd24a'] };
const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const copieDe = (t) => t.slice(0, 32) + ' (copie)';

export class Atelier extends DCLogic {
  // Ce qu'il faut remettre à zéro en ouvrant un jeu
  neuf() { return new this.constructor(this.props).state; }
  // La même chose sans toucher à la liste ni au compte. React met l'état à jour plus tard : on ne recopie donc jamais ces valeurs.
  vierge() { const b = this.neuf(); ['auteur', 'fiches', 'compte', 'pret', 'sansGarde', 'ligneErr'].forEach((k) => delete b[k]); return b; }

  async demarrer() {
    const jeu = window.CARTANIMA_JEU;
    if (jeu) { this.joueur = true; this.jid = 'joueur-' + jeu.id; const parties = await local.lireParties(this.jid).catch(() => null); this.ouvrir({ id: this.jid, titre: '' }, jeu.projet, parties, 'test'); return; }
    this.setState({ tab: 'games', auteur: memo.lire('cartanima-auteur') });
    addEventListener('visibilitychange', () => { if (document.hidden) this.enregistrer(); });
    addEventListener('beforeunload', (e) => { if (this.state.etat === 'wait' || this.state.etat === 'err') { this.enregistrer(); e.preventDefault(); } });
    const reprise = pas.get();
    const liste = await this.lister();
    if (reprise && liste.some((f) => f.id === reprise)) await this.ouvrirJeu(reprise);
    await this.ouvrirModele(liste);
    this.setState({ pret: true });
    this.enligne = import('../enligne.js');
    try { const cloud = await this.enligne, compte = await cloud.session(); if (compte) await this.entrer(compte); } catch { this.setState({ ligneErr: true }); }
  }

  // ---- La liste ----
  async lister() { try { const fiches = await local.lister(); this.setState({ fiches }); return fiches; } catch { this.setState({ sansGarde: true }); return []; } }
  miennes() { const u = this.state.compte; return this.state.fiches.filter((f) => !f.owner || (u && f.owner === u.id)); }

  ouvrir(fiche, projet, parties, tab = 'cards') {
    const base = this.neuf(), p = lireProjet(projet, base), pl = lireParties(parties, p); reserveIds([p, pl.saves]);
    this.vu = fiche.when; this.fiche = fiche; this.gardes = null;
    const compte = this.state.compte;
    this.setState({ ...this.vierge(), ...p, ...pl, pid: fiche.id, etat: compte && fiche.sync === fiche.when ? 'ligne' : 'ok', sel: p.cards[0].id, lev: p.levels[0].id, deck: p.decks[0].id, kin: { k: 'fam', id: p.fams[0].id }, duo: { ...base.duo, d: [p.decks[0].id, p.decks[0].id] }, mine: fill(p, {}, p.decks[0].list, p.rules.limit) });
    this.open(0);
    // On charge les images du jeu à l'avance : elles s'affichent d'un coup
    if (typeof Image !== 'undefined' && !window.CARTANIMA_IMAGES) this.avance = this.imagesDe(p).map((src) => { const i = new Image(); i.src = src; return i; });
    // Le joueur retrouve sa dernière partie
    const i = pl.saves.reduce((b, v, k) => (v && (b < 0 || (v.when || 0) > (pl.saves[b].when || 0)) ? k : b), -1); if (i >= 0) this.load(i);
    this.setState({ tab, note: '' });
    this.gardes = 'attendre'; // la première image après l'ouverture sert de point de départ
  }

  async ouvrirJeu(id) {
    try {
      const x = await local.lire(id); if (!x.projet) throw new Error('Ce jeu est introuvable.');
      this.ouvrir(x.fiche, x.projet, x.parties); pas.set(id); if (x.fiche.modele) this.ameliorer(x.fiche);
    } catch (e) { this.setState({ note: e.message || 'Ce jeu ne s’ouvre pas.' }); }
  }

  async creer(projet, extra = {}) {
    const p = lireProjet(projet, this.neuf()), fiche = { ...this.resume(p), ...extra, id: nouvelId(), when: Date.now() };
    try { await local.ecrire(fiche, p); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch { this.setState({ sansGarde: true }); }
    this.setState((s) => ({ fiches: [fiche, ...s.fiches] })); this.versLigne(fiche, p); return [fiche, p];
  }
  // Lien ?modele=lune : ajoute un jeu tout prêt dans « Mes jeux », une seule fois
  async ouvrirModele(liste) {
    const nom = new URLSearchParams(location.search).get('modele'); if (!nom || !/^[a-z0-9-]+$/.test(nom)) return;
    history.replaceState(null, '', location.pathname); const deja = liste.find((f) => f.modele === nom);
    if (deja) { await this.ouvrirJeu(deja.id); return; }
    try { const m = await this.modele(nom); await this.creerEtOuvrir(m.projet, { modele: nom, modeleV: m.v }); } catch { this.setState({ note: 'Ce jeu tout prêt est introuvable.' }); }
  }
  async modele(nom) { const r = await fetch('modeles/' + nom + '.json', { cache: 'no-cache' }); if (!r.ok) throw new Error(); return r.json(); }
  // Un jeu tout prêt a été amélioré depuis : on met à jour ce que l'auteur n'a pas changé
  async ameliorer(fiche) {
    try {
      const m = await this.modele(fiche.modele); if (!m.v || (fiche.modeleV || 0) >= m.v) return;
      const [avant, neuf] = [(await this.modele(fiche.modele + '-avant')).projet, m.projet].map((p) => lireProjet(p, this.neuf()));
      if (this.state.pid !== fiche.id) return;
      this.fiche = { ...this.fiche, modeleV: m.v };
      this.setState((s) => majModele(s, avant, neuf), () => {
        const { saves, tab } = this.state, i = saves.reduce((b, v, k) => (v && (b < 0 || (v.when || 0) > (saves[b].when || 0)) ? k : b), -1);
        if (i >= 0) this.load(i); else this.open(0);
        this.setState({ tab, note: 'Ce jeu a été amélioré. Tes changements sont gardés.' });
      });
    } catch { /* pas de réseau : ce sera pour la prochaine fois */ }
  }
  async creerEtOuvrir(projet, extra) { try { const [f, p] = await this.creer(projet, extra); this.ouvrir(f, p, null); pas.set(f.id); } catch (e) { this.setState({ note: e.message }); } }

  resume(p) { const l = p.levels[0]; return { title: p.title, cards: p.cards.length, levels: p.levels.length, a: p.cards[Math.min(6, p.cards.length - 1)].a, img: p.cards[0].img && p.cards[0].img.length < 3e5 ? p.cards[0].img : '', dark: (p.fams.find((f) => f.id === l.fam) || p.fams[0]).dark, owner: this.state.compte ? this.state.compte.id : '' }; }

  // ---- Enregistrer tout seul ----
  componentDidUpdate() {
    this.voix();
    const s = this.state; if (!s.pid) return;
    const now = [...PROJET.map((k) => s[k]), s.saves];
    if (!this.gardes) return;
    if (this.gardes === 'attendre') { this.gardes = now; return; }
    if (now.every((v, i) => v === this.gardes[i])) return;
    if (now.slice(0, -1).some((v, i) => v !== this.gardes[i])) this.projetChange = true;
    this.gardes = now; clearTimeout(this.plusTard); this.plusTard = setTimeout(() => this.enregistrer(), 700);
    if (!this.joueur && this.projetChange && s.etat !== 'wait') this.setState({ etat: 'wait' });
  }

  enregistrer() { return (this.file = (this.file || Promise.resolve()).then(() => this.ecrireTout())); }
  async ecrireTout() {
    const s = this.state; if (!s.pid) return true; clearTimeout(this.plusTard);
    if (this.joueur) { await local.ecrireParties(this.jid, packParties(s)).catch(() => {}); return true; }
    try {
      if (this.projetChange) {
        this.projetChange = false; const p = packProjet(s), fiche = { ...this.fiche, ...this.resume(p), when: Math.max(Date.now(), (this.vu || 0) + 1) };
        await local.ecrire(fiche, p, this.vu); this.vu = fiche.when; this.fiche = fiche;
        this.setState((x) => ({ etat: x.pid === fiche.id && !this.projetChange ? 'ok' : x.etat, fiches: [fiche, ...x.fiches.filter((f) => f.id !== fiche.id)] }));
        clearTimeout(this.envoi); if (s.compte) this.envoi = setTimeout(() => this.versLigne(fiche, p), 4000);
      }
      await local.ecrireParties(s.pid, packParties(s)); return true;
    } catch (e) {
      this.projetChange = true;
      this.setState({ etat: 'err', note: e && e.name === 'AbortError' ? 'Ce jeu a changé dans un autre onglet. Ferme cet onglet, ou exporte ton jeu en JSON pour garder les deux.' : 'Ce navigateur ne garde pas le jeu. Exporte ton jeu en JSON pour ne rien perdre.' });
      return false;
    }
  }

  async fermer() {
    if (!(await this.enregistrer())) return;
    clearTimeout(this.envoi); clearTimeout(this.timer); pas.set(''); const f = this.fiche; this.gardes = null; this.fiche = null;
    this.setState({ ...this.vierge(), tab: 'games' });
    if (this.state.compte && f && f.sync !== f.when) local.lire(f.id).then((x) => x.projet && this.versLigne(x.fiche, x.projet));
  }

  // ---- En ligne ----
  versLigne(fiche, projet) { if (!this.state.compte) return Promise.resolve(); return (this.fileLigne = (this.fileLigne || Promise.resolve()).then(() => this.monter(fiche, projet))); }
  async monter(fiche, projet) {
    const u = this.state.compte; if (!u || (fiche.owner && fiche.owner !== u.id)) return;
    const etat = (e) => { if (this.state.pid === fiche.id && this.state.etat !== 'wait' && this.state.etat !== 'err') this.setState({ etat: e }); };
    try {
      const cloud = await this.enligne, la = this.state.fiches.find((f) => f.id === fiche.id), sync = (la || fiche).sync, dehors = await cloud.ficheEnLigne(u.id, fiche.id);
      if (dehors && dehors.when !== sync && dehors.when !== fiche.when) { // changé sur un autre appareil : on garde les deux
        const autre = await cloud.recevoir(u.id, fiche.id); await this.creer({ ...autre, title: copieDe(autre.title) }); this.setState({ note: 'Ce jeu a aussi changé sur un autre appareil. L’autre version est dans « Mes jeux ».' });
      }
      await cloud.envoyer(u.id, { ...fiche, sync: undefined, owner: u.id }, projet);
      const marque = (x) => ({ ...x, owner: u.id, sync: fiche.when });
      this.setState((s) => ({ fiches: s.fiches.map((x) => (x.id === fiche.id ? marque(x) : x)) })); if (this.fiche && this.fiche.id === fiche.id) this.fiche = marque(this.fiche);
      await local.synchro(fiche.id, u.id, fiche.when);
      etat('ligne');
    } catch { etat('horsLigne'); }
  }

  // Après la connexion : on rassemble les jeux d'ici et ceux du compte
  async entrer(compte) {
    this.setState((s) => ({ compte, cpt: null, auteur: s.auteur || compte.name }));
    try {
      const cloud = await this.enligne, dehors = await cloud.lister(compte.id), ici = this.miennes();
      for (const d of dehors) {
        const l = ici.find((f) => f.id === d.id);
        if ((l && (d.when === l.when || l.sync === d.when || l.when !== l.sync)) || this.state.pid === d.id) continue;
        const p = lireProjet(await cloud.recevoir(compte.id, d.id), this.neuf()), f = { ...d, ...this.resume(p), when: d.when, sync: d.when };
        await local.ecrire(f, p); this.setState((s) => ({ fiches: [f, ...s.fiches.filter((x) => x.id !== f.id)].sort((a, b) => b.when - a.when) }));
      }
      for (const f of this.miennes()) if (f.sync !== f.when) { if (f.sync && !dehors.some((d) => d.id === f.id)) f.sync = undefined; const x = await local.lire(f.id); if (x.projet) await this.versLigne(x.fiche, x.projet); }
    } catch { this.setState({ note: 'Tes jeux en ligne ne répondent pas. Tes jeux restent gardés ici.' }); }
  }

  async valider() {
    const c = this.state.cpt; if (!c || c.busy) return; const dit = (p) => this.setState((s) => ({ cpt: s.cpt && { ...s.cpt, busy: false, ...p } }));
    if (!/^\S+@\S+\.\S+$/.test(c.email.trim())) { dit({ err: 'Écris ton email.' }); return; }
    if (c.mode !== 'oubli' && c.pass.length < (c.mode === 'new' ? 8 : 1)) { dit({ err: c.mode === 'new' ? 'Le mot de passe doit avoir au moins 8 caractères.' : 'Écris ton mot de passe.' }); return; }
    dit({ busy: true, err: '', ok: '' });
    try {
      const cloud = await this.enligne;
      if (c.mode === 'oubli') { await cloud.motDePasseOublie(c.email); dit({ ok: 'Un email est parti. Change ton mot de passe avec le lien, puis reviens ici.' }); return; }
      const compte = c.mode === 'new' ? await cloud.inscrire(c.name, c.email, c.pass) : await cloud.connecter(c.email, c.pass);
      if (compte) await this.entrer(compte); else dit({ mode: 'in', pass: '', ok: 'Un email est parti. Touche le lien dedans, puis reviens te connecter ici.' });
    } catch (e) { dit({ err: e.message }); }
  }
  async sortir() { try { await (await this.enligne).deconnecter(); } catch { /* déjà déconnecté */ } this.setState({ compte: null }); }

  async supprimer(id) {
    const f = this.state.fiches.find((x) => x.id === id), u = this.state.compte;
    try { if (f.owner && u) await (await this.enligne).effacer(u.id, id); await local.effacer(id); this.setState((s) => ({ effacer: '', fiches: s.fiches.filter((x) => x.id !== id) })); } catch { this.setState({ effacer: '', note: 'Le jeu n’a pas pu être supprimé. Vérifie ta connexion internet.' }); }
  }
  async dupliquer(id) { try { const x = await local.lire(id); await this.creer({ ...x.projet, title: copieDe(x.projet.title) }); } catch (e) { this.setState({ note: e.message }); } }

  // ---- Fichiers ----
  importer(e) {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    f.text().then((t) => { let x; try { x = JSON.parse(t); } catch { throw new Error('Ce fichier n’est pas un jeu Cartanima.'); } return this.state.pid ? this.fermer().then(() => this.creerEtOuvrir(x.projet || x)) : this.creerEtOuvrir(x.projet || x); }).catch((er) => this.setState({ note: er.message }));
  }
  exporterJson() { const s = this.state; telecharger(nomFichier(s.title, '.json'), JSON.stringify({ app: 'cartanima', version: 1, projet: packProjet(s) }), 'application/json'); this.setState({ note: 'Ton projet est dans tes téléchargements.' }); }
  exporterFiche() { const s = this.state; telecharger(nomFichier(s.title, '-fiche.html'), ficheAuteur(s, s.auteur), 'text/html'); this.setState({ note: 'Ta fiche est dans tes téléchargements.' }); }
  async exporterJeu() {
    if (this.state.fabrique) return; this.setState({ fabrique: true, note: '' }); const s = this.state;
    try { telecharger(nomFichier(s.title, '.html'), await pageDuJeu(s.pid, packProjet(s), this.imagesDe(s)), 'text/html'); this.setState({ fabrique: false, note: 'Ton jeu est dans tes téléchargements. Ouvre-le pour jouer.' }); } catch { this.setState({ fabrique: false, note: 'Le jeu n’a pas pu être fabriqué. Vérifie ta connexion internet.' }); }
  }

  // ---- Voix des diapos ----
  voix() {
    const s = this.state, l = s.film && s.levels.find((x) => x.id === s.film.id), d = l && l.cine && l.cine.kind === 'slides' && l.cine.slides[s.film.i], id = d && d.voice ? l.id + '-' + s.film.i + '-' + d.voice.length : '';
    if (id === (this.voixId || '')) return; this.voixId = id; if (this.parle) { this.parle.pause(); this.parle = null; }
    if (id && s.snd.on) { this.parle = new Audio(d.voice); this.parle.volume = s.snd.vol / 100; this.parle.play().catch(() => {}); }
  }

  // ---- Affichage ----
  valeurs(art) {
    const s = this.state, put = (p) => this.setState(p), c = s.cpt, u = s.compte, [etatT, etatC] = s.sansGarde ? ETATS.err : ETATS[s.etat] || ETATS.ok, champ = (k) => (e) => { const v = e.target.value; put((x) => ({ cpt: { ...x.cpt, [k]: v, err: '' } })); };
    const nouveau = !!c && c.mode === 'new', oubli = !!c && c.mode === 'oubli';
    return {
      isGames: s.tab === 'games' && s.pret, isUser: s.tab === 'user', showNav: !!s.pid && !this.joueur, auteurOn: !this.joueur, inGame: !!s.pid, auteur: s.auteur, setAuteur: (e) => { const v = e.target.value.slice(0, 40); memo.ecrire('cartanima-auteur', v); put({ auteur: v }); }, etatT, etatC,
      jeux: this.miennes().map((f) => ({ title: f.title || 'Sans nom', info: `${f.cards} cartes, ${f.levels} niveau${f.levels > 1 ? 'x' : ''}`, when: 'Changé ' + quand(f.when) + (u ? (f.sync === f.when ? '. En ligne.' : '. Pas encore en ligne.') : '.'), pic: f.img || (art[f.a] || art[0]).pic || '', dark: f.dark, open: () => this.ouvrirJeu(f.id), copy: () => this.dupliquer(f.id), sur: s.effacer === f.id, passur: s.effacer !== f.id, ask: () => put({ effacer: f.id }), non: () => put({ effacer: '' }), del: () => this.supprimer(f.id) })),
      zeroJeu: !this.miennes().length, sansGarde: !!s.sansGarde, newDemo: () => this.creerEtOuvrir(jeuExemple()), newVide: () => this.creerEtOuvrir(jeuVide()), closeGame: () => this.fermer(),
      importJson: (e) => this.importer(e), exportJson: () => this.exporterJson(), exportFiche: () => this.exporterFiche(), exportJeu: () => this.exporterJeu(), exportT: s.fabrique ? 'Je fabrique ton jeu…' : 'Exporter jeu', gameTitle: s.title, setGameTitle: (e) => put({ title: e.target.value }),
      membre: !!u, visiteur: !u, email: u ? u.email : '', sortir: () => this.sortir(), openCpt: () => put({ cpt: { mode: 'new', name: s.auteur, email: '', pass: '' } }), openIn: () => put({ cpt: { mode: 'in', name: s.auteur, email: '', pass: '' } }),
      cptOn: !!c, cpt: c ? { ...c, titre: nouveau ? 'Créer mon compte' : oubli ? 'Mot de passe oublié' : 'Me connecter', nouveau, avecPass: !oubli, auto: nouveau ? 'new-password' : 'current-password', bouton: c.busy ? 'Un instant…' : nouveau ? 'Créer mon compte' : oubli ? 'Recevoir un email' : 'Me connecter', setName: champ('name'), setEmail: champ('email'), setPass: champ('pass'), go: () => this.valider(), touche: (e) => { if (e.key === 'Enter') this.valider(); if (e.key === 'Escape') put({ cpt: null }); }, fermer: () => put({ cpt: null }), hasErr: !!c.err, hasOk: !!c.ok, autre: nouveau ? 'J’ai déjà un compte' : 'Créer un compte', changer: () => put({ cpt: { ...c, mode: nouveau ? 'in' : 'new', err: '', ok: '' } }), connu: c.mode === 'in', oublier: () => put({ cpt: { ...c, mode: 'oubli', err: '', ok: '' } }) } : {},
    };
  }
}
