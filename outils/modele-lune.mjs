// Fabrique public/modeles/lune.json : « Qui a volé la Lune ? », un jeu de 5 niveaux. Usage : node outils/modele-lune.mjs
import fs from 'node:fs';
import { AFF, FAMS, FX, KINDS, RULES, STRIKE, ab, act } from '../src/jeu/moteur.js';

const carte = (id, name, type, sub, fam, cost, atk, life, a, rar, kw = [], abs = [], plus = {}) => {
  const { fx, frappe, ...reste } = plus;
  return { id, name, type, sub, fam, cost, pip: Math.min(cost, fam === 'Neutre' ? 0 : 1), atk, life, kw, abs, a, rar, spd: type === 'Objet' ? 0 : 3, fx: { ...FX, list: fx || [] }, ...(frappe ? { strike: { ...STRIKE, ...frappe } } : {}), ...reste };
};
const C = 'Créature', S = 'Sort', E = 'Enchantement', O = 'Objet', T = 'Terrain';
const garde = (who, how, n = 1, only = '') => ({ guard: [{ who, only, how, n }] });

const cards = [
  carte(1, 'Sentier des bois', T, T, 'Forêt', 0, 0, 0, 9, 1, [], [ab('play', 'gain', 1)]), carte(2, 'Plage du soir', T, T, 'Eau', 0, 0, 0, 10, 1, [], [ab('play', 'shield-choice', 1)]), carte(3, 'Colline rouge', T, T, 'Feu', 0, 0, 0, 8, 1, [], [ab('play', 'dmg-rand', 1)]), carte(4, 'Marais endormi', T, T, 'Ombre', 0, 0, 0, 11, 1, [], [ab('play', 'drain-foe', 1)]),
  // Les bois
  carte(5, 'Loup hurleur', C, 'Bête', 'Forêt', 2, 2, 2, 16, 1, [], [ab('attack', 'dmg-foe', 1, 'side')], { fx: ['claw'], spd: 4 }),
  carte(6, 'Champignon rieur', C, 'Esprit', 'Forêt', 2, 1, 3, 2, 1, [], [ab('play', 'gain', 2)], { fx: ['star'], spd: 2 }),
  carte(7, 'Gardien de mousse', C, 'Esprit', 'Forêt', 4, 2, 6, 3, 1, ['Vigilant'], [], { ...garde('side', 'less'), fx: ['quake'], spd: 1 }),
  carte(8, 'Cerf aux lanternes', C, 'Bête', 'Forêt', 5, 4, 5, 17, 2, ['Écrase'], [ab('play', 'mana-me', 1)], { fx: ['leaf', 'light'] }),
  carte(9, 'Pousse magique', S, S, 'Forêt', 2, 0, 0, 18, 1, ['Rapide'], [ab('play', 'boost-choice', 2)]),
  carte(10, 'Arbres qui marchent', E, E, 'Forêt', 4, 0, 0, 28, 2, [], [ab('turn', 'token', 1)]),
  // La marée
  carte(11, 'Méduse danseuse', C, 'Bête', 'Eau', 2, 1, 2, 5, 1, ['Poison'], [], { fx: ['bolt', 'water'], spd: 2 }),
  carte(12, 'Requin gourmand', C, 'Bête', 'Eau', 4, 4, 3, 19, 2, [], [ab('kill', 'gain', 1)], { fx: ['water', 'claw'], spd: 4 }),
  carte(13, 'Tortue centenaire', C, 'Bête', 'Eau', 3, 1, 5, 20, 1, ['Vigilant'], [], { ...garde('side', 'take'), fx: ['water'], spd: 1 }),
  carte(14, 'Marée haute', S, S, 'Eau', 4, 0, 0, 4, 2, [], [ab('play', 'sleep-all', 1, 'none', act('draw', 1))]),
  carte(15, 'Goutte de lune', S, S, 'Eau', 2, 0, 0, 21, 1, ['Rapide'], [ab('play', 'draw', 2)]),
  // Les braises
  carte(16, 'Renard voleur', C, 'Bête', 'Feu', 1, 2, 1, 12, 1, ['Rapide'], [], { fx: ['flame'], spd: 6 }),
  carte(17, 'Chevalier égaré', C, 'Guerrier', 'Feu', 3, 3, 3, 1, 1, ['Vigilant'], [], { fx: ['claw', 'flame'] }),
  carte(18, 'Oiseau-soleil', C, 'Esprit', 'Feu', 5, 4, 3, 13, 2, ['Vol'], [ab('play', 'dmg-choice', 1)], { fx: ['flame', 'light'], spd: 5 }),
  carte(19, 'Montagne grognon', C, 'Esprit', 'Feu', 6, 5, 6, 0, 3, [], [ab('turn', 'dmg-all', 1)], { fx: ['boom', 'quake'], spd: 1 }),
  carte(20, 'Comète', S, S, 'Feu', 3, 0, 0, 14, 1, ['Rapide'], [ab('play', 'dmg-choice', 4)], { fx: ['flame', 'boom'] }),
  carte(21, 'Marteau des étincelles', E, E, 'Feu', 3, 0, 0, 15, 2, [], [ab('turn', 'boost-all', 1, 'crea3')]),
  // La nuit
  carte(22, 'Chouette espionne', C, 'Bête', 'Ombre', 2, 2, 1, 6, 1, ['Vol'], [ab('play', 'drain-foe', 1)], { fx: ['claw', 'smoke'], spd: 5 }),
  carte(23, 'Fantôme chatouilleur', C, 'Esprit', 'Ombre', 3, 2, 2, 7, 2, ['Vol', 'Vampire'], [], { fx: ['soul'], spd: 4 }),
  carte(24, 'Vieux squelette', C, 'Guerrier', 'Ombre', 1, 1, 1, 22, 1, [], [ab('death', 'draw', 1)], { fx: ['claw'] }),
  carte(25, 'Nuit noire', S, S, 'Ombre', 4, 0, 0, 23, 2, [], [ab('play', 'kill-choice', 1)], { fx: ['smoke', 'soul'] }),
  carte(26, 'Ombre couronnée', C, 'Guerrier', 'Ombre', 6, 5, 5, 24, 3, ['Vol'], [ab('play', 'sleep-all', 1)], { fx: ['bolt', 'soul'] }),
  // Les trésors
  carte(27, 'Épée du matin', O, O, 'Neutre', 2, 2, 0, 25, 1), carte(28, 'Bouclier étoilé', O, O, 'Neutre', 2, 0, 3, 26, 1, ['Vigilant']), carte(29, 'Cape de plumes', O, O, 'Neutre', 3, 1, 1, 27, 2, ['Vol'], [], { spd: 2 }),
];

