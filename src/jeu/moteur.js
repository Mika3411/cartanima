
const FAM = {
  Feu: { dark: '#a3301c', pale: '#ffe9df', sky: '#ffb489', sun: '#ffe08a', table: '#7a2415' },
  Forêt: { dark: '#2f6b2c', pale: '#e8f5df', sky: '#bfe3a1', sun: '#fff3b0', table: '#234f21' },
  Eau: { dark: '#1a5a94', pale: '#e0f0fc', sky: '#a8d8f5', sun: '#ffffff', table: '#15456f' },
  Ombre: { dark: '#5a3a86', pale: '#efe7fa', sky: '#4b3a78', sun: '#f3e6b3', table: '#432b66' },
  Neutre: { dark: '#5b5148', pale: '#f3eee8', sky: '#d9cdbd', sun: '#f7ecd2', table: '#433b34' }
};
const TYPES = ['Créature', 'Sort', 'Objet', 'Enchantement', 'Terrain'];
// ---- Familles, types et faiblesses. base : comment la carte se joue ----
const FAMS = Object.entries(FAM).map(([id, c]) => ({ id, name: id, ...c }));
const KINDS = [...TYPES.map((id) => ({ id, name: id, base: id })), { id: 'Bête', name: 'Bête', base: 'Créature' }, { id: 'Esprit', name: 'Esprit', base: 'Créature' }, { id: 'Guerrier', name: 'Guerrier', base: 'Créature' }];
// 'A>B' : 1, B est faible face à A ; -1, B résiste à A
const AFF = { fam: { 'Feu>Forêt': 1, 'Forêt>Eau': 1, 'Eau>Feu': 1, 'Forêt>Feu': -1, 'Eau>Forêt': -1, 'Feu>Eau': -1, 'Ombre>Ombre': -1 }, type: { 'Guerrier>Bête': 1, 'Bête>Esprit': 1, 'Esprit>Guerrier': 1 } };
const mix = (hex, to, k) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0);
// Toutes les teintes d'une famille à partir d'une couleur, assez foncée pour lire du blanc dessus
const tint = (hex) => { let dark = hex; while (lum(dark) > 0.17) dark = mix(dark, '#000000', 0.08); return { dark, pale: mix(dark, '#ffffff', 0.88), sky: mix(dark, '#ffffff', 0.58), sun: '#fff1b8', table: mix(dark, '#000000', 0.25) }; };
const KW = { Vol: 'seul Vol peut l’attaquer ou la bloquer', Rapide: 'agit tout de suite', Vigilant: 'attaque sans se fatiguer, et garde les places à côté d’elle', Écrase: 'le surplus de dégâts passe, même en biais', Poison: 'détruit ce qu’elle blesse', Vampire: 'ses dégâts te soignent' };
const WHEN = { play: 'Arrivée', attack: 'Attaque', hurt: 'Blessée', kill: 'Détruit une créature', death: 'Mort', turn: 'Chaque tour' };
const COND = { none: '', crea3: 'si tu as 3 créatures, ', fam: 'si tu as une autre carte de sa famille, ', late: 'si tu as 5 terrains, ', side: 'si elle a une voisine, ', alone: 'si elle n’a pas de voisine, ', foe3: 'si l’adversaire a 3 créatures, ' };
const s1 = (n) => (n > 1 ? 's' : '');
// ---- Actions, cibles, façons d'attaquer et protections ----
const FOE = { choice: 'une créature adverse au choix', splash: 'une créature au choix et ses voisines', front: 'la créature en face', diag: 'les créatures en biais', wide: 'les créatures en face et en biais', all: 'toutes les créatures adverses', weak: 'la créature adverse la plus faible', strong: 'la créature adverse la plus forte', rand: 'une créature adverse au hasard' };
const MINE = { self: 'elle-même', side: 'ses voisines', choice: 'une de tes créatures', all: 'toutes tes créatures' };
const LOCAL = ['front', 'diag', 'wide', 'self', 'side']; // demandent une place sur la table : pas pour un sort ni un enchantement
const ACT = {
  dmg: { l: 'Faire des dégâts', on: 'foe', t: (n, x) => n + ' dégât' + s1(n) + ' à ' + x }, kill: { l: 'Détruire', on: 'foe', t: (n, x) => 'détruit ' + x }, sleep: { l: 'Endormir', on: 'foe', t: (n, x) => 'endort ' + x },
  weaken: { l: 'Affaiblir', on: 'foe', t: (n, x) => '−' + n + '/−' + n + ' à ' + x }, back: { l: 'Renvoyer en main', on: 'foe', t: (n, x) => 'renvoie en main ' + x },
  boost: { l: 'Renforcer', on: 'mine', t: (n, x) => '+' + n + '/+' + n + ' à ' + x }, heal: { l: 'Soigner une créature', on: 'mine', t: (n, x) => 'rend ' + n + ' de vie à ' + x }, shield: { l: 'Donner un bouclier', on: 'mine', t: (n, x) => 'donne un bouclier à ' + x },
  token: { l: 'Créer des petites créatures', t: (n) => 'crée ' + n + ' petite' + s1(n) + ' créature' + s1(n) + ' 1/1' }, draw: { l: 'Piocher', t: (n) => 'tu pioches ' + n + ' carte' + s1(n) },
  gain: { l: 'Te soigner', t: (n, x, m) => (m === 'cards' ? 'tu reprends ' + n + ' carte' + s1(n) + ' perdue' + s1(n) : 'tu gagnes ' + n + ' vie' + s1(n)) },
  discard: { l: 'Faire jeter des cartes', t: (n) => 'l’adversaire jette ' + n + ' carte' + s1(n) },
  mana: { l: 'Donner du mana', on: 'pl', t: (n, x) => (x === 'me' ? 'tu gagnes ' : 'l’adversaire gagne ') + n + ' mana' }, drain: { l: 'Faire perdre du mana', on: 'pl', t: (n, x) => (x === 'me' ? 'tu perds ' : 'l’adversaire perd ') + n + ' mana' }
};
const PL = { me: 'Toi', foe: 'L’adversaire' };
const FLAT = ['kill', 'sleep', 'back', 'shield']; // actions sans nombre
const WAY = { normal: 'Normale', front: 'En face', diag: 'En biais', wide: 'En face et en biais', all: 'Toutes les créatures', weak: 'La plus faible', strong: 'La plus forte', rand: 'Au hasard' };
const WAYT = { front: 'Frappe en face', diag: 'Frappe en biais', wide: 'Frappe en face et en biais', all: 'Frappe toutes les créatures', weak: 'Frappe la plus faible', strong: 'Frappe la plus forte', rand: 'Frappe au hasard' };
const WHO = { side: 'Ses voisines', all: 'Toutes tes autres créatures', self: 'Elle-même', me: 'Toi' };
const SAVE = { less: 'Moins de dégâts', take: 'Prend les dégâts à leur place', none: 'Aucun dégât' };
const STRIKE = { way: 'normal', only: '', hits: 1, back: true, face: false, mana: 0 };
const S = (c) => c.strike || STRIKE;
const NAMES = {}; // noms des familles et des types, remplis par l'interface
const onlyText = (o) => (o ? ' (' + (NAMES[o] || o.split(':')[1]) + ' seulement)' : '');
const fits = (o, c) => !o || c === 'face' || o === 'fam:' + c.fam || o === 'type:' + c.sub;
const up1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const actText = (x, m) => { const d = ACT[x.do]; return d.t(x.n, d.on === 'pl' ? x.to : d.on ? (x.do === 'dmg' && x.to === 'foe' ? 'l’adversaire' : x.do === 'dmg' && x.to === 'choice' && !x.only ? 'une cible au choix' : (d.on === 'foe' ? FOE : MINE)[x.to]) + onlyText(x.only) : '', m).replace('à les ', 'aux '); };
const abText = (c, a, m) => up1((c.type === 'Sort' ? '' : WHEN[a.when] + ' : ') + COND[a.cond] + a.acts.map((x) => actText(x, m)).join(', puis ')) + '.';
const strikeText = (c) => { const k = S(c), l = []; if (k.way !== 'normal') l.push(WAYT[k.way] + onlyText(k.only) + (k.face ? ', et l’adversaire' : '') + (k.back ? '' : ', sans riposte')); if (k.hits > 1) l.push(k.hits + ' coups par attaque'); if (k.mana) l.push('Attaquer coûte ' + k.mana + ' mana'); return l; };
const guardText = (k) => 'Protège ' + { side: 'ses voisines', all: 'tes créatures', self: 'elle-même', me: 'ta pioche' }[k.who] + (k.who === 'me' ? '' : onlyText(k.only)) + ' : ' + { less: '−' + k.n + ' dégât' + s1(k.n), take: 'prend les coups', none: 'aucun dégât' }[k.how];
const cardLines = (c, m) => [c.kw.join(', '), ...(c.type === 'Créature' ? [...strikeText(c), ...(c.guard || []).map(guardText)].map((x) => x + '.') : []), ...c.abs.map((a) => abText(c, a, m))].filter(Boolean);
const cardText = (c, m, fname, nrj) => (c.type === 'Terrain' ? nrj === 'none' ? 'Sans effet : ce jeu est sans mana.' : [nrj === 'mana' ? 'Donne 1 mana à chaque tour.' : 'Donne 1 énergie ' + (fname || c.fam) + ' par tour.', ...cardLines(c, m)].join('\n') : cardLines(c, m).join('\n'));
const act = (d, n = 1, only = '') => { const [a, to = ''] = d.split('-'); return { do: a, to, only, n }; };
const ab = (when, d, n = 1, cond = 'none', ...more) => ({ when, cond, acts: [act(d, n), ...more] });
const SUB = {'Bête': [5, 13, 14, 17, 18, 20, 22], 'Esprit': [7, 8, 11, 12, 23], 'Guerrier': [6, 24, 26]};
const EXTRA = { 5: { strike: { ...STRIKE, way: 'diag' } }, 6: { guard: [{ who: 'all', only: 'type:Bête', how: 'less', n: 1 }] }, 12: { guard: [{ who: 'side', only: '', how: 'less', n: 1 }] }, 18: { strike: { ...STRIKE, way: 'wide' } }, 20: { guard: [{ who: 'side', only: '', how: 'take', n: 1 }] }, 8: { strike: { ...STRIKE, way: 'all', mana: 2 } }, 26: { strike: { ...STRIKE, way: 'strong' } } };
const SPD = { 5: 6, 7: 5, 8: 1, 11: 2, 12: 1, 13: 4, 17: 2, 18: 2, 20: 1, 22: 5, 23: 4, 26: 3, 29: 2 }; // vitesse, 3 par défaut
// Effets d'attaque : plusieurs par carte, une couleur, une taille et une façon de bouger
const FX = { list: [], tint: '', size: 'm', go: 'lunge' };
const fxOf = (c) => ({ ...FX, ...((c && c.fx) || {}) });
const CARDFX = { 5: ['flame'], 6: ['claw', 'flame'], 7: ['flame', 'wave'], 8: ['boom', 'flame', 'quake'], 9: ['flame', 'boom'], 11: ['smoke'], 12: ['wave', 'quake'], 13: ['claw'], 14: ['leaf', 'wave'], 17: ['bolt', 'water'], 18: ['water', 'claw'], 20: ['water'], 22: ['claw', 'smoke'], 23: ['soul', 'smoke'], 24: ['claw'], 25: ['soul', 'smoke'], 26: ['bolt', 'soul', 'quake'] };
const CARDS = [
  [1, 'Terre de braise', 'Terrain', 'Feu', 0, 0, 0, 0, [], [ab('play', 'dmg-rand', 1)], 8, 1], [2, 'Vieille forêt', 'Terrain', 'Forêt', 0, 0, 0, 0, [], [ab('play', 'gain', 1)], 9, 1], [3, 'Rivage calme', 'Terrain', 'Eau', 0, 0, 0, 0, [], [ab('play', 'shield-choice', 1)], 10, 1], [4, 'Marais sombre', 'Terrain', 'Ombre', 0, 0, 0, 0, [], [ab('play', 'drain-foe', 1)], 11, 1],
  [5, 'Renard de feu', 'Créature', 'Feu', 1, 1, 2, 1, ['Rapide'], [], 12, 1], [6, 'Chevalier de braise', 'Créature', 'Feu', 3, 1, 3, 3, ['Vigilant'], [], 1, 1],
  [7, 'Phénix', 'Créature', 'Feu', 5, 2, 4, 3, ['Vol'], [ab('death', 'dmg-foe', 2, 'none', act('draw', 1))], 13, 2], [8, 'Volcan vivant', 'Créature', 'Feu', 6, 2, 5, 6, [], [ab('turn', 'dmg-all', 1)], 0, 3],
  [9, 'Boule de feu', 'Sort', 'Feu', 2, 1, 0, 0, ['Rapide'], [ab('play', 'dmg-choice', 3)], 14, 1], [10, 'Forge éternelle', 'Enchantement', 'Feu', 3, 1, 0, 0, [], [ab('turn', 'boost-all', 1, 'crea3')], 15, 2],
  [11, 'Champignon géant', 'Créature', 'Forêt', 2, 1, 1, 3, [], [ab('play', 'gain', 2)], 2, 1], [12, 'Golem de mousse', 'Créature', 'Forêt', 4, 1, 3, 5, ['Vigilant'], [], 3, 1],
  [13, 'Loup gris', 'Créature', 'Forêt', 2, 1, 2, 2, [], [ab('attack', 'boost-self', 1, 'fam')], 16, 1], [14, 'Grand cerf', 'Créature', 'Forêt', 5, 2, 5, 5, ['Écrase'], [], 17, 2],
  [15, 'Sève de vie', 'Sort', 'Forêt', 2, 1, 0, 0, ['Rapide'], [ab('play', 'boost-choice', 2)], 18, 1], [16, 'Bosquet vivant', 'Enchantement', 'Forêt', 4, 2, 0, 0, [], [ab('turn', 'token', 1)], 9, 2],
  [17, 'Méduse curieuse', 'Créature', 'Eau', 2, 1, 1, 2, ['Poison'], [], 5, 1], [18, 'Requin des brumes', 'Créature', 'Eau', 4, 1, 4, 3, [], [ab('play', 'sleep-choice', 1)], 19, 2],
  [19, 'Grande vague', 'Sort', 'Eau', 4, 2, 0, 0, [], [ab('play', 'sleep-all', 1, 'none', act('draw', 1))], 4, 2], [20, 'Vieille tortue', 'Créature', 'Eau', 3, 1, 1, 5, ['Vigilant'], [], 20, 1], [21, 'Source claire', 'Sort', 'Eau', 2, 1, 0, 0, ['Rapide'], [ab('play', 'draw', 2, 'none', act('mana-me', 1))], 21, 1],
  [22, 'Chouette de nuit', 'Créature', 'Ombre', 2, 1, 2, 1, ['Vol'], [ab('play', 'drain-foe', 1)], 6, 1], [23, 'Fantôme farceur', 'Créature', 'Ombre', 3, 1, 2, 2, ['Vol', 'Vampire'], [], 7, 2],
  [24, 'Squelette', 'Créature', 'Ombre', 1, 1, 1, 1, [], [ab('death', 'draw', 1)], 22, 1], [25, 'Nuit sans fin', 'Sort', 'Ombre', 4, 1, 0, 0, [], [ab('play', 'kill-choice', 1)], 23, 2],
  [26, 'Roi des Ombres', 'Créature', 'Ombre', 6, 2, 5, 5, ['Vol'], [ab('play', 'kill-choice', 1, 'none', act('discard', 1))], 24, 3],
  [27, 'Épée ancienne', 'Objet', 'Neutre', 2, 0, 2, 0, [], [], 25, 1], [28, 'Grand bouclier', 'Objet', 'Neutre', 2, 0, 0, 3, ['Vigilant'], [], 26, 1], [29, 'Cape ailée', 'Objet', 'Neutre', 3, 0, 1, 1, ['Vol'], [], 27, 2]
].map(([id, name, type, fam, cost, pip, atk, life, kw, abs, a, rar]) => ({ id, name, type, sub: (Object.entries(SUB).find((x) => x[1].includes(id)) || [type])[0], fam, cost, pip, atk, life, kw, abs, a, rar, spd: SPD[id] || (type === 'Objet' ? 0 : 3), ...(CARDFX[id] ? { fx: { ...FX, list: CARDFX[id], go: { 14: 'jump', 23: 'spin', 22: 'jump' }[id] || 'lunge' } } : {}), ...(EXTRA[id] || {}) }));
const DECKS = [
  { id: 1, back: 'gold', name: 'Collection du joueur', list: { 1: 9, 2: 9, 5: 3, 6: 3, 7: 1, 9: 3, 11: 3, 13: 3, 12: 3, 14: 1, 15: 2, 27: 2, 28: 2, 10: 1 } },
  { id: 2, back: 'leaf', name: 'La meute de la forêt', list: { 2: 13, 11: 4, 13: 4, 12: 2, 14: 1, 15: 1, 28: 1 } },
  { id: 3, back: 'wave', name: 'Les marées', list: { 3: 14, 17: 4, 18: 3, 19: 2, 20: 4, 21: 3 } },
  { id: 4, back: 'flame', name: 'La forge', list: { 1: 14, 5: 4, 6: 4, 7: 2, 8: 1, 9: 3, 10: 2, 27: 2 } },
  { id: 5, back: 'moon', name: 'Les ombres', list: { 4: 13, 22: 3, 23: 2, 24: 4, 25: 2, 26: 1, 29: 1 } }
];
const RARE = { 1: 'Commune', 2: 'Rare', 3: 'Légendaire' };
const ODDS = { 1: 70, 2: 25, 3: 5, 0: 0 }; // chances en %, 0 = pas de carte
const slide = (a, fam, text, move = 'zoom') => ({ a, fam, text, move });
const LEVELS = [
  { id: 1, name: 'La forêt endormie', foe: 'Vieux Mousse', fam: 'Forêt', a: 3, deck: 2, diff: 'Facile', special: 'none', prize: 16, grow: 4, loot: { mode: 'random', n: 3, from: 'all', odds: ODDS }, cine: { on: true, kind: 'slides', slides: [slide(3, 'Forêt', 'Le vieux gardien pose un genou à terre. La forêt se réveille.'), slide(7, 'Ombre', 'Au loin, une ombre file entre les arbres.', 'pan'), slide(11, 'Ombre', 'Elle laisse deux traces : une vers la mer, une vers la forge.', 'fade')] }, board: { bg: 'field' }, music: 'calm', before: 'Halte ! Une ombre a volé la lumière des quatre royaumes. Montre-moi que tu sais te battre, et je t’aiderai.', after: 'Bien joué. L’ombre a pris deux chemins. Lequel veux-tu suivre ?', c1: 'Aller vers la mer', t1: 2, c2: 'Aller vers la forge', t2: 3 },
  { id: 2, name: 'Le port englouti', foe: 'Capitaine Marée', fam: 'Eau', a: 4, deck: 3, diff: 'Normal', special: 'head', prize: 18, grow: 4, loot: { mode: 'both', n: 2, from: 'foe', odds: { 1: 55, 2: 45, 3: 0, 0: 0 } }, cine: { on: true, kind: 'slides', slides: [slide(4, 'Eau', 'La mer recule. Les toits du port sortent de l’eau.'), slide(19, 'Eau', 'Un requin ouvre la route jusqu’à la tour.', 'pan')] }, board: { bg: 'sea', shape: 'arc' }, music: 'sea', before: 'Ma ville est sous l’eau à cause de cette ombre ! Tu veux un bateau ? Bats-moi d’abord.', after: 'D’accord, monte à bord. Je t’emmène à la tour, et mon requin vient avec toi.', c1: 'Monter dans le bateau', t1: 4, c2: '', t2: 0 },
  { id: 3, name: 'La forge interdite', foe: 'Dame Cendre', fam: 'Feu', a: 1, deck: 4, diff: 'Normal', special: 'storm', prize: 8, grow: 4, loot: { mode: 'fixed', n: 2, from: 'all', odds: ODDS }, cine: { on: true, kind: 'slides', slides: [slide(1, 'Feu', 'La forge se rallume d’un coup.', 'shake'), slide(0, 'Feu', 'Le volcan ouvre les yeux. Il est avec toi.')] }, board: { bg: 'lava', opp: 'turn' }, music: 'forge', before: 'Personne ne passe. Le Roi des Ombres m’a promis de rallumer mon feu.', after: 'Il m’a menti... Va à la tour, et réveille ce volcan contre lui.', c1: 'Partir pour la tour', t1: 4, c2: '', t2: 0 },
  { id: 4, name: 'La tour des ombres', foe: 'Le Roi des Ombres', fam: 'Ombre', a: 24, deck: 5, diff: 'Difficile', special: 'head', prize: 26, grow: 4, loot: { mode: 'none', n: 2, from: 'all', odds: ODDS }, cine: { on: true, kind: 'slides', slides: [slide(24, 'Ombre', 'La couronne tombe et se brise.', 'shake'), slide(9, 'Forêt', 'La lumière revient sur les quatre royaumes.', 'fade')] }, board: { bg: 'crypt', shape: 'zig' }, music: 'dark', before: 'Tu es venu jusqu’ici ? Alors joue ta dernière carte.', after: 'Non ! La lumière revient... Les quatre royaumes sont libres, grâce à toi.', c1: '', t1: 0, c2: '', t2: 0 }
];
// energy : 'mana' une réserve, 'lands' des terrains à incliner, 'none' tout est gratuit
// fight : 'card' chaque créature attaque seule, quand on veut ; 'group' toutes ensemble, une fois par tour
// aim : 'lane' en face ou en biais, et l'adversaire si la place en face est vide ; 'choice' on choisit la carte à attaquer, 'front' la carte en face, 'player' l'adversaire, qui peut bloquer
// order : qui attaque en premier. 'speed' la carte la plus rapide, 'left' de gauche à droite, 'draw' places tirées au sort
// quick : la carte la plus rapide frappe la première ; first : qui commence, 'me', 'foe' ou 'draw' au hasard
// save : 'auto', 'button' ou 'none' ; help : 'first' au premier niveau, 'all' partout, 'none' jamais
// space : espace du joueur entre deux niveaux ; hide : cartes pas encore gagnées 'back' (cachées), 'show' (visibles), 'none' (pas montrées)
// over : contre la créature en face, les dégâts en trop touchent l'adversaire
// flow : avec ce nombre de terrains, on ne pioche plus que d'autres cartes ; low : on pioche jusqu'à avoir ce nombre de cartes ; 0 pour ne pas s'en servir
// tired : à partir de ce tour, chacun perd de plus en plus à chaque tour ; 0 pour jamais
const RULES = { over: true, flow: 6, low: 3, tired: 8, space: true, hide: 'back', save: 'auto', saveDuel: true, duo: true, net: true, help: 'first', order: 'speed', quick: true, first: 'draw', energy: 'mana', mana: 2, gain: 1, lvlMana: 1, manaMax: 12, keep: true, plays: 0, fight: 'card', aim: 'lane', direct: false, place: 'choice', open: false, mode: 'cards', weak: 2, resist: 1, limit: 30, hp: 20, hand: 7, draw: 1, land: 1, crea: 5, block: true, heal: true, fair: true };
const SPECIAL = { none: 'Aucune', storm: 'Tempête : 1 dégât à toutes les créatures, chaque tour', head: 'L’adversaire commence avec 2 terrains', guard: 'L’adversaire commence avec 1 créature', strong: 'L’adversaire a 1 carte et 1 mana de plus à chaque tour', boss: 'Chef : 2 créatures au début, et 1 carte et 1 mana de plus à chaque tour' };
const rich = (g, s) => s === 1 && ['strong', 'boss'].includes(g.special);

