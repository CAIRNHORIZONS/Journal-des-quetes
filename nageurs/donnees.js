/* Bord de bassin – données de départ (V1, 14/12/2026)
   Ce fichier ne contient AUCUNE donnée de nageur : seulement les listes de choix et les séances préconstruites.
   Pour ajouter une variante ou un niveau « en dur », c'est ici. Ce que Cairn ajoute dans l'appli est gardé sur la tablette. */

// Niveaux : ordre du plus faible au plus fort (volet 9 et 11 du cahier des charges, décidé 09/12 et 10/12)
const NIVEAUX = [
  { id: 'debutant',      nom: 'Débutant',      animal: 'Grenouille', emoji: '🐸', couleur: '#3f9d4b', abrege: false },
  { id: 'debrouille',    nom: 'Débrouillé',    animal: 'Loutre',     emoji: '🦦', couleur: '#2f6fc0', abrege: false },
  { id: 'intermediaire', nom: 'Intermédiaire', animal: 'Manchot',    emoji: '🐧', couleur: '#d9b21c', abrege: true },
  { id: 'confirme',      nom: 'Confirmé',      animal: 'Dauphin',    emoji: '🐬', couleur: '#e07a1f', abrege: true },
  { id: 'avance',        nom: 'Avancé',        animal: 'Orque',      emoji: '🐋', couleur: '#c0392b', abrege: true }
];

// Nages : « court » = écriture C/D/B/P/4N pour intermédiaire et plus (volet 9 §6)
const NAGES = [
  { id: 'crawl',    nom: 'crawl',    court: 'C' },
  { id: 'dos',      nom: 'dos',      court: 'D' },
  { id: 'brasse',   nom: 'brasse',   court: 'B' },
  { id: 'papillon', nom: 'papillon', court: 'P' },
  { id: '4n',       nom: '4 nages',  court: '4N' },
  { id: 'choix',    nom: 'nage au choix', court: 'NC' }
];

// Forme de l'exercice
const FORMES = [
  { id: 'complete', nom: 'Nage complète', texte: '' },
  { id: 'jambes',   nom: 'Jambes',        texte: 'jambes' },
  { id: 'bras',     nom: 'Bras seuls',    texte: 'bras seuls' },
  { id: 'unbras',   nom: 'Un bras',       texte: 'un bras' },
  { id: 'educatif', nom: 'Éducatif',      texte: '' },
  { id: 'coulees',  nom: 'Coulées',       texte: 'coulées' }
];

// Éducatifs proposés (on peut taper n'importe quoi d'autre)
const EDUCATIFS = ['rattrapé', 'semi-rattrapé', 'poings fermés', 'tête hors de l\'eau', 'pouce cuisse', 'touche épaule',
  '3 battements 1 bras', '6 battements sur le côté', 'la tête sort après la traction', '2 coups de jambes 1 coup de bras',
  'je tire, je respire, je pousse, je glisse', 'ondulations', 'godille'];

// Variantes : classées dans l'ordre recommandé le 14/12. « options » = il faut préciser (ex. position du pull-boy).
const VARIANTES = [
  { id: 'pullboy',   nom: 'Pull-boy',    options: ['entre les cuisses (haut)', 'aux genoux', 'aux chevilles (bas)'] },
  { id: 'palmes',    nom: 'Palmes',      options: ['longues', 'courtes'] },
  { id: 'plaquettes', nom: 'Plaquettes', options: [] },
  { id: 'planche',   nom: 'Planche',     options: ['bras tendus devant', 'sous le ventre', 'entre les jambes'] },
  { id: 'elastique', nom: 'Élastique',   options: ['aux chevilles', 'pieds attachés'] },
  { id: 'respi',     nom: 'Respiration', options: ['tous les 3 temps', 'tous les 5 temps', 'tous les 7 temps'] },
  { id: 'tuba',      nom: 'Tuba frontal', options: [] },
  { id: 'allure',    nom: 'Allure',      options: ['souple', 'tempo', 'vite', 'sprint'] }
];

const LONGUEURS_BASSIN = [
  { id: '25', nom: '25 m', m: 25 }, { id: '37.5', nom: '37,5 m', m: 37.5 },
  { id: '50', nom: '50 m', m: 50 }, { id: '50y', nom: '50 yards', m: 45.72 }
];

/* Séances préconstruites : reprises de la séance du 04/12/2026 (journal-source › outils/seances/seances/2026-12-04.json).
   p(distance, nage, forme, éducatif, variantes) fabrique une « partie » d'exercice. */
function p(d, nage, forme, educ, vars) { return { d: d, nage: nage, forme: forme || 'complete', educ: educ || '', vars: vars || {} }; }
function ex(bloc, reps, parties, recup, reussi, consigne, technique) {
  return { bloc: bloc, reps: reps, parties: parties, recup: recup, recupType: 'repos', reussi: reussi || '', consigne: consigne || '', technique: !!technique };
}