const decks = [
  { id: 1, back: 'star', name: 'Mon deck de départ', list: { 1: 8, 3: 8, 5: 3, 6: 3, 7: 2, 9: 2, 16: 3, 17: 3, 20: 2, 27: 1, 28: 1 } },
  { id: 2, back: 'leaf', name: 'La meute', list: { 1: 10, 5: 4, 6: 3, 7: 4, 8: 4, 9: 3, 10: 2, 27: 1, 28: 2 } },
  { id: 3, back: 'wave', name: 'Le bal des méduses', list: { 2: 12, 11: 4, 13: 4, 12: 4, 15: 3, 14: 3, 18: 1, 27: 2, 28: 1 } },
  { id: 4, back: 'flame', name: 'La bande des braises', list: { 3: 12, 16: 4, 17: 4, 18: 4, 19: 2, 20: 4, 21: 2, 27: 3, 28: 1 } },
  { id: 5, back: 'eye', name: 'Le manoir hanté', list: { 4: 13, 24: 4, 23: 4, 22: 4, 25: 4, 26: 3, 17: 3, 27: 2, 28: 2 } },
  { id: 6, back: 'moon', name: 'Le nid de la nuit', list: { 4: 13, 22: 4, 23: 4, 25: 4, 26: 4, 17: 4, 18: 4, 20: 2, 27: 2, 29: 2 } },
];

