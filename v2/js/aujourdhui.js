// Journal V2 · écran 1 « Aujourd'hui » : naviguer à vue.
// Rectangle des habitudes toujours visible (Aube / Crépuscule, moment en cours mis en avant) ; quêtes du jour ; demain en bref ; table rase.
'use strict';
V2.vues.jour = (function () {
  var esc = V2.esc;

  function ritueldu(D) {
    var h = new Date().getHours(), moment = h < 10 ? 'Aube' : h >= 21 ? 'Crépuscule' : '';
    if (!moment) return null;
    var av = D.aventure || {}, auj = V2.iso(V2.aujourdhui()), coches = av.coches || {};
    var missions = (av.habitudes || []).filter(function (x) { return x.moment === moment; }).map(function (x) {
      return { nom: x.nom, icone: x.icone || '✦', faite: (coches[x.nom] || []).indexOf(auj) !== -1 };
    });
    if (!missions.length) return null;
    return { moment: moment, missions: missions, complet: missions.every(function (m) { return m.faite; }) };
  }

  // Rectangle des habitudes (13/12, demande de Cairn) : toujours visible, sobre ; ☀ Aube | ☾ Crépuscule.
  // Le moment en cours est mis en avant ; on peut cocher à toute heure.
  function rectangle(D, r) {
    var av = D.aventure || {}, auj = V2.iso(V2.aujourdhui()), coches = av.coches || {};
    var part = function (moment, signe) {
      var l = (av.habitudes || []).filter(function (x) { return x.moment === moment; });
      if (!l.length) return '';
      var faites = l.filter(function (x) { return (coches[x.nom] || []).indexOf(auj) !== -1; }).length;
      return '<div class="hab-moment' + (r && r.moment === moment ? ' en-cours' : '') + (faites === l.length ? ' complet' : '') + '">' +
        '<span class="hab-signe" title="' + (moment === 'Aube' ? 'Rituel de l’Aube' : 'Rituel du Crépuscule') + '">' + signe + '</span>' +
        l.map(function (x) {
          var f = (coches[x.nom] || []).indexOf(auj) !== -1;
          return '<button class="mini' + (f ? ' faite' : '') + '" data-mission="' + esc(x.nom) + '" title="' + esc(x.nom) + '" aria-label="' + esc(x.nom) + '">' + esc(x.icone || '✦') + '</button>';
        }).join('') + '<small>' + faites + '/' + l.length + '</small></div>';
    };
    var a = part('Aube', '☀'), c = part('Crépuscule', '☾');
    if (!a && !c) return '';
    return '<div class="habitudes">' + a + c + (r && !r.complet ? '<p class="hab-note">' + (r.moment === 'Aube' ? 'Rituel de l’Aube' : 'Rituel du Crépuscule') + ' à remplir avant le reste</p>' : '') + '</div>';
  }

  function quetesDuJour(D) {
    var auj = V2.iso(V2.aujourdhui()), ag = V2.evenementsDu(auj) || [];
    var notes = function (q) { var e = ag.filter(function (x) { return x.cle === q.cle || (x.titre === q.titre && x.debut === q.debut); })[0]; return e ? e.notes : ''; };
    var ev = ((D.aventure || {}).quetes || []).filter(function (q) { return q.jour === auj; }).map(function (q) {
      return { genre: 'ev', cle: q.cle, titre: q.titre, debut: q.debut, fin: q.fin, lieu: q.lieu, montant: q.montant, fait: !!q.fait,
        notes: notes(q), auto: false, chap: q.type === 'rdv' || /^R\d/.test(q.titre) ? 'observatoire' : /campus|cours|sentinelle|elsport|aquamira/.test(q.type) ? 'oceane' : 'chimeres' };
    });
    var ta = (D.taches || []).filter(function (t) { return t.echeanceIso === auj && !t.aVenir; }).map(function (t) {
      return { genre: 'tache', n: t.n, titre: t.tache, notes: t.notes, debut: '', chap: V2.chapitreDe(t.section), fait: !!t.fait };
    });
    return ev.concat(ta).sort(function (a, b) { return (a.debut || '99') < (b.debut || '99') ? -1 : 1; });
  }

  function ligne(q, grise) {
    var detail = [q.debut ? q.debut + (q.fin ? '–' + q.fin : '') : (q.genre === 'tache' ? 'à poser dans l’agenda' : 'toute la journée'), q.lieu].filter(Boolean).join(' · ');
    return '<div class="ligne c-' + q.chap + (q.fait ? ' faite' : '') + (grise ? ' grise' : '') + '" data-id="' + esc(q.genre === 'ev' ? q.cle : q.n) + '">' +
      '<div class="ligne-fond"><span class="g">⟶ Reporter</span><span class="d">Supprimer ✕</span></div>' +
      '<div class="ligne-corps"><span class="heure">' + esc(q.debut || '·') + '</span>' +
      '<div class="ligne-texte"><div class="ligne-titre">' + esc(q.titre) + '</div><div class="ligne-detail">' + esc(detail) +
      (q.auto ? ' · compté tout seul' : '') + '</div>' +
      (q.notes ? '<div class="ligne-notes">' + q.notes.split('\n').map(function (l) { return '<span>' + esc(l.replace(/^[•\-*]\s*/, '')) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
      (q.montant ? '<span class="montant">' + V2.euros(q.montant) + '</span>' : '') +
      (q.auto ? '' : '<button class="coche' + (q.fait ? ' faite' : '') + '" aria-label="Valider"></button>') + '</div></div>';
  }

  function afficher(D) {
    var el = V2.$('v-jour'), r = ritueldu(D), quetes = quetesDuJour(D), grise = !!(r && !r.complet);
    var demain = ((D.jour || {}).agenda || []).filter(function (a) { return a.jour === 'dem'; });
    var retard = (D.taches || []).filter(function (t) { return t.retard; });
    var h = '';
    h += rectangle(D, r);
    h += '<div class="colonnes"><div>';
    h += '<div class="carte"><h2 class="titre-section">Quêtes du jour <small>' + quetes.filter(function (q) { return q.fait; }).length + ' / ' + quetes.length + '</small></h2>' +
      (quetes.length ? quetes.map(function (q) { return ligne(q, grise); }).join('') : '<p class="vide">Rien de prévu dans l’agenda aujourd’hui.</p>') +
      (V2.agendaOk === false ? '<p class="discret">Les notes des événements arrivent après la publication du script (ce soir, 21 h 12).</p>' : '') + '</div>';
    h += '</div><div>';
    h += '<div class="carte"><h2 class="titre-section">Demain</h2>' + (demain.length ? '<table class="table-simple">' + demain.map(function (a) {
      return '<tr><td>' + esc(a.journee ? '·' : a.debut) + '</td><td style="text-align:left">' + esc(a.titre) + '</td></tr>';
    }).join('') + '</table>' : '<p class="vide">Rien dans l’agenda.</p>') + '</div>';
    h += '<div class="carte"><h2 class="titre-section">Table rase <small>' + retard.length + ' en retard</small></h2>' +
      (retard.length ? '<p class="discret">' + retard.slice(0, 4).map(function (t) { return esc(t.tache); }).join(' · ') + (retard.length > 4 ? '…' : '') + '</p>' +
        '<div class="actions"><button class="bouton plein" id="b-table-rase">Faire table rase</button></div>'
        : '<p class="vide">Aucune tâche en retard.</p>') + '</div>';
    h += '</div></div>';
    el.innerHTML = h;
    brancher(D, el, quetes);
  }

  function brancher(D, el, quetes) {
    el.querySelectorAll('[data-mission]').forEach(function (b) {
      b.onclick = function (e) {
        var p = V2.pos(e, b), nom = b.dataset.mission, auj = V2.iso(V2.aujourdhui()), av = D.aventure, faite = b.classList.contains('faite');
        av.coches = av.coches || {}; var l = av.coches[nom] = av.coches[nom] || [];
        if (faite) l.splice(l.indexOf(auj), 1); else { l.push(auj); V2.son('valider'); }
        V2.ecrire('appCocherHabitude', [nom, auj, !faite], faite ? 'mission décochée' : 'mission faite');
        afficher(D);
        var r = ritueldu(D); if (r && r.complet && !faite) V2.cachet(r.moment === 'Aube' ? '☀' : '☾', p[0], p[1]);
      };
    });
    el.querySelectorAll('.ligne').forEach(function (li) {
      var id = li.dataset.id, q = quetes.filter(function (x) { return String(x.genre === 'ev' ? x.cle : x.n) === id; })[0];
      if (!q) return;
      var b = li.querySelector('.coche');
      if (b) b.onclick = function (e) {
        if (q.fait) return;
        var p = V2.pos(e, b);
        q.fait = true; marquer(D, q); V2.son('valider'); V2.cachet('✓', p[0], p[1]); afficher(D);
        if (q.genre === 'ev') V2.ecrire('appAccomplirEvenement', [q.cle, {}], 'quête validée');
        else V2.ecrire('appCocherTache', [q.n, q.titre], 'quête validée');
      };
      if (q.auto) return;
      V2.ligneGlissable(li, function () {
        V2.son('supprimer'); retirer(D, q); afficher(D);
        if (q.genre === 'ev') V2.ecrire('appIgnorerEvenement', [q.cle], 'quête retirée');
        else V2.ecrire('appIgnorerTache', [q.n, q.titre], 'quête retirée');
      }, q.genre === 'tache' ? function () { V2.vues.plan.reporter(q.n); } : null);
    });
    var tr = V2.$('b-table-rase');
    if (tr) tr.onclick = function () {
      V2.son('reporter');
      V2.ecrire('appTableRase', [], 'table rase faite').then(function () { if (V2.mode() === 'reel') V2.charger(); });
    };
  }

  function marquer(D, q) {
    if (q.genre === 'ev') (D.aventure.quetes || []).forEach(function (x) { if (x.cle === q.cle) x.fait = true; });
    else (D.taches || []).forEach(function (t) { if (t.n === q.n) t.fait = true; });
  }
  function retirer(D, q) {
    if (q.genre === 'ev') D.aventure.quetes = (D.aventure.quetes || []).filter(function (x) { return x.cle !== q.cle; });
    else D.taches = (D.taches || []).filter(function (t) { return t.n !== q.n; });
  }

  return { afficher: afficher, titre: 'Aujourd’hui', sousTitre: function () { return V2.dateLongue(new Date()); } };
})();
