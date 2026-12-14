// Journal V2 · outils communs : écriture, dates, chapitres, fenêtres, son, cachet, gestes.
'use strict';
var V2 = window.V2 = { D: null, vues: {} };

V2.$ = function (id) { return document.getElementById(id); };
V2.esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};
V2.euros = function (n) {
  if (n === null || n === undefined || isNaN(n)) return '–';
  return (Math.round(Number(n) * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' €';
};

// ---------- Dates (toujours en heure locale, format AAAA-MM-JJ) ----------
V2.iso = function (d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};
V2.lireIso = function (s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
V2.aujourdhui = function () { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
V2.plusJours = function (d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
V2.JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
V2.MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
V2.dateLongue = function (d) { return V2.JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + V2.MOIS[d.getMonth()]; };
V2.dateCourte = function (s) { var d = V2.lireIso(s); return d ? V2.JOURS[d.getDay()].slice(0, 3) + ' ' + d.getDate() + '/' + (d.getMonth() + 1) : ''; };

// ---------- Les 5 chapitres de la V2 ----------
// Les anciennes sections du tableur sont rangées dans les nouveaux chapitres (premier jet, à ajuster avec Cairn).
V2.CHAPITRES = [
  { id: 'observatoire', nom: 'Bureau d’observatoire cosmologique', court: 'Observatoire', ico: '✶', section: 'Les Horizons ouverts' },
  { id: 'oceane', nom: 'L’Océane', court: 'Océane', ico: '≋', section: 'Le Royaume des 7 mers' },
  { id: 'fete', nom: 'La Fête du village', court: 'Fête du village', ico: '♣', section: 'La Taverne des amis' },
  { id: 'intendance', nom: 'L’Intendance du royaume', court: 'Intendance', ico: '⚖', section: 'L’Intendance du royaume' },
  { id: 'chimeres', nom: 'Les Chimères', court: 'Chimères', ico: '✧', section: 'auto' }
];
V2.chapitreDe = function (section) {
  var s = String(section || '').toLowerCase();
  if (/horizons|cgp|observatoire|prod[eé]mial/.test(s)) return 'observatoire';
  if (/7 mers|oc[eé]an|natation|bassin/.test(s)) return 'oceane';
  if (/taverne|bourg|classe d.armes|f[eê]te|amis|loisir/.test(s)) return 'fete';
  if (/intendance|finances|diligence|guilde/.test(s)) return 'intendance';
  return 'chimeres';
};
V2.chapitre = function (id) { return V2.CHAPITRES.filter(function (c) { return c.id === id; })[0] || V2.CHAPITRES[4]; };
V2.sceau = function (id) { var c = V2.chapitre(id); return '<span class="sceau c-' + c.id + '" title="' + V2.esc(c.nom) + '">' + c.ico + '</span>'; };

// ---------- Messages et fenêtres ----------
V2.toast = function (m) {
  var t = V2.$('toast'); t.textContent = m; t.classList.add('on');
  clearTimeout(V2.toast.t); V2.toast.t = setTimeout(function () { t.classList.remove('on'); }, 2800);
};
V2.ouvrirFeuille = function (html, brancher) {
  var f = V2.$('feuille'), v = V2.$('voile');
  f.innerHTML = html; f.hidden = false; v.hidden = false;
  v.onclick = V2.fermerFeuille;
  if (brancher) brancher(f);
};
V2.fermerFeuille = function () { V2.$('feuille').hidden = true; V2.$('voile').hidden = true; };

// ---------- Son et cachet de validation (un seul son, très soigné) ----------
// Sons (14/12, demande de Cairn : plus ronds et plus chauds) : sinusoïdes douces filtrées, façon marimba / bol en bois.
// Vibration courte à chaque validation sur le S21 (Safari iPad ne sait pas faire vibrer : rien à faire de ce côté).
V2.son = (function () {
  var ctx = null, sortie = null;
  function note(freq, debut, duree, vol, harmonique) {
    var t = ctx.currentTime + debut, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.018); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    g.connect(sortie);
    [[1, 1], [2, harmonique || 0.25], [3, (harmonique || 0.25) / 3]].forEach(function (h) {
      var o = ctx.createOscillator(), gh = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq * h[0], t); gh.gain.value = h[1];
      o.connect(gh); gh.connect(g); o.start(t); o.stop(t + duree + 0.05);
    });
  }
  function vibrer(motif) { if (navigator.vibrate) try { navigator.vibrate(motif); } catch (e) { /* */ } }
  return function (genre) {
    if (genre === 'valider') vibrer(30); else if (genre === 'supprimer') vibrer([15, 40, 15]);
    if (localStorage.getItem('v2-son') === 'non') return;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        sortie = ctx.createBiquadFilter(); sortie.type = 'lowpass'; sortie.frequency.value = 1600; sortie.Q.value = 0.5;
        sortie.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      if (genre === 'valider') { note(196, 0, 0.35, 0.22, 0.1); note(523, 0.02, 0.7, 0.2); note(784, 0.13, 0.9, 0.16); }
      else if (genre === 'reporter') { note(440, 0, 0.45, 0.16); note(330, 0.12, 0.6, 0.14); }
      else if (genre === 'supprimer') { note(220, 0, 0.35, 0.18, 0.1); note(165, 0.1, 0.5, 0.15, 0.1); }
      else { note(587, 0, 0.5, 0.14); note(880, 0.1, 0.7, 0.1); }
    } catch (e) { /* pas de son possible : tant pis */ }
  };
})();
V2.cachet = function (lettre, x, y) {
  var c = V2.$('cachet');
  if (x === undefined) { x = window.innerWidth / 2; y = window.innerHeight * 0.4; }
  c.style.left = x + 'px'; c.style.top = y + 'px';
  c.textContent = lettre || 'C';
  c.classList.remove('on'); void c.offsetWidth; c.classList.add('on');
  document.body.classList.remove('secousse'); void document.body.offsetWidth; document.body.classList.add('secousse');
  if (navigator.vibrate) try { navigator.vibrate([12, 40, 24]); } catch (e) { /* */ }
};
// Position d'un geste (doigt ou souris) pour y poser le cachet
V2.pos = function (ev, el) {
  if (ev && ev.clientX) return [ev.clientX, ev.clientY];
  var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2];
};
// Écusson d'XP (7 derniers jours), affiché à côté du titre sur les 4 écrans
V2.ecusson = function (xp) {
  return '<svg viewBox="0 0 64 76" aria-hidden="true"><path d="M32 2 L60 12 V38 C60 56 46 68 32 74 C18 68 4 56 4 38 V12 Z" fill="var(--bleu)" stroke="var(--or)" stroke-width="4"/>' +
    '<text x="32" y="46" text-anchor="middle" fill="#fff" font-family="Cinzel" font-size="' + (xp > 999 ? 14 : 18) + '" font-weight="700">' + xp + '</text></svg>';
};

// ---------- Gestes : glisser à droite = reporter, à gauche = supprimer ----------
V2.ligneGlissable = function (el, gauche, droite) {
  var corps = el.querySelector('.ligne-corps'), x0 = 0, y0 = 0, dx = 0, actif = false, horizontal = null;
  function fin() {
    if (!actif) return; actif = false; el.classList.remove('glisse');
    var seuil = Math.min(110, el.offsetWidth * 0.3);
    if (dx > seuil && droite) { corps.style.transform = ''; el.classList.remove('vers-droite', 'vers-gauche'); droite(); }
    else if (dx < -seuil && gauche) { el.style.setProperty('--sortie', '-110%'); el.classList.add('part'); setTimeout(gauche, 220); }
    else { corps.style.transform = ''; el.classList.remove('vers-droite', 'vers-gauche'); }
    dx = 0;
  }
  corps.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button, a, textarea, input')) return;
    actif = true; horizontal = null; x0 = e.clientX; y0 = e.clientY; dx = 0;
  });
  corps.addEventListener('pointermove', function (e) {
    if (!actif) return;
    var mx = e.clientX - x0, my = e.clientY - y0;
    if (horizontal === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) horizontal = Math.abs(mx) > Math.abs(my);
    if (!horizontal) return;
    if ((mx > 0 && !droite) || (mx < 0 && !gauche)) return;
    dx = mx; el.classList.add('glisse');
    corps.style.transform = 'translateX(' + dx + 'px)';
    el.classList.toggle('vers-droite', dx > 0); el.classList.toggle('vers-gauche', dx < 0);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { corps.addEventListener(n, fin); });
};

