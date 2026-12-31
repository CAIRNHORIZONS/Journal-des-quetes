/* Diagnostic des nageurs (31/12/2026) – cours particuliers de 1 à 3 nageurs. Sections :
   1 mémoire  2 passerelle Google  3 calculs (niveau, priorité, résumé)  4 écrans  5 départ
   Même serveur et même clé que le Journal. Fonctions du script : appDiagLire, appDiagEnregistrer (diagnostic_part.js).
   Aucun nom de nageur dans ce fichier : tout vient du Carnet des séances. */
(function () {
'use strict';
// ===== 1. Mémoire de l'appareil =====
const DEMO = window.DIAG_DEMO || null, P = DEMO ? 'diag-demo-' : 'diag-';
const API = 'https://script.google.com/macros/s/AKfycbyJnnZpvxjD49iS-2nT9j0VMxLHY9k9exzrR4W17hedh1TV29pyT0rIRAe9GUOnOFHi/exec';
const RES = ['Pas encore', 'En cours', 'Acquis'];
const NIVEAUX = ['Grenouille', 'Loutre', 'Manchot', 'Dauphin', 'Orque'];
function lireM(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
function garder(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Mémoire de l\'appareil pleine ou bloquée : range vite dans le Carnet.'); } }
const CLE = (function () {   // rangée par le Journal sous « cle-quetes », en texte simple
  if (DEMO) return 'demo';
  try {
    const m = location.search.match(/[?&]cle=([A-Za-z0-9]+)/);
    if (m) { localStorage.setItem('cle-quetes', m[1]); history.replaceState(null, '', location.pathname); }
    return localStorage.getItem('cle-quetes') || '';
  } catch (e) { return ''; }
})();
let D = DEMO || lireM(P + 'donnees', null);      // données du Carnet, gardées pour marcher sans réseau
let S = lireM(P + 'seance', null) || neuve();    // saisie en cours
let file = lireM(P + 'file', []);                // saisies pas encore rangées dans le Carnet
let etatReseau = '';
function auj() { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
function neuve() { return { vue: 'accueil', date: auj(), type: 'Diagnostic', nageurs: [], frise: '', rep: {}, defaut: {}, niveau: {}, travail: {}, seul: {} }; }
function sauver() { garder(P + 'seance', S); }

// ===== 2. Passerelle avec le script Google =====
function appeler(fn, args) {
  if (DEMO) return Promise.resolve({ ok: true });
  return fetch(API, { method: 'POST', body: JSON.stringify({ action: 'app', fn: fn, args: [CLE].concat(args) }) })
    .catch(() => { throw new Error('Pas de réseau'); }).then(r => r.text())
    .then(t => { let d; try { d = JSON.parse(t); } catch (e) { throw new Error('Le script Google ne répond pas correctement'); }
      if (!d.ok) throw new Error(d.erreur === 'Fonction inconnue.' ? 'Le script n\'est pas encore à jour pour cette appli' : d.erreur || 'Erreur du script'); return d.r; });
}
function rafraichir() {
  if (DEMO || !CLE) return Promise.resolve();
  return appeler('appDiagLire', []).then(r => { D = r; garder(P + 'donnees', D); etatReseau = ''; if (S.vue === 'accueil') dessiner(); })
    .catch(e => { etatReseau = e.message; if (S.vue === 'accueil') dessiner(); });
}
let envoi = false;
function viderFile() {
  if (envoi || !file.length || DEMO || !CLE) return Promise.resolve();
  envoi = true; const lot = file.slice(); let rate = '', faits = 0;
  // Une saisie refusée ne bloque pas les suivantes ; elle reste sur l'appareil.
  return lot.reduce((p, x) => p.then(() => appeler('appDiagEnregistrer', [x.saisie])).then(() => { faits++; file = file.filter(y => y !== x); garder(P + 'file', file.length ? file : null); }, e => { rate = e.message; }), Promise.resolve())
    .then(() => {
      envoi = false; etatReseau = rate;
      if (!rate && file.length) return viderFile();   // corrigée pendant l'envoi
      toast(rate ? 'Gardé sur l\'appareil, pas encore rangé : ' + rate + '.' : 'Rangé dans le Carnet des séances.');
      if (faits) return rafraichir().then(() => { if (rate) { etatReseau = rate; if (S.vue === 'accueil') dessiner(); } });
      if (S.vue === 'accueil') dessiner();
    });
}

// ===== 3. Calculs =====
const cleN = n => n.id + '|' + n.nom.trim().toLowerCase();
const cleE = (f, e, sens) => f.nom.trim().toLowerCase() + '|' + e.n + '|' + (sens || '');
const sensDe = e => e.deuxSens ? ['Ventral', 'Dorsal'] : [''];
const nageur = k => S.nageurs.find(n => cleN(n) === k);
const passe = k => ((D && D.nageurs.find(n => cleN(n) === k)) || {}).notes || {};
const dit = (k, c) => (S.rep[k] || {})[c];
/** Dernier résultat connu : aujourd'hui, sinon le Carnet. undefined = jamais observé. */
function resultat(k, c) { const r = dit(k, c); if (r === 0 || r > 0) return r; const p = passe(k)[c]; return p && !(r === null && p.fin[1] === S.date) ? p.fin[0] : undefined; }
/** Une étape en deux sens n'est acquise que si le ventre ET le dos le sont. */
function etatEtape(k, f, e) { const r = sensDe(e).map(s => resultat(k, cleE(f, e, s))); return r.every(x => x === undefined) ? undefined : Math.min.apply(null, r.map(x => x === undefined ? 1 : x)); }
const frise = nom => D.frises.find(f => f.nom.toLowerCase() === nom.toLowerCase());
/** Niveau PROPOSÉ (règle à valider par Cairn) : il choisit toujours lui-même. */
function niveauPropose(k) {
  const acquis = (nom, max) => { const f = frise(nom); return !!f && f.etapes.filter(e => !max || e.n <= max).every(e => etatEtape(k, f, e) === 2); };
  const vu = nom => { const f = frise(nom); return !!f && f.etapes.some(e => etatEtape(k, f, e) !== undefined); };
  if (!D.frises.some(f => vu(f.nom))) return '';
  if (['Crawl adulte', 'Dos', 'Brasse', 'Papillon'].every(n => acquis(n))) return 'Orque';
  if (acquis('Crawl adulte', 6) && acquis('Dos')) return 'Dauphin';
  if (acquis('Crawl adulte', 4)) return 'Manchot';
  const g = frise('Grand débutant'), e8 = g && g.etapes.find(e => e.n === 8);
  if ((e8 && etatEtape(k, g, e8) === 2) || !vu('Grand débutant')) return 'Loutre';
  return 'Grenouille';
}
/** Étapes observées et pas encore acquises, dans l'ordre des frises : la première est la priorité proposée. */
function aTravailler(k) { const l = []; D.frises.forEach(f => f.etapes.forEach(e => { const r = etatEtape(k, f, e); if (r !== undefined && r < 2) l.push({ f, e, r, c: cleE(f, e) }); })); return l; }
function priorite(k) { const l = aTravailler(k); return l.find(x => x.c === S.travail[k]) || l[0] || null; }
function acquisDuJour(k) { const l = []; D.frises.forEach(f => f.etapes.forEach(e => { if (sensDe(e).some(s => dit(k, cleE(f, e, s)) === 2) && etatEtape(k, f, e) === 2) l.push(e.titre); })); return l; }
function progres(k) {
  const l = [], p = passe(k);
  D.frises.forEach(f => f.etapes.forEach(e => sensDe(e).forEach(s => { const c = cleE(f, e, s), r = resultat(k, c), d = p[c]; if (d && r > d.debut[0]) l.push(e.titre + (s ? (s === 'Dorsal' ? ' (dos)' : ' (ventre)') : '') + ' : ' + RES[d.debut[0]] + ' → ' + RES[r]); })));
  return l;
}
/** Choix de Cairn, sinon le plus haut entre le niveau déjà rangé et le proposé : jamais de descente automatique. */
const niveauDe = k => S.niveau[k] || [(nageur(k) || {}).niveau || '', niveauPropose(k)].sort((a, b) => NIVEAUX.indexOf(b) - NIVEAUX.indexOf(a))[0];
/** Texte à coller dans l'événement de l'agenda : le script y lit « Résumé : ». Un texte par client. */
function resume(id) {
  const ns = S.nageurs.filter(n => n.id === id), qui = (n, t) => ns.length > 1 ? n.nom + ', ' + t : t;
  const vus = []; D.frises.forEach(f => f.etapes.forEach(e => { if (ns.some(n => sensDe(e).some(s => dit(cleN(n), cleE(f, e, s)) !== undefined))) vus.push(e.titre); }));
  const fait = S.type === 'Diagnostic' ? 'premier bilan dans l\'eau' : S.type === 'Bilan' ? 'bilan des progrès' : vus.slice(0, 4).join(', ');
  const ok = ns.map(n => ({ n, l: acquisDuJour(cleN(n)).slice(-3) })).filter(x => x.l.length).map(x => qui(x.n, x.l.join(', '))).join(' ; ');
  const tr = ns.map(n => ({ n, p: priorite(cleN(n)) })).filter(x => x.p).map(x => qui(x.n, '« ' + x.p.e.titre + ' » (' + x.p.e.texte.replace(/\s*\([^)]*\)/g, '') + ')')).join(' ; ');
  return 'Résumé : Fait : ' + (fait || 'séance') + '.' + (ok ? ' Réussi : ' + ok + '.' : '') + (tr ? ' À travailler : ' + tr + '.' : '') + (ns.some(n => S.seul[cleN(n)]) ? ' Avec séance.' : '');
}
function saisie() {
  const notes = [];
  S.nageurs.forEach(n => { const k = cleN(n); D.frises.forEach(f => f.etapes.forEach(e => sensDe(e).forEach(s => {
    const c = cleE(f, e, s), r = dit(k, c); if (r === undefined) return;
    notes.push({ id: n.id, nageur: n.nom, frise: f.nom, n: e.n, sens: s, resultat: r === null ? '' : RES[r], defaut: r === null ? '' : (S.defaut[k + '|' + cleE(f, e)] || '') });
  }))); });
  return { date: S.date, type: S.type, notes, fiches: S.nageurs.map(n => { const k = cleN(n), p = priorite(k), x = { id: n.id, nageur: n.nom, public: n.public || '', niveau: niveauDe(k) }; if (p) x.travail = p.e.titre + ' : ' + p.e.texte; return x; }) };
}

// ===== 4. Écrans =====
const $ = s => document.querySelector(s), app = $('#app'), pied = $('#pied');
const h = t => String(t === null || t === undefined ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const image = a => NIVEAUX.indexOf(a) >= 0 ? '<img class="animal" alt="" src="animaux/' + a.toLowerCase() + '.webp">' : '';
let minuterie;
function toast(t, bouton, action) {
  const z = $('#toast'); z.textContent = ''; const s = document.createElement('span'); s.textContent = t; z.append(s);
  if (bouton) { const b = document.createElement('button'); b.textContent = bouton; b.onclick = () => { z.hidden = true; action(); }; z.append(b); }
  z.hidden = false; clearTimeout(minuterie); minuterie = setTimeout(() => { z.hidden = true; }, bouton ? 7000 : 3500);
}
function dessiner() { ({ accueil, observer, bilan })[S.vue](); }
function aller(v) { S.vue = v; sauver(); dessiner(); window.scrollTo(0, 0); }

function accueil() {
  if (!CLE) {
    pied.innerHTML = ''; app.innerHTML = '<h2>Première ouverture</h2><p>Colle la clé de l\'application, la même que pour le Journal. Elle reste sur cet appareil.</p><p><input id="cle" autocomplete="off" aria-label="Clé de l\'application"></p><p><button class="principal" id="okcle">Ouvrir</button></p>';
    $('#okcle').onclick = () => { const v = $('#cle').value.trim(); if (!v) return; try { localStorage.setItem('cle-quetes', v); } catch (e) { /* mémoire bloquée */ } location.reload(); };
    return;
  }
  if (!D) { pied.innerHTML = ''; app.innerHTML = '<h2>' + (etatReseau ? 'Le Carnet ne s\'ouvre pas' : 'J\'ouvre ton Carnet…') + '</h2>' + (etatReseau ? '<p>' + h(etatReseau) + '. La première ouverture demande du réseau.</p><p><button id="re">Réessayer</button></p>' : ''); if (etatReseau) $('#re').onclick = () => { etatReseau = ''; dessiner(); rafraichir(); }; return; }
  const pris = S.nageurs.map(cleN), duJour = D.cours.map(c => c.id);
  const tous = D.nageurs.concat(S.nageurs.filter(n => !D.nageurs.some(x => cleN(x) === cleN(n))));
  const tri = tous.slice().sort((a, b) => (duJour.includes(b.id) - duJour.includes(a.id)) || a.nom.localeCompare(b.nom, 'fr'));
  const bouton = n => '<button data-n="' + h(cleN(n)) + '" aria-pressed="' + pris.includes(cleN(n)) + '" class="' + (pris.includes(cleN(n)) ? 'choisi' : '') + '">' + image(n.niveau) + '<span>' + h(n.nom) + '</span></button>';
  const A = tri.filter(n => duJour.includes(n.id)), B = tri.filter(n => !duJour.includes(n.id));
  app.innerHTML = (DEMO ? '<p class="note">Version d\'essai : nageurs inventés, rien n\'est envoyé dans ton Carnet.</p>' : '')
    + (file.length ? '<p class="avis">' + file.length + (file.length > 1 ? ' séances attendent' : ' séance attend') + ' d\'être rangée' + (file.length > 1 ? 's' : '') + ' dans le Carnet' + (etatReseau ? ' (' + h(etatReseau) + ')' : '') + '. <button id="renvoi" style="color:var(--encre)">Réessayer</button></p>' : '')
    + (Object.keys(S.rep).length ? '<div class="carte"><h3>Séance commencée</h3><p>' + S.nageurs.map(n => h(n.nom)).join(', ') + ', le ' + S.date.split('-').reverse().join('/') + '</p><div class="rang"><button class="principal" id="suite">Reprendre</button><button id="neuf">Nouvelle séance</button></div></div>' : '')
    + '<h2>Qui est dans l\'eau ?</h2>' + (A.length ? '<p class="note">Cours du jour</p><div class="rang nageurs">' + A.map(bouton).join('') + '</div>' : '')
    + (B.length ? (A.length ? '<p class="note">Tes autres nageurs</p>' : '') + '<div class="rang nageurs">' + B.map(bouton).join('') + '</div>' : '')
    + '<details id="ajout"><summary>Ajouter un nageur</summary><p><input id="prenom" placeholder="Prénom" autocomplete="off" aria-label="Prénom"></p><p><select id="client" aria-label="Client"><option value="">Rattaché à quel client ?</option>' + D.clients.map(c => '<option value="' + h(c.id) + '">' + h(c.nom) + '</option>').join('') + '</select></p><div class="rang"><button data-p="Enfant">Enfant : ajouter</button><button data-p="Adulte">Adulte : ajouter</button></div></details>'
    + '<h2>Quel type de séance ?</h2><div class="rang">' + [['Diagnostic', 'Premier diagnostic'], ['Suivi', 'Séance de suivi'], ['Bilan', 'Bilan']].map(t => '<button data-t="' + t[0] + '" class="' + (S.type === t[0] ? 'choisi' : '') + '" aria-pressed="' + (S.type === t[0]) + '">' + t[1] + '</button>').join('') + '</div>'
    + '<p style="margin-top:16px"><label>Date du cours <input type="date" id="date" max="' + auj() + '" value="' + S.date + '"></label></p>';
  pied.innerHTML = '<div class="pied"><div class="large"><button class="principal" id="go"' + (S.nageurs.length ? '' : ' disabled') + '>' + (S.nageurs.length ? 'Observer ' + S.nageurs.map(n => h(n.nom)).join(', ') : 'Choisis 1 à 3 nageurs') + '</button></div></div>';
  app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => basculer(tous.find(n => cleN(n) === b.dataset.n)));
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.type = b.dataset.t; sauver(); dessiner(); });
  app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const nom = $('#prenom').value.trim(), id = $('#client').value; if (!nom || !id) { toast('Il manque le prénom ou le client.'); return; }
    const n = { id, nom, public: b.dataset.p, niveau: '', notes: {} }; if (tous.some(x => cleN(x) === cleN(n))) { toast(nom + ' est déjà dans la liste.'); return; } basculer(n);
  });
  $('#date').onchange = e => { if (e.target.value && e.target.value <= auj()) { S.date = e.target.value; sauver(); } else e.target.value = S.date; };
  if ($('#renvoi')) $('#renvoi').onclick = viderFile;
  if ($('#suite')) $('#suite').onclick = () => aller('observer');
  if ($('#neuf')) $('#neuf').onclick = () => { const av = S; S = neuve(); sauver(); dessiner(); toast('Nouvelle séance.', 'Annuler', () => { S = av; sauver(); dessiner(); }); };
  $('#go').onclick = () => { if (!S.frise) S.frise = depart(); aller('observer'); };
}
function basculer(n) {
  const k = cleN(n), i = S.nageurs.findIndex(x => cleN(x) === k);
  if (i >= 0) { if (Object.keys(S.rep[k] || {}).length) { toast(n.nom + ' a déjà des notes dans cette séance.', 'Retirer', () => { S.nageurs.splice(i, 1); delete S.rep[k]; sauver(); dessiner(); }); return; } S.nageurs.splice(i, 1); }
  else if (S.nageurs.length >= 3) { toast('3 nageurs au plus.'); return; }
  else S.nageurs.push({ id: n.id, nom: n.nom, public: n.public, niveau: n.niveau });
  sauver(); dessiner();
}
/** Première frise ouverte : celle déjà notée pour le premier nageur, sinon crawl si son niveau est au-dessus de grenouille. */
function depart() {
  const n = S.nageurs[0], cs = Object.keys(passe(cleN(n))), f = D.frises.slice().reverse().find(x => cs.some(c => c.indexOf(x.nom.toLowerCase() + '|') === 0));
  if (f) return f.nom; return NIVEAUX.indexOf(n.niveau) > 0 && frise('Crawl adulte') ? 'Crawl adulte' : D.frises[0].nom;
}

