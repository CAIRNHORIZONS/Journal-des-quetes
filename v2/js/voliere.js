// Journal V2 · écran 3 « La Volière » (le courrier) : décider.
// Présage du jour, missives à lire / modifier / « Demander pour envoyer », réservations en ligne, poches de Dominique repliées.
'use strict';
V2.vues.voliere = (function () {
  var esc = V2.esc;

  function estPoche(m) { return /bassin|poche/i.test(m.libelle || '') || /^Dominique/i.test(m.dest || ''); }
  function aTraiter(D) {
    var sms = (D.sms || []).filter(function (m) { return ['À valider', 'Erreur'].indexOf(m.statut) !== -1 && m.fenetre !== false; });
    var pres = (D.presages || []).filter(function (p) { return p.statut !== 'Propositions en cours'; });
    // présages qui portent une réponse prête (mail ou SMS) = missives à valider, comme les SMS du script
    var repPres = pres.filter(function (p) { return String(p.missive || '').trim() && (p.fil || p.email || p.tel); });
    return { missives: sms.filter(function (m) { return !estPoche(m); }), poches: sms.filter(estPoche), reponses: repPres, annivs: anniversaires(D),
      resas: D.resas || [], presages: pres.filter(function (p) { return repPres.indexOf(p) === -1; }) };
  }
  // Anniversaires d'aujourd'hui et demain : un brouillon prêt à personnaliser (jamais d'envoi automatique)
  function anniversaires(D) {
    var a = V2.aujourdhui(), out = [], vus = {};
    [0, 1].forEach(function (n) {
      var k = V2.iso(V2.plusJours(a, n)), evs = V2.evenementsDu(k) || [];
      evs.forEach(function (e) {
        var m = String(e.titre).match(/anniv\w*\s+(?:de\s+|d['’]\s*)?([A-Za-zÀ-ÿ'’ -]+)/i);
        if (!m || vus[k + e.titre]) return; vus[k + e.titre] = 1;
        var nom = m[1].trim(), prenom = nom.split(' ')[0].replace(/^./, function (c) { return c.toUpperCase(); });
        var ref = 'ANNIV_' + k + '_' + prenom.replace(/[^A-Za-z]/g, '');
        if ((D.annivFaits || {})[ref]) return;
        out.push({ ref: ref, nom: nom, prenom: prenom, jour: k, demain: n === 1, tel: (D.annivTel || {})[ref] || '',
          texte: 'Joyeux anniversaire ' + prenom + ' ! 🎉 Je te souhaite une très belle journée, pleine de bonnes choses. Je t’embrasse, Cairn' });
      });
    });
    return out;
  }
  function compte(D) { var a = aTraiter(D); return a.missives.length + a.reponses.length + a.annivs.length + a.poches.length + a.resas.length + a.presages.length; }

  function reponse(p) {
    var mail = !!(p.fil || p.email);
    return '<div class="missive" data-presage="' + esc(p.id) + '"><div class="entete-missive"><span><b>' + esc(p.contact) + '</b> · ' + (mail ? 'Courriel' : 'SMS') + ' proposé par l’Oracle</span>' +
      '<span>' + esc(mail ? (p.email || 'réponse dans le fil') : p.tel) + '</span></div>' +
      (p.extrait ? '<div class="extrait">« ' + esc(String(p.extrait).slice(0, 200)) + ' »</div>' : '') +
      (mail ? '<input class="objet" value="' + esc(p.objet || '') + '" placeholder="Objet">' + (p.de ? '<div class="discret">Envoyé depuis ' + esc(p.de) + '</div>' : '') : '') +
      '<textarea>' + esc(p.missive) + '</textarea>' +
      '<div class="actions"><button class="bouton plein" data-envoyer>Demander pour envoyer</button><button class="bouton" data-jeter>Jeter</button></div></div>';
  }

  function anniv(x) {
    return '<div class="missive" data-anniv="' + esc(x.ref) + '"><div class="entete-missive"><span><b>🎂 ' + esc(x.nom) + '</b> · anniversaire ' + (x.demain ? 'demain' : 'aujourd’hui') + '</span>' +
      '<span>SMS <input class="tel" value="' + esc(x.tel) + '" placeholder="numéro" inputmode="tel"></span></div>' +
      '<textarea>' + esc(x.texte) + '</textarea>' +
      '<div class="actions"><button class="bouton plein" data-envoyer>Demander pour envoyer</button><button class="bouton" data-jeter>Pas de message</button></div></div>';
  }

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
    h += '<div class="carte"><h2 class="titre-section">Missives à valider <small>' + (a.missives.length + a.reponses.length + a.annivs.length) + '</small></h2>' +
      (a.missives.length + a.reponses.length + a.annivs.length ? a.annivs.map(anniv).join('') + a.reponses.map(reponse).join('') + a.missives.map(missive).join('')
        : '<p class="vide">Aucune missive en attente.</p>') + '</div>';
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
    // chaque texte s'affiche en entier (les courriels sont longs)
    el.querySelectorAll('textarea').forEach(function (t) { t.style.height = 'auto'; t.style.height = Math.max(96, t.scrollHeight + 4) + 'px'; });
    brancher(D, el);
  }

  function brancher(D, el) {
    el.querySelectorAll('.missive[data-ligne]').forEach(function (bloc) {
      var m = (D.sms || []).filter(function (x) { return String(x.ligne) === bloc.dataset.ligne; })[0];
      if (!m) return;
      bloc.querySelector('[data-envoyer]').onclick = function (e) {
        var pos = V2.pos(e, this), texte = bloc.querySelector('textarea').value;
        m.statut = 'Prêt'; m.texte = texte; V2.son('valider'); V2.cachet('✉', pos[0], pos[1]); V2.afficherTout();
        V2.ecrire('appStatutSMS', [m.ligne, m.ref, 'Prêt', texte], 'missive confiée au pigeon');
      };
      bloc.querySelector('[data-jeter]').onclick = function () {
        m.statut = 'Ignoré'; V2.son('supprimer'); V2.afficherTout();
        V2.ecrire('appStatutSMS', [m.ligne, m.ref, 'Ignoré', null], 'missive jetée');
      };
    });
    el.querySelectorAll('.missive[data-presage]').forEach(function (bloc) {
      var id = bloc.dataset.presage, p = (D.presages || []).filter(function (x) { return x.id === id; })[0];
      if (!p) return;
      bloc.querySelector('[data-envoyer]').onclick = function (e) {
        var pos = V2.pos(e, this), texte = bloc.querySelector('textarea').value, ob = bloc.querySelector('.objet');
        var champs = { missive: texte }; if (ob && ob.value !== (p.objet || '')) champs.objet = ob.value;
        D.presages = D.presages.filter(function (x) { return x.id !== id; });
        V2.son('valider'); V2.cachet('✉', pos[0], pos[1]); V2.afficherTout();
        V2.ecrire('appPresage', [id, 'missive', champs], 'missive confiée au pigeon');
      };
      bloc.querySelector('[data-jeter]').onclick = function () {
        D.presages = D.presages.filter(function (x) { return x.id !== id; }); V2.son('supprimer'); V2.afficherTout();
        V2.ecrire('appPresage', [id, 'ignorer', {}], 'missive jetée');
      };
    });
    el.querySelectorAll('.missive[data-anniv]').forEach(function (bloc) {
      var ref = bloc.dataset.anniv, x = aTraiter(D).annivs.filter(function (y) { return y.ref === ref; })[0];
      if (!x) return;
      var tel = bloc.querySelector('.tel');
      if (!x.tel && V2.mode() !== 'demo' && !(D.annivCherche || {})[ref]) {
        (D.annivCherche = D.annivCherche || {})[ref] = 1;
        V2.appeler('appContactV2', [x.nom]).then(function (r) { if (r && r.tel) { (D.annivTel = D.annivTel || {})[ref] = r.tel; if (!tel.value) tel.value = r.tel; } }, function () { /* fonction pas encore publiée */ });
      }
      tel.onchange = function () { (D.annivTel = D.annivTel || {})[ref] = tel.value; };
      var fini = function () { (D.annivFaits = D.annivFaits || {})[ref] = 1; };
      bloc.querySelector('[data-envoyer]').onclick = function (e) {
        if (!tel.value.trim()) { V2.toast('Il manque le numéro.'); tel.focus(); return; }
        var pos = V2.pos(e, this), texte = bloc.querySelector('textarea').value;
        fini(); V2.son('valider'); V2.cachet('🎂', pos[0], pos[1]); V2.afficherTout();
        V2.ecrire('appMissiveV2', [x.nom, tel.value, texte, ref], 'missive d’anniversaire confiée au pigeon');
      };
      bloc.querySelector('[data-jeter]').onclick = function () { fini(); V2.son('supprimer'); V2.afficherTout(); };
    });
    el.querySelectorAll('.missive[data-ref]').forEach(function (bloc) {
      bloc.querySelectorAll('[data-resa]').forEach(function (b) {
        b.onclick = function (e) {
          var pos = V2.pos(e, b), ref = bloc.dataset.ref, act = b.dataset.resa;
          D.resas = (D.resas || []).filter(function (r) { return r.ref !== ref; });
          V2.son(act === 'ok' ? 'valider' : 'supprimer'); if (act === 'ok') V2.cachet('✓', pos[0], pos[1]); V2.afficherTout();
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
