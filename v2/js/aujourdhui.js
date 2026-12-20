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
    var chap = function (q) { return q.type === 'rdv' || /^R\d/.test(q.titre) || q.agenda === 'Prodémial' ? 'observatoire' : /campus|cours|sentinelle|elsport|aquamira/.test(q.type || '') || q.agenda === 'Natation' ? 'oceane' : 'chimeres'; };
    var sources = ((D.aventure || {}).quetes || []).filter(function (q) { return q.jour === auj; });
    // 16/12 : données gardées d'un autre jour (ouverture du matin) → on montre tout de suite l'agenda gardé sur l'appareil,
    // remplacé par les vraies quêtes dès que le script répond
    if (V2.Djour && V2.Djour !== auj) sources = ag.map(function (e) { return { cle: e.cle, titre: e.titre, debut: e.debut, fin: e.fin, lieu: e.lieu, agenda: e.agenda, fait: false }; });
    var ev = sources.map(function (q) {
      return { genre: 'ev', cle: q.cle, titre: q.titre, debut: q.debut, fin: q.fin, lieu: q.lieu, montant: q.montant, fait: !!q.fait,
        notes: notes(q), auto: false, chap: chap(q) };
    });
    var ta = (D.taches || []).filter(function (t) { return t.echeanceIso === auj && !(t.debutIso && t.debutIso > auj); }).map(tacheEnQuete);
    return ev.concat(ta).sort(function (a, b) { return (a.debut || '99') < (b.debut || '99') ? -1 : 1; });
  }

  function tacheEnQuete(t) {
    return { genre: 'tache', n: t.n, titre: t.tache, notes: t.notes, debut: '', chap: V2.chapitreDe(t.section), fait: !!t.fait, echeance: t.echeance };
  }

  // 16/12 (demande de Cairn) : les quêtes en retard s'affichent comme des quêtes, dans une carte repliable, « Faire table rase » dessous.
  // Le retard est recalculé sur l'appareil : juste même avec des données gardées de la veille.
  function quetesEnRetard(D) {
    var auj = V2.iso(V2.aujourdhui());
    return (D.taches || []).filter(function (t) { return t.echeanceIso && t.echeanceIso < auj; })
      .sort(function (a, b) { return a.echeanceIso < b.echeanceIso ? -1 : 1; })
      .map(function (t) { var q = tacheEnQuete(t); q.retard = true; return q; });
  }

  function ligne(q, grise) {
    var detail = [q.retard ? 'en retard · échéance ' + (q.echeance || '') : q.debut ? q.debut + (q.fin ? '–' + q.fin : '') : (q.genre === 'tache' ? 'à poser dans l’agenda' : 'toute la journée'), q.lieu].filter(Boolean).join(' · ');
    return '<div class="ligne c-' + q.chap + (q.fait ? ' faite' : '') + (grise ? ' grise' : '') + '" data-id="' + esc(q.genre === 'ev' ? q.cle : q.n) + '">' +
      '<div class="ligne-fond"><span class="g">⟶ Reporter</span><span class="d">Supprimer ✕</span></div>' +
      '<div class="ligne-corps"><span class="heure">' + esc(q.debut || '·') + '</span>' +
      '<div class="ligne-texte"><div class="ligne-titre">' + esc(q.titre) + '</div><div class="ligne-detail' + (q.retard ? ' retard' : '') + '">' + esc(detail) +
      (q.auto ? ' · compté tout seul' : '') + '</div>' +
      (q.notes ? '<div class="ligne-notes">' + q.notes.split('\n').map(function (l) { return '<span>' + esc(l.replace(/^[•\-*]\s*/, '')) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
      (q.montant ? '<span class="montant">' + V2.euros(q.montant) + '</span>' : '') +
      (q.auto ? '' : '<button class="coche' + (q.fait ? ' faite' : '') + '" aria-label="Valider"></button>') + '</div></div>';
  }

  // 20/12 (Cairn) : si les automatismes n'ont pas tourné depuis 24 h, une quête rouge en tête des quêtes du jour (pas à cocher :
  // elle disparaît toute seule quand le script repart). Heure lue dans le script, gardée sur l'appareil (pont.js).
  function alerteSante() {
    var a = V2.santeAlerte();
    if (!a) return '';
    var quand = a.depuis.toLocaleString('fr-FR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    var lien = /^https:\/\//.test(a.notice || '') ? ' <a href="' + esc(a.notice) + '" target="_blank" rel="noopener">Notice « Si ça casse »</a>' : '';
    return '<div class="ligne alerte-sante"><div class="ligne-corps"><span class="heure">⚠️</span><div class="ligne-texte">' +
      '<div class="ligne-titre">Automatismes arrêtés depuis ' + (a.heures >= 48 ? Math.floor(a.heures / 24) + ' jours' : a.heures + ' h') + '</div>' +
      '<div class="ligne-detail">Dernier passage : ' + esc(quand) + '. SMS, rappels, Dominique et factures ne partent plus.</div>' +
      '<div class="actions sante-actions"><button class="bouton rouge" id="b-relancer">🔧 Relancer maintenant</button></div>' +
      '<div class="ligne-notes" id="sante-aide" hidden><span>Le script ne répond plus : il faut le réautoriser. Touche le bouton ci-dessous, puis dans l’éditeur (navigateur en « version ordinateur ») : en haut, choisis <b>installerDeclencheurs</b>, touche <b>Exécuter</b> et accepte l’autorisation Google.</span>' +
      '<a class="bouton plein" href="' + esc(V2.santeEditeur(a)) + '" target="_blank" rel="noopener">Ouvrir le script</a></div>' +
      (lien ? '<div class="ligne-detail">' + lien + '</div>' : '') + '</div></div></div>';
  }

  // 20/12 (Cairn) : un bouton dans l'appli pour relancer tout de suite, depuis le téléphone ou la tablette.
  // 1) le script répond : il réinstalle ses déclencheurs → la quête rouge disparaît ;
  // 2) il ne répond plus (autorisation retombée) : on affiche le lien vers l'éditeur du script et le geste à faire.
  function brancherSante(D, el) {
    var b = el.querySelector('#b-relancer');
    if (!b) return;
    b.onclick = function () {
      var aide = el.querySelector('#sante-aide');
      if (V2.mode() !== 'reel') { aide.hidden = false; V2.toast('Mode essai : rien n’est relancé, ouvre le script.'); return; }
      b.disabled = true; b.textContent = 'Relance en cours…';
      V2.relancerAutomatismes().then(function (r) {
        V2.son('valider'); V2.toast((r && r.msg) || 'Automatismes relancés'); afficher(D);
      }, function (e) {
        b.disabled = false; b.textContent = '🔧 Réessayer'; aide.hidden = false;
        V2.toast('⚠️ Relance impossible depuis l’appli : ' + e.message);
      });
    };
  }

  function afficher(D) {
    var el = V2.$('v-jour'), r = ritueldu(D), quetes = quetesDuJour(D), grise = !!(r && !r.complet);
    // 16/12 : demain lu dans l'agenda de 14 jours (juste même avec des données de la veille), sinon dans appDonnees
    var agDem = V2.evenementsDu(V2.iso(V2.plusJours(V2.aujourdhui(), 1)));
    var demain = agDem ? agDem : ((D.jour || {}).agenda || []).filter(function (a) { return a.jour === 'dem'; });
    var retard = quetesEnRetard(D), replie = localStorage.getItem('v2-retard-replie') === 'oui';
    var h = '';
    h += rectangle(D, r);
    h += '<div class="colonnes"><div>';
    h += '<div class="carte"><h2 class="titre-section">Quêtes du jour <small>' + quetes.filter(function (q) { return q.fait; }).length + ' / ' + quetes.length + '</small></h2>' +
      alerteSante() + (quetes.length ? quetes.map(function (q) { return ligne(q, grise); }).join('') : '<p class="vide">Rien de prévu dans l’agenda aujourd’hui.</p>') +
      (V2.agendaOk === false ? '<p class="discret">Les notes des événements arrivent après la publication du script (ce soir, 21 h 12).</p>' : '') + '</div>';
    h += '</div><div>';
    h += '<div class="carte"><h2 class="titre-section">Demain</h2>' + (demain.length ? '<table class="table-simple">' + demain.map(function (a) {
      return '<tr><td>' + esc(a.journee ? '·' : a.debut) + '</td><td style="text-align:left">' + esc(a.titre) + '</td></tr>';
    }).join('') + '</table>' : '<p class="vide">Rien dans l’agenda.</p>') + '</div>';
    h += '<details class="carte" id="c-retard"' + (replie ? '' : ' open') + '><summary><h2 class="titre-section">Quêtes en retard <small>' + retard.length + ' ▾</small></h2></summary>' +
      (retard.length ? retard.map(function (q) { return ligne(q, grise); }).join('') +
        '<div class="actions"><button class="bouton plein" id="b-table-rase">Faire table rase</button></div>'
        : '<p class="vide">Aucune quête en retard.</p>') + '</details>';
    h += courses(D);
    h += '</div></div>';
    el.innerHTML = h;
    el.querySelectorAll('details[data-plie]').forEach(function (d) {
      d.addEventListener('toggle', function () { var p = plies(); p[d.dataset.plie] = !d.open; localStorage.setItem('v2-courses-plies', JSON.stringify(p)); });
    });
    el.querySelectorAll('[data-course]').forEach(function (b) {
      b.onclick = function (e) {
        var c = (D.courses || [])[Number(b.dataset.course)]; if (!c || c.pris) return;
        var p = V2.pos(e, b); c.pris = true; V2.son('valider'); V2.cachet('🧺', p[0], p[1]); afficher(D);
        V2.ecrire('appCocherCourseV2', [c.ligne, c.quoi, true], 'dans le panier');
      };
    });
    var cr = V2.$('c-retard');
    if (cr) cr.addEventListener('toggle', function () { localStorage.setItem('v2-retard-replie', cr.open ? 'non' : 'oui'); });
    brancher(D, el, quetes.concat(retard));
    brancherSante(D, el);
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

  // 16/12 (demande de Cairn) : carte « Courses » = la Wish list (Google Sheet), une sous-section repliable par catégorie.
  // Cocher un article le coche dans la Wish list ; il reste barré jusqu'à la prochaine mise à jour.
  function plies() { try { return JSON.parse(localStorage.getItem('v2-courses-plies') || '{}') || {}; } catch (e) { return {}; } }
  var ORDRE = ['Courses', 'Courses — régulier', 'Pro (Qonto)'];
  function courses(D) {
    var l = D.courses || [], p = plies(), cats = [];
    l.forEach(function (c) { if (cats.indexOf(c.cat) === -1) cats.push(c.cat); });
    cats.sort(function (a, b) { var i = ORDRE.indexOf(a), j = ORDRE.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.localeCompare(b, 'fr'); });
    var reste = l.filter(function (c) { return !c.pris; }).length;
    return '<details class="carte courses" data-plie="_carte"' + (p._carte ? '' : ' open') + '><summary><h2 class="titre-section">🧺 Courses <small>' + reste + ' à acheter ▾</small></h2></summary>' +
      (l.length ? cats.map(function (cat) {
        var items = l.map(function (c, i) { return { c: c, i: i }; }).filter(function (x) { return x.c.cat === cat; });
        return '<details class="sous-courses" data-plie="' + esc(cat) + '"' + (p[cat] ? '' : ' open') + '><summary>' + esc(cat) + ' <small>' + items.filter(function (x) { return !x.c.pris; }).length + '</small></summary>' +
          items.map(function (x) {
            var c = x.c, info = [c.pourquoi, c.com].filter(Boolean).join(' · ');
            return '<div class="article' + (c.pris ? ' pris' : '') + '"><button class="coche' + (c.pris ? ' faite' : '') + '" data-course="' + x.i + '" aria-label="Pris"></button>' +
              '<div><div class="article-quoi">' + esc(c.quoi) + '</div>' + (info ? '<div class="article-info">' + esc(info) + '</div>' : '') + '</div></div>';
          }).join('') + '</details>';
      }).join('') : '<p class="vide">' + (D.leger === undefined && !D.courses ? 'La liste arrive avec la prochaine publication du script.' : 'Rien à acheter.') + '</p>') +
      '<p class="discret">Ajouter un article : boîte à idées, en commençant par « Courses : … ».</p></details>';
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