// Fenêtre « Reporter dans combien de jours ? »
V2.demanderReport = function (titre, quand) {
  V2.ouvrirFeuille('<h3>Reporter « ' + V2.esc(titre) + ' »</h3><p class="discret">Dans combien de jours ?</p>' +
    '<div class="choix-jours">' + [1, 2, 3, 7].map(function (n) { return '<button class="bouton" data-j="' + n + '">' + (n === 7 ? '1 sem.' : n + ' j') + '</button>'; }).join('') + '</div>' +
    '<input type="number" min="1" max="60" placeholder="Autre nombre de jours" id="report-n">' +
    '<div class="actions"><button class="bouton plein" id="report-ok">Reporter</button><button class="bouton" id="report-non">Annuler</button></div>',
    function (f) {
      f.querySelectorAll('[data-j]').forEach(function (b) { b.onclick = function () { V2.fermerFeuille(); quand(Number(b.dataset.j)); }; });
      V2.$('report-ok').onclick = function () { var n = Number(V2.$('report-n').value); if (n > 0) { V2.fermerFeuille(); quand(n); } };
      V2.$('report-non').onclick = V2.fermerFeuille;
    });
};

// Le hamster dans sa roue de bois (repris de la V1, demandé par Cairn le 13/12) : pendant chaque chargement.
V2.HAMSTER_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">'
  + '<path d="M60 60 L32 114 M60 60 L88 114" stroke="#6b4423" stroke-width="7" stroke-linecap="round"/><rect x="22" y="110" width="76" height="7" rx="3" fill="#5a3a1c"/>'
  + '<g><animateTransform attributeName="transform" type="rotate" from="0 60 60" to="360 60 60" dur="1.4s" repeatCount="indefinite"/>'
  + '<circle cx="60" cy="60" r="50" fill="none" stroke="#8a5a2b" stroke-width="7"/><circle cx="60" cy="60" r="50" fill="none" stroke="#c08850" stroke-width="2"/>'
  + '<circle cx="60" cy="60" r="44" fill="none" stroke="#a0703c" stroke-width="5" stroke-dasharray="3 6"/>'
  + '<path d="M60 12 V108 M12 60 H108 M26 26 L94 94 M94 26 L26 94" stroke="#a0703c" stroke-width="2.5"/></g>'
  + '<circle cx="60" cy="60" r="6" fill="#5a3a1c"/><circle cx="60" cy="60" r="2.5" fill="#d9a35b"/>'
  + '<g><animateTransform attributeName="transform" type="translate" values="0 0;0 -2.5;0 0" dur="0.28s" repeatCount="indefinite"/>'
  + '<path d="M38 92 q-6 -1 -8 -6" stroke="#c98b4a" stroke-width="3" fill="none" stroke-linecap="round"/>'
  + '<ellipse cx="54" cy="88" rx="18" ry="11" fill="#d99a52"/><ellipse cx="56" cy="92" rx="11" ry="5" fill="#f6dcae"/>'
  + '<circle cx="71" cy="83" r="9" fill="#d99a52"/><circle cx="67" cy="75" r="3.6" fill="#e9b27a" stroke="#b87a3c" stroke-width="1"/>'
  + '<circle cx="74" cy="81" r="1.8" fill="#1b1209"/><circle cx="79.5" cy="85" r="1.8" fill="#e58a9a"/><path d="M72 87 q3 2 6 0" stroke="#f6dcae" stroke-width="2" fill="none"/>'
  + '<g stroke="#b87a3c" stroke-width="3.2" stroke-linecap="round">'
  + '<path d="M46 97 l-4 5"><animateTransform attributeName="transform" type="rotate" values="-25 46 97;25 46 97;-25 46 97" dur="0.28s" repeatCount="indefinite"/></path>'
  + '<path d="M64 96 l3 6"><animateTransform attributeName="transform" type="rotate" values="25 64 96;-25 64 96;25 64 96" dur="0.28s" repeatCount="indefinite"/></path></g></g></svg>';
(function () {
  var url = 'url("data:image/svg+xml,' + encodeURIComponent(V2.HAMSTER_SVG) + '")';
  var st = document.createElement('style');
  st.textContent = '.chargement::before{content:"";display:block;width:110px;height:110px;margin:0 auto 10px;background:' + url + ' center/contain no-repeat}'
    + '#b-rafraichir:disabled{font-size:0!important;color:transparent!important;opacity:1!important;background-image:' + url + '!important;background-position:center!important;background-size:30px!important;background-repeat:no-repeat!important}';
  document.head.appendChild(st);
})();