// ---- Moteur du duel. s = camp : 0 le joueur, 1 l'ordinateur ----
let uid = 1000;
const nextId = () => ++uid;
const seenId = (n) => { if (n > uid) uid = n; };
const make = (c) => ({ ...c, u: ++uid, slot: -1, shield: false, tap: false, sick: false, sleep: false, went: false, dmg: 0, up: 0, eq: [], hit: 0, born: false });
const has = (c, k) => c.kw.includes(k) || c.eq.some((e) => e.kw.includes(k));
const A = (c) => Math.max(0, c.atk + c.up + c.eq.reduce((n, e) => n + e.atk, 0));
const L = (c) => c.life + c.up + c.eq.reduce((n, e) => n + e.life, 0);
const speed = (c) => Math.max(0, (c.spd === undefined ? 3 : c.spd) + (c.eq || []).reduce((n, e) => n + (e.spd || 0), 0));
const left = (c) => Math.max(0, L(c) - c.dmg);
const crea = (p) => p.field.filter((c) => c.type === 'Créature');
const free = (g, s) => Array.from({ length: g.r.crea }, (_, i) => i).filter((i) => !crea(g.P[s]).some((c) => c.slot === i));
const lands = (p) => p.field.filter((c) => c.type === 'Terrain');
const find = (g, u) => [...g.P[0].field, ...g.P[1].field].find((c) => c.u === u);
const avail = (g, s) => (g.r.energy === 'none' ? 99 : g.r.energy === 'mana' ? g.P[s].mana : lands(g.P[s]).filter((l) => !l.tap).length);
const spend = (g, s, n) => { if (g.r.energy === 'mana') g.P[s].mana -= n; if (g.r.energy === 'lands') lands(g.P[s]).filter((l) => !l.tap).slice(0, n).forEach((l) => { l.tap = true; }); };
const toll = (g, c) => (g.r.energy === 'none' ? 0 : S(c).mana || 0); // mana à payer pour attaquer
const canPay = (g, s, c) => { if (g.r.energy !== 'lands') return avail(g, s) >= c.cost; const p = g.P[s], f = lands(p).filter((l) => !l.tap); return f.length >= c.cost && f.filter((l) => l.fam === c.fam).length >= c.pip; };
const pay = (g, s, c) => { if (g.r.energy !== 'lands') { spend(g, s, c.cost); return; } const p = g.P[s], f = lands(p).filter((l) => !l.tap), own = f.filter((l) => l.fam === c.fam), rest = f.filter((l) => l.fam !== c.fam); [...own.splice(0, c.pip), ...rest, ...own].slice(0, c.cost).forEach((l) => { l.tap = true; }); };
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const unit = (g, n) => n + (g.r.mode === 'cards' ? ' carte' : ' vie') + s1(n);
const note = (g, m) => { g.msg = m; g.log = [m, ...g.log].slice(0, 7); };
const setup = (cards, list, r) => {
  const all = Object.entries(list).flatMap(([id, n]) => { const c = cards.find((x) => x.id === +id); return c ? Array.from({ length: n }, () => make(c)) : []; });
  let k = 0; do { shuffle(all); k++; } while (r.fair && r.energy !== 'none' && k < 40 && Math.abs(all.slice(0, r.hand).filter((c) => c.type === 'Terrain').length - 3) > 0);
  return { hp: r.hp, hand: all.slice(0, r.hand), deck: all.slice(r.hand), field: [], grave: [], land: 0 };
};
// ---- Deck du joueur : collection, places et choix avant chaque niveau ----
const MIN = 20;
const size = (list) => Object.values(list).reduce((n, x) => n + x, 0);
const doneLevels = (s, done) => s.levels.filter((l) => done.includes(l.id));
const limitOf = (s, done) => doneLevels(s, done).reduce((n, l) => n + l.grow, s.rules.limit);
const landOf = (s, fam) => s.cards.find((c) => c.type === 'Terrain' && c.fam === fam);
// Cartes gagnées à un niveau. mode : 'none' rien, 'fixed' la carte choisie, 'random' au hasard, 'both' les deux
const LOOT = { mode: 'none', n: 2, from: 'all', odds: ODDS };
const lootOf = (l) => ({ ...LOOT, ...(l.loot || {}) });
const fixes = (l) => ['fixed', 'both'].includes(lootOf(l).mode), rolls = (l) => ['random', 'both'].includes(lootOf(l).mode);
// Les cartes que le hasard peut donner. Les terrains n'en font pas partie
const lootPool = (s, l) => { const o = lootOf(l), d = s.decks.find((x) => x.id === l.deck); return s.cards.filter((c) => c.type !== 'Terrain' && (o.from === 'all' || (o.from === 'foe' ? d && d.list[c.id] : c.fam === l.fam))); };
// Tire une rareté selon les chances, puis une carte de cette rareté. S'il n'y en a pas, la rareté la plus proche
const draw1 = (s, l, rnd) => {
  const o = lootOf(l).odds; let x = rnd() * 100, r = 0;
  for (const k of [1, 2, 3, 0]) { if (x < o[k]) { r = k; break; } x -= o[k]; }
  if (!r) return null;
  const all = lootPool(s, l); if (!all.length) return null;
  const near = Math.min(...all.map((c) => Math.abs(c.rar - r))), l2 = all.filter((c) => Math.abs(c.rar - r) === near);
  return l2[Math.floor(rnd() * l2.length)].id;
};
const drawLoot = (s, l, rnd = Math.random) => (rolls(l) ? Array.from({ length: lootOf(l).n }, () => draw1(s, l, rnd)).filter(Boolean) : []);
// Tout ce qu'une victoire rapporte : [carte, nombre]. s.loot garde ce que le hasard a donné à chaque niveau
const rewards = (s, l) => {
  const o = {}, add = (id, n) => { if (s.cards.some((c) => c.id === id)) o[id] = (o[id] || 0) + n; };
  if (fixes(l) && l.prize) add(l.prize, 2);
  ((s.loot || {})[l.id] || []).forEach((id) => add(id, 1));
  // Des terrains en plus si la famille est nouvelle pour le joueur
  [...new Set(Object.keys(o).map((id) => s.cards.find((c) => c.id === +id).fam))].forEach((f) => { const t = landOf(s, f); if (t && !o[t.id] && !s.decks[0].list[t.id]) o[t.id] = 4; });
  const land = (id) => +(s.cards.find((c) => c.id === id).type === 'Terrain');
  return Object.entries(o).map(([id, n]) => [+id, n]).sort((a, b) => land(a[0]) - land(b[0]));
};
const noLand = (s, list) => (s.rules.energy === 'none' ? Object.fromEntries(Object.entries(list).filter(([id]) => (s.cards.find((c) => c.id === +id) || {}).type !== 'Terrain')) : list);
const owned = (s, done) => { const o = { ...s.decks[0].list }; doneLevels(s, done).forEach((l) => rewards(s, l).forEach(([id, n]) => { o[id] = (o[id] || 0) + n; })); return noLand(s, o); };
const trim = (list, own) => Object.fromEntries(Object.entries(list).map(([id, n]) => [id, Math.min(n, own[id] || 0)]).filter((x) => x[1] > 0));
// Complète un deck jusqu'à la limite, avec environ 4 terrains pour 10 cartes
const fill = (s, list, own, limit) => {
  const d = trim(list, own), of = (id) => s.cards.find((c) => c.id === +id), rest = () => Object.keys(own).map(of).filter((c) => c && own[c.id] > (d[c.id] || 0));
  const count = (f) => Object.entries(d).reduce((n, [id, k]) => { const c = of(id); return n + (c ? f(c) * k : 0); }, 0);
  while (size(d) < limit) {
    const all = rest(); if (!all.length) break;
    const need = (c) => (count((x) => (x.type !== 'Terrain' && x.fam === c.fam ? x.pip : 0)) + 0.1) / (count((x) => (x.type === 'Terrain' && x.fam === c.fam ? 1 : 0)) + 1);
    const ok = (c) => !c.pip || s.rules.energy !== 'lands' || count((x) => (x.type === 'Terrain' && x.fam === c.fam ? 1 : 0)) + (own[(landOf(s, c.fam) || {}).id] || 0) > 5;
    const ls = all.filter((c) => c.type === 'Terrain'), cs = all.filter((c) => c.type !== 'Terrain'), score = (c) => (ok(c) ? 10 : 0) + c.rar + (c.type === 'Créature' ? 2 : 0) - Math.abs(c.cost - 3) * 0.6 - (d[c.id] || 0);
    const wantLand = count((x) => (x.type === 'Terrain' ? 1 : 0)) < (size(d) + 1) * (s.rules.energy === 'lands' ? 0.42 : 0.3);
    const c = (wantLand && ls.length) || !cs.length ? [...ls].sort((a, b) => need(b) - need(a))[0] : [...cs].sort((a, b) => score(b) - score(a))[0];
    d[c.id] = (d[c.id] || 0) + 1;
  }
  return d;
};
// Chemin le plus court du premier niveau à celui-ci : les niveaux qu'il faut avoir gagnés
const pathTo = (s, i) => { const goal = s.levels[i].id, q = [[s.levels[0].id]], seen = []; while (q.length) { const p = q.shift(), id = p[p.length - 1]; if (id === goal) return p.slice(0, -1); if (seen.includes(id)) continue; seen.push(id); const l = s.levels.find((x) => x.id === id); if (l) [[l.c1, l.t1], [l.c2, l.t2]].forEach(([c, t]) => { if (c && t) q.push([...p, t]); }); } return []; };
// Sans terrains, un deck adverse garde sa taille : ses autres cartes sont doublées
const pad = (s, list) => { const d = { ...noLand(s, list) }, ids = Object.keys(d); for (let k = 0; ids.length && size(d) < size(list); k++) d[ids[k % ids.length]]++; return d; };
const shuffled = (l) => { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const newGame = (s, i, mine) => {
  const l = s.levels[i], r = { ...s.rules, block: s.rules.block && s.rules.aim === 'player' };
  const deck = s.decks.find((d) => d.id === l.deck) || s.decks[0];
  const g = { r, aff: s.aff || AFF, name: l.foe, diff: l.diff, special: l.special, P: [setup(s.cards, noLand(s, mine), r), setup(s.cards, pad(s, deck.list), r)], hurts: [], tgt: {}, askT: 0, chain: 0, who: 0, turn: 1, phase: 'main', busy: false, q: [], att: [], blk: {}, sel: 0, pend: null, fought: false, go: null, hurt: [0, 0], over: false, won: false, msg: '', log: [] };
  if (l.special === 'head') { const p = g.P[1]; for (let k = 0; k < 2; k++) { const j = p.deck.findIndex((c) => c.type === 'Terrain'); if (j >= 0) p.field.push(...p.deck.splice(j, 1)); } }
  if (['guard', 'boss'].includes(l.special)) { const p = g.P[1]; (l.special === 'boss' ? [1, 3] : [2]).forEach((i) => { const j = p.deck.findIndex((c) => c.type === 'Créature' && c.cost > 1 && c.cost < 4), f = free(g, 1); if (j < 0 || !f.length) return; const [c] = p.deck.splice(j, 1); c.slot = f.includes(i) ? i : f[0]; p.field.push(c); }); }
  g.P.forEach((p, k) => { p.mana = Math.min(r.manaMax, r.mana + (k ? 0 : r.lvlMana * (s.done || []).length)); p.plays = 0; p.debt = 0; });
  g.msg = r.energy === 'none' ? 'À toi ! Touche une carte pour la jouer.' : r.energy === 'mana' ? 'À toi ! Tu as ' + g.P[0].mana + ' mana pour jouer tes cartes.' : 'À toi ! Pose d’abord un terrain : il te donne de l’énergie.';
  g.lots = r.order === 'draw' ? shuffled(Array.from({ length: r.crea }, (_, k) => k)) : []; // ordre des places
  g.first = r.first === 'draw' ? (Math.random() < 0.5 ? 0 : 1) : r.first === 'foe' ? 1 : 0;
  if (g.first) { g.who = 1; g.busy = true; g.q.push({ k: 'open' }); g.msg = g.name + ' commence.'; }
  return g;
};
// Jeu à deux sur le même écran : celui qui joue est toujours P[0]. On échange les places à chaque tour
const swap = (g) => { calm(g); g.P.reverse(); g.id = 1 - g.id; g.name = g.names[1 - g.id]; g.dk.reverse(); g.log = []; g.who = 0; g.att = []; g.blk = {}; g.tgt = {}; g.askT = 0; };
const newDuo = (s, board, ids, names) => {
  const ds = ids.map((id) => s.decks.find((d) => d.id === id) || s.decks[0]), n = Math.min(s.rules.limit, ...ds.map((d) => size(d.list))), ls = ds.map((d) => fill(s, {}, d.list, n)); // même nombre de cartes pour les deux
  const g = newGame({ ...s, done: [], decks: [{ ...ds[0], list: ls[0] }, { id: 'p2', name: '', list: ls[1] }], levels: [{ ...s.levels[board], foe: names[1], diff: 'Normal', special: 'none', deck: 'p2' }], rules: { ...s.rules, first: 'me' } }, 0, ls[0]);
  const f = s.rules.first === 'draw' ? (Math.random() < 0.5 ? 0 : 1) : s.rules.first === 'foe' ? 1 : 0;
  Object.assign(g, { two: true, id: 0, names, dk: [ds[0].id, ds[1].id], wait: 'first' }); if (f) swap(g); g.first = f; g.msg = names[f] + ', à toi de jouer !'; return g;
};
// Deux appareils : chacun ne voit que sa main. Pas encore branché : l'ordinateur joue à la place de l'autre
const newNet = (s, board, ids, names) => {
  const ds = ids.map((id) => s.decks.find((d) => d.id === id) || s.decks[0]), n = Math.min(s.rules.limit, ...ds.map((d) => size(d.list))), ls = ds.map((d) => fill(s, {}, d.list, n));
  const g = newGame({ ...s, done: [], decks: [{ ...ds[0], list: ls[0] }, { id: 'p2', name: '', list: ls[1] }], levels: [{ ...s.levels[board], foe: names[1], diff: 'Normal', special: 'none', deck: 'p2' }] }, 0, ls[0]);
  return Object.assign(g, { net: true, id: 0, names, dk: [ds[0].id, ds[1].id] });
};
// Essayer une carte : elle est déjà en main, avec assez de mana et deux cibles en face
const newTry = (s, card, mine) => {
  const cost = card.cost + ((card.strike && card.strike.mana) || 0), mana = Math.max(s.rules.mana, cost + 2);
  const g = newGame({ ...s, done: [], rules: { ...s.rules, first: 'me', energy: s.rules.energy === 'lands' ? 'mana' : s.rules.energy, mana, manaMax: Math.max(s.rules.manaMax, mana) }, levels: [{ ...s.levels[0], diff: 'Facile', special: 'none' }] }, 0, mine);
  g.P[0].hand[0] = make(card);
  const put = (k, n) => { const p = g.P[k]; for (let i = 0; i < n; i++) { const j = p.deck.findIndex((c) => c.type === 'Créature'); if (j < 0) return; const [c] = p.deck.splice(j, 1), l = free(g, k); if (!l.length) return; c.slot = l[Math.min(l.length - 1, 1 + i)]; p.field.push(c); } };
  put(1, 2); if (card.type !== 'Créature') put(0, 1);
  return Object.assign(g, { test: true, msg: 'Essaie ta carte : touche « ' + card.name + ' » dans ta main.' });
};
// Coût conseillé : une estimation d'après la force de la carte
const WORTH = { dmg: 1, kill: 3.5, sleep: 1.5, weaken: 1.2, back: 2, boost: 1, heal: 0.6, shield: 1.2, token: 1.3, draw: 1.3, gain: 0.7, discard: 1.2, mana: 0.8, drain: 0.8 };
const fairCost = (c) => { const body = c.type === 'Créature' ? (c.atk + c.life) / 2 - 0.5 : c.type === 'Objet' ? (c.atk + c.life) / 2 : 0; const pow = c.abs.reduce((n, a) => n + a.acts.reduce((m, x) => m + WORTH[x.do] * (FLAT.includes(x.do) ? 1 : x.n) * (['all', 'wide', 'splash'].includes(x.to) ? 1.6 : 1), 0) * (a.when === 'turn' ? 1.6 : a.cond !== 'none' ? 0.6 : 0.8), 0); return Math.max(0, Math.min(10, Math.round(body + pow + c.kw.length * 0.4))); };
// Range des créatures dans l'ordre où elles attaquent
const inOrder = (g, us) => { const k = (c) => (g.r.order === 'draw' ? g.lots.indexOf(c.slot) : c.slot); return us.map((u) => find(g, u)).filter(Boolean).sort((a, b) => (g.r.order === 'speed' ? speed(b) - speed(a) : 0) || k(a) - k(b)).map((c) => c.u); };
const faster = (g, x, y) => g.r.order === 'speed' && g.r.quick && speed(x) > speed(y);
// Bonus ou malus de dégâts de x contre y, selon la famille et le type
const edge = (g, x, y) => ['fam', 'type'].reduce((n, k) => { const v = g.aff[k][(k === 'fam' ? x.fam : x.sub) + '>' + (k === 'fam' ? y.fam : y.sub)] || 0; return n + (v > 0 ? g.r.weak : v < 0 ? -g.r.resist : 0); }, 0);
const force = (g, n, x, y) => (n > 0 ? Math.max(0, n + edge(g, x, y)) : 0);
const mark = (g, x, y) => { const e = edge(g, x, y); y.tip = e > 0 ? 'Faiblesse +' + e : e < 0 ? 'Résiste −' + -e : ''; return e > 0 ? ' Faiblesse : +' + e + ' !' : e < 0 ? ' Résistance : −' + -e + '.' : ''; };
const judge = (g) => { if (g.over) return; const out = (p) => (g.r.mode === 'cards' ? !p.deck.length : p.hp <= 0); const w = out(g.P[1]) ? 0 : out(g.P[0]) ? 1 : -1; if (w < 0) return; g.over = true; g.won = w === 0; g.busy = false; g.q = []; g.pend = null; note(g, g.won ? 'Tu as gagné le duel !' : g.name + ' a gagné le duel.'); };
const lose = (g, s, n) => { const p = g.P[s]; let k = n; if (g.r.mode === 'cards') { const x = p.deck.splice(0, n); k = x.length; p.grave.push(...x); } else p.hp = Math.max(0, p.hp - n); g.hurt[s] += k; return k; };
const gain = (g, s, n) => { const p = g.P[s]; if (g.r.mode === 'cards') p.deck.push(...p.grave.splice(-n)); else p.hp = Math.min(g.r.hp, p.hp + n); };
const draw = (g, s, n) => { const p = g.P[s]; for (let k = 0; k < n && p.deck.length; k++) { const full = g.r.flow && lands(p).length + p.hand.filter((c) => c.type === 'Terrain').length >= g.r.flow, j = full ? p.deck.findIndex((c) => c.type !== 'Terrain') : 0; p.hand.push(...p.deck.splice(Math.max(0, j), 1)); } };
const near = (g, s, src) => crea(g.P[s]).some((c) => c.u !== src.u && Math.abs(c.slot - src.slot) === 1);
const condOk = (g, s, a, src) => ({ none: () => true, crea3: () => crea(g.P[s]).length >= 3, foe3: () => crea(g.P[1 - s]).length >= 3, late: () => lands(g.P[s]).length >= 5, side: () => near(g, s, src), alone: () => !near(g, s, src), fam: () => g.P[s].field.some((c) => c.u !== src.u && c.type !== 'Terrain' && c.fam === src.fam) })[a.cond]();
// Ce que touche un pouvoir ou une attaque, selon la place de la carte
const best = (l, f) => [...l].sort((x, y) => f(y) - f(x))[0];
const aimed = (g, s, src, side, to, only) => {
  const l = crea(g.P[side === 'foe' ? 1 - s : s]).filter((c) => left(c) > 0 && fits(only, c)), d = (c) => Math.abs(c.slot - src.slot);
  if (side === 'foe') return ({ front: () => l.filter((c) => d(c) === 0), diag: () => l.filter((c) => d(c) === 1), wide: () => l.filter((c) => d(c) < 2), all: () => l, weak: () => [best(l, (c) => -left(c))], strong: () => [best(l, A)], rand: () => [l[Math.floor(Math.random() * l.length)]] }[to] || (() => []))().filter(Boolean);
  return ({ self: () => l.filter((c) => c.u === src.u), side: () => l.filter((c) => d(c) === 1), all: () => l }[to] || (() => []))();
};
// Choix à faire en jouant la carte : 'slot' la place, 'foe' une cible adverse, 'mine' une de ses créatures
const picks = (c) => (c.type === 'Objet' ? [] : c.abs.filter((a) => a.when === 'play' || c.type === 'Sort').flatMap((a) => a.acts).filter((x) => ACT[x.do].on && (x.to === 'choice' || x.to === 'splash')));
const targets = (g, s, c, k) => { if (c.type === 'Objet') return k === 'mine' ? crea(g.P[s]).map((x) => x.u) : []; const l = picks(c).filter((x) => ACT[x.do].on === k); if (!l.length) return []; return [...crea(g.P[k === 'foe' ? 1 - s : s]).filter((x) => l.every((a) => fits(a.only, x))).map((x) => x.u), ...(k === 'foe' && l.every((a) => a.do === 'dmg' && a.to === 'choice' && !a.only) ? ['face'] : [])]; };
const wants = (c) => (c.type === 'Objet' ? ['mine'] : ['foe', 'mine'].filter((k) => picks(c).some((x) => ACT[x.do].on === k)));
const steps = (g, s, c) => [...(c.type === 'Créature' && g.r.place === 'choice' ? ['slot'] : []), ...wants(c).filter((k) => targets(g, s, c, k).length)];
const auto = (g, s, x, src) => {
  const on = x ? ACT[x.do].on : 'mine', l = crea(g.P[on === 'foe' ? 1 - s : s]).filter((c) => left(c) > 0 && (!x || fits(x.only, c)));
  if (on === 'mine') return (best(l.filter((c) => !c.sick), A) || best(l, A) || {}).u;
  if (x.do === 'dmg') { const k = best(l.filter((c) => left(c) <= force(g, x.n, src, c)), (c) => c.cost); return k ? k.u : x.to === 'choice' && !x.only ? 'face' : (best(l, A) || {}).u; }
  return (best(l.filter((c) => x.do !== 'sleep' || !c.tap), (c) => c.cost + A(c)) || best(l, A) || {}).u;
};
const trig = (g, s, src, when, t) => src.abs.filter((a) => a.when === when || (src.type === 'Sort' && when === 'play')).flatMap((a) => a.acts.map((x) => ({ k: 'ab', s, src: { u: src.u, name: src.name, type: src.type, sub: src.sub, fam: src.fam, slot: src.slot }, a, x, t })));
// Les protections qui couvrent une créature, ou le joueur ('face')
const cover = (g, side, c) => crea(g.P[side]).filter((p) => left(p) > 0).flatMap((p) => (p.guard || []).filter((k) => (c === 'face' ? k.who === 'me' : k.who === 'self' ? p === c : k.who === 'side' ? Math.abs(p.slot - c.slot) === 1 : k.who === 'all' && p !== c) && fits(k.only, c)).map((k) => ({ p, k })));
// Tous les dégâts passent ici : faiblesse, protection, bouclier, poison
const deal = (g, side, c, n, src, moved) => {
  c.fxs = fxOf(src);
  let k = force(g, n, src, c); if (n <= 0) return 0; c.said = mark(g, src, c); const cs = cover(g, side, c), t = !moved && cs.find((x) => x.k.how === 'take' && x.p !== c);
  if (t) { c.tip = ''; const r = deal(g, side, t.p, n, src, true); t.p.tip = 'Protège'; c.said = ' ' + t.p.name + ' prend les coups.'; return r; }
  const less = cs.filter((x) => x.k.how === 'less').reduce((m, x) => m + x.k.n, 0);
  if (k && (less || cs.some((x) => x.k.how === 'none'))) { k = cs.some((x) => x.k.how === 'none') ? 0 : Math.max(0, k - less); c.tip = 'Protégée'; c.said += ' ' + c.name + ' est protégée.'; }
  if (k && c.shield) { c.shield = false; k = 0; c.tip = 'Bouclier'; }
  c.hit = (c.hit > 0 ? c.hit : 0) + k || '0'; if (k) { c.dmg += src.kw && has(src, 'Poison') ? 99 : k; c.killer = src.u; g.hurts.push({ s: side, u: c.u }); }
  return k;
};
const dealFace = (g, side, n, src) => {
  g.faceFx = fxOf(src);
  const cs = cover(g, side, 'face'), t = cs.find((x) => x.k.how === 'take'); if (t) { deal(g, side, t.p, n, src, true); t.p.tip = 'Protège'; return 0; }
  return cs.some((x) => x.k.how === 'none') ? 0 : lose(g, side, Math.max(0, n - cs.reduce((m, x) => m + x.k.n, 0)));
};
const leave = (g, side, c) => { const p = g.P[side]; p.field = p.field.filter((x) => x !== c); return { ...c, slot: -1, shield: false, tap: false, sick: false, sleep: false, went: false, dmg: 0, up: 0, eq: [], hit: 0, tip: '', killer: 0 }; };
const resolve = (g, s, a, x, src, t = {}) => {
  if (!condOk(g, s, a, src)) return false;
  const d = ACT[x.do], n = x.n, me = g.P[s], foe = g.P[1 - s]; let l = [], face = x.do === 'dmg' && x.to === 'foe', extra = '';
  if (d.on && d.on !== 'pl' && !face) {
    if (x.to === 'choice' || x.to === 'splash') {
      let u = t[d.on]; if (!(u === 'face' && x.do === 'dmg') && !(u && find(g, u))) u = auto(g, s, x, src);
      if (u === 'face') face = true; else { const c = u && find(g, u); l = c ? [c, ...(x.to === 'splash' ? crea(foe).filter((y) => Math.abs(y.slot - c.slot) === 1 && fits(x.only, y)) : [])] : []; }
    } else l = aimed(g, s, src, d.on, x.to, x.only);
    if (!l.length && !face) return false;
  }
  if (x.do === 'dmg') { if (face) dealFace(g, 1 - s, n, src); l.forEach((c) => { deal(g, 1 - s, c, n, src); extra = c.said; }); }
  if (x.do === 'kill') l.forEach((c) => { c.dmg = 99; c.hit = '✕'; c.killer = src.u; });
  if (x.do === 'sleep') l.forEach((c) => { c.tap = true; c.sleep = true; });
  if (x.do === 'weaken') l.forEach((c) => { c.up -= n; c.hit = n; });
  if (x.do === 'back') l.forEach((c) => { foe.grave.push(...c.eq); const b = leave(g, 1 - s, c); if (!c.token) foe.hand.push(b); });
  if (x.do === 'boost') l.forEach((c) => { c.up += n; c.born = true; });
  if (x.do === 'heal') l.forEach((c) => { c.dmg = Math.max(0, c.dmg - n); c.born = true; });
  if (x.do === 'shield') l.forEach((c) => { c.shield = true; c.born = true; });
  if (x.do === 'draw') draw(g, s, n);
  if (x.do === 'gain') gain(g, s, n);
  if (d.on === 'pl' && g.r.energy !== 'none') {
    const w = x.to === 'me' ? s : 1 - s, p = g.P[w], up = x.do === 'mana', now = g.who === w;
    if (g.r.energy === 'lands') { const z = lands(p).filter((c) => (up ? c.tap : !c.tap)).slice(0, n); z.forEach((c) => { c.tap = !up; c.sleep = !up && !now; }); }
    else { const k = up ? n : -Math.min(n, p.mana); p.mana = Math.min(g.r.manaMax, p.mana + k); if (!now && !g.r.keep) p.debt += up ? -n : n; }
  }
  if (x.do === 'discard') for (let k = 0; k < n && foe.hand.length; k++) foe.grave.push(...foe.hand.splice(Math.floor(Math.random() * foe.hand.length), 1));
  if (x.do === 'token') for (let k = 0; k < n; k++) { const f = free(g, s); if (!f.length) break; me.field.push({ ...make({ id: 0, name: 'Petite pousse', type: 'Créature', sub: 'Créature', fam: src.fam, cost: 0, pip: 0, atk: 1, life: 1, kw: [], abs: [], a: 2, rar: 1 }), token: true, sick: true, born: true, slot: best(f, (i) => -Math.abs(i - (src.slot < 0 ? 2 : src.slot))) }); }
  note(g, src.name + ' : ' + actText(x, g.r.mode) + '.' + (l.length < 2 ? extra : ''));
  return true;
};
const playable = (g, s, c) => { const p = g.P[s]; if (c.type === 'Terrain') return p.land < g.r.land && g.r.energy !== 'none'; if (g.r.plays && p.plays >= g.r.plays) return false; if (!canPay(g, s, c)) return false; if (c.type === 'Créature' && !free(g, s).length) return false; return !((c.type === 'Objet' || c.type === 'Sort') && wants(c).some((k) => !targets(g, s, c, k).length)); };
const play = (g, s, u, t = {}, slot = -1) => {
  const p = g.P[s], c = p.hand.find((x) => x.u === u); if (!c || !playable(g, s, c)) return false;
  if (c.type !== 'Terrain') g.did = true;
  p.hand = p.hand.filter((x) => x.u !== u); const who = s ? g.name : 'Tu';
  if (c.type === 'Terrain') { p.land++; if (g.r.energy === 'mana') p.mana = Math.min(g.r.manaMax, p.mana + 1); p.field.push(c); note(g, who + (s ? ' pose ' : ' poses ') + c.name + '.'); const ops = trig(g, s, c, 'play', t); if (ops.length) g.q.unshift(...ops, { k: 'sweep' }); return true; }
  pay(g, s, c); p.plays++; note(g, who + (s ? ' joue ' : ' joues ') + c.name + '.');
  if (c.type === 'Objet') find(g, t.mine).eq.push(c); else if (c.type === 'Sort') p.grave.push(c); else { if (c.type === 'Créature') { const f = free(g, s); c.slot = g.r.place === 'random' ? f[Math.floor(Math.random() * f.length)] : g.r.place === 'choice' && f.includes(slot) ? slot : f[0]; } c.sick = !has(c, 'Rapide'); c.born = true; p.field.push(c); }
  g.q.unshift(...trig(g, s, c, 'play', t), { k: 'sweep' }); return true;
};
// Chaque créature attaque seule, quand on veut. Avec des bloqueurs, on attaque toujours ensemble
const solo = (g) => g.r.fight === 'card' && g.r.aim !== 'player';
const canAtt = (c) => c.type === 'Créature' && !c.tap && !c.sick && !c.went && A(c) > 0;
const canBlk = (b, a) => S(a).way === 'normal' && !b.tap && (!has(a, 'Vol') || has(b, 'Vol'));
// Les cibles permises d'une attaque normale : des créatures, et 'face' pour l'adversaire
const legal = (g, s, a) => { const l = crea(g.P[1 - s]).filter((c) => left(c) > 0 && (!has(c, 'Vol') || has(a, 'Vol'))), f = l.filter((c) => c.slot === a.slot); if (g.r.aim === 'front') return f.length ? [f[0].u] : ['face'];
  // En face ou en biais. Place vide en face : on touche l'adversaire, sauf si une Vigilante la garde
  if (g.r.aim === 'lane') { const n = l.filter((c) => Math.abs(c.slot - a.slot) < 2); return [...n.map((c) => c.u), ...(g.r.direct || has(a, 'Vol') || !n.some((c) => c.slot === a.slot || has(c, 'Vigilant')) ? ['face'] : [])]; }
  return [...l.map((c) => c.u), ...(g.r.direct || !l.length || has(a, 'Vol') ? ['face'] : [])]; };
const autoTgt = (g, s, a) => { const l = legal(g, s, a), cs = l.filter((u) => u !== 'face').map((u) => find(g, u)), face = l.includes('face'), foe = g.P[1 - s]; if (face && A(a) >= (g.r.mode === 'cards' ? foe.deck.length : foe.hp)) return 'face';
  const win = best(cs.filter((c) => kills(g, a, c) && !kills(g, c, a)), (c) => c.cost + A(c)); if (win) return win.u; if (face) return 'face'; const t = best(cs.filter((c) => kills(g, a, c)), (c) => c.cost + A(c)) || best(cs.filter((c) => !kills(g, c, a)), (c) => force(g, A(a), a, c)); return (t || best(cs, (c) => -left(c))).u; };
// x détruit y, sans être arrêtée avant par une carte plus rapide
const kills = (g, x, y) => fells(g, x, y) && !(faster(g, y, x) && fells(g, y, x));
const fells = (g, a, b) => { const n = force(g, A(a), a, b); return n > 0 && (has(a, 'Poison') || n >= left(b)); };
const combat = (g, s) => { const ops = []; g.att = inOrder(g, g.att); g.att.forEach((u) => { const c = find(g, u); if (!c) return; spend(g, s, toll(g, c)); c.went = true; if (!has(c, 'Vigilant')) c.tap = true; ops.push(...trig(g, s, c, 'attack')); }); g.att.forEach((u) => { const c = find(g, u), k = c && S(c); for (let h = 0; k && h < k.hits; h++) ops.push(...(h ? [] : [{ k: 'aim', s, a: u }]), { k: 'lunge', s, a: u, b: g.blk[u] || 0, t: g.r.aim !== 'player' && k.way === 'normal' }, { k: k.way === 'normal' ? 'clash' : 'strike', s, a: u, b: g.blk[u] || 0 }, { k: 'sweep' }); }); g.q.unshift(...ops, { k: 'peace' }); };
const drink = (g, s, x) => { if (has(x, 'Vampire')) gain(g, s, A(x)); };
const clash = (g, s, au, bu) => {
  const a = find(g, au), b = bu && find(g, bu); if (!a) return;
  if (b) { const n = A(a), m = A(b);
    // La plus rapide frappe d'abord : si l'autre tombe, elle ne peut pas répondre
    if (m && faster(g, b, a)) { deal(g, s, a, m, b); drink(g, 1 - s, b); note(g, b.name + ' est plus rapide' + (left(a) ? '.' : ' : ' + a.name + ' tombe avant d’attaquer.')); if (!left(a)) return; }
    const done = m && faster(g, b, a), over = force(g, n, a, b) - left(b); deal(g, 1 - s, b, n, a); const t = b.said || ''; const past = (has(a, 'Écrase') || (g.r.over && a.slot === b.slot)) && over > 0 && !left(b) ? dealFace(g, 1 - s, over, a) : 0; const mute = !left(b) && faster(g, a, b); if (m && !done && !mute) { deal(g, s, a, m, b); drink(g, 1 - s, b); } note(g, (g.r.aim === 'player' ? b.name + ' bloque ' + a.name + (left(b) === 0 ? ' et tombe.' : '.') : a.name + ' attaque ' + b.name + '.' + (left(b) === 0 ? ' ' + b.name + ' tombe' + (mute && m ? ' sans pouvoir répondre.' : '.') : '')) + t + (past ? (s ? ' Tu perds ' : ' ' + g.name + ' perd ') + unit(g, past) + ' !' : '')); } else if (bu) return;
  else { const k = dealFace(g, 1 - s, A(a), a); note(g, k ? (s ? 'Tu perds ' : g.name + ' perd ') + unit(g, k) + ' !' : 'Attaque arrêtée par une protection.'); }
  drink(g, s, a);
};
// Attaque spéciale : en face, en biais, toutes... S'il n'y a personne, elle touche l'adversaire
const strike = (g, s, au) => {
  const a = find(g, au); if (!a) return; const k = S(a), l = aimed(g, s, a, 'foe', k.way, k.only), n = A(a); let lost = 0;
  const back = k.back ? l.map((c) => [c, A(c)]) : [];
  l.forEach((c) => deal(g, 1 - s, c, n, a)); if (!l.length || k.face) lost = dealFace(g, 1 - s, n, a);
  back.forEach(([c, m]) => { if (m && !(!left(c) && faster(g, a, c))) deal(g, s, a, m, c); }); drink(g, s, a);
  note(g, a.name + (l.length ? ' frappe ' + (l.length > 2 ? l.length + ' créatures' : l.map((c) => c.name).join(' et ')) + (l.length === 1 ? '.' + l[0].said : '.') : ' frappe') + (lost ? (l.length ? ' ' : '. ') + (s ? 'Tu perds ' : g.name + ' perd ') + unit(g, lost) + ' !' : l.length ? '' : ', mais rien ne passe.'));
};
const calm = (g) => { g.go = null; g.prep = null; g.home = null; g.hurt = [0, 0]; g.P.forEach((p) => p.field.forEach((c) => { c.hit = 0; c.tip = ''; c.said = ''; c.born = false; })); };
// Enlève les créatures détruites et lance les pouvoirs « Mort », « Détruit une créature » et « Blessée »
const sweep = (g) => {
  const ops = [], add = (l) => { if (l.length && g.chain++ < 30) ops.push(...l); };
  g.P.forEach((p, s) => crea(p).filter((c) => left(c) <= 0).forEach((c) => { add(trig(g, s, c, 'death')); const k = c.killer && find(g, c.killer); if (k && left(k) > 0) add(trig(g, g.P[0].field.includes(k) ? 0 : 1, k, 'kill')); const b = leave(g, s, c); if (!c.token) p.grave.push(b, ...c.eq); }));
  [...new Set(g.hurts.map((h) => h.u))].forEach((u) => { const c = find(g, u); if (c) add(trig(g, g.hurts.find((h) => h.u === u).s, c, 'hurt')); });
  g.hurts = []; calm(g); if (ops.length) g.q.unshift(...ops, { k: 'sweep' });
};
const start = (g, s) => {
  const p = g.P[s]; g.who = s; g.phase = 'main'; g.fought = false; g.att = []; g.blk = {}; g.chain = 0; p.land = 0; p.plays = 0; g.tgt = {}; g.askT = 0; g.did = false; if (g.r.energy === 'mana') { const inc = g.r.gain + lands(p).length - p.debt + (rich(g, s) ? 1 : 0); p.debt = 0; p.mana = Math.max(0, Math.min(g.r.manaMax, (g.r.keep ? p.mana : 0) + inc)); } if (s === 0) g.turn++;
  p.field.forEach((c) => { if (c.sleep) c.sleep = false; else c.tap = false; c.sick = false; c.went = false; }); const dry = g.r.mode === 'hp' && p.deck.length < g.r.draw ? (p.dry = (p.dry || 0) + 1) : 0; const more = Math.max(g.r.draw + (rich(g, s) ? 1 : 0), (g.r.low || 0) - p.hand.length); draw(g, s, more); if (dry) lose(g, s, dry);
  note(g, s ? 'C’est le tour de ' + g.name + '.' : 'À toi de jouer. Tu pioches ' + unit({ r: { mode: 'cards' } }, more) + '.'); if (dry) note(g, (s ? g.name + ' n’a plus de pioche et perd ' : 'Ta pioche est vide : tu perds ') + unit(g, dry) + '.');
  // Une partie ne dure jamais sans fin : après 40 tours, chacun perd de plus en plus
  const t = g.r.tired || 40, long = (g.two || g.net ? 2 * t : t) - 1; if (g.turn > long) { const k = lose(g, s, g.turn - long); note(g, 'La fatigue arrive : ' + (s ? g.name + ' perd ' : 'tu perds ') + unit(g, k) + ', et ça augmente à chaque tour !'); }
  if (g.special === 'storm') { g.P.forEach((x) => crea(x).forEach((c) => { c.dmg++; c.hit = 1; })); g.log.unshift('La tempête frappe toutes les créatures.'); }
  g.q.push(...p.field.flatMap((c) => trig(g, s, c, 'turn')), { k: 'sweep' });
};
const finish = (g) => { if (g.r.heal) g.P.forEach((p) => p.field.forEach((c) => { c.dmg = 0; })); };
// ---- Choix de l'ordinateur ----
// La meilleure place : devant ses cibles, près de ce qu'elle protège
// Avec « en face et en biais », elle bloque les places dangereuses et profite des places vides
const front = (g, s, c, i) => { const foes = crea(g.P[1 - s]).filter((x) => left(x) > 0), v = foes.find((x) => x.slot === i), at = { ...c, slot: i }; if (g.r.aim !== 'lane' || g.diff === 'Facile') return 0; if (!v) return A(c) * 0.5; return A(v) * 0.6 + (kills(g, at, v) ? 3 : 0) - (kills(g, v, at) ? 2 : 0); };
const spot = (g, s, c) => best(free(g, s), (i) => front(g, s, c, i) + (() => { const at = { ...c, slot: i }, k = S(c), side = crea(g.P[s]).filter((x) => Math.abs(x.slot - i) === 1); return (k.way === 'normal' ? 0 : aimed(g, s, at, 'foe', k.way, k.only).length * 3) + (c.guard || []).filter((x) => x.who === 'side').length * side.length * 2 + side.reduce((n, x) => n + (x.guard || []).filter((y) => y.who === 'side').length * 2, 0) - Math.abs(i - (g.r.crea - 1) / 2) * 0.3; })());
const think = (g, s) => {
  const p = g.P[s], ok = p.hand.filter((c) => playable(g, s, c)), land = ok.find((c) => c.type === 'Terrain' && p.hand.some((x) => x.fam === c.fam && x.pip > lands(p).filter((l) => l.fam === c.fam).length)) || ok.find((c) => c.type === 'Terrain');
  if (land) return { u: land.u };
  if (g.diff === 'Facile' && g.did) return null; // en Facile, une seule carte par tour
  for (const c of ok.filter((x) => x.type !== 'Terrain').sort((x, y) => y.cost - x.cost)) {
    if (c.type === 'Sort' && c.abs.some((a) => a.acts.some((x) => x.do === 'sleep' && x.to === 'all')) && crea(g.P[1 - s]).length < 2) continue;
    if (c.type === 'Sort' && c.abs.every((a) => a.acts.every((x) => ACT[x.do].on === 'foe' && x.to !== 'choice' && x.to !== 'foe')) && !crea(g.P[1 - s]).length) continue;
    const t = {}; wants(c).forEach((k) => { const l = targets(g, s, c, k), x = picks(c).find((y) => ACT[y.do].on === k), u = auto(g, s, x, c); t[k] = l.includes(u) ? u : l[0]; });
    if (t.foe === 'face' && g.diff === 'Facile' && c.type === 'Sort') continue;
    return { u: c.u, t, slot: c.type === 'Créature' ? spot(g, s, c) : -1 };
  }
  return null;
};
const pickAtt = (g, s) => { const foes = crea(g.P[1 - s]).filter((c) => !c.tap), mine = (() => { let m = avail(g, s); return crea(g.P[s]).filter(canAtt).filter((c) => { const k = toll(g, c); if (k > m) return false; m -= k; return true; }); })(); const need = g.r.mode === 'cards' ? g.P[1 - s].deck.length : g.P[1 - s].hp; if (mine.reduce((n, c) => n + A(c), 0) >= need && g.diff !== 'Facile' && g.r.aim === 'player') return mine.map((c) => c.u);
  return mine.filter((a) => { if (S(a).way !== 'normal') { const l = aimed(g, s, a, 'foe', S(a).way, S(a).only); return !S(a).back || g.diff === 'Difficile' || l.reduce((n, c) => n + force(g, A(c), c, a), 0) < left(a) || l.some((c) => kills(g, a, c)); } if (g.r.aim !== 'player') { const v = autoTgt(g, s, a), c = v !== 'face' && find(g, v); return !c || !kills(g, c, a) || (kills(g, a, c) && g.diff !== 'Facile'); } const bl = g.r.block ? foes.filter((b) => canBlk(b, a)) : []; if (!bl.length) return true; const danger = bl.some((b) => kills(g, b, a)); if (!danger) return true; if (g.diff === 'Facile') return false; return bl.every((b) => !kills(g, b, a) || kills(g, a, b)) && (g.diff === 'Difficile' || mine.length > foes.length); }).map((c) => c.u); };
const pickBlk = (g, s) => { const free = crea(g.P[s]).filter((c) => !c.tap), out = {}; const total = g.att.reduce((n, u) => n + A(find(g, u)), 0), life = g.r.mode === 'cards' ? g.P[s].deck.length : g.P[s].hp; let danger = total >= life;
  [...g.att].sort((x, y) => A(find(g, y)) - A(find(g, x))).forEach((u) => { const a = find(g, u), can = free.filter((b) => canBlk(b, a)); const b = can.find((x) => !kills(g, a, x) && kills(g, x, a)) || can.find((x) => !kills(g, a, x)) || (g.diff !== 'Facile' && can.find((x) => kills(g, x, a) && x.cost <= a.cost)) || (danger && best(can, (x) => -x.cost)); if (b) { out[u] = b.u; free.splice(free.indexOf(b), 1); } }); return out; };
// Normal et Difficile : l'ordinateur essaie chaque coup dans sa tête et garde le meilleur
const smart = (g) => solo(g) && g.diff !== 'Facile';
const life = (g, s) => (g.r.mode === 'cards' ? g.P[s].deck.length : g.P[s].hp);
const POIDS = { atk: 1.1, vie: 0.7, corps: 0.8, bouge: 0.15, main: 0.9, pioche: 1.4, risque: 0.7, espoir: 0.45, sol: 0.5 };
// La vie qu'aura la créature au prochain tour : avec « les blessures guérissent », les coups reçus s'effacent
const body = (g, c) => (g.r.heal ? L(c) : left(c));
const worth = (g, c) => A(c) * POIDS.atk + body(g, c) * POIDS.vie + left(c) * POIDS.bouge + POIDS.corps + (c.shield ? 1.5 : 0) + (has(c, 'Vol') ? A(c) * 0.5 : 0) + (has(c, 'Poison') ? 2 : 0) + (has(c, 'Vampire') ? 1 : 0) + c.abs.filter((a) => a.when === 'turn').length * 2 - (c.sleep ? A(c) * 0.8 : 0);
// Ce que le camp s peut faire perdre à l'autre au prochain tour
const danger = (g, s) => crea(g.P[s]).filter((c) => !c.sleep && left(c) > 0).reduce((n, c) => { if (legal(g, s, c).includes('face')) return n + A(c); const v = crea(g.P[1 - s]).find((x) => x.slot === c.slot); return n + (g.r.over && v ? Math.max(0, force(g, A(c), c, v) - body(g, v)) : 0); }, 0);
const value = (g, s) => {
  if (life(g, 1 - s) <= 0) return 1e4; if (life(g, s) <= 0) return -1e4;
  const side = (k) => crea(g.P[k]).filter((c) => left(c) > 0).reduce((n, c) => n + worth(g, c), 0) + g.P[k].field.filter((c) => c.type === 'Enchantement').length * 5 + g.P[k].hand.length * POIDS.main + lands(g.P[k]).length * POIDS.sol;
  const hit = danger(g, 1 - s), mine = life(g, s), his = life(g, 1 - s);
  return side(s) - side(1 - s) + (mine - his) * POIDS.pioche - 14 / Math.max(1, mine) + 14 / Math.max(1, his) - hit * POIDS.risque - (hit >= mine ? 60 : 0) + danger(g, s) * POIDS.espoir;
};
const settle = (g) => { for (let n = 0; g.q.length && !g.over && n < 80; n++) tick(g); };
const tryOut = (g, s, f) => { const x = structuredClone({ ...g, q: [], log: [] }); f(x); judge(x); settle(x); return value(x, s); };
// Le meilleur coup : poser une carte ou attaquer. null quand rien n'améliore la partie
const clever = (g, s) => {
  const p = g.P[s], l = think(g, s), land = l && p.hand.find((c) => c.u === l.u).type === 'Terrain'; if (land) return l;
  const moves = [], seen = [];
  p.hand.forEach((c) => {
    if (c.type === 'Terrain' || !playable(g, s, c) || seen.includes(c.id)) return; seen.push(c.id);
    const w = wants(c).filter((k) => targets(g, s, c, k).length), slots = c.type === 'Créature' && g.r.place === 'choice' ? free(g, s) : [-1];
    let ts = [{}]; w.forEach((k) => { ts = ts.flatMap((t) => targets(g, s, c, k).map((u) => ({ ...t, [k]: u }))); });
    if (slots.length > 1 && ts.length > 1) { const sl = spot(g, s, c); ts.forEach((t) => moves.push({ u: c.u, t, slot: sl })); } else slots.forEach((slot) => ts.forEach((t) => moves.push({ u: c.u, t, slot })));
  });
  crea(p).filter((c) => canAtt(c) && toll(g, c) <= avail(g, s)).forEach((c) => (S(c).way === 'normal' ? legal(g, s, c) : [0]).forEach((v) => moves.push({ a: c.u, v })));
  const now = value(g, s); let top = null, max = now + 0.05;
  moves.forEach((m) => { const v = tryOut(g, s, (x) => { if (m.a) { x.att = [m.a]; if (m.v) x.tgt[m.a] = m.v; combat(x, s); } else play(x, s, m.u, m.t, m.slot); }); if (v > max) { max = v; top = m; } });
  return top;
};
// La cible d'une attaque normale : celle qu'on a choisie, sinon la meilleure
const goal = (g, s, a) => { const l = legal(g, s, a); return l.includes(g.tgt[a.u]) ? g.tgt[a.u] : autoTgt(g, s, a); };
// Le temps de regarder : plus long quand une créature tombe
const pause = (g, n) => n + (g.P.some((p) => crea(p).some((c) => left(c) === 0)) ? 700 : 0);
// Une étape du duel ; renvoie l'attente avant la suivante (ms)
const tick = (g) => {
  const o = g.q.shift(); if (!o) { g.busy = false; return 0; }
  if (o.k === 'ab') { calm(g); const ok = resolve(g, o.s, o.a, o.x, o.src, o.t); judge(g); return ok ? pause(g, o.src.type === 'Terrain' ? 800 : 1000) : 0; }
  // On montre d'abord qui va attaquer qui, puis la carte part
  if (o.k === 'aim') { const a = find(g, o.a); calm(g); if (!a) return 0; const w = S(a).way, l = w === 'normal' ? (g.r.aim === 'player' ? [] : [goal(g, o.s, a)]) : aimed(g, o.s, a, 'foe', w === 'rand' ? 'all' : w, S(a).only).map((c) => c.u); g.prep = { a: o.a, ts: l, face: l[0] === 'face' }; const v = l.length === 1 && l[0] !== 'face' && find(g, l[0]); note(g, a.name + ' va attaquer' + (v ? ' ' + v.name : l[0] === 'face' ? (o.s ? ' ta pioche'.replace('pioche', g.r.mode === 'cards' ? 'pioche' : 'vie') : ' ' + g.name) : '') + '...'); g.log.shift(); return o.s ? 900 : 350; }
  if (o.k === 'lunge') { const a = find(g, o.a); calm(g); if (!a) return 0; g.go = o; if (S(a).way !== 'normal') { o.ts = aimed(g, o.s, a, 'foe', S(a).way === 'rand' ? 'all' : S(a).way, S(a).only).map((c) => c.u); if (S(a).way !== 'rand' && o.ts.length) o.b = o.ts[0]; note(g, a.name + ' : ' + WAYT[S(a).way].toLowerCase() + '...'); g.log.shift(); return 700; } if (o.t) { const v = goal(g, o.s, a); o.b = v === 'face' ? 0 : v; g.q[0].b = o.b; } const b = o.b && find(g, o.b); note(g, a.name + ' attaque' + (b && o.t ? ' ' + b.name + '...' : b ? ', ' + b.name + ' bloque.' : o.s ? '...' : ' ' + g.name + '...')); g.log.shift(); return 700; }
  if (o.k === 'clash') { g.go = null; if (!find(g, o.a)) return 0; g.home = o; clash(g, o.s, o.a, o.b); judge(g); return pause(g, 1000); }
  if (o.k === 'strike') { g.go = null; if (!find(g, o.a)) return 0; g.home = o; strike(g, o.s, o.a); judge(g); return pause(g, 1000); }
  if (o.k === 'sweep') { sweep(g); judge(g); return 120; }
  if (o.k === 'peace') { g.att = []; g.blk = {}; g.tgt = {}; return 0; }
  if (o.k === 'start') { start(g, o.s); judge(g); if (o.s && !g.over) g.q.push({ k: 'ai' }); return 900; }
  if (o.k === 'open') { note(g, g.name + ' commence.'); g.q.push({ k: 'ai' }); return 1300; }
  if (o.k === 'ai') { calm(g); const m = smart(g) ? clever(g, 1) : think(g, 1); if (smart(g) && !m) { g.q.push({ k: 'aiend' }); return 100; } if (m && m.a) { g.q.push({ k: 'aiatt', a: m.a, v: m.v }); return 100; } const sol = m && g.P[1].hand.find((c) => c.u === m.u).type === 'Terrain'; if (m && play(g, 1, m.u, m.t, m.slot)) { g.q.push({ k: 'ai' }); judge(g); return sol ? 700 : 1300; } g.q.push({ k: 'aiatt' }); return 100; }
  if (o.k === 'aiatt') {
    const me = g.P[0];
    g.att = o.a ? [o.a] : pickAtt(g, 1); if (o.v) g.tgt[o.a] = o.v; if (solo(g) && g.att.length) { const f = !g.fought; g.fought = true; g.att = inOrder(g, g.att).slice(0, 1); g.q.push({ k: o.a ? 'ai' : 'aiatt' }); if (!f || !me.hand.some((c) => c.type === 'Sort' && has(c, 'Rapide') && playable(g, 0, c))) { combat(g, 1); return f ? 500 : 250; } } else g.q.push({ k: 'aiend' }); if (!g.att.length) return 0;
    note(g, g.name + ' attaque' + (solo(g) ? '' : ' avec ' + g.att.length + ' créature' + s1(g.att.length)) + ' !');
    const can = g.r.block && g.att.some((u) => crea(me).some((b) => canBlk(b, find(g, u)))), quick = me.hand.some((c) => c.type === 'Sort' && has(c, 'Rapide') && playable(g, 0, c));
    if (can || quick) { g.phase = 'block'; g.busy = false; g.msg += can ? ' Choisis une de tes créatures, puis l’attaquant à bloquer.' : ' Tu peux jouer un sort Rapide.'; return 0; }
    combat(g, 1); return 1000;
  }
  if (o.k === 'aiend') { finish(g); g.q.push({ k: 'start', s: 0 }); return 300; }
  return 0;
};

export { FAM, TYPES, FAMS, KINDS, AFF, mix, lum, tint, KW, WHEN, COND, s1, FOE, MINE, LOCAL, ACT, PL, FLAT, WAY, WAYT, WHO, SAVE, STRIKE, S, NAMES, onlyText, fits, up1, actText, abText, strikeText, guardText, cardLines, cardText, act, ab, SUB, EXTRA, SPD, FX, fxOf, CARDFX, CARDS, DECKS, RARE, ODDS, slide, LEVELS, RULES, SPECIAL, uid, nextId, seenId, make, has, A, L, speed, left, crea, free, lands, find, avail, spend, toll, canPay, pay, shuffle, unit, note, setup, MIN, size, doneLevels, limitOf, landOf, LOOT, lootOf, fixes, rolls, lootPool, draw1, drawLoot, rewards, noLand, owned, trim, fill, pathTo, pad, shuffled, newGame, swap, newDuo, newNet, newTry, WORTH, fairCost, inOrder, faster, edge, force, mark, judge, lose, gain, draw, near, condOk, best, aimed, picks, targets, wants, steps, auto, trig, cover, deal, dealFace, leave, resolve, playable, play, solo, canAtt, canBlk, legal, autoTgt, kills, fells, combat, drink, clash, strike, calm, sweep, start, finish, spot, think, clever, value, smart, pickAtt, pickBlk, tick };
