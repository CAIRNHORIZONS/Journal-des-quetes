/* Le Grimoire des Nageurs – données de départ (V1, 14/12/2026)
   Ce fichier ne contient AUCUNE donnée de nageur : seulement les listes de choix et les séances préconstruites.
   Pour ajouter une variante ou un niveau « en dur », c'est ici. Ce que Cairn ajoute dans l'appli est gardé sur la tablette. */

// Niveaux : ordre du plus faible au plus fort (volet 9 et 11 du cahier des charges, décidé 09/12 et 10/12)
const NIVEAUX = [
  { id: 'debutant',      nom: 'Débutant',      animal: 'Grenouille', emoji: '🐸', image: 'animaux/grenouille.svg', couleur: '#3f9d4b', abrege: false },
  { id: 'debrouille',    nom: 'Débrouillé',    animal: 'Loutre',     emoji: '🦦', image: 'animaux/loutre.svg', couleur: '#2f6fc0', abrege: false },
  { id: 'intermediaire', nom: 'Intermédiaire', animal: 'Manchot',    emoji: '🐧', image: 'animaux/manchot.svg', couleur: '#d9b21c', abrege: true },
  { id: 'confirme',      nom: 'Confirmé',      animal: 'Dauphin',    emoji: '🐬', image: 'animaux/dauphin.svg', couleur: '#e07a1f', abrege: true },
  { id: 'avance',        nom: 'Avancé',        animal: 'Orque',      emoji: '🐋', image: 'animaux/orque.svg', couleur: '#c0392b', abrege: true }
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

/* ARBRE DE DÉCISION d'un exercice (demandé par Cairn le 14/12 : le moins de clics possible).
   Ordre : distance → nage → forme (par défaut nage complète, sans matériel) → précision → matériel en plus → allure.
   « prec » = ce qu'on propose dans le menu suivant quand on choisit cette forme (le matériel contraint l'exercice).
   « plus » = matériel qu'on peut ajouter (vide = pas de menu). Pour ajouter un choix : l'écrire ici. */
const FORMES = [
  { id: 'complete', nom: 'Nage complète', texte: '', prec: [], plus: [] },
  { id: 'jambes', nom: 'Jambes', texte: 'jambes',
    prec: ['avec planche, bras tendus', 'planche en opposition', 'sans planche, bras devant', 'sans planche, bras le long', 'sur le dos', 'sur le côté', 'verticales (rétropédalage)'],
    plus: ['palmes courtes', 'palmes longues'] },
  { id: 'bras', nom: 'Bras seuls', texte: 'bras',
    prec: ['pull-boy entre les cuisses (haut)', 'pull-boy aux genoux', 'pull-boy aux chevilles (bas)', 'élastique aux chevilles', 'pieds attachés', 'pull-boy + élastique'],
    plus: ['plaquettes', 'tuba frontal', 'plaquettes + tuba'] },
  { id: 'unbras', nom: 'Un bras', texte: 'un bras',
    prec: ['bras droit', 'bras gauche', 'alterné (droit puis gauche)', 'autre bras devant', 'autre bras le long du corps'],
    plus: ['palmes courtes', 'pull-boy', 'tuba frontal'] },
  { id: 'educatif', nom: 'Éducatif', texte: '', prec: 'EDUCATIFS', plus: ['palmes courtes', 'tuba frontal', 'planche', 'pull-boy'] },
  { id: 'coulees', nom: 'Coulées', texte: 'coulées', prec: ['ventrales', 'dorsales', 'latérales'], plus: ['palmes courtes', 'palmes longues'] }
];

// Éducatifs proposés selon la nage (menu « précision » de la forme Éducatif). « Autre… » permet d'écrire le sien.
const EDUCATIFS = {
  crawl: ['rattrapé', 'semi-rattrapé', 'poings fermés', 'pouce-cuisse', 'touche épaule', '3 battements 1 bras', '6 battements sur le côté', 'tête hors de l\'eau', 'respiration tous les 3 temps', 'respiration tous les 5 temps', 'respiration tous les 7 temps'],
  dos: ['double bras', 'épaule hors de l\'eau', 'verre sur le front', '3 temps d\'arrêt bras en haut', '1 bras, autre bras le long'],
  brasse: ['la tête sort après la traction', 'je tire, je respire, je pousse, je glisse', '2 coups de jambes 1 coup de bras', 'glisse 2 secondes', 'bras brasse, jambes crawl', 'bras brasse, jambes papillon'],
  papillon: ['1 bras', '2 ondulations 1 bras', 'ondulations bras devant', '3 droit 3 gauche 3 complets'],
  '4n': ['enchaînement des virages', 'coulées à chaque mur'],
  choix: ['nage au choix']
};

// Allure (menu commun à toutes les formes)
const ALLURES = ['souple', 'tempo', 'vite', 'sprint', 'progressif', 'dégressif'];

// Distances du menu (« Autre… » pour taper n'importe quelle distance, ex. 1005)
const DISTANCES = [25, 50, 75, 100, 150, 200, 300, 400, 500, 600, 800, 1000, 1500];
const RECUPS = [0, 10, 15, 20, 30, 45, 60, 90, 120];
const DEPARTS = [45, 60, 75, 90, 105, 120, 150, 180];

const LONGUEURS_BASSIN = [
  { id: '25', nom: '25 m', m: 25 }, { id: '37.5', nom: '37,5 m', m: 37.5 },
  { id: '50', nom: '50 m', m: 50 }, { id: '25y', nom: '25 yards', m: 22.86 }, { id: '50y', nom: '50 yards', m: 45.72 }
];
// Calories : estimation GROSSIÈRE (environ 250 kcal par km nagé pour un adulte à allure modérée). Ce n'est pas une mesure.
const KCAL_PAR_KM = 250;

/* Séances préconstruites : reprises de la séance du 04/12/2026 (journal-source › outils/seances/seances/2026-12-04.json).
   p(distance, nage, forme, éducatif, variantes) fabrique une « partie » d'exercice. */
function p(d, nage, forme, prec, plus, allure) { return { d: d, nage: nage, forme: forme || 'complete', prec: prec || '', plus: plus || '', allure: allure || '', note: '' }; }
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
      ex('Appui en brasse', 4, [p(50, 'brasse', 'bras', 'pull-boy entre les cuisses (haut)')], 20, 'Les mains accrochent l\'eau et tirent jusque sous les pectoraux, pas plus loin.', 'Mains un peu plus écartées que les épaules, coudes hauts : on s\'appuie sur l\'eau comme sur une table. On tire jusque sous les pectoraux, à hauteur du diaphragme, jamais jusqu\'au ventre.', true),
      ex('Bras et tête en brasse', 4, [p(25, 'brasse', 'educatif', 'la tête sort après la traction'), p(25, 'brasse')], 20, 'La tête sort juste après la traction des mains, et replonge dès qu\'elles repartent devant.', 'Les mains tirent d\'abord. La tête sort juste après, je respire. Les mains repartent devant : la tête replonge.', true),
      ex('Rythme de la brasse', 4, [p(50, 'brasse', 'educatif', 'je tire, je respire, je pousse, je glisse')], 20, 'Une glisse visible, bras devant, après chaque coup de jambes.', 'Je tire jusque sous les pectoraux, puis je respire ; je pousse des jambes ; je glisse 1 seconde, bras devant.', true),
      ex('Validation brasse', 1, [p(200, 'brasse')], 0, 'Chaque coup de bras fait avancer, la tête sort au bon moment.', 'On met tout ensemble : appui, tête, glisse. Sur un 25, comptez vos coups de bras et essayez d\'en faire un de moins.'),
      ex('Retour au calme', 1, [p(100, 'dos', 'complete', '', '', 'souple')], 0, 'Nager lentement, bien allongé.', 'Très souple, on récupère.')
    ]
  },
  {
    id: 's-2026-12-04-debr', titre: 'Le bon rythme des bras en crawl', niveau: 'debrouille',
    objectif: 'En crawl, une main attend l\'autre devant. On alterne exercice et crawl complet pour sentir la différence.',
    exercices: [
      ex('Échauffement', 4, [p(25, 'crawl'), p(25, 'dos')], 20, 'Nager sans s\'arrêter, les yeux au plafond sur le dos.', 'Doucement, on s\'échauffe. Sur le dos, les yeux au plafond.'),
      ex('Crawl rattrapé', 3, [p(25, 'crawl', 'educatif', 'rattrapé'), p(50, 'crawl')], 20, 'Sur le 25, une main attend l\'autre devant. Sur le 50, je garde ce bras devant.', 'Une main reste devant et attend que l\'autre vienne la toucher : seulement là, elle part tirer.', true),
      ex('Crawl semi-rattrapé', 3, [p(25, 'crawl', 'educatif', 'semi-rattrapé'), p(50, 'crawl')], 20, 'Sur le 25, les mains se repoussent sans se toucher. Sur le 50, le même rythme.', 'Les mains ne se touchent plus : elles se repoussent comme deux aimants.', true),
      ex('Jambes avec planche', 4, [p(25, 'crawl', 'jambes', 'avec planche, bras tendus'), p(50, 'crawl')], 20, 'Jambes presque tendues, pieds souples, petites éclaboussures.', 'Les jambes partent de la hanche, genoux presque tendus, pieds en palmes. Posez la planche au bord, 50 crawl complet, reprenez-la pour le 25 suivant.'),
      ex('Pull-boy et crawl', 2, [p(50, 'crawl', 'bras', 'pull-boy entre les cuisses (haut)'), p(50, 'crawl')], 20, 'Le rythme des bras reste le même avec et sans pull-boy.', '50 avec le pull-boy entre les cuisses : ce sont les bras qui font avancer. 50 sans : on garde le même rythme des bras, les jambes reviennent doucement.'),
      ex('Validation', 1, [p(200, 'crawl')], 0, '200 m sans s\'accrocher, en gardant une main devant.', 'On garde le rythme du jour : une main attend devant. Si besoin, passez sur le dos sans vous arrêter.')
    ]
  }
];

