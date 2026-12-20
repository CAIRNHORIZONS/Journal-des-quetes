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

// Lecture : toujours permise (sauf démonstration).
// 16/12 (Cairn) : deux paquets préparés d'avance par le script (instantanés) :
//  - léger (appLegerV2) à chaque ouverture : quêtes du jour, to-do, Volière, courses ;
//  - complet (appCompletV2 : Trésor et bilan) une fois par jour, ou tout de suite avec ↻ (forcer).
// rendre(D) est appelé à chaque paquet reçu. Tant que le script n'a pas ces fonctions, on lit appDonnees comme avant.
V2.LEGERS = ['maj', 'taches', 'sms', 'resas', 'presages', 'xpJours', 'courses'];
V2.lire = function (forcer, rendre) {
  rendre = rendre || function () {};
  if (V2.mode() === 'demo') { var dd = V2.donneesDemo(); rendre(dd); return Promise.resolve(dd); }
  var auj = V2.iso(V2.aujourdhui()), copie = V2.copieLocale(), tc = (copie && copie.tc) || 0;
  var base = V2.D || (copie && copie.d) || null, leger = null;
  var inconnue = function (e) { return e && /Fonction inconnue/.test(e.message); };
  var fusion = function () {
    if (!base) return;
    if (leger) {
      V2.LEGERS.forEach(function (k) { if (k in leger) base[k] = leger[k]; });
      base.aventure = Object.assign({}, base.aventure || {}, leger.aventure || {});
    }
    V2.Djour = auj;
    try { localStorage.setItem('v2-donnees', JSON.stringify({ t: Date.now(), tc: tc, d: base })); } catch (e) { /* mémoire pleine : tant pis */ }
    rendre(base);
  };
  var besoinComplet = forcer || !base || V2.iso(new Date(tc)) !== auj;
  var pComplet = besoinComplet ? V2.appeler('appCompletV2', [!!forcer]).then(function (d) { base = d; tc = Date.now(); fusion(); },
    function (e) {
      if (!inconnue(e)) throw e;
      if (forcer) return V2.appeler('appDonnees', []).then(function (d) { base = d; tc = Date.now(); fusion(); }); // script pas encore publié
    }) : Promise.resolve();
  // avec ↻ (forcer), le paquet complet contient tout, à jour : pas besoin du léger
  var pLeger = forcer ? Promise.resolve() : V2.appeler('appLegerV2', []).then(function (l) { leger = l; fusion(); }, function (e) {
    if (!inconnue(e)) throw e;
    return V2.appeler('appDonnees', []).then(function (d) { base = d; tc = Date.now(); fusion(); }); // script pas encore publié
  });
  return Promise.all([pComplet, pLeger]).then(function () { return base; });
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

// 20/12 (Cairn) : santé des automatismes. L'heure du dernier passage de « Tout synchroniser » (appAutomatismesV2)
// est gardée sur l'appareil : si le script ne répond plus du tout, on compare avec la dernière heure connue.
// Plus de 24 h sans passage → quête rouge en tête des quêtes du jour (aujourdhui.js).
V2.SANTE_HEURES = 24;
V2.santeGardee = function () { try { return JSON.parse(localStorage.getItem('v2-sante') || 'null'); } catch (e) { return null; } };
V2.lireSante = function () {
  if (V2.mode() === 'demo') return Promise.resolve(null);
  return V2.appeler('appAutomatismesV2', []).then(function (s) {
    if (s && s.passageLe) try { localStorage.setItem('v2-sante', JSON.stringify({ passageLe: s.passageLe, notice: s.notice || '', script: s.script || '', lu: Date.now() })); } catch (e) { /* */ }
    return s;
  }, function () { return null; }); // fonction pas encore publiée, ou script muet : on garde la dernière heure connue
};
/** null si tout va bien (ou rien de connu) ; sinon { depuis: Date, heures, notice }. */
V2.santeAlerte = function () {
  var s = V2.mode() === 'demo' ? null : V2.santeGardee();
  if (!s || !s.passageLe) return null;
  var h = (Date.now() - s.passageLe) / 36e5;
  return h > V2.SANTE_HEURES ? { depuis: new Date(s.passageLe), heures: Math.floor(h), notice: s.notice, script: s.script } : null;
};
// Adresse de l'éditeur du script (là où on réautorise : choisir installerDeclencheurs, Exécuter, accepter).
V2.santeEditeur = function (a) { return a && /^[\w-]{20,}$/.test(a.script || '') ? 'https://script.google.com/home/projects/' + a.script + '/edit' : 'https://script.google.com/home'; };
// Bouton « Relancer maintenant » : le script réinstalle ses déclencheurs. Réussi → l'heure gardée est remise à maintenant.
V2.relancerAutomatismes = function () {
  return V2.appeler('appRelancerAutomatismesV2', []).then(function (r) {
    var s = V2.santeGardee() || {}; s.passageLe = (r && r.passageLe) || Date.now(); s.lu = Date.now();
    try { localStorage.setItem('v2-sante', JSON.stringify(s)); } catch (e) { /* */ }
    return r;
  });
};
