// Journal V2 · écran 3 « La Volière » (le courrier) : décider.
// Présage du jour, missives à lire / modifier / « Demander pour envoyer », réservations en ligne, poches de Dominique repliées.
'use strict';
V2.vues.voliere = (function () {
  var esc = V2.esc;

  function estPoche(m) { return /bassin|poche/i.test(m.libelle || '') || /^Dominique/i.test(m.dest || ''); }
  function aTraiter(D) {
    var sms = (D.sms || []).filter(function (m) { return ['À valider', 'Erreur'].indexOf(m.statut) !== -1 && m.fenetre !== false; });
    return { missives: sms.filter(function (m) { return !estPoche(m); }), poches: sms.filter(estPoche),
      resas: D.resas || [], presages: (D.presages || []).filter(function (p) { return p.statut !== 'Propositions en cours'; }) };
  }
  function compte(D) { var a = aTraiter(D); return a.missives.length + a.poches.length + a.resas.length + a.presages.length; }

  function missive(m) {
    return '<div class="missive" data-ligne="' + esc(m.ligne) + '"><div class="entete-missive"><span><b>' + esc(m.dest) + '</b> · ' + esc(m.libelle) + '</span>' +
      '<span>' + (m.statut === 'Erreur' ? '<span style="color:var(--rouge)">⚠ ' + esc(m.erreur || 'erreur d’envoi') + '</span>' : 'SMS ' + esc(m.tel)) + '</span></div>' +
      '<textarea>' + esc(m.texte) + '</textarea>' +
      '<div class="actions"><button class="bouton plein" data-envoyer>Demander pour envoyer</button><button class="bouton" data-jeter>Jeter</button></div></div>';
  }

  function presage(p) {
    var quand = p.date ? V2.dateCourte(p.date) + (p.debut ? ' ' + p.debut : '') : '';
    return '<div class="presage-ligne" data-id="' + esc(p.id) + '"><div>' + V2.sceau(V2.chapitreDe(p.chapitre || p.cadre)) + ' <b>' + esc(p.evenement || p.objet || 'Message de ' + p.contact) + '</b>' +
      (quand ? ' · ' + esc(quand) : '') + '</div>' +
      '<div class="extrait">' + esc(p.contact) + (p.source ? ' (' + esc(p.source) + ')' : '') + ' : « ' + esc(String(p.extrait || '').slice(0, 220)) + ' »</div>' +
      '<div class="actions">' + (p.date ? '<button class="bouton bleu" data-p="graphite">Poser le créneau</button>' : '') +
      '<button class="bouton" data-p="quete">Créer la tâche</button><button class="bouton" data-p="ignorer">Ignorer</button></div></div>';
  }

  function resa(r) {
    return '<div class="missive" data-ref="' + esc(r.ref) + '"><div class="entete-missive"><span><b>' + esc(r.contact) + '</b> · ' + esc(r.ref) + '</span><span>' + esc(r.piscine) + '</span></div>' +
      '<p style="margin:4px 0">' + esc(r.quand) + ' · ' + esc(r.duree) + ' min · ' + V2.euros(r.tarif) + ' (' + esc(r.paiement) + ')<br><span class="discret">' + esc(r.nageurs) +
      (r.remarque ? ' · ' + esc(r.remarque) : '') + '</span></p>' +
      '<div class="actions"><button class="bouton plein" data-resa="ok">Accepter</button><button class="bouton rouge" data-resa="non">Refuser</button></div></div>';
  }

  function afficher(D) {
    var el = V2.$('v-voliere'), a = aTraiter(D);
    var prets = (D.sms || []).filter(function (m) { return m.statut === 'Prêt'; });
    var h = '<div class="colonnes"><div>';
    h += '<div class="carte"><h2 class="titre-section">Missives à valider <small>' + a.missives.length + '</small></h2>' +
      (a.missives.length ? a.missives.map(missive).join('') : '<p class="vide">Aucune missive en attente.</p>') + '</div>';
    if (a.resas.length) h += '<div class="carte"><h2 class="titre-section">Réservations en ligne <small>' + a.resas.length + '</small></h2>' + a.resas.map(resa).join('') + '</div>';
    if (a.poches.length) h += '<details class="carte"><summary><h2 class="titre-section">Poches de Dominique (bassins) <small>' + a.poches.length + '</small></h2></summary>' + a.poches.map(missive).join('') + '</details>';
    h += '</div><div>';
    h += '<div class="carte"><h2 class="titre-section">Présage du jour <small>' + a.presages.length + ' ligne' + (a.presages.length > 1 ? 's' : '') + '</small></h2>' +
      (a.presages.length ? a.presages.map(presage).join('') : '<p class="vide">L’Oracle n’a rien à signaler.</p>') + '</div>';
    if (prets.length) h += '<details class="carte"><summary><h2 class="titre-section">Partent bientôt tout seuls <small>' + prets.length + '</small></h2></summary>' +
      '<table class="table-simple">' + prets.map(function (m) { return '<tr><td>' + esc(m.dest) + ' · ' + esc(m.libelle) + '</td><td>' + esc(m.envoyer || 'bientôt') + '</td></tr>'; }).join('') + '</table></details>';
    h += '<p class="discret">Règle d’envoi : un message natation issu d’un modèle validé part seul ; une réponse libre écrite par l’IA attend ici ; le CGPI reste en brouillon.</p>';
    h += '</div></div>';
    el.innerHTML = h;
    brancher(D, el);
  }

  function brancher(D, el) {
    el.querySelectorAll('.missive[data-ligne]').forEach(function (bloc) {
      var m = (D.sms || []).filter(function (x) { return String(x.ligne) === bloc.dataset.ligne; })[0];
      if (!m) return;
      bloc.querySelector('[data-envoyer]').onclick = function () {
        var texte = bloc.querySelector('textarea').value;
        m.statut = 'Prêt'; m.texte = texte; V2.son('valider'); V2.cachet('✉'); V2.afficherTout();
        V2.ecrire('appStatutSMS', [m.ligne, m.ref, 'Prêt', texte], 'missive confiée au pigeon');
      };
      bloc.querySelector('[data-jeter]').onclick = function () {
        m.statut = 'Ignoré'; V2.son('supprimer'); V2.afficherTout();
        V2.ecrire('appStatutSMS', [m.ligne, m.ref, 'Ignoré', null], 'missive jetée');
      };
    });
    el.querySelectorAll('.missive[data-ref]').forEach(function (bloc) {
      bloc.querySelectorAll('[data-resa]').forEach(function (b) {
        b.onclick = function () {
          var ref = bloc.dataset.ref, act = b.dataset.resa;
          D.resas = (D.resas || []).filter(function (r) { return r.ref !== ref; });
          V2.son(act === 'ok' ? 'valider' : 'supprimer'); if (act === 'ok') V2.cachet('✓'); V2.afficherTout();
          V2.ecrire('appReservation', [ref, act], act === 'ok' ? 'réservation acceptée' : 'réservation refusée');
        };
      });
    });
    el.querySelectorAll('.presage-ligne').forEach(function (bloc) {
      bloc.querySelectorAll('[data-p]').forEach(function (b) {
        b.onclick = function () {
          var id = bloc.dataset.id, act = b.dataset.p;
          D.presages = (D.presages || []).filter(function (p) { return p.id !== id; });
          V2.son(act === 'ignorer' ? 'supprimer' : 'ajouter'); V2.afficherTout();
          V2.ecrire('appPresage', [id, act, {}], { graphite: 'créneau posé', quete: 'tâche créée', ignorer: 'présage ignoré' }[act]);
        };
      });
    });
  }

  return { afficher: afficher, compte: compte, titre: 'La Volière', sousTitre: function () { return 'Missives, réservations et présage du jour'; } };
})();