/* ============================================================
   PROGRESSION (V1 d, 15/12/2026) – idées reprises des applis du commerce
   (Jackrabbit Swim, Classcard, Aqua-Tots : grille de compétences par niveau ; Swim-Warrior, Aqua-Tots : badges ;
    Swimmetry, LaneVault : records et courbe de progression ; Swimnerd : objectifs chiffrés).
   ============================================================ */

/* COMPÉTENCES par niveau : PROPOSITION de Claude, À VALIDER par Cairn (inspirée du Sauv'nage et des grilles des écoles de natation).
   Quand toutes les compétences d'un niveau sont cochées, l'appli propose de passer au niveau suivant (Cairn confirme).
   Pour changer la liste : Réglages › Compétences dans l'appli (gardé sur la tablette), ou ici « en dur ». */
const COMPETENCES = {
  debutant: [
    'Entrer dans l\'eau seul, sans aide',
    'Mettre la tête sous l\'eau et souffler (bulles)',
    'Flotter sur le ventre 5 s (étoile)',
    'Flotter sur le dos 5 s',
    'Se laisser remonter en boule',
    'Coulée ventrale de 3 m',
    'Jambes avec planche sur 15 m',
    'Se déplacer 10 m sans appui ni matériel'
  ],
  debrouille: [
    'Sauter en grande profondeur et remonter seul',
    'Récupérer un objet au fond (1,80 m)',
    'Surplace 30 s',
    'Coulée ventrale de 5 m',
    '25 m crawl, respiration sur le côté',
    '25 m dos sans s\'arrêter',
    '25 m brasse avec la glisse',
    'Plonger depuis le bord'
  ],
  intermediaire: [
    '50 m crawl, respiration tous les 3 temps',
    '50 m dos régulier',
    '50 m brasse coordonnée (tirer, respirer, pousser, glisser)',
    '25 m ondulations papillon',
    'Virage culbute en crawl',
    'Plongeon de départ + coulée',
    '100 m 4 nages',
    '200 m crawl sans s\'arrêter'
  ],
  confirme: [
    '25 m papillon complet',
    'Virages réglementaires des 4 nages',
    'Coulées de 10 m',
    '200 m 4 nages',
    '400 m crawl sans s\'arrêter',
    'Tenir un départ toutes les… sur 8 x 50',
    'Compter ses coups de bras et les garder sur 100 m'
  ],
  avance: [
    '50 m papillon complet',
    'Coulées de 15 m',
    '800 m crawl sans s\'arrêter',
    '10 x 100 à allure régulière (± 2 s)',
    'Départ et relais réglementaires',
    'Construire seul son échauffement'
  ]
};