function observer() {
  const f = frise(S.frise) || D.frises[0]; let phase = '';
  app.innerHTML = '<div class="bandeau"><div class="onglets" role="tablist">' + D.frises.map(x => '<button role="tab" aria-selected="' + (x === f) + '" class="' + (x === f ? 'choisi' : '') + '" data-f="' + h(x.nom) + '">' + h(x.nom.replace(' adulte', '')) + '</button>').join('') + '</div></div>'
    + '<p class="note">Note seulement ce que tu vois. Acquis veut dire réussi plusieurs fois de suite.</p>'
    + f.etapes.map((e, i) => {
      const t = e.phase && e.phase !== phase ? '<p class="phase">' + h(phase = e.phase) + '</p>' : '';
      const aide = e.criteres.map(c => '<li>' + h(c) + '</li>').join('');
      return t + '<section class="carte" data-i="' + i + '"><div class="tete"><span class="num">' + e.n + '</span><h3>' + h(e.titre) + '</h3></div><p>' + h(e.texte) + '</p>'
        + (aide ? '<ul class="note" style="margin:4px 0;padding-left:20px">' + aide + '</ul>' : '') + '<div class="lignes">' + lignes(f, e) + '</div>'
        + (e.ateliers.length ? '<details><summary>Comment le tester (' + e.ateliers.length + ')</summary>' + e.ateliers.map(atelier).join('') + '</details>' : '') + '</section>';
    }).join('');
  pied.innerHTML = '<div class="pied"><div class="large"><button id="retour">Nageurs</button><button class="principal" id="fin">Voir le bilan</button></div></div>';
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.frise = b.dataset.f; sauver(); dessiner(); window.scrollTo(0, 0); });
  const actif = app.querySelector('.onglets .choisi'); if (actif) actif.parentNode.scrollLeft = actif.offsetLeft - 40;
  app.querySelectorAll('section').forEach(s => brancher(s, f, f.etapes[+s.dataset.i]));
  $('#retour').onclick = () => aller('accueil'); $('#fin').onclick = () => aller('bilan');
}
function atelier(a) { return '<div class="atelier"><b>' + h(a.nom) + '</b>' + (a.materiel ? ' <span class="note">' + h(a.materiel) + '</span>' : '') + '<br>' + h(a.consigne) + '<br><span class="note">Réussi si : ' + h(a.critere) + '</span></div>'; }
function lignes(f, e) {
  return S.nageurs.map(n => { const k = cleN(n), kd = k + '|' + cleE(f, e); return sensDe(e).map((s, i) => {
    const c = cleE(f, e, s), r = dit(k, c), p = passe(k)[c];
    return '<div class="qui"><b>' + h(n.nom) + (s ? '<small>' + (s === 'Dorsal' ? 'sur le dos' : 'sur le ventre') + '</small>' : '') + (p ? '<span class="avant">avant : ' + RES[p.fin[0]].toLowerCase() + '</span>' : '') + '</b><div class="trois" role="group" aria-label="' + h(n.nom + ', ' + e.titre + (s ? ', ' + s : '')) + '">'
      + RES.map((t, x) => '<button data-k="' + h(k) + '" data-c="' + h(c) + '" data-r="' + x + '" aria-pressed="' + (r === x) + '" class="' + (r === x ? 'r' + x : '') + '">' + t + '</button>').join('') + '</div>'
      + (i ? '<span></span>' : '<button class="stylo ' + (S.defaut[kd] ? 'plein' : '') + '" data-d="' + h(kd) + '" aria-label="Note sur ' + h(n.nom) + '">Note</button>') + '</div>'; }).join('')
      + '<div data-champ="' + h(kd) + '" hidden style="padding-top:8px"><input data-v="' + h(kd) + '" value="' + h(S.defaut[kd] || '') + '" maxlength="300" placeholder="Défaut vu (pour toi, jamais montré au client)" aria-label="Défaut vu"></div>'; }).join('');
}
function brancher(sec, f, e) {
  const z = sec.querySelector('.lignes');
  z.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    const k = b.dataset.k, c = b.dataset.c, r = +b.dataset.r, R = S.rep[k] = S.rep[k] || {};
    R[c] = R[c] === r ? null : r;       // null = réponse retirée : effacée aussi dans le Carnet
    if (R[c] === null && !file.length && !S.range) delete R[c];
    sauver(); z.innerHTML = lignes(f, e); brancher(sec, f, e);
    if (r === 2 && R[c] === 2 && f.nom === 'Grand débutant') proposerAvant(k, f, e);
  });
  z.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const x = [...z.querySelectorAll('[data-champ]')].find(y => y.dataset.champ === b.dataset.d); x.hidden = !x.hidden; if (!x.hidden) x.firstChild.focus(); });
  z.querySelectorAll('[data-v]').forEach(i => i.oninput = () => { S.defaut[i.dataset.v] = i.value; sauver(); });
}
/** Les étapes du grand débutant se suivent : on propose de valider d'un coup celles d'avant, jamais automatiquement. */
function proposerAvant(k, f, e) {
  const l = []; f.etapes.filter(x => x.n < e.n).forEach(x => sensDe(x).forEach(s => { const c = cleE(f, x, s); if (resultat(k, c) === undefined) l.push(c); }));
  if (!l.length) return;
  toast('Les étapes d\'avant ne sont pas notées pour ' + nageur(k).nom + '.', 'Toutes acquises', () => { l.forEach(c => { S.rep[k][c] = 2; }); sauver(); const y = window.scrollY; dessiner(); window.scrollTo(0, y); });
}

