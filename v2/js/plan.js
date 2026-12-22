// Journal V2 · écran 2 « Plan de campagne » : s'organiser.
// Calendrier semaine / mois des échéances des tâches (pas des cours), 5 sceaux de chapitres, liste, tâches non placées, inscription.
'use strict';
V2.vues.plan = (function () {
  var esc = V2.esc, etat = { vue: localStorage.getItem('v2-plan-vue') || 'semaine', chap: '', jour: '', decalage: 0 };

  function taches(D) {
    return (D.taches || []).filter(function (t) { return !t.fait; }).map(function (t) { t.chap = t.chap || V2.chapitreDe(t.section); return t; });
  }

  function calendrier(D, liste) {
    var a = V2.aujourdhui(), debut, nb;
    if (etat.vue === 'semaine') { debut = V2.plusJours(a, -((a.getDay() + 6) % 7) + 7 * etat.decalage); nb = 7; }
    else {
      var m1 = new Date(a.getFullYear(), a.getMonth() + etat.decalage, 1);
      debut = V2.plusJours(m1, -((m1.getDay() + 6) % 7)); nb = 42;
    }
    var moisRef = new Date(a.getFullYear(), a.getMonth() + (etat.vue === 'mois' ? etat.decalage : 0), 1).getMonth();
    var parJour = {};
    liste.forEach(function (t) { if (t.echeanceIso) (parJour[t.echeanceIso] = parJour[t.echeanceIso] || []).push(t); });
    var annivs = {};
    ((D.jour || {}).agenda || []).forEach(function (e) { if (/anniv/i.test(e.titre)) { var d = e.jour === 'auj' ? a : V2.plusJours(a, 1); annivs[V2.iso(d)] = e.titre; } });
    Object.keys(V2.AG).forEach(function (k) { V2.AG[k].forEach(function (e) { if (/anniv/i.test(e.titre)) annivs[k] = e.titre; }); });
    var titre = etat.vue === 'semaine' ? 'Semaine du ' + debut.getDate() + ' ' + V2.MOIS[debut.getMonth()] : V2.MOIS[moisRef] + ' ' + new Date(a.getFullYear(), a.getMonth() + etat.decalage, 1).getFullYear();
    if (etat.vue === 'semaine') return entete(titre) + semainier(debut, parJour, annivs);
    return entete(titre) + mois(debut, nb, moisRef, parJour, annivs, a);
  }

  function entete(titre) {
    return '<div class="titre-section"><span><button class="rond" data-dec="-1">‹</button> ' + esc(titre) + ' <button class="rond" data-dec="1">›</button></span>' +
      '<span class="bascule"><button data-vue-cal="semaine" class="' + (etat.vue === 'semaine' ? 'actif' : '') + '">Semaine</button>' +
      '<button data-vue-cal="mois" class="' + (etat.vue === 'mois' ? 'actif' : '') + '">Mois</button></span></div>';
  }

  // Semainier : chaque jour en 3 tranches (matinée, après-midi, soirée) avec les événements de l'agenda et leurs notes
  function semainier(debut, parJour, annivs) {
    var a = V2.iso(V2.aujourdhui()), h = '<div class="semainier">';
    for (var i = 0; i < 7; i++) {
      var d = V2.plusJours(debut, i), k = V2.iso(d), evs = V2.evenementsDu(k), l = parJour[k] || [];
      var tr = { m: [], a: [], s: [] }, jr = [];
      (evs || []).forEach(function (e) {
        if (e.journee) { jr.push(e); return; }
        var hh = Number(e.debut.slice(0, 2)); tr[hh < 12 ? 'm' : hh < 18 ? 'a' : 's'].push(e);
      });
      var item = function (e) {
        return '<div class="ev" title="' + esc(e.titre + (e.notes ? '\n' + e.notes : '')) + '"><b>' + esc(e.debut) + '</b> ' + esc(e.titre) +
          (e.notes ? '<i>' + esc(e.notes.split('\n')[0].replace(/^[•\-*]\s*/, '')) + '</i>' : '') + '</div>';
      };
      h += '<div class="jour-sem' + (k === a ? ' auj' : '') + (k === etat.jour ? ' choisie' : '') + '" data-jour="' + k + '">' +
        '<div class="jour-tete"><span>' + V2.JOURS[d.getDay()].slice(0, 3) + ' <b>' + d.getDate() + '</b>' + (annivs[k] ? ' 🎂' : '') + '</span>' +
        '<span class="pastilles">' + l.map(function (t) { return '<i class="c-' + t.chap + '"></i>'; }).join('') + '</span></div>' +
        (jr.length ? '<div class="journee">' + jr.map(function (e) { return esc(e.titre); }).join(' · ') + '</div>' : '') +
        [['m', 'Matinée'], ['a', 'Après-midi'], ['s', 'Soirée']].map(function (t) {
          return '<div class="tranche"><span class="tranche-nom">' + t[1] + '</span>' + (tr[t[0]].length ? tr[t[0]].map(item).join('') : (evs ? '<span class="libre">libre</span>' : '')) + '</div>';
        }).join('') + '</div>';
    }
    return h + '</div>' + (V2.agendaOk === false ? '<p class="discret">L’agenda détaillé arrive avec la prochaine publication du script (ce soir).</p>' : '');
  }

  function mois(debut, nb, moisRef, parJour, annivs, a) {
    var h = '<div class="calendrier">';
    ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].forEach(function (n) { h += '<div class="nom-jour">' + n + '</div>'; });
    for (var i = 0; i < nb; i++) {
      var d = V2.plusJours(debut, i), k = V2.iso(d), l = parJour[k] || [];
      h += '<button class="case' + (k === V2.iso(a) ? ' auj' : '') + (k === etat.jour ? ' choisie' : '') + (etat.vue === 'mois' && d.getMonth() !== moisRef ? ' hors' : '') + '" data-jour="' + k + '">' +
        d.getDate() + (annivs[k] ? ' <span class="anniv">🎂</span>' : '') +
        '<span class="pastilles">' + l.map(function (t) { return '<i class="c-' + t.chap + '"></i>'; }).join('') + '</span></button>';
    }
    return h + '</div>';
  }

  function ligne(t) {
    var ech = t.echeanceIso ? (t.retard ? '<span class="retard">en retard · ' + esc(t.echeance) + '</span>' : 'échéance ' + esc(t.echeance)) : 'sans échéance';
    return '<div class="ligne c-' + t.chap + '" data-n="' + t.n + '"><div class="ligne-fond"><span class="g">⟶ Reporter</span><span class="d">Supprimer ✕</span></div>' +
      '<div class="ligne-corps">' + V2.sceau(t.chap) + '<div class="ligne-texte"><div class="ligne-titre">' + esc(t.tache) + '</div>' +
      '<div class="ligne-detail">' + ech + (t.debut && t.aVenir ? ' · ouvre ' + esc(t.debut) : '') + '</div></div>' +
      '<button class="coche" aria-label="Valider"></button></div></div>';
  }

  function afficher(D) {
    var el = V2.$('v-plan'), toutes = taches(D);
    document.body.dataset.chap = etat.chap || ''; // fresque du chapitre choisi en fond (22/12)
    var liste = toutes.filter(function (t) { return !etat.chap || t.chap === etat.chap; });
    var h = '<div class="sceaux"><button data-chap="" class="' + (etat.chap ? '' : 'actif') + '"><span class="sceau c-agenda">✦</span>Tout</button>' +
      V2.CHAPITRES.map(function (c) {
        var n = toutes.filter(function (t) { return t.chap === c.id; }).length;
        return '<button data-chap="' + c.id + '" class="' + (etat.chap === c.id ? 'actif' : '') + '">' + V2.sceau(c.id) + esc(c.court) + ' <span class="discret">' + n + '</span></button>';
      }).join('') + '</div>';
    h += '<div class="carte">' + calendrier(D, liste) + '</div><div class="' + (etat.jour ? 'colonnes' : 'listes') + '"><div>';
    if (etat.jour) {
      var duJour = liste.filter(function (t) { return t.echeanceIso === etat.jour; });
      h += '<div class="carte"><h2 class="titre-section">Échéances du ' + esc(V2.dateCourte(etat.jour)) + '</h2>' +
        (duJour.length ? duJour.map(ligne).join('') : '<p class="vide">Aucune échéance ce jour-là.</p>') + '</div>';
    }
    h += '</div><div>';
    var groupes = [
      ['En retard', liste.filter(function (t) { return t.retard; })],
      ['Ouvertes', liste.filter(function (t) { return !t.retard && t.echeanceIso && !t.aVenir; })],
      ['Plus tard', liste.filter(function (t) { return !t.retard && t.echeanceIso && t.aVenir; })],
      ['Non placées (sans échéance)', liste.filter(function (t) { return !t.echeanceIso; })]
    ];
    h += '<div class="actions" style="margin:0 0 12px"><button class="bouton plein" id="b-inscrire">+ Inscrire une tâche</button></div>';
    groupes.forEach(function (g, i) {
      if (!g[1].length) return;
      h += '<details class="carte"' + (i < 2 ? ' open' : '') + '><summary><h2 class="titre-section">' + g[0] + ' <small>' + g[1].length + '</small></h2></summary>' + g[1].map(ligne).join('') + '</details>';
    });
    if (!liste.length) h += '<p class="vide">Aucune tâche dans ce chapitre.</p>';
    h += '</div></div>';
    el.innerHTML = h;
    brancher(D, el);
  }

  function brancher(D, el) {
    el.querySelectorAll('[data-chap]').forEach(function (b) { b.onclick = function () { etat.chap = b.dataset.chap; afficher(D); }; });
    el.querySelectorAll('[data-vue-cal]').forEach(function (b) { b.onclick = function () { etat.vue = b.dataset.vueCal; etat.decalage = 0; localStorage.setItem('v2-plan-vue', etat.vue); afficher(D); }; });
    el.querySelectorAll('[data-dec]').forEach(function (b) {
      b.onclick = function () {
        etat.decalage += Number(b.dataset.dec); afficher(D);
        if (etat.vue !== 'semaine') return;
        var a = V2.aujourdhui(), lundi = V2.plusJours(a, -((a.getDay() + 6) % 7) + 7 * etat.decalage);
        if (!V2.evenementsDu(V2.iso(lundi))) V2.lireAgenda(V2.iso(lundi), 7).then(function () { afficher(D); });
      };
    });
    el.querySelectorAll('[data-jour]').forEach(function (b) { b.onclick = function () { etat.jour = etat.jour === b.dataset.jour ? '' : b.dataset.jour; afficher(D); }; });
    el.querySelectorAll('.ligne[data-n]').forEach(function (li) {
      var n = Number(li.dataset.n), t = (D.taches || []).filter(function (x) { return x.n === n; })[0];
      if (!t) return;
      li.querySelector('.coche').onclick = function (e) {
        var p = V2.pos(e, this);
        t.fait = true; V2.son('valider'); V2.cachet('✓', p[0], p[1]); afficher(D);
        V2.ecrire('appCocherTache', [t.n, t.tache], 'tâche validée');
      };
      V2.ligneGlissable(li, function () {
        V2.son('supprimer'); D.taches = D.taches.filter(function (x) { return x.n !== n; }); afficher(D);
        V2.ecrire('appIgnorerTache', [t.n, t.tache], 'tâche supprimée');
      }, function () { reporter(n); });
    });
    V2.$('b-inscrire').onclick = function () { inscrire(D); };
  }

  // Reporter : nouvelle date d'ouverture = dans N jours ; l'échéance recule d'autant si elle tombait avant.
  function reporter(n) {
    var D = V2.D, t = (D.taches || []).filter(function (x) { return x.n === n; })[0];
    if (!t) return;
    V2.demanderReport(t.tache, function (jours) {
      var deb = V2.plusJours(V2.aujourdhui(), jours), ech = V2.lireIso(t.echeanceIso);
      if (!ech || ech < deb) ech = deb;
      t.debutIso = V2.iso(deb); t.echeanceIso = V2.iso(ech); t.debut = V2.dateCourte(t.debutIso); t.echeance = V2.dateCourte(t.echeanceIso);
      t.aVenir = true; t.retard = false; t.aujourdhui = false;
      V2.son('reporter'); V2.afficherTout();
      V2.ecrire('appDatesTache', [t.n, t.tache, t.debutIso, t.echeanceIso], 'reportée au ' + t.debut);
    });
  }

  function inscrire(D) {
    V2.ouvrirFeuille('<h3>Inscrire une tâche</h3>' +
      '<textarea id="ins-texte" rows="2" placeholder="Ex. : appeler la banque pour vendredi"></textarea>' +
      '<label class="discret">Chapitre</label><select id="ins-chap">' + V2.CHAPITRES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.nom) + '</option>'; }).join('') + '</select>' +
      '<label class="discret">Échéance (obligatoire)</label><input type="date" id="ins-ech" value="' + V2.iso(V2.plusJours(V2.aujourdhui(), 7)) + '">' +
      '<div class="actions"><button class="bouton plein" id="ins-ok">Inscrire</button><button class="bouton" id="ins-non">Annuler</button></div>',
      function () {
        V2.$('ins-non').onclick = V2.fermerFeuille;
        V2.$('ins-ok').onclick = function () {
          var texte = V2.$('ins-texte').value.trim(), chap = V2.$('ins-chap').value, ech = V2.$('ins-ech').value;
          if (!texte || !ech) { V2.toast('Il faut un titre et une échéance.'); return; }
          V2.fermerFeuille();
          var t = { n: -Date.now(), tache: texte, section: V2.chapitre(chap).section, chap: chap, echeanceIso: ech, echeance: V2.dateCourte(ech), debutIso: '', debut: '', notes: '' };
          D.taches.push(t); V2.son('ajouter'); afficher(D);
          V2.ecrire('appAjouterTache', [texte, V2.chapitre(chap).section], 'tâche inscrite').then(function (r) {
            if (r && r.n) { t.n = r.n; t.tache = r.tache; return V2.ecrire('appDatesTache', [r.n, r.tache, r.debutIso || '', ech]); }
          }).catch(function () { /* déjà signalé */ });
        };
      });
  }

  return { afficher: afficher, reporter: reporter, titre: 'Plan de campagne', sousTitre: function () { return 'Échéances de tes chapitres'; } };
})();