/* SCEAUX (badges) : gagnés tout seuls à partir de ce qui est noté dans l'appli. Rien à cocher.
   Pour changer un seuil (ex. 5 km) : modifier « seuil » ici. */
const SCEAUX = [
  { id: 'premier-chrono', emoji: '🕯️', nom: 'Première flamme', texte: 'Premier chrono gardé' },
  { id: 'record',         emoji: '🏅', nom: 'Briseur de record', texte: 'A battu son propre record' },
  { id: 'objectif',       emoji: '🎯', nom: 'Quête accomplie', texte: 'A atteint un objectif de temps' },
  { id: 'grimoire',       emoji: '📜', nom: 'Grimoire complet', texte: 'Toutes les compétences d\'un niveau' },
  { id: 'metamorphose',   emoji: '🦋', nom: 'Métamorphose', texte: 'Est passé au niveau supérieur' },
  { id: 'fidele',         emoji: '🛡️', nom: 'Fidèle au bassin', texte: '10 séances notées', seuil: 10 },
  { id: 'km1',            emoji: '💧', nom: 'Le Ruisseau', texte: '1 km nagé au total', seuil: 1000 },
  { id: 'km5',            emoji: '🌊', nom: 'La Rivière', texte: '5 km nagés au total', seuil: 5000 },
  { id: 'km20',           emoji: '🏞️', nom: 'Le Lac', texte: '20 km nagés au total', seuil: 20000 },
  { id: 'km50',           emoji: '🌌', nom: 'L\'Océan', texte: '50 km nagés au total', seuil: 50000 }
];