function bilan() {
  const vus = S.nageurs.filter(n => Object.values(S.rep[cleN(n)] || {}).some(r => r !== null)), ids = [...new Set(S.nageurs.map(n => n.id))];
  app.innerHTML = '<h2>' + (S.type === 'Bilan' ? 'Bilan' : S.type === 'Suivi' ? 'Suivi' : 'Diagnostic') + ' du ' + S.date.split('-').reverse().join('/') + '</h2>'
    + (vus.length < S.nageurs.length ? '<p class="avis">Rien de noté aujourd\'hui pour ' + S.nageurs.filter(n => !vus.includes(n)).map(n => h(n.nom)).join(', ') + '.</p>' : '')
    + S.nageurs.map(n => {
      const k = cleN(n), nv = niveauDe(k), pr = niveauPropose(k), p = priorite(k), l = aTravailler(k), pg = progres(k);
      return '<section class="carte"><div class="profil">' + (nv ? '<img alt="" src="animaux/' + nv.toLowerCase() + '.webp">' : '') + '<div><h3>' + h(n.nom) + '</h3><p>' + (nv ? h(nv) + (S.niveau[k] ? ', choisi par toi' : pr === nv && n.niveau !== nv ? ', niveau proposé' : '') : 'Pas encore de niveau') + '</p></div></div>'
        + '<div class="niveaux">' + NIVEAUX.map(a => '<button data-nv="' + a + '" data-k="' + h(k) + '" aria-pressed="' + (a === nv) + '" class="' + (a === nv ? 'choisi' : '') + '">' + image(a) + a + '</button>').join('') + '</div>'
        + D.frises.filter(f => f.etapes.some(e => etatEtape(k, f, e) !== undefined)).map(f => '<p style="margin-top:16px"><b>' + h(f.nom) + '</b> : ' + f.etapes.filter(e => etatEtape(k, f, e) === 2).length + ' étapes acquises sur ' + f.etapes.length + '</p><div class="frise">' + f.etapes.map(e => { const r = etatEtape(k, f, e); return '<i title="' + h(e.titre) + '" class="' + (r === undefined ? '' : 'r' + r) + '"></i>'; }).join('') + '</div>').join('')
        + (pg.length ? '<p><b>Progrès depuis le départ</b></p><ul style="margin:4px 0;padding-left:22px">' + pg.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '')
        + (p ? '<p style="margin-top:14px"><b>À travailler en premier</b></p><div class="rang">' + l.slice(0, 5).map(x => '<button data-tr="' + h(x.c) + '" data-k="' + h(k) + '" aria-pressed="' + (x.c === p.c) + '" class="' + (x.c === p.c ? 'choisi' : '') + '">' + h(x.e.titre) + '</button>').join('') + '</div><p>' + h(p.e.texte) + '</p>'
          + (p.e.ateliers.length ? '<details open><summary>Ateliers de ta bibliothèque</summary>' + p.e.ateliers.slice(0, 3).map(atelier).join('') + '</details>' : '<p class="note">Pas encore d\'atelier pour cette étape dans ta bibliothèque.</p>') : '')
        + '<p><button data-seul="' + h(k) + '" aria-pressed="' + !!S.seul[k] + '" class="' + (S.seul[k] ? 'choisi' : '') + '">' + (S.seul[k] ? 'Séance à faire seul : demandée' : 'Demander une séance à faire seul') + '</button></p></section>';
    }).join('')
    + (vus.length ? '<h2>Résumé pour l\'agenda</h2><p class="note">Colle-le dans la description du cours. Il deviendra un SMS à relire dans ton Journal.</p>' + ids.map((id, i) => '<p><textarea id="res' + i + '" aria-label="Résumé">' + h(resume(id)) + '</textarea></p><p><button data-copie="res' + i + '">Copier le résumé</button></p>').join('') : '');
  pied.innerHTML = '<div class="pied"><div class="large"><button id="retour">Corriger</button><button class="principal" id="ranger"' + (vus.length ? '' : ' disabled') + '>Ranger dans le Carnet</button></div></div>';
  const redessiner = () => { const y = window.scrollY; sauver(); dessiner(); window.scrollTo(0, y); };
  app.querySelectorAll('[data-nv]').forEach(b => b.onclick = () => { S.niveau[b.dataset.k] = b.dataset.nv; redessiner(); });
  app.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { S.travail[b.dataset.k] = b.dataset.tr; redessiner(); });
  app.querySelectorAll('[data-seul]').forEach(b => b.onclick = () => { S.seul[b.dataset.seul] = !S.seul[b.dataset.seul]; redessiner(); });
  app.querySelectorAll('[data-copie]').forEach(b => b.onclick = () => {
    const z = $('#' + b.dataset.copie), aLaMain = () => { z.focus(); z.select(); toast('Texte sélectionné : copie-le à la main.'); };
    try { navigator.clipboard.writeText(z.value).then(() => toast('Résumé copié.'), aLaMain); } catch (e) { aLaMain(); }
  });
  $('#retour').onclick = () => aller('observer');
  $('#ranger').onclick = () => {
    S.range = true; sauver();
    if (DEMO) { toast('Version d\'essai : ici, tout serait rangé dans ton Carnet.'); return; }
    const cle = S.date + '|' + S.type + '|' + S.nageurs.map(cleN).join('+');
    file = file.filter(x => x.cle !== cle).concat([{ cle, saisie: saisie() }]); garder(P + 'file', file);
    toast('Je range…'); viderFile();
  };
}

// ===== 5. Départ =====
window.addEventListener('online', viderFile);
if (S.date !== auj() && !Object.keys(S.rep).length) S = neuve();
dessiner();
if (!DEMO) { viderFile(); rafraichir(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
