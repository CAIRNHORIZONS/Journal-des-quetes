// Journal V2 · pont vers le script Google (même adresse que le Journal actuel, mêmes tableurs).
// Trois modes : « démonstration » (sans clé, données inventées), « essai » (vraies données, rien n'est écrit),
// « réel » (les gestes écrivent dans les tableurs, comme le Journal actuel).
'use strict';
V2.API = 'https://script.google.com/macros/s/AKfycbyJnnZpvxjD49iS-2nT9j0VMxLHY9k9exzrR4W17hedh1TV29pyT0rIRAe9GUOnOFHi/exec';

V2.cle = (function () {
  var m = location.search.match(/[?&]cle=([^&#]+)/), c = '';
  try {
    if (m) { localStorage.setItem('cle-quetes', decodeURIComponent(m[1]).replace(/\s+/g, '')); }
    c = localStorage.getItem('cle-quetes') || '';
  } catch (e) { c = m ? m[1] : ''; }
  if (m && history.replaceState) history.replaceState(null, '', location.pathname);
  return c;
})();

// Feu vert de Cairn (13/12) : la V2 passe en mode réel. Bascule faite une seule fois ; ensuite ⚙ reste libre.
try {
  if (!localStorage.getItem('v2-passage-reel')) {
    localStorage.setItem('v2-passage-reel', new Date().toISOString());
    if (V2.cle) { localStorage.setItem('v2-ecriture', 'oui'); localStorage.setItem('v2-demo', 'non'); }
  }
} catch (e) { /* */ }

V2.mode = function () {
  if (!V2.cle || localStorage.getItem('v2-demo') === 'oui') return 'demo';
  return localStorage.getItem('v2-ecriture') === 'oui' ? 'reel' : 'essai';
};

// Appel brut d'une fonction du script (45 s au plus)
V2.appeler = function (fn, args) {
  return new Promise(function (ok, ko) {
    var fini = false, minuterie = setTimeout(function () { if (!fini) { fini = true; ko(new Error('Le Drive ne répond pas (45 s) : touche ↻')); } }, 45000);
    var fin = function (err) { if (fini) return; fini = true; clearTimeout(minuterie); ko(err); };
    // 14/12 : chaque échec a son vrai message (avant, une page d'erreur Google s'affichait « pas de connexion »)
    fetch(V2.API, { method: 'POST', body: JSON.stringify({ action: 'app', fn: fn, args: [V2.cle].concat(args || []) }) })
      .then(function (r) {
        return r.text().then(function (t) {
          var d; try { d = JSON.parse(t); } catch (e) {
            throw new Error('Le script Google renvoie une page d’erreur (HTTP ' + r.status + ') au lieu des données' +
              (/autoris|authoriz/i.test(t) ? ' : il demande une nouvelle autorisation.' : '.'));
          }
          return d;
        });
      })
      .then(function (d) { if (fini) return; fini = true; clearTimeout(minuterie); if (d.ok) ok(d.r); else ko(new Error(d.erreur || 'Erreur du script')); })
      .catch(function (e) {
        if (e && /script Google/.test(e.message)) return fin(e);
        fin(new Error(navigator.onLine === false ? 'Connexion impossible : le téléphone est hors ligne'
          : 'Le script Google refuse la demande (aucune réponse lisible) : souvent une panne passagère de Google ou un script à réautoriser'));
      });
  });
};

// Lecture : toujours permise (sauf démonstration)
V2.lire = function () {
  if (V2.mode() === 'demo') return Promise.resolve(V2.donneesDemo());
  return V2.appeler('appDonnees', []).then(function (d) {
    V2.Djour = V2.iso(V2.aujourdhui()); // jour où ces données ont été calculées
    try { localStorage.setItem('v2-donnees', JSON.stringify({ t: Date.now(), d: d })); } catch (e) { /* mémoire pleine : tant pis */ }
    return d;
  });
};
// Dernière copie gardée sur l'appareil (affichée en attendant, avec son heure bien visible)
V2.copieLocale = function () {
  try { var c = JSON.parse(localStorage.getItem('v2-donnees') || 'null'); return c && c.d ? c : null; } catch (e) { return null; }
};

// Écriture : un geste = une fonction du script. En démonstration et en essai, rien ne part.
V2.ecrire = function (fn, args, resumé) {
  var m = V2.mode();
  if (m !== 'reel') {
    V2.toast((m === 'demo' ? 'Démonstration' : 'Mode essai') + ' : ' + (resumé || 'geste noté') + ' (rien n’est écrit)');
    return Promise.resolve({ simule: true });
  }
  return V2.appeler(fn, args).then(function (r) {
    var msg = r && (r.msg || (typeof r === 'string' ? r : ''));
    if (msg) V2.toast(msg); else if (resumé) V2.toast(resumé);
    return r;
  }, function (e) { V2.toast('⚠️ ' + e.message); throw e; });
};

// Agenda de plusieurs jours avec les notes des événements (fonction appAgendaV2 du script).
// Tant que cette fonction n'est pas publiée, on se contente de ce que donne appDonnees (aujourd'hui et demain).
V2.AG = {}; // jour AAAA-MM-JJ → liste d'événements
V2.lireAgenda = function (debutIso, nb) {
  var p = V2.mode() === 'demo' ? Promise.resolve(V2.agendaDemo(debutIso, nb)) : V2.appeler('appAgendaV2', [debutIso, nb]);
  return p.then(function (l) {
    for (var i = 0; i < nb; i++) V2.AG[V2.iso(V2.plusJours(V2.lireIso(debutIso), i))] = [];
    (l || []).forEach(function (e) { (V2.AG[e.jour] = V2.AG[e.jour] || []).push(e); });
    // 16/12 : agenda des 14 jours gardé sur l'appareil → le lendemain, les quêtes du jour s'affichent dès l'ouverture
    try { localStorage.setItem('v2-agenda', JSON.stringify(V2.AG)); } catch (e) { /* */ }
    V2.agendaOk = true; return l;
  }, function () { V2.agendaOk = false; return null; });
};
V2.evenementsDu = function (iso) { return V2.AG[iso] || null; };
// Au démarrage : on reprend l'agenda gardé (affichage immédiat, remplacé dès que le script répond)
try { V2.AG = JSON.parse(localStorage.getItem('v2-agenda') || '{}') || {}; } catch (e) { V2.AG = {}; }
