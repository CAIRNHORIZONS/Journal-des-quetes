// Journal V2 · données inventées pour la démonstration (même forme que les vraies données du script).
'use strict';
V2.donneesDemo = function () {
  var a = V2.aujourdhui(), j = function (n) { return V2.iso(V2.plusJours(a, n)); };
  var court = function (n) { return V2.dateCourte(j(n)); };
  var t = function (n, section, tache, deb, ech, notes) {
    return { n: n, section: section, tache: tache, notes: notes || '', debutIso: deb === null ? '' : j(deb), echeanceIso: ech === null ? '' : j(ech),
      debut: deb === null ? '' : court(deb), echeance: ech === null ? '' : court(ech), retard: ech !== null && ech < 0, aujourdhui: ech === 0, aVenir: deb !== null && deb > 0, choix: [] };
  };
  var mois = V2.iso(a).slice(0, 7);
  return {
    maj: new Date().toTimeString().slice(0, 5), demo: true,
    taches: [
      t(57, 'L\'Intendance du royaume', 'Déposer les pièces comptables du mois dans le Drive', -10, -2),
      t(102, 'L\'Intendance du royaume', 'Envoyer à la CAF le document manquant', -2, 0),
      t(267, 'Les Horizons ouverts', 'Appeler le service pour le passage en société', -1, 1, 'Étapes : 1) préparer le Kbis ; 2) appeler ; 3) noter la réponse'),
      t(64, 'L\'Intendance du royaume', 'Déposer le chèque à la banque', 0, 3),
      t(49, 'L\'Intendance du royaume', 'Facturer un client régulier (septembre à décembre)', 2, 5),
      t(204, 'Les Horizons ouverts', 'Écrire mon parcours pour le site', 6, 7),
      t(58, 'La Diligence', 'Nettoyer la voiture', 1, 18),
      t(89, 'La Taverne des amis', 'Revoir un ami à son retour de voyage', 19, 25),
      t(318, 'L\'Intendance du royaume', 'Prendre un VPN si besoin', null, null)
    ],
    sms: [
      { ligne: 12, ref: 'CP41', statut: 'À valider', libelle: 'Réponse libre', dest: 'Camille (maman de Léo)', tel: '06 00 00 00 01',
        texte: 'Bonjour, pas de souci pour décaler le cours de Léo à samedi 11 h aux Dauphins. Bonne journée !', fenetre: true },
      { ligne: 13, ref: 'CP42', statut: 'À valider', libelle: 'Rappel de paiement', dest: 'Nina', tel: '06 00 00 00 02',
        texte: 'Bonjour Nina, petit rappel pour le cours du 8/12 (30 €), par virement instantané. Merci !', fenetre: true },
      { ligne: 14, ref: 'BAS7', statut: 'À valider', libelle: 'Poche des bassins', dest: 'Dominique', tel: '06 00 00 00 03',
        texte: 'Bonjour, pour la semaine prochaine : mar. 18 h Dauphins, sam. 11 h Bulle d\'O. Merci !', fenetre: true },
      { ligne: 15, ref: 'CP43', statut: 'Prêt', libelle: 'Rappel de cours', dest: 'Tom', tel: '06 00 00 00 04', texte: 'Rappel : cours demain 17 h 30.', envoyer: court(1) + ' à 09:00', fenetre: true }
    ],
    resas: [{ ref: 'CP44', statut: 'À valider', piscine: 'Bulle d\'O', quand: court(4) + ' 10h00', duree: 45, tarif: 35, paiement: 'Carte', nageurs: 'Adulte, débutant', contact: 'Sophie', tel: '06 00 00 00 05', remarque: 'Peur de l\'eau' }],
    presages: [
      { id: 'P1', source: 'mail', contact: 'Club de plongée', extrait: 'Seriez-vous disponible pour une séance d\'initiation en janvier ?', evenement: 'Initiation au club', date: j(9), debut: '18:00', fin: '19:30', chapitre: 'Le Royaume des 7 mers', missive: 'Bonjour, avec plaisir…' },
      { id: 'P2', source: 'sms', contact: 'Diane', extrait: 'On peut se voir pour faire le point sur le PER ?', evenement: 'R2 Diane', date: j(5), debut: '14:00', fin: '15:00', chapitre: 'Les Horizons ouverts' }
    ],
    jour: {
      agenda: [
        { jour: 'auj', debut: '07:00', fin: '08:00', titre: 'CP Léo, Bulle d\'O', lieu: 'Bulle d\'O' },
        { jour: 'auj', debut: '12:00', fin: '13:30', titre: 'Piscine du campus', lieu: 'Campus' },
        { jour: 'dem', debut: '09:30', fin: '10:30', titre: 'R1 Fanny', lieu: 'Visio' },
        { jour: 'dem', debut: '17:30', fin: '18:15', titre: 'CP Tom, Les Dauphins', lieu: 'Les Dauphins' },
        { jour: 'dem', journee: true, debut: '', titre: 'Anniversaire de Théa' }
      ],
      semaine: { minutes: 255, plafond: 360, encaisse: 210, nbCours: 6, coursRestants: 2, resasSite: 1, du: 95 },
      impayes: [{ id: 'C012', nom: 'Nina', du: 30 }, { id: 'C020', nom: 'Camille', du: 65 }],
      factures: [{ id: 'C003', nom: 'EL Sport', du: 0, structure: true }]
    },
    aventure: {
      quetes: [
        { cle: 'EV1', titre: 'CP Léo, Bulle d\'O', jour: j(0), debut: '07:00', fin: '08:00', lieu: 'Bulle d\'O', type: 'cours', montant: 35, fait: true },
        { cle: 'EV2', titre: 'Piscine du campus', jour: j(0), debut: '12:00', fin: '13:30', lieu: 'Campus', type: 'campus', montant: 27, fait: false },
        { cle: 'EV3', titre: 'Sentinelle des Alpes, Dauphins', jour: j(0), debut: '18:00', fin: '19:00', lieu: 'Les Dauphins', type: 'sentinelle', montant: 40, fait: false },
        { cle: 'EV4', titre: 'Combat : Haut du corps (Salle d\'arme)', jour: j(0), debut: '20:00', fin: '21:00', type: 'salle', montant: null, fait: false }
      ],
      habitudes: [
        { nom: 'Boire un grand verre d\'eau', moment: 'Aube', icone: '💧' }, { nom: 'Relire les quêtes du jour', moment: 'Aube', icone: '📜' },
        { nom: 'Préparer le sac', moment: 'Aube', icone: '🎒' }, { nom: 'Étirements', moment: 'Crépuscule', icone: '🧘' },
        { nom: 'Préparer la journée de demain', moment: 'Crépuscule', icone: '🕯' }, { nom: 'Pas de téléphone dans le lit', moment: 'Crépuscule', icone: '🌙' }
      ],
      coches: { 'Boire un grand verre d\'eau': [j(0)] },
      poches: { qonto: { solde: 4210.55, le: new Date().toTimeString().slice(0, 5) }, virementsAVerifier: 2,
        tresor: { mois: 1830, total: 1830 }, bourse: { mois: 1120, ecus: 1120 }, rubis: { mois: 90, total: 90 } }
    },
    xpJours: [40, 65, 30, 80, 55, 20, 45],
    clients: [{ id: 'C012', nom: 'Nina' }, { id: 'C020', nom: 'Camille (Léo)' }, { id: 'C031', nom: 'Tom' }, { id: 'C044', nom: 'Sophie' }],
    moisFacture: mois
  };
};