const SEANCES_DEPART = [
  {
    id: 's-2026-12-04-inter', titre: 'Brasse, 4 nages et crawl', niveau: 'intermediaire',
    objectif: 'En brasse : bien accrocher l\'eau avec les mains et sortir la tête au bon moment.',
    exercices: [
      ex('Échauffement', 1, [p(100, 'crawl'), p(100, 'dos'), p(100, 'brasse')], 15, 'Nager souple et régulier, sans s\'arrêter.', 'Nagez souple, on monte doucement en température.'),
      ex('Quatre nages', 3, [p(100, '4n')], 20, 'Les 4 nages dans l\'ordre, papillon propre sur 25 m.', 'Papillon court et propre : si ça casse, finissez en dérivé de brasse. En brasse et en papillon, on touche le mur à deux mains.'),
      ex('Endurance crawl', 3, [p(100, 'crawl')], 20, 'Même allure sur les 3, sans s\'accrocher.', 'Allure régulière. Respiration tous les 3 temps si vous pouvez.'),
      ex('Appui en brasse', 4, [p(50, 'brasse', 'bras', '', { pullboy: 'entre les cuisses (haut)' })], 20, 'Les mains accrochent l\'eau et tirent jusque sous les pectoraux, pas plus loin.', 'Mains un peu plus écartées que les épaules, coudes hauts : on s\'appuie sur l\'eau comme sur une table. On tire jusque sous les pectoraux, à hauteur du diaphragme, jamais jusqu\'au ventre.', true),
      ex('Bras et tête en brasse', 4, [p(25, 'brasse', 'educatif', 'la tête sort après la traction'), p(25, 'brasse')], 20, 'La tête sort juste après la traction des mains, et replonge dès qu\'elles repartent devant.', 'Les mains tirent d\'abord. La tête sort juste après, je respire. Les mains repartent devant : la tête replonge.', true),
      ex('Rythme de la brasse', 4, [p(50, 'brasse', 'educatif', 'je tire, je respire, je pousse, je glisse')], 20, 'Une glisse visible, bras devant, après chaque coup de jambes.', 'Je tire jusque sous les pectoraux, puis je respire ; je pousse des jambes ; je glisse 1 seconde, bras devant.', true),
      ex('Validation brasse', 1, [p(200, 'brasse')], 0, 'Chaque coup de bras fait avancer, la tête sort au bon moment.', 'On met tout ensemble : appui, tête, glisse. Sur un 25, comptez vos coups de bras et essayez d\'en faire un de moins.'),
      ex('Retour au calme', 1, [p(100, 'dos', 'complete', '', { allure: 'souple' })], 0, 'Nager lentement, bien allongé.', 'Très souple, on récupère.')
    ]
  },
  {
    id: 's-2026-12-04-debr', titre: 'Le bon rythme des bras en crawl', niveau: 'debrouille',
    objectif: 'En crawl, une main attend l\'autre devant. On alterne exercice et crawl complet pour sentir la différence.',
    exercices: [
      ex('Échauffement', 4, [p(25, 'crawl'), p(25, 'dos')], 20, 'Nager sans s\'arrêter, les yeux au plafond sur le dos.', 'Doucement, on s\'échauffe. Sur le dos, les yeux au plafond.'),
      ex('Crawl rattrapé', 3, [p(25, 'crawl', 'educatif', 'rattrapé'), p(50, 'crawl')], 20, 'Sur le 25, une main attend l\'autre devant. Sur le 50, je garde ce bras devant.', 'Une main reste devant et attend que l\'autre vienne la toucher : seulement là, elle part tirer.', true),
      ex('Crawl semi-rattrapé', 3, [p(25, 'crawl', 'educatif', 'semi-rattrapé'), p(50, 'crawl')], 20, 'Sur le 25, les mains se repoussent sans se toucher. Sur le 50, le même rythme.', 'Les mains ne se touchent plus : elles se repoussent comme deux aimants.', true),
      ex('Jambes avec planche', 4, [p(25, 'crawl', 'jambes', '', { planche: 'bras tendus devant' }), p(50, 'crawl')], 20, 'Jambes presque tendues, pieds souples, petites éclaboussures.', 'Les jambes partent de la hanche, genoux presque tendus, pieds en palmes. Posez la planche au bord, 50 crawl complet, reprenez-la pour le 25 suivant.'),
      ex('Pull-boy et crawl', 2, [p(50, 'crawl', 'complete', '', { pullboy: 'entre les cuisses (haut)' }), p(50, 'crawl')], 20, 'Le rythme des bras reste le même avec et sans pull-boy.', '50 avec le pull-boy entre les cuisses : ce sont les bras qui font avancer. 50 sans : on garde le même rythme des bras, les jambes reviennent doucement.'),
      ex('Validation', 1, [p(200, 'crawl')], 0, '200 m sans s\'accrocher, en gardant une main devant.', 'On garde le rythme du jour : une main attend devant. Si besoin, passez sur le dos sans vous arrêter.')
    ]
  }
];
