// Journal V2 · chef d'orchestre : onglets, chargement, réglages, mode jour / nuit.
'use strict';
(function () {
  var vue = (location.search.match(/[?&]vue=(jour|plan|voliere|tresor)/) || [])[1] || 'jour';

  function nuit() {
    var r = localStorage.getItem('v2-nuit') || 'auto', h = new Date().getHours();
    document.documentElement.classList.toggle('nuit', r === 'oui' || (r === 'auto' && (h >= 21 || h < 7)));
  }

  function bandeau() {
    var b = V2.$('bandeau-essai'), m = V2.mode();
    b.hidden = m === 'reel';
    b.innerHTML = m === 'demo' ? (V2.cle ? '🎭 <b>Démonstration</b> : données inventées, alors que ta clé est enregistrée. Dans ⚙, choisis « Mode essai » pour voir tes vraies quêtes.'
        : '🎭 <b>Démonstration</b> : données inventées. Colle ta clé dans ⚙ pour voir tes vraies quêtes.')
      : '🛡 <b>Mode essai</b> : tes vraies données, mais aucun geste n’est écrit dans les tableurs. Le Journal actuel reste la référence.';
  }

  V2.afficherTout = function () {
    if (!V2.D) return;
    Object.keys(V2.vues).forEach(function (k) {
      try { V2.vues[k].afficher(V2.D); }
      catch (e) { V2.$('v-' + k).innerHTML = '<div class="carte vide">⚠️ Cet écran n’a pas pu s’afficher : ' + V2.esc(e.message) + '</div>'; console.error(e); }
    });
    var xp = (V2.D.xpJours || []).slice(-7).reduce(function (a, b) { return a + (Number(b) || 0); }, 0);
    V2.$('ecusson').innerHTML = V2.ecusson(xp);
    var n = V2.vues.voliere.compte(V2.D), p = V2.$('n-voliere');
    p.hidden = !n; p.textContent = n;
    if (navigator.setAppBadge) try { n ? navigator.setAppBadge(n) : navigator.clearAppBadge(); } catch (e) { /* */ }
  };

  function montrer(v) {
    vue = v;
    document.body.dataset.vue = v;
    document.querySelectorAll('.vue').forEach(function (s) { s.classList.toggle('actif', s.id === 'v-' + v); });
    document.querySelectorAll('.onglets button').forEach(function (b) { b.classList.toggle('actif', b.dataset.vue === v); });
    V2.$('titre').textContent = V2.vues[v].titre;
    V2.$('sous-titre').textContent = V2.vues[v].sousTitre();
    window.scrollTo(0, 0);
  }

  V2.charger = function (forcer) {
    var etat = V2.$('etat'), b = V2.$('b-rafraichir');
    if (!V2.D) {
      var c = V2.mode() !== 'demo' && V2.copieLocale();
      if (c) { V2.D = c.d; V2.Djour = V2.iso(new Date(c.t)); V2.afficherTout(); etat.textContent = 'copie du ' + new Date(c.t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    }
    etat.textContent = (etat.textContent ? etat.textContent + ' · ' : '') + 'mise à jour…'; b.disabled = true;
    // 16/12 : l'agenda (14 jours) part en même temps que les données, au lieu d'attendre qu'elles arrivent
    var auj = V2.aujourdhui(), lundi = V2.plusJours(auj, -((auj.getDay() + 6) % 7));
    var agenda = V2.lireAgenda(V2.iso(lundi), 14);
    V2.lireSante().then(function () { if (V2.D) V2.vues.jour.afficher(V2.D); }); // 20/12 : santé des automatismes
    var rendre = function (d) { V2.D = d; bandeau(); V2.afficherTout(); etat.textContent = 'à jour ' + (d.maj || ''); };
    return V2.lire(forcer, rendre).then(function (d) {
      b.disabled = false;
      agenda.then(function (l) {
        if (!l) { // fonction pas encore publiée : aujourd'hui et demain seulement, sans notes
          ((d.jour || {}).agenda || []).forEach(function (e) {
            var k = V2.iso(e.jour === 'auj' ? auj : V2.plusJours(auj, 1));
            (V2.AG[k] = V2.AG[k] || []).push({ cle: '', jour: k, debut: e.debut, fin: e.fin, journee: !!e.journee, titre: e.titre, lieu: e.lieu, notes: '' });
          });
        }
        V2.afficherTout();
      });
    }, function (e) {
      b.disabled = false; etat.textContent = V2.D ? 'copie gardée, pas à jour' : '';
      var pourquoi = /Accès réservé|cl[eé] (refus|incorrect|invalide)|propriétaire/i.test(e.message) ? 'Le script refuse la clé : recopie-la depuis la to-do list › Réglages, dans ⚙.'
        : /45 s|ne répond/i.test(e.message) ? 'Le script Google met trop de temps à répondre. Réessaie avec ↻ dans une minute.'
        : /hors ligne/i.test(e.message) ? 'Pas de connexion internet.' : e.message.replace(/\.+$/, '') + '.';
      V2.toast('⚠️ ' + pourquoi);
      var bd = V2.$('bandeau-essai'); bd.hidden = false; bd.innerHTML = '⚠️ <b>Données non chargées.</b> ' + V2.esc(pourquoi) + (V2.D ? ' Tu vois la copie gardée' + (V2.copieLocale() ? ' du ' + new Date(V2.copieLocale().t).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) : '') + ' : les quêtes du jour peuvent manquer.' : '');
      if (!V2.D) V2.$('v-' + vue).innerHTML = '<div class="carte vide">⚠️ ' + V2.esc(pourquoi) + '</div>';
    });
  };

  function reglages() {
    var m = V2.mode();
    V2.ouvrirFeuille('<h3>Réglages</h3>' +
      '<label class="discret">Clé de l’application (to-do list › Réglages)</label><input id="r-cle" type="password" autocomplete="off" placeholder="' + (V2.cle ? 'clé enregistrée sur cet appareil' : 'colle la clé ici') + '">' +
      '<label class="discret">Gestes</label><select id="r-mode"><option value="essai">Mode essai : rien n’est écrit</option><option value="reel">Réel : les gestes écrivent dans les tableurs</option><option value="demo">Démonstration (données inventées)</option></select>' +
      '<label class="discret">Mode jour / nuit</label><select id="r-nuit"><option value="auto">Automatique (nuit de 21 h à 7 h)</option><option value="non">Toujours jour</option><option value="oui">Toujours nuit</option></select>' +
      '<label class="discret">Son de validation</label><select id="r-son"><option value="oui">Oui</option><option value="non">Non</option></select>' +
      '<div class="actions"><button class="bouton plein" id="r-ok">Enregistrer</button><button class="bouton" id="r-non">Fermer</button></div>' +
      '<p class="discret">Journal V2 · premier jet du 13/12/2026</p>',
      function () {
        V2.$('r-mode').value = m; V2.$('r-nuit').value = localStorage.getItem('v2-nuit') || 'auto'; V2.$('r-son').value = localStorage.getItem('v2-son') || 'oui';
        V2.$('r-non').onclick = V2.fermerFeuille;
        V2.$('r-ok').onclick = function () {
          var cle = V2.$('r-cle').value.replace(/\s+/g, ''), mode = V2.$('r-mode').value;
          if (cle) localStorage.setItem('cle-quetes', cle);
          var colle = cle && mode === 'demo' && m === 'demo';
          if (colle) mode = 'reel'; // une clé collée = on veut ses vraies données (mode réel depuis le feu vert du 13/12)
          if (mode === 'reel' && m !== 'reel' && !colle && !confirm('Mode réel : chaque geste écrira dans tes tableurs, comme le Journal actuel. Continuer ?')) return;
          localStorage.setItem('v2-demo', mode === 'demo' ? 'oui' : 'non');
          localStorage.setItem('v2-ecriture', mode === 'reel' ? 'oui' : 'non');
          localStorage.setItem('v2-nuit', V2.$('r-nuit').value); localStorage.setItem('v2-son', V2.$('r-son').value);
          location.reload();
        };
      });
  }

  document.querySelectorAll('.onglets button').forEach(function (b) { b.onclick = function () { montrer(b.dataset.vue); }; });
  V2.$('b-rafraichir').onclick = function () { V2.charger(true); }; // ↻ : tout est relu, Trésor et bilan compris
  V2.$('b-reglages').onclick = reglages;
  nuit(); setInterval(nuit, 10 * 60000);
  bandeau(); montrer(vue); V2.charger();
  // Rituel : l'écran se redessine à 10 h et 21 h sans recharger
  setInterval(function () { if (V2.D) V2.vues.jour.afficher(V2.D); }, 5 * 60000);
  // 14/12 : l'appli installée reste ouverte en arrière-plan sur l'iPad ; au retour, on recharge si le jour a changé
  // ou si les données ont plus de 10 minutes (sinon elle restait « bloquée sur hier »).
  var dernier = Date.now(), jourCharge = V2.iso(V2.aujourdhui());
  var charger0 = V2.charger;
  V2.charger = function (forcer) {
    dernier = Date.now();
    if (V2.iso(V2.aujourdhui()) !== jourCharge) { jourCharge = V2.iso(V2.aujourdhui()); montrer(vue); } // nouveau jour : date du titre ; sinon on ne remonte pas en haut de l'écran
    return charger0(forcer);
  };
  function retour() {
    if (document.visibilityState !== 'visible') return;
    if (V2.iso(V2.aujourdhui()) !== jourCharge || Date.now() - dernier > 2 * 60000) V2.charger();
  }
  document.addEventListener('visibilitychange', retour);
  window.addEventListener('pageshow', retour);
  window.addEventListener('focus', retour);
  setInterval(function () { if (V2.iso(V2.aujourdhui()) !== jourCharge) V2.charger(); }, 60000);
  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* */ }); });
})();
