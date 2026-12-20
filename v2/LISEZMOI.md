# Journal des quêtes V2 – premier jet (13/12/2026)

Référence : le cahier des charges V2 (Claude Docs « Journal des quêtes V2 – cahier des charges »), qui sert aussi d'historique.

Adresse une fois en ligne : https://cairnhorizons.github.io/Journal-des-quetes/v2/ (n'affecte pas le Journal actuel, à la racine).

| Fichier | Rôle |
|---|---|
| `index.html` | Coquille : en-tête, 4 onglets, fenêtres |
| `v2.css` | Le seul style : parchemin, sceaux de couleur, jour/nuit, tablette (2 colonnes dès 820 px) |
| `js/commun.js` | Outils : dates, 5 chapitres (et rangement des anciennes sections), son, cachet, gestes |
| `js/pont.js` | Lien avec le script Google actuel ; modes démonstration / essai (rien n'est écrit) / réel |
| `js/demo.js` | Données inventées |
| `js/aujourdhui.js`, `js/plan.js`, `js/voliere.js`, `js/tresor.js` | Un fichier par écran |
| `js/app.js` | Onglets, chargement, réglages |
| `sw.js` | Cache de l'appli (`v2-N` : augmenter N à chaque changement) |

Règles : 400 lignes au plus par fichier ; on remplace une fonction à sa place, on n'empile pas de retouches.
Ce premier jet lit le script actuel (`appDonnees`) et, depuis le 13/12, `appAgendaV2`, `appContactV2`, `appMissiveV2` (`drivecode/v2_part.js` de journal-source). Si ces fonctions ne sont pas encore publiées, l'appli se contente d'aujourd'hui et demain. Les scripts V2 séparés par domaine viendront ensuite.

Fresques de fond : déposer `fresques/jour.jpg`, `plan.jpg`, `voliere.jpg`, `tresor.jpg` et les brancher dans `v2.css` (`--fresque-…`).

## Historique
- 16/12/2026 : ouverture instantanée (l'appli démarre sur sa copie, `sw.js` v2-8 ; l'agenda de 14 jours est gardé sur l'appareil, donc les quêtes du jour s'affichent tout de suite le matin, puis se mettent à jour en fond ; données et agenda demandés en même temps). « Table rase » remplacée par la carte repliable « Quêtes en retard » (quêtes cochables / glissables, mention « en retard · échéance », bouton « Faire table rase » dessous, état replié gardé).
- 16/12/2026 (2) : lecture rapide. L'appli demande au script deux paquets préparés d'avance (`appLegerV2` à chaque ouverture : quêtes du jour, to-do, Volière, courses ; `appCompletV2` une fois par jour ou avec ↻ : Trésor et bilan). Sans ces fonctions (script pas encore publié), retour à `appDonnees`. Carte « 🧺 Courses » (Wish list) : une sous-section repliable par catégorie, cocher = coché dans la Wish list (`appCocherCourseV2`). Relecture au retour dans l'appli après 2 min (au lieu de 10), sans remonter en haut de l'écran. `sw.js` v2-9.
- 20/12/2026 : santé des automatismes. À chaque ouverture, l'appli demande au script l'heure du dernier passage de « Tout synchroniser » (`appAutomatismesV2`, journal-source `drivecode/passage_part.js`) et la garde sur l'appareil. Plus de 24 h → quête rouge « Automatismes arrêtés » en tête des quêtes du jour (pas à cocher, disparaît quand le script repart), avec le geste pour relancer et le lien de la notice « Si ça casse ». Si le script ne répond plus du tout, la dernière heure gardée suffit. Tant que le script n'est pas publié : aucune alerte. `sw.js` v2-10. Cahier : journal-source `docs/cahiers-des-charges/12b-sante-automatismes.md`.
- 20/12/2026 (2) : bouton « 🔧 Relancer maintenant » dans la quête rouge (demande de Cairn, téléphone ou tablette) : le script réinstalle ses déclencheurs (`appRelancerAutomatismesV2`) ; s'il ne répond plus, l'aide s'affiche avec « Ouvrir le script » (éditeur Apps Script : choisir installerDeclencheurs, Exécuter, accepter l'autorisation). `sw.js` v2-11.
