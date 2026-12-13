// Journal V2 · écran 4 « Trésor et bilan » : consulter. Aucune quête ici.
// Prévision du mois (pièces d'or, écus, rubis) puis les 8 sections validées le 08/12.
'use strict';
V2.vues.tresor = (function () {
  var esc = V2.esc;

  function monnaie(ico, nom, val, sous) {
    return '<div class="monnaie"><div class="ico">' + ico + '</div><div class="val">' + val + '</div><div>' + nom + '</div><div class="sous">' + sous + '</div></div>';
  }
  function carte(titre, corps, petit) {
    return '<div class="carte"><h2 class="titre-section">' + titre + (petit ? ' <small>' + petit + '</small>' : '') + '</h2>' + corps + '</div>';
  }

  // Cercle de l'Observatoire : R1, R2 et volume d'affaires réalisé (vides tant que le back-office CGPI n'est pas branché)
  function cercle(r1, r2, vol) {
    var total = (r1 || 0) + (r2 || 0) + (vol ? 1 : 0), parts = [[r1, 'var(--rouge)'], [r2, 'var(--or)'], [vol ? 1 : 0, 'var(--vert)']];
    var svg = '<svg viewBox="0 0 42 42" width="120" height="120"><circle cx="21" cy="21" r="15.9" fill="none" stroke="var(--filet)" stroke-width="6"/>';
    var dep = 25;
    if (total) parts.forEach(function (p) {
      if (!p[0]) return; var pc = p[0] / total * 100;
      svg += '<circle cx="21" cy="21" r="15.9" fill="none" stroke="' + p[1] + '" stroke-width="6" stroke-dasharray="' + pc + ' ' + (100 - pc) + '" stroke-dashoffset="' + dep + '"/>';
      dep -= pc;
    });
    return svg + '</svg>';
  }

  function ecusson(xp) {
    return '<div class="ecusson"><svg viewBox="0 0 64 76"><path d="M32 2 L60 12 V38 C60 56 46 68 32 74 C18 68 4 56 4 38 V12 Z" fill="var(--bleu)" stroke="var(--or)" stroke-width="3"/>' +
      '<text x="32" y="45" text-anchor="middle" fill="#fff" font-family="Cinzel" font-size="17" font-weight="700">' + xp + '</text></svg>' +
      '<div><b>' + xp + ' XP</b><div class="discret">sur les 7 derniers jours</div></div></div>';
  }

  function afficher(D) {
    var el = V2.$('v-tresor'), P = (D.aventure || {}).poches || {}, J = D.jour || {}, S = J.semaine || {};
    var q = P.qonto || {}, tr = P.tresor || {}, bo = P.bourse || {}, ru = P.rubis || {};
    var xp = (D.xpJours || []).slice(-7).reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
    var h = '<div class="carte"><h2 class="titre-section">Prévision du mois <small>' + esc(P.nomMois || V2.MOIS[new Date().getMonth()]) + '</small></h2><div class="prevision">' +
      monnaie('🪙', 'Pièces d’or', V2.euros(tr.mois), 'gagnées ce mois · Trésor de l’Empire') +
      monnaie('⚜', 'Écus', V2.euros(bo.mois), 'reçus à titre perso ce mois') +
      monnaie('♦', 'Rubis', V2.euros(ru.mois), 'du mois') + '</div>' +
      '<p class="discret" style="margin:8px 0 0">Premier jet : « attendu / déjà reçu » sera séparé quand le script V2 lira Qonto et les écus.</p></div>';
    h += '<div class="grille-tresor"><div>';
    // 1. Ronde des bassins
    var min = S.minutes || 0, plaf = S.plafond || 360, pc = Math.min(100, Math.round(min / plaf * 100));
    h += carte('La Ronde des bassins', '<div class="discret">' + (Math.round(min / 6) / 10).toString().replace('.', ',') + ' h de cours particuliers sur ' + Math.round(plaf / 60) + ' h cette semaine</div>' +
      '<div class="jauge' + (pc >= 100 ? ' pleine' : '') + '"><i style="width:' + pc + '%"></i></div>' +
      '<div class="chiffres"><div><b>' + (S.nbCours || 0) + '</b>cours</div><div><b>' + (S.coursRestants || 0) + '</b>à venir</div><div><b>' + V2.euros(S.encaisse) + '</b>encaissé</div></div>');
    // 2. Livre de comptes du mois
    var fac = J.factures || [];
    h += carte('Le Livre de comptes du mois', '<div class="chiffres"><div><b>' + V2.euros(S.encaisse) + '</b>encaissé (semaine)</div><div><b>' + V2.euros(S.du) + '</b>pas encore payé</div></div>' +
      (fac.length ? '<table class="table-simple" style="margin-top:8px">' + fac.map(function (f) {
        return '<tr><td>' + esc(f.nom) + '</td><td>' + (f.nom === 'EL Sport' ? '<button class="bouton" data-facture="' + esc(f.nom) + '">Brouillon Qonto</button>' : V2.euros(f.du)) + '</td></tr>';
      }).join('') + '</table>' : ''));
    // 3. Créances
    var imp = J.impayes || [];
    h += carte('Les Créances', imp.length ? '<table class="table-simple">' + imp.map(function (c) { return '<tr><td>' + esc(c.nom) + '</td><td>' + V2.euros(c.du) + '</td></tr>'; }).join('') + '</table>'
      : '<p class="vide">Personne ne te doit rien.</p>', imp.length ? V2.euros(imp.reduce(function (a, c) { return a + c.du; }, 0)) : '');
    // 4. Salle du Trésor
    h += carte('La Salle du Trésor', '<div class="chiffres"><div><b>' + (q.solde !== undefined ? V2.euros(q.solde) : '–') + '</b>solde Qonto' + (q.le ? ' (' + esc(q.le) + ')' : '') + '</div>' +
      '<div><b>' + (P.virementsAVerifier || 0) + '</b>virement(s) à vérifier, hors solde</div></div>');
    h += '</div><div>';
    // 5. Bourse
    h += carte('La Bourse', '<div class="chiffres"><div><b>' + V2.euros(bo.mois) + '</b>écus du mois</div></div><p class="discret" style="margin:6px 0 0">Salaire SASU, campus, CAF, micro-entreprise à 70 %…</p>');
    // 6. Observatoire
    h += carte('L’Observatoire', '<div class="cercle">' + cercle(0, 0, 0) + '<div><div><span class="sceau c-observatoire">1</span> R1 de la semaine : –</div>' +
      '<div><span class="sceau" style="--sceau:var(--or)">2</span> R2 de la semaine : –</div><div><span class="sceau c-fete">€</span> Volume réalisé : –</div>' +
      '<p class="discret">Volume estimé : – (branché au back-office CGPI à Noël, adresse dans les Réglages)</p></div></div>');
    // 7. Répertoire
    var cl = D.clients || [];
    h += '<details class="carte"><summary><h2 class="titre-section">Le Répertoire <small>' + cl.length + ' fiches</small></h2></summary>' +
      '<table class="table-simple">' + cl.map(function (c) { return '<tr><td>' + esc(c.nom) + '</td><td><button class="bouton" data-fiche="' + esc(c.id) + '">Fiche</button></td></tr>'; }).join('') + '</table></details>';
    // 8. Écusson
    h += carte('L’Écusson', ecusson(xp));
    h += '</div></div>';
    el.innerHTML = h;
    el.querySelectorAll('[data-facture]').forEach(function (b) {
      b.onclick = function () {
        var d = new Date(), mois = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
        V2.ecrire('appBrouillonFacture', [b.dataset.facture, mois], 'brouillon demandé');
      };
    });
    el.querySelectorAll('[data-fiche]').forEach(function (b) {
      b.onclick = function () {
        if (V2.mode() === 'demo') { V2.toast('Démonstration : la fiche s’ouvrira depuis le Drive.'); return; }
        V2.appeler('appFicheClient', [b.dataset.fiche]).then(function (f) {
          var url = f && (f.url || f.lien || f.fiche);
          if (url) window.open(url, '_blank'); else V2.toast('Fiche de ' + (f && f.nom || 'ce client') + ' : lien pas encore disponible');
        }, function (e) { V2.toast('⚠️ ' + e.message); });
      };
    });
  }

  return { afficher: afficher, titre: 'Trésor et bilan', sousTitre: function () { return 'Les chiffres, sans quête'; } };
})();