const vue = (a, fam, text, move = 'zoom') => ({ a, fam, text, move }), odds = { 1: 65, 2: 30, 3: 5, 0: 0 };
const niveau = (id, name, foe, fam, a, deck, diff, prize, loot, board, music, before, after, c1, slides, special = 'none') => ({ id, name, foe, fam, a, deck, diff, special, prize, grow: 4, loot: { odds, ...loot }, cine: { on: true, kind: 'slides', slides }, board, music, before, after, c1, t1: c1 ? id + 1 : 0, c2: '', t2: 0 });
const levels = [
  niveau(1, 'Le bois sans lumière', 'Croc-Gris', 'Forêt', 16, 2, 'Normal', 8, { mode: 'both', n: 2, from: 'all' }, { bg: 'field' }, 'calm',
    'Cette nuit, la Lune a disparu ! Sans elle, ma meute ne sait plus chanter. C’est toi, le voleur ?',
    'Tu te bats trop bien pour un voleur. J’ai vu une lueur filer vers la plage. Va vite !', 'Courir vers la plage',
    [vue(34, 'Ombre', 'Il fait noir dans le bois. Personne ne voit plus son chemin.'), vue(16, 'Forêt', 'Croc-Gris renifle le sable de lune sur les feuilles.', 'pan')], 'boss'),
  niveau(2, 'Le bal sous la mer', 'La reine Mélusine', 'Eau', 5, 3, 'Normal', 12, { mode: 'both', n: 2, from: 'foe' }, { bg: 'sea', shape: 'arc' }, 'sea',
    'Chut ! Tu déranges mon bal. Sans Lune, il n’y a plus de marée. Gagne contre moi, et je t’aiderai.',
    'Bien dansé ! Un renard est passé ici. Il portait un grand sac qui brillait.', 'Suivre le renard',
    [vue(4, 'Eau', 'La marée revient un peu et pousse ton bateau.', 'pan'), vue(35, 'Ombre', 'Au bout du chemin, une colline fume dans le soir.')], 'guard'),
  niveau(3, 'La colline des braises', 'Rouquin le malin', 'Feu', 12, 4, 'Difficile', 18, { mode: 'both', n: 2, from: 'all' }, { bg: 'lava' }, 'forge',
    'Mon sac ? Quel sac ? Il ne brille pas du tout ! Si tu veux regarder dedans, il faut me battre.',
    'D’accord, d’accord ! J’ai porté la Lune jusqu’au vieux manoir. On m’a payé en fromage.', 'Aller au manoir',
    [vue(14, 'Feu', 'Une comète passe. Dans le sac, il ne reste que de la poussière de lune.', 'shake'), vue(40, 'Ombre', 'Loin derrière, une tour violette s’allume.', 'fade')]),
  niveau(4, 'Le manoir qui rit', 'Hihi le fantôme', 'Ombre', 7, 5, 'Difficile', 25, { mode: 'both', n: 2, from: 'all' }, { bg: 'crypt', shape: 'zig' }, 'fete',
    'Hihihi ! La Lune ? Je l’ai cachée dans un placard. Ou au grenier. Ou pas ! On joue ?',
    'Oh, j’ai perdu ! La Lune est tout en haut, dans le nid de Dame Hulotte. C’est elle qui la voulait.', 'Monter au nid',
    [vue(7, 'Ombre', 'Hihi traverse le mur et te montre l’escalier.', 'pan'), vue(23, 'Ombre', 'Plus tu montes, plus le ciel est noir.', 'fade')], 'guard'),
  niveau(5, 'Le nid de Dame Hulotte', 'Dame Hulotte', 'Ombre', 6, 6, 'Difficile', 26, { mode: 'none', n: 0, from: 'all' }, { bg: 'space' }, 'dark',
    'Oui, c’est moi. Toute seule dans le noir, j’avais peur. La Lune me tient compagnie. Je ne la rendrai pas !',
    'Tu as gagné. La Lune est à tout le monde. Est-ce que tu reviendras me voir ?', '',
    [vue(6, 'Ombre', 'Dame Hulotte ouvre ses ailes. La Lune remonte dans le ciel.'), vue(33, 'Forêt', 'Dans le bois, tout le monde retrouve son chemin.', 'pan'), vue(41, 'Forêt', 'Et depuis cette nuit, Dame Hulotte n’est plus jamais seule.', 'fade')], 'guard'),
];

// Les images du jeu, si elles sont là. « fond » garde l'ancien choix, pour compléter les jeux déjà créés.
const image = (sorte, n) => { const f = `images/lune-${sorte}-${String(n).padStart(2, '0')}.webp`; return fs.existsSync(new URL('../public/' + f, import.meta.url)) ? f : ''; };
let vues = 0;
cards.forEach((c, i) => { c.img = image('carte', i + 1); });
decks.forEach((d, i) => { const f = image('dos', i + 1); if (f) Object.assign(d, { fond: d.back, back: 'mine', backImg: f }); });
levels.forEach((l, i) => { l.img = image('adversaire', i + 1); const f = image('plateau', i + 1); if (f) Object.assign(l.board, { fond: l.board.bg, bg: 'mine', img: f }); l.cine.slides.forEach((d) => { d.img = image('cinematique', ++vues); }); });

const noms = { Feu: 'Braises', Forêt: 'Bois', Eau: 'Marée', Ombre: 'Nuit' };
const projet = { title: 'Qui a volé la Lune ?', cards, decks, levels, rules: { ...RULES, keep: false, net: false }, fams: FAMS.map((f) => ({ ...f, name: noms[f.id] || f.name })), kinds: KINDS, aff: AFF, fonts: { name: 'fredoka', text: 'inter' }, easy: true };
// Le jeu tel qu'il était avant : sert à mettre à jour les copies déjà créées sans toucher aux choix de l'auteur (lune-avant.json)
fs.writeFileSync(new URL('../public/modeles/lune.json', import.meta.url), JSON.stringify({ app: 'cartanima', version: 1, v: 4, projet }));
