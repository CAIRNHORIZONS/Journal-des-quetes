# Le Grimoire des Nageurs (appli de suivi des nageurs) – V1 du 14/12/2026
Appli séparée du Journal. Tout est gardé sur l'appareil (aucune donnée de nageur dans ce dépôt). Coût 0 €.
Cahier des charges et historique : dépôt journal-source, `docs/cahiers-des-charges/11-suivi-nageurs.md` (+ Doc Drive « 11 – Appli de suivi des nageurs »).
- `donnees.js` : niveaux, nages, variantes, éducatifs, séances préconstruites (à modifier ici pour les changer « en dur »).
- `index.html` : écrans et logique, sections numérotées.
- `sw.js` : changer `CACHE` (nageurs-v1 → v2…) à chaque nouvelle version.

## V1 d (15/12/2026) : progression, inspirée des applis du commerce
- Compétences par niveau (liste dans `donnees.js` › COMPETENCES, modifiable dans Réglages) ; bouton 📜 dans Cours et Groupe ; passage de niveau proposé quand tout est coché.
- Sceaux (badges) calculés tout seuls (`donnees.js` › SCEAUX) ; records avec courbe et % de progrès ; objectifs de temps ; « Carte pour les parents » à copier.
- 🕰️ Horloge géante (plein écran, aiguille sur 60 s, compte à rebours « départ toutes les… » + bip) dans Cours et Groupe.
