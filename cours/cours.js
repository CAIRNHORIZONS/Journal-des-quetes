/* Cours particuliers (31/12/2026) – 1 à 3 nageurs. Sections :
   1 mémoire  2 passerelle Google  3 calculs (niveau, priorité, résumé)
   4 écrans : accueil, client, qui, seance, chrono, observer (diagnostic), bilan  5 départ
   Même serveur et même clé que le Journal. Fonctions du script : appDiagLire, appDiagClient, appDiagEnregistrer (diagnostic_part.js).
   Aucun nom de nageur dans ce fichier : tout vient du Carnet des séances. */
(function () {
'use strict';
// ===== 1. Mémoire de l'appareil =====
const DEMO = window.COURS_DEMO || null, P = DEMO ? 'cours-demo-' : 'cours-';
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
function neuve() { return { sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), exos: [], mesures: {}, bassin: 25, vue: 'accueil', date: auj(), type: 'Diagnostic', nageurs: [], frise: '', rep: {}, defaut: {}, niveau: {}, travail: {}, seul: {}, auto: {}, regle: {}, series: {}, fins: {}, cours: {}, tours: {}, cibles: {}, types: {}, part: 'eval', ligne: '', vise: '' }; }
function sauver(change) { if (change) S.change = true; garder(P + 'seance', S); }

// ===== 2. Passerelle avec le script Google =====
function appeler(fn, args) {
  if (DEMO) return Promise.resolve(fn === 'appDiagClient' ? DEMO.fiches[args[0]] : { ok: true });
  return fetch(API, { method: 'POST', body: JSON.stringify({ action: 'app', fn: fn, args: [CLE].concat(args) }) })
    .catch(() => { throw new Error('Pas de réseau'); }).then(r => r.text())
    .then(t => { let d; try { d = JSON.parse(t); } catch (e) { throw new Error('Le script Google ne répond pas correctement'); }
      if (!d.ok) throw new Error(d.erreur === 'Fonction inconnue.' ? 'Le script n\'est pas encore à jour pour cette appli' : d.erreur || 'Erreur du script'); return d.r; });
}
function rafraichir() {
  if (DEMO || !CLE) return Promise.resolve();
  return appeler('appDiagLire', []).then(r => { D = r; frais = {}; partagerGrimoire(); garder(P + 'fiches', fiches); [...new Set(coursRestants().filter(c => c.date === auj()).map(c => c.id))].reduce((p, id) => p.then(() => ouvrirFiche(id)), Promise.resolve()); garder(P + 'donnees', D); etatReseau = ''; if (S.vue === 'accueil') dessiner(); })
    .catch(e => { etatReseau = e.message; if (S.vue === 'accueil') dessiner(); });
}
/** Les exercices du Grimoire de cet appareil rejoignent la bibliothèque commune du Carnet, une seule fois chacun. */
function partagerGrimoire() {
  try { if (!localStorage.getItem('bordDeBassin.v1')) return; } catch (e) { return; }
  const connus = {}; (D.biblio || []).forEach(x => { connus[plat(x.texte).trim()] = 1; }); (D.masques || []).forEach(t => { connus[plat(t).trim()] = 1; });
  const l = grimoire().filter(x => { const c = plat(x.texte).trim(); if (connus[c]) return false; connus[c] = 1; return true; }).slice(0, 200);
  if (l.length) appeler('appBiblioAjouter', [l, 'Grimoire']).catch(() => {});   // on réessaiera à la prochaine ouverture
}
let envoi = false;
function viderFile() {
  if (envoi || !file.length || DEMO || !CLE) return Promise.resolve();
  envoi = true; const lot = file.slice(); let rate = '', faits = 0; const avis = [];
  // Une saisie refusée ne bloque pas les suivantes ; elle reste sur l'appareil.
  return lot.reduce((p, x) => p.then(() => appeler('appDiagEnregistrer', [x.saisie])).then(r => { if (r && r.avis) avis.push(...r.avis); faits++; file = file.filter(y => y !== x); garder(P + 'file', file.length ? file : null); }, e => { rate = e.message; }), Promise.resolve())
    .then(() => {
      envoi = false; etatReseau = rate;
      if (!rate && file.length) return viderFile();   // corrigée pendant l'envoi
      toast(rate ? 'Gardé sur l\'appareil, pas encore rangé : ' + rate + '.' : 'Rangé dans le Carnet des séances.' + (avis.length ? ' ' + avis.join('. ') + '.' : ''));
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
/** RÈGLE DES NIVEAUX, validée par Cairn le 31/12/2026, à affiner plus tard : c'est le seul endroit à changer.
 *  Du plus haut au plus bas ; le premier niveau dont toutes les étapes sont acquises est proposé. [de, à] = numéros d'étapes ; [] = toute la frise. */
const REGLE_NIVEAUX = [
  ['Orque', { 'Crawl adulte': [], 'Dos': [], 'Brasse': [], 'Papillon': [] }],
  ['Dauphin', { 'Crawl adulte': [1, 6], 'Dos': [] }],
  ['Manchot', { 'Crawl adulte': [1, 4] }],
  ['Loutre', { 'Grand débutant': [8, 8] }]       // se met seul sur le dos pour se reposer
];                                               // sinon : Grenouille
/** Niveau proposé : Cairn choisit toujours lui-même. */
function niveauPropose(k) {
  const vu = nom => { const f = frise(nom); return !!f && f.etapes.some(e => etatEtape(k, f, e) !== undefined); };
  const acquis = (nom, b) => { const f = frise(nom), l = f ? f.etapes.filter(e => !b.length || (e.n >= b[0] && e.n <= b[1])) : []; return l.length > 0 && l.every(e => etatEtape(k, f, e) === 2); };
  if (!D.frises.some(f => vu(f.nom))) return '';
  const r = REGLE_NIVEAUX.find(x => Object.keys(x[1]).every(nom => acquis(nom, x[1][nom])));
  // Vu directement dans une nage, sans passer par la frise Grand débutant : au moins Loutre
  return r ? r[0] : vu('Grand débutant') ? 'Grenouille' : 'Loutre';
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
  const fait = S.exos.length ? blocs().slice(0, 5).map(b => { const t = b.l.map(x => x.texte.replace(/[.;:]/g, ',')).join(', '); return b.g ? b.fois + ' fois ' + (b.l.length > 1 ? '(' + t + ')' : t) : t; }).join(', ') : S.type === 'Diagnostic' ? 'premier bilan dans l\'eau' : S.type === 'Bilan' ? 'bilan des progrès' : vus.slice(0, 4).join(', ');
  const ok = ns.map(n => ({ n, l: acquisDuJour(cleN(n)).slice(-3) })).filter(x => x.l.length).map(x => qui(x.n, x.l.join(', '))).join(' ; ');
  const tr = ns.map(n => ({ n, p: priorite(cleN(n)) })).filter(x => x.p).map(x => qui(x.n, '« ' + x.p.e.titre + ' » (' + x.p.e.texte.replace(/\s*\([^)]*\)/g, '') + ')')).join(' ; ');
  return 'Résumé : Fait : ' + (fait || 'séance') + '.' + (ok ? ' Réussi : ' + ok + '.' : '') + (tr ? ' À travailler : ' + tr + '.' : '') + seuls(ns, qui);
}
/** Fin du résumé. « Avec séance » demande à l'Oracle d'écrire la séance ; « Sans séance » l'enlève pour un client qui en a d'habitude. */
function seuls(ns, qui) {
  const l = ns.filter(n => seulDe(cleN(n)));
  if (!l.length) return ns.some(n => habituel(n.id)) ? ' Sans séance.' : '';
  return ' Entre deux cours : ' + l.map(n => { const a = autoDe(cleN(n)); return qui(n, a.nb + (a.nb > 1 ? ' séances' : ' séance') + ' de ' + a.duree + ' min à faire seul' + (a.volume ? ', environ ' + a.volume + ' m' + (a.nb > 1 ? ' chacune' : '') : '') + (a.nb > 1 ? ', ' + a.freq + ' fois par semaine' : '')); }).join(' ; ') + '. Avec séance.';
}
// ----- Séances en autonomie -----
const habituel = id => !!((D.clients.find(c => c.id === id) || {}).auto);
const seulDe = k => S.seul[k] === undefined ? habituel(k.split('|')[0]) : S.seul[k];
/** Mètres par minute de séance, repos compris (estimation à valider par Cairn ; il peut corriger chaque volume). */
const ALLURE = { Grenouille: 5, Loutre: 12, Manchot: 22, Dauphin: 32, Orque: 42 };
function prochainCours(id) { return ((fiches[id] || {}).avenir || []).concat(D.cours.filter(c => c.id === id)).map(c => c.date).filter(d => d > S.date).sort()[0] || ''; }
function autoDe(k) {
  const c = S.auto[k] || {}, av = (D.nageurs.find(n => cleN(n) === k) || {}).auto || {}, nb = c.nb || av.nb || 1, duree = c.duree || av.duree || 45;
  const volume = c.volume !== undefined ? c.volume : av.volume && av.duree === duree ? av.volume : Math.round(duree * (ALLURE[niveauDe(k)] || 5) / 50) * 50;
  const pro = prochainCours(k.split('|')[0]), jours = pro ? Math.max(1, Math.round((new Date(pro) - new Date(S.date)) / 864e5)) : 7;
  return { nb, duree, volume, freq: c.freq || Math.max(1, Math.min(7, Math.round(nb * 7 / jours))), pro, jours };
}
function autonomie(k) {
  const oui = seulDe(k), a = autoDe(k), sel = (c, l, v, nom, f) => '<label class="note">' + nom + '<select data-au="' + c + '" data-k="' + h(k) + '">' + [...new Set(l.concat(v))].sort((x, y) => x - y).map(x => '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + f(x) + '</option>').join('') + '</select></label>';
  return '<p style="margin-top:14px"><b>Séances en autonomie</b></p><div class="rang"><button data-seul="' + h(k) + '" data-o="1" aria-pressed="' + oui + '" class="' + (oui ? 'choisi' : '') + '">À construire</button><button data-seul="' + h(k) + '" data-o="" aria-pressed="' + !oui + '" class="' + (oui ? '' : 'choisi') + '">Aucune</button></div>'
    + (oui ? '<div class="deux" style="margin-top:10px">' + sel('nb', [1, 2, 3, 4, 5, 6], a.nb, 'Entre deux cours', x => x + (x > 1 ? ' séances' : ' séance')) + sel('duree', [20, 30, 45, 60, 75, 90], a.duree, 'Durée', x => x + ' min')
      + sel('volume', Array.from({ length: 13 }, (_, i) => Math.max(0, a.volume - 300 + i * 50)), a.volume, 'Volume par séance', x => x + ' m') + sel('freq', [1, 2, 3, 4, 5, 6, 7], a.freq, 'Fréquence', x => x + ' fois / sem.') + '</div>'
      + '<p class="note">Total : ' + (a.nb * a.volume).toLocaleString('fr-FR') + ' m et ' + a.nb * a.duree + ' min' + (a.pro ? ' d\'ici le prochain cours, ' + jourFr(a.pro) + ' (' + a.jours + (a.jours > 1 ? ' jours' : ' jour') + ')' : ', pas de prochain cours prévu') + '. Volume proposé selon le niveau et la durée.</p>' : '');
}
// ----- Règlement du cours -----
function reglement(id) {
  let l = D.cours.filter(c => c.id === id && c.date === S.date); if (!l.length) l = ((fiches[id] || {}).seances || []).filter(s => s.date === S.date && s.due);
  const nom = (D.clients.find(c => c.id === id) || {}).nom || id;
  return '<section class="carte"><h3>Règlement, ' + h(nom) + '</h3>' + (l.length ? l.map(c => {
    const k = id + '|' + c.heure, bloque = c.reglee && c.mode !== 'Espèces', v = S.regle[k] || (c.reglee ? 'especes' : '');
    return '<p>Cours de ' + h(c.heure) + (c.montant ? ', ' + euros(c.montant) : '') + '</p>' + (bloque ? '<p><span class="etiq r2">Déjà réglé</span> ' + h(c.mode || 'mode non précisé') + '</p>'
      : '<div class="rang">' + [['especes', 'Réglé en liquide'], ['non', 'Pas réglé']].map(x => '<button data-re="' + h(k) + '" data-v="' + x[0] + '" aria-pressed="' + (v === x[0]) + '" class="' + (v === x[0] ? 'choisi' : '') + '">' + x[1] + '</button>').join('') + '</div>' + (c.reglee && !S.regle[k] ? '<p class="note">Déjà noté réglé en liquide.</p>' : ''));
  }).join('') : '<p class="note">Pas de cours trouvé pour ce client le ' + jourFr(S.date) + '. Le règlement se note alors dans le Journal.</p>') + '</section>';
}
/** Exercices pour le Carnet : une ligne par nageur et par chrono gardé ; sans chrono, une seule ligne. */
function exosEnvoi() {
  const l = [], B = blocs(), G = B.filter(b => b.g), faites = b => tours(b).filter(Boolean).length, serie = x => { const b = blocDe(x.id), f = faites(b); return b.g ? 'Série ' + (G.findIndex(y => y.g === b.g) + 1) + ' : ' + b.fois + ' fois' + (f ? ', ' + f + (f > 1 ? ' faites' : ' faite') : '') : f ? 'Faite' : ''; };
  S.exos.forEach((x, i) => S.nageurs.forEach(n => {
    const k = cleN(n), m = finis(x.id, k), base = { id: n.id, nageur: n.nom, ref: x.id, ordre: i + 1, texte: x.texte, d: x.d || 0, nage: x.nage || '', remarque: x.remarque || '', serie: serie(x), bassin: S.bassin, prescription: cibleTexte(k, x), cible: sans(x, 'chrono') ? 0 : cible(k, x, 'chrono') };
    if (!m.length) l.push(Object.assign({ passage: 0, ms: 0, splits: [] }, base));
    m.forEach((p, j) => l.push(Object.assign({}, base, { d: distDe(p), bassin: p.b, passage: j + 1, ms: msDe(p), splits: splitsDe(p, k, x), recup: Math.round((p.recup || 0) / 1000), cible: distDe(p) === (x.d || 0) ? base.cible : 0 })));
  }));
  return l;
}
const contenu = () => S.exos.length || Object.keys(S.regle).length || Object.values(S.seul).some(Boolean) || Object.values(S.rep).some(r => Object.values(r).some(x => x !== null));
/** Met la séance en file pour le Carnet. Renvoyer la même séance la corrige. */
function mettreEnFile() {
  S.range = true; S.change = false; garder(P + 'seance', S); if (DEMO) return;
  file = file.filter(x => x.cle !== S.sid).concat([{ cle: S.sid, saisie: saisie() }]); garder(P + 'file', file); viderFile();
}
function saisie() {
  const notes = [];
  S.nageurs.forEach(n => { const k = cleN(n); D.frises.forEach(f => f.etapes.forEach(e => sensDe(e).forEach(s => {
    const c = cleE(f, e, s), r = dit(k, c); if (r === undefined) return;
    notes.push({ id: n.id, nageur: n.nom, frise: f.nom, n: e.n, sens: s, resultat: r === null ? '' : RES[r], defaut: r === null ? '' : (S.defaut[k + '|' + cleE(f, e)] || '') });
  }))); });
  return { sid: S.sid, date: S.date, type: S.type, notes, exercices: exosEnvoi(), types: Object.keys(S.types).map(t => ({ type: t, sans: S.types[t] })), autonomie: S.nageurs.filter(n => seulDe(cleN(n))).map(n => { const k = cleN(n), a = autoDe(k), p = priorite(k); return { id: n.id, nageur: n.nom, nb: a.nb, duree: a.duree, volume: a.volume, freq: a.freq, travail: p ? p.e.titre : '' }; }),
    reglements: Object.keys(S.regle).map(c => { const p = c.split('|'); return { id: p[0], heure: p[1], etat: S.regle[c] }; }), fiches: S.nageurs.map(n => { const k = cleN(n), p = priorite(k), x = { id: n.id, nageur: n.nom, public: n.public || '', niveau: niveauDe(k) }; if (p) x.travail = p.e.titre + ' : ' + p.e.texte; return x; }) };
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
function dessiner() { finDictee(); document.body.dataset.vue = S.vue; ({ accueil, client, qui, seance, chrono, observer, bilan })[S.vue]();  dock(); battre(); }
function aller(v) { S.vue = v; sauver(); dessiner(); window.scrollTo(0, 0); }

function accueil() {
  if (!CLE) {
    pied.innerHTML = ''; app.innerHTML = '<h2>Première ouverture</h2><p>Colle la clé de l\'application, la même que pour le Journal. Elle reste sur cet appareil.</p><p><input id="cle" autocomplete="off" aria-label="Clé de l\'application"></p><p><button class="principal" id="okcle">Ouvrir</button></p>';
    $('#okcle').onclick = () => { const v = $('#cle').value.trim(); if (!v) return; try { localStorage.setItem('cle-quetes', v); } catch (e) { /* mémoire bloquée */ } location.reload(); };
    return;
  }
  if (!D) { pied.innerHTML = ''; app.innerHTML = '<h2>' + (etatReseau ? 'Le Carnet ne s\'ouvre pas' : 'J\'ouvre ton Carnet…') + '</h2>' + (etatReseau ? '<p>' + h(etatReseau) + '. La première ouverture demande du réseau.</p><p><button id="re">Réessayer</button></p>' : ''); if (etatReseau) $('#re').onclick = () => { etatReseau = ''; dessiner(); rafraichir(); }; return; }
  const reste = coursRestants(), jours = {}; reste.forEach(c => { (jours[c.date] = jours[c.date] || []).push(c); });
  const finis = D.cours.filter(c => c.date === auj()).length - (jours[auj()] || []).length;
  const nomC = id => (D.clients.find(c => c.id === id) || { nom: id }).nom;
  const bouton = (c, id) => '<button data-cl="' + h(id) + '">' + c + '</button>';
  const dansSeance = S.nageurs.length && (contenu() || S.vueSeance);
  app.innerHTML = (DEMO ? '<p class="note">Version d\'essai : clients inventés, rien n\'est envoyé dans ton Carnet.</p>' : '')
    + (etatReseau && !file.length ? '<p class="note">Données gardées sur l\'appareil (' + h(etatReseau) + ').</p>' : '')
    + (file.length ? '<p class="avis">' + file.length + (file.length > 1 ? ' séances attendent d\'être rangées' : ' séance attend d\'être rangée') + ' dans le Carnet' + (etatReseau ? ' (' + h(etatReseau) + ')' : '') + '. <button id="renvoi" style="color:var(--encre)">Réessayer</button></p>' : '')
    + (dansSeance ? '<div class="carte"><h3>Séance ouverte</h3><p>' + S.nageurs.map(n => h(n.nom)).join(', ') + ', le ' + jourFr(S.date) + (S.range && !S.change ? ', déjà rangée' : '') + '</p><button class="principal" id="suite">Reprendre</button></div>' : '')
    + '<div class="duo"><div><h2>Cours d\'aujourd\'hui</h2>' + ((jours[auj()] || []).length ? '<div class="clients">' + jours[auj()].map(c => bouton('<span class="h">' + h(c.heure) + '</span><span>' + h(nomC(c.id)) + '</span><small>' + h(c.lieu) + '</small>', c.id)).join('') + '</div>' : '<p>' + (finis ? 'Tous les cours du jour sont faits.' : 'Pas de cours particulier aujourd\'hui.') + '</p>')
    + (finis && (jours[auj()] || []).length ? '<p class="note">' + (finis > 1 ? finis + ' cours déjà faits, retirés de la liste.' : '1 cours déjà fait, retiré de la liste.') + '</p>' : '')
    + (Object.keys(jours).some(d => d > auj()) ? '<details><summary>Les 7 prochains jours</summary>' + Object.keys(jours).filter(d => d > auj()).sort().map(d => '<p><b>' + jourFr(d) + '</b></p><div class="clients">' + jours[d].map(c => bouton('<span class="h">' + h(c.heure) + '</span><span>' + h(nomC(c.id)) + '</span><small>' + h(c.lieu) + '</small>', c.id)).join('') + '</div>').join('') + '</details>' : '')
    + '</div><div><h2>Tous tes clients</h2><p><input id="cherche" type="search" placeholder="Chercher un client ou un nageur" aria-label="Chercher un client ou un nageur" autocomplete="off"></p><div class="clients" id="tous"></div></div></div>';
  pied.innerHTML = '';
  const lister = () => {
    const q = plat($('#cherche').value), l = D.clients.map(c => ({ c, n: D.nageurs.filter(x => x.id === c.id).map(x => x.nom) })).filter(x => plat(x.c.nom + ' ' + x.n.join(' ')).includes(q))
      .sort((a, b) => (b.c.dernier || '').localeCompare(a.c.dernier || '') || a.c.nom.localeCompare(b.c.nom, 'fr'));
    $('#tous').innerHTML = l.map(x => bouton('<span>' + h(x.c.nom) + '</span><small>' + h(x.n.filter(y => plat(y) !== plat(x.c.nom)).join(', ')) + '</small><small>' + (x.c.dernier ? jourFr(x.c.dernier) : '') + '</small>', x.c.id)).join('') || '<p>Personne à ce nom.</p>';
    app.querySelectorAll('[data-cl]').forEach(b => b.onclick = () => { S.client = b.dataset.cl; aller('client'); });
  };
  $('#cherche').oninput = lister; lister();
  if ($('#renvoi')) $('#renvoi').onclick = viderFile;
  if ($('#suite')) $('#suite').onclick = () => aller('seance');
}
const plat = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const jourFr = d => { const m = String(d).split('-'); return m.length === 3 ? new Date(+m[0], m[1] - 1, +m[2]).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: m[0] === auj().slice(0, 4) ? undefined : 'numeric' }) : ''; };
const euros = x => Number(x || 0).toLocaleString('fr-FR', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€';
/** Cours à venir, dans l'ordre : un cours disparaît dès que son heure de fin est passée. */
function coursRestants() {
  const d = new Date(), mn = d.getHours() * 60 + d.getMinutes(), min = t => { const m = String(t).split(':'); return m.length === 2 ? m[0] * 60 + +m[1] : -1; };
  return D.cours.filter(c => { if (c.date !== auj()) return c.date > auj(); const f = min(c.fin) >= 0 ? min(c.fin) : min(c.heure) >= 0 ? min(c.heure) + 60 : 1440; return !c.fait && f > mn; });
}

// ----- Fiche d'un client -----
// Les fiches des cours du jour sont chargées d'avance, pour marcher sans réseau au bord du bassin.
let fiches = lireM(P + 'fiches', {}), frais = {};      // frais[id] : true = lue aujourd'hui, texte = erreur
function ouvrirFiche(id) {
  if (frais[id] === true) return Promise.resolve();
  return appeler('appDiagClient', [id]).then(x => { fiches[id] = x; frais[id] = true; const l = Object.keys(fiches); if (l.length > 20) delete fiches[l[0]]; if (!DEMO) garder(P + 'fiches', fiches); }, e => { frais[id] = e.message; });
}
function client() {
  const id = S.client, c = D.clients.find(x => x.id === id); if (!c) { aller('accueil'); return; }
  const f = fiches[id], ns = D.nageurs.filter(n => n.id === id);
  if (!frais[id]) { frais[id] = 'Lecture en cours'; ouvrirFiche(id).then(() => { if (S.vue === 'client' && S.client === id) { const y = window.scrollY; dessiner(); window.scrollTo(0, y); } }); }
  const souci = frais[id] !== true && frais[id] !== 'Lecture en cours' ? frais[id] : '';
  const pl = l => l.map(x => '<li>' + h(x) + '</li>').join('');
  app.innerHTML = '<h2>' + h(c.nom) + '</h2>' + (ns.length ? '<div class="rang nageurs">' + ns.map(n => '<span class="rang" style="align-items:center">' + image(n.niveau) + '<b>' + h(n.nom) + '</b></span>').join('') + '</div>' : '')
    + (souci ? '<p class="avis">' + (f ? 'Suivi gardé sur l\'appareil, peut-être pas à jour' : 'Suivi indisponible') + ' (' + h(souci) + '). <button id="re" style="color:var(--encre)">Réessayer</button></p>' : '')
    + (!f ? (souci ? '' : '<p>J\'ouvre le suivi…</p>') : (f.objectif ? '<p>Objectif : ' + h(f.objectif) + '</p>' : '')
      + '<div class="duo"><div><div class="deux"><div class="carte"><p class="note">Règlements</p><p class="solde">' + (f.reste > 0 ? 'Reste ' + euros(f.reste) : 'À jour') + '</p><p class="note">' + euros(f.regle) + ' réglés' + (f.avance > 0 ? ', ' + euros(f.avance) + ' d\'avance' : '') + '</p></div>'
      + '<div class="carte"><p class="note">Prochain cours</p>' + (f.avenir.length ? '<p class="solde" style="font-size:20px">' + jourFr(f.avenir[0].date) + '</p><p class="note">' + h(f.avenir[0].heure + ', ' + f.avenir[0].lieu) + '</p>' : '<p class="solde" style="font-size:20px">Rien de prévu</p>') + '</div></div>'
      + (f.avenir.length > 1 ? '<details><summary>Tous les cours à venir (' + f.avenir.length + ')</summary><ul class="liste">' + pl(f.avenir.map(a => jourFr(a.date) + ' à ' + a.heure + ', ' + a.lieu)) + '</ul></details>' : '')
      + (f.versements.length ? '<details><summary>Derniers règlements reçus</summary><ul class="liste">' + pl(f.versements.map(v => jourFr(v.date) + ' : ' + euros(v.montant) + ', ' + v.mode)) + '</ul></details>' : '')
      + '</div><div><h2>Historique (' + f.nb + ' cours faits)</h2>' + (f.seances.length ? f.seances.map((s, i) => histoire(s, f.jours[s.date] && f.seances.findIndex(y => y.date === s.date) === i ? f.jours[s.date] : null, ns.length > 1)).join('') : '<p>Pas encore de séance.</p>') + '</div></div>');
  pied.innerHTML = '<div class="pied"><div class="large"><button id="acc">Accueil</button><button class="principal" id="go">Commencer la séance</button></div></div>';
  $('#acc').onclick = () => aller('accueil'); if ($('#re')) $('#re').onclick = () => { delete frais[id]; dessiner(); };
  $('#go').onclick = () => commencer(id);
}
function histoire(s, j, plusieurs) {
  const q = n => plusieurs && n ? h(n) + ' : ' : '';
  const ex = {}; (j ? j.exercices : []).forEach(x => { const k = x.ordre + x.texte; (ex[k] = ex[k] || { x, t: [] }).t.push(x); });
  return '<div class="carte"><div class="rang" style="justify-content:space-between;align-items:center"><b>' + jourFr(s.date) + (s.heure ? ', ' + h(s.heure) : '') + '</b>' + (s.due ? '<span class="etiq ' + (s.reglee ? 'r2' : 'r1') + '">' + (s.reglee ? 'Réglé' : 'À régler') + '</span>' : '<span class="etiq gris">' + h(s.statut) + '</span>') + '</div>'
    + '<p class="note">' + h([s.lieu, s.due ? s.statut + ', ' + euros(s.montant) : ''].filter(Boolean).join(' · ')) + '</p>'
    + (j ? '<details><summary>Contenu de la séance</summary>'
      + (Object.keys(ex).length ? '<ul class="liste">' + Object.values(ex).map(e => '<li><b>' + h(e.x.texte) + '</b>' + (e.x.serie ? ', ' + h(e.x.serie.replace(/^.*: /, '')) : '') + (e.x.remarque ? ' (' + h(e.x.remarque) + ')' : '') + e.t.filter(t => t.temps).map(t => '<br>' + q(t.nageur) + h(t.temps) + '<br><span class="note">' + h([t.tranches, t.virages && 'virages ' + t.virages, t.coulees && 'coulées en m, ' + t.coulees, t.propulsion && 'propulsion ' + t.propulsion, t.coups && 'coups de bras ' + t.coups, t.prescription && 'objectif ' + t.prescription, t.recup && 'parti après ' + court(t.recup * 1000) + ' de récup'].filter(Boolean).join(' ; ')) + '</span>').join('') + '</li>').join('') + '</ul>' : '')
      + (j.etapes.length ? '<ul class="liste">' + j.etapes.map(e => '<li>' + q(e.nageur) + h(e.titre + (e.sens ? ' (' + e.sens.toLowerCase() + ')' : '')) + ' : ' + h(e.resultat.toLowerCase()) + (e.defaut ? '<br><span class="note">Défaut vu : ' + h(e.defaut) + '</span>' : '') + '</li>').join('') + '</ul>' : '') + ((j.autonomie || []).length ? '<ul class="liste">' + j.autonomie.map(a => '<li>' + q(a.nageur) + 'en autonomie, ' + a.nb + ' × ' + a.duree + ' min, ' + a.volume + ' m, ' + a.freq + ' fois par semaine</li>').join('') + '</ul>' : '') + '</details>' : '<p class="note">Pas de contenu noté.</p>') + '</div>';
}
/** Nouvelle séance pour ce client. La séance ouverte est d'abord rangée toute seule : rien ne se perd. */
function commencer(id) {
  if (S.nageurs.some(n => court1(cleN(n))) && !(S.nageurs.some(n => n.id === id) && S.date === auj())) { toast('Un chrono tourne encore pour ' + S.nageurs.filter(n => court1(cleN(n))).map(n => n.nom).join(', ') + '. Arrête-le d\'abord.'); return; }
  if (S.nageurs.some(n => n.id === id) && S.date === auj() && contenu()) { aller('seance'); return; }
  if (contenu() && (S.change || !S.range)) { mettreEnFile(); toast('La séance précédente a été gardée.'); }
  const bassin = S.bassin, repli = S.plie; S = neuve(); S.bassin = bassin; if (repli !== undefined) S.plie = repli; choisis = []; grouper = false; S.client = id; S.vueSeance = true;
  const ns = D.nageurs.filter(n => n.id === id); ns.slice(0, 3).forEach(n => S.nageurs.push({ id: n.id, nom: n.nom, public: n.public, niveau: n.niveau }));
  if (ns.some(n => Object.keys(n.notes || {}).length)) S.type = 'Suivi';
  if (ns.length && ns.length <= 3) { S.frise = depart(); aller('seance'); } else aller('qui');
}
const NAV = [['seance', 'Séance'], ['observer', 'Diagnostic'], ['bilan', 'Bilan']];
function menu() {
  pied.innerHTML = '<div class="pied"><div class="large menu"><button data-v="accueil">Accueil</button>' + NAV.map(v => '<button data-v="' + v[0] + '" class="' + (S.vue === v[0] ? 'choisi' : '') + '"' + (S.vue === v[0] ? ' aria-current="page"' : '') + '>' + v[1] + '</button>').join('') + '</div></div>';
  pied.querySelectorAll('[data-v]').forEach(b => b.onclick = () => aller(b.dataset.v));
}

// ----- Séance : exercices -----
// Nages, formes, précisions, matériel et allures : listes du Grimoire (../nageurs/donnees.js), une seule liste pour les deux applis.
const FOIS = [2, 3, 4, 5, 6, 8, 10, 12];
const nomNage = i => (NAGES.find(n => n.id === i) || NAGES[0]).nom, laForme = i => FORMES.find(f => f.id === i) || FORMES[0];
const precisions = b => { const f = laForme(b.forme); return f.prec === 'EDUCATIFS' ? EDUCATIFS[b.nage] || [] : f.prec; };
const textePartie = b => { const f = laForme(b.forme); return b.d + ' m ' + nomNage(b.nage) + (f.texte ? ' ' + f.texte : '') + (b.prec ? ' ' + b.prec : '') + (b.plus ? ' + ' + b.plus : '') + (b.allure ? ', ' + b.allure : ''); };
let brouillon = { d: 50, nage: 'crawl', forme: 'complete', prec: '', plus: '', allure: '' }, choisis = [], foisChoix = 3;

// ----- Bibliothèque commune : le Carnet, l'historique, le Grimoire de cet appareil, les ateliers -----
function grimoire() {
  let l = []; const parties = e => (e.parties || []).map(b => ({ texte: textePartie(b), d: +b.d || 0, nage: nomNage(b.nage), consigne: (e.parties.length === 1 && e.consigne) || '', reussi: (e.parties.length === 1 && e.reussi) || '' }));
  try { const g = DEMO ? null : JSON.parse(localStorage.getItem('bordDeBassin.v1')); if (g) l = (g.biblio || []).concat(...(g.seances || []).map(s => s.exercices || [])); } catch (e) { /* Grimoire absent de cet appareil */ }
  if (!l.length) l = [].concat(...SEANCES_DEPART.map(s => s.exercices));
  return [].concat(...l.map(parties));
}
let cacheBiblio = null;
function biblio() {
  if (cacheBiblio && cacheBiblio.pour === D) return cacheBiblio.l;
  const vus = {}, l = [], mettre = (x, n) => { const c = plat(x.texte).trim(); if (!c) return; if (vus[c]) { vus[c].n = Math.max(vus[c].n, n); return; } vus[c] = { texte: x.texte, d: +x.d || 0, nage: x.nage || '', n, c: ' ' + c.replace(/[^a-z0-9]+/g, ' ') }; l.push(vus[c]); };
  (D.biblio || []).forEach(x => mettre(x, x.n || 0)); grimoire().forEach(x => mettre(x, 0));
  D.frises.forEach(f => f.etapes.forEach(e => e.ateliers.forEach(a => mettre({ texte: a.nom }, 0))));
  const masques = (D.masques || []).map(t => plat(t).trim());
  cacheBiblio = { pour: D, l: l.filter(x => !masques.includes(plat(x.texte).trim())) }; return cacheBiblio.l;
}
/** « 4x50 cr » → 4 fois, 50 m, crawl. Ce qui est écrit reste tel quel si rien n'est reconnu. */
function comprendre(t) {
  let fois = 1, r = t.trim().replace(/\s+/g, ' '); const f = r.match(/^(\d{1,2}) ?(?:x|×|\*|fois) ?(?=\S)/i); if (f) { fois = Math.max(1, +f[1]); r = r.slice(f[0].length); }
  const m = r.match(/^(\d{2,4}) ?(?:m\b|mètres?)? ?(.*)$/i), d = m ? +m[1] : 0, mots = m ? m[2] : r;
  const abr = { cr: 'crawl', pap: 'papillon', '4n': '4 nages', br: 'brasse' }, un = plat(mots).split(' ')[0], nage = (NAGES.find(n => un.length > 1 && (abr[un] === n.nom || plat(n.nom).indexOf(un) === 0)) || {}).nom || (NAGES.find(n => (' ' + plat(mots) + ' ').includes(' ' + n.nom + ' ')) || {}).nom || '';
  const reste = nage && plat(nage).indexOf(un) === 0 || abr[un] === nage ? (nage + ' ' + mots.split(' ').slice(nage === '4 nages' && /^4 /.test(mots) ? 2 : 1).join(' ')).trim() : mots;
  return { fois, d, nage, cherche: r, texte: d ? (d + ' m ' + reste).trim() : r.charAt(0).toUpperCase() + r.slice(1) };
}
function suggestions(t) {
  const c = comprendre(t), q = plat(c.cherche).replace(/(\d+) ?m\b/g, '$1').split(/[^a-z0-9]+/).filter(Boolean); if (!q.length) return [];
  const l = biblio().filter(x => q.every(m => x.c.includes(' ' + m))).sort((a, b) => b.n - a.n || a.c.indexOf(' ' + q[0]) - b.c.indexOf(' ' + q[0]) || a.texte.length - b.texte.length).slice(0, 5);
  return l.map(x => ({ x, fois: c.fois }));
}

/** Les lignes d'une même répétition restent côte à côte : [{ g, fois, l: [exercices] }]. */
function blocs() { const r = []; S.exos.forEach(x => { const b = r[r.length - 1]; if (x.g && b && b.g === x.g) b.l.push(x); else r.push({ g: x.g || '', fois: x.g ? S.series[x.g] || 1 : 1, l: [x] }); }); return r; }
function totalMetres() { return blocs().reduce((t, b) => t + b.fois * b.l.reduce((s, x) => s + (x.d || 0), 0), 0); }
function repeter(ids, fois) {
  const i = S.exos.findIndex(x => ids.includes(x.id)), l = S.exos.filter(x => ids.includes(x.id)), g = 'g' + Date.now().toString(36);
  const avant = S.exos.slice(0, i), ap = S.exos.slice(i).filter(x => !ids.includes(x.id));
  // jamais au milieu d'une autre répétition : on se place après elle
  const autre = avant.length && avant[avant.length - 1].g; while (autre && ap.length && ap[0].g === autre) avant.push(ap.shift());
  l.forEach(x => { x.g = fois > 1 ? g : ''; }); if (fois > 1) S.series[g] = fois;
  S.exos = avant.concat(l, ap);
}
function monter(id) {
  const x = S.exos.find(y => y.id === id), B = blocs(), k = B.findIndex(b => b.l.includes(x)), b = B[k], i = b.l.indexOf(x);
  if (i > 0) { b.l.splice(i, 1); b.l.splice(i - 1, 0, x); } else if (k > 0) { B.splice(k, 1); B.splice(k - 1, 0, b); }
  S.exos = [].concat(...B.map(y => y.l));
}

// ----- Notes par exercice, tapées ou dictées. La voix est transcrite par le navigateur (Chrome : par Google). -----
const Voix = window.SpeechRecognition || window.webkitSpeechRecognition;
let dictee = null;
function cadreNote(x) { return '<div class="notes"><textarea data-rq="' + x.id + '" maxlength="600" rows="1" placeholder="Note pour toi" aria-label="Note, ' + h(x.texte) + '">' + h(x.remarque || '') + '</textarea><button data-mic="' + x.id + '" aria-label="Dicter la note, ' + h(x.texte) + '">Dicter</button></div>'; }
function finDictee() { if (!dictee) return; const d = dictee; dictee = null; try { d.r.stop(); } catch (e) { /* déjà arrêtée */ } const b = app.querySelector('[data-mic="' + d.id + '"]'); if (b) { b.textContent = 'Dicter'; b.classList.remove('ecoute'); } }
function brancherNotes() {
  const haut = t => { t.style.height = 'auto'; t.style.height = Math.max(48, t.scrollHeight + 2) + 'px'; };
  const garderNote = (id, v) => { const x = S.exos.find(y => y.id === id); if (x) { x.remarque = v.slice(0, 600); sauver(true); } };
  app.querySelectorAll('[data-rq]').forEach(t => { haut(t); t.oninput = () => { garderNote(t.dataset.rq, t.value); haut(t); }; });
  app.querySelectorAll('[data-mic]').forEach(b => b.onclick = () => {
    const id = b.dataset.mic, zone = () => app.querySelector('[data-rq="' + id + '"]');
    if (dictee) { const meme = dictee.id === id; finDictee(); if (meme) return; }
    const clavier = m => { finDictee(); if (zone()) zone().focus(); toast(m + ' Utilise le micro de ton clavier.'); };
    if (!Voix) { clavier('Ce navigateur ne sait pas dicter ici.'); return; }
    const d = dictee = { id, r: null, base: zone().value.trim() }; b.textContent = 'Arrêter'; b.classList.add('ecoute');
    // Une phrase à la fois, puis on réécoute : en continu, Android répète des mots
    const ecouter = () => {
      const r = d.r = new Voix(); r.lang = 'fr-FR'; r.interimResults = true; r.continuous = false; let der = '';
      r.onresult = e => { der = Array.from(e.results).map(y => y[0].transcript).join('').trim(); const t = (d.base ? d.base + (/[.!?]$/.test(d.base) ? ' ' : '. ') : '') + der.charAt(0).toUpperCase() + der.slice(1); garderNote(id, t); if (zone()) { zone().value = t; haut(zone()); } d.der = t; };
      r.onerror = e => { if (dictee !== d) return; if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') clavier('Micro non autorisé ici.'); else if (e.error === 'network') clavier('La dictée a besoin du réseau.'); else if (e.error === 'no-speech') finDictee(); };
      r.onend = () => { if (d.der) { d.base = d.der; } if (dictee === d) { if (der) ecouter(); else finDictee(); } };
      try { r.start(); } catch (e) { clavier('La dictée n\'a pas démarré.'); }
    };
    ecouter();
  });
}

// ===== Écran de séance (pensé pour l'iPad) =====
// Gauche : sommaire (structure, séries faites, ajout). Droite : tableau de bord, ou un exercice avec une colonne par nageur.
// Les chronos vivent dans S.mesures : changer d'écran, ajouter ou déplacer un exercice ne les arrête jamais.
const cleBloc = b => b.g || b.l[0].id, blocDe = id => blocs().find(b => b.l.some(x => x.id === id)), exo = id => S.exos.find(x => x.id === id);
const passages = (idx, k) => (S.mesures[idx] || {})[k] || [], finis = (idx, k) => passages(idx, k).filter(p => p.fini);
function enCours(k) { const c = S.cours[k], p = c && passages(c.x, k).find(y => y.id === c.id); return p && exo(c.x) ? { x: exo(c.x), p } : null; }
const court1 = k => { const e = enCours(k); return !!e && !e.p.fini; };
const nbMurs = (d, b) => Math.max(1, Math.ceil(d / b)), metres = (i, d, b) => d ? Math.min((i + 1) * b, d) : 0;
const msDe = p => p.touches.length ? p.touches[p.touches.length - 1].ms : 0, distDe = p => metres(p.touches.length - 1, p.d, p.b);
const dernierVirage = p => Math.min(p.touches.length - (p.fini ? 2 : 1), nbMurs(p.d, p.b) - 2);

// ----- Séries faites : cochées à la main, ou toutes seules quand tous les nageurs ont leur chrono -----
function tours(b) {
  const l = b.l.filter(x => !sans(x, 'chrono')), m = S.tours[cleBloc(b)] || {};
  return Array.from({ length: b.fois }, (_, i) => m[i] !== undefined ? m[i] : l.length > 0 && l.every(x => S.nageurs.every(n => finis(x.id, cleN(n)).length > i)));
}
const metresBloc = b => b.l.reduce((s, x) => s + (x.d || 0), 0);
const totalFait = () => blocs().reduce((t, b) => t + tours(b).filter(Boolean).length * metresBloc(b), 0);

// ----- Données sans objet : pour cette série (x.sans), ou pour toujours pour ce type d'exercice (bibliothèque) -----
const DONNEES = { chrono: 'Chrono', coups: 'Coups de bras', virage: 'Virages', coulee: 'Coulées' };
const typeDe = x => plat(x.texte).trim().replace(/^\d+ m /, '').replace(new RegExp(', (' + ALLURES.map(plat).join('|') + ')$'), '');
function sansType(x) {
  const t = typeDe(x), D2 = D.types || {}; if (S.types[t]) return S.types[t]; if (D2[t]) return D2[t];
  const b = (D.biblio || []).find(y => y.sans && typeDe(y) === t); if (b) return b.sans;
  if (!x.d) return ['coups', 'virage', 'coulee'];
  return /jambes|battement|planche/.test(t) && !/planche sur|bras/.test(t.replace(/bras (tendus|devant|le long)/g, '')) ? ['coups'] : [];
}
const sans = (x, c) => x.sans && x.sans[c] !== undefined ? x.sans[c] : sansType(x).includes(c);
function mettreSans(x, c, oui, toujours) {
  if (!toujours) { x.sans = Object.assign({}, x.sans, { [c]: oui }); return; }
  S.types[typeDe(x)] = sansType(x).filter(y => y !== c).concat(oui ? c : []); if (x.sans) delete x.sans[c];
  D.types = Object.assign({}, D.types, S.types); if (!DEMO) garder(P + 'donnees', D);
}

// ----- Prescription : objectifs par nageur, préremplis avec ses derniers résultats. Seul le chrono dépend de l'exercice. -----
function cible(k, x, c) {
  const m = ((S.cibles[x.id] || {})[k] || {})[c]; if (m !== undefined) return m;
  const d = (D.nageurs.find(n => cleN(n) === k) || {}).derniers || {}; if (c === 'chrono') return (d.chronos || {})[cleRec(x, x.d || 0)] || 0;
  const g = (d.nages || {})[x.nage] || {}; return c === 'coups' ? (g.coups || {})[S.bassin] || 0 : g[c];
}
function mettreCible(k, x, c, v) { const m = S.cibles[x.id] = S.cibles[x.id] || {}; m[k] = Object.assign({}, m[k], { [c]: v }); }
const m1 = v => String(v).replace('.', ',') + ' m', propT = l => (l || []).join(' + ').toLowerCase();
function cibleTexte(k, x) {
  const c = y => cible(k, x, y), v = !sans(x, 'virage') && x.d > S.bassin, co = !sans(x, 'coulee');
  return [!sans(x, 'chrono') && c('chrono') && temps(c('chrono')), !sans(x, 'coups') && c('coups') && c('coups') + ' coups', v && c('virage') && (c('virage') === 'Main' ? 'virage main' : 'culbute'), co && v && c('coulee') && 'coulée ' + m1(c('coulee')), co && c('depCoulee') && 'départ ' + m1(c('depCoulee')), c('recup') && 'récup ' + court(c('recup') * 1000)].filter(Boolean).join(', ');
}

// ----- Évaluation : une valeur non saisie suit le virage d'avant, puis le passage d'avant, puis la dernière séance (alors « reprise ») -----
function avantLui(p, k, x) { let r = null; S.exos.forEach(y => { if (y.nage === x.nage) finis(y.id, k).forEach(q => { if (q !== p && q.t0 < p.t0 && (!r || q.t0 > r.p.t0)) r = { p: q, x: y }; }); }); return r; }
function eff(p, j, c, k, x) {
  for (let i = j; i >= 0; i--) if (p.touches[i][c] !== undefined) return { v: p.touches[i][c], own: i === j };
  const a = avantLui(p, k, x); if (a && (c !== 'coups' || a.p.b === p.b)) return Object.assign(eff(a.p, c === 'coups' ? a.p.touches.length - 1 : dernierVirage(a.p), c, k, a.x), { own: false });
  return { v: cible(k, x, c), repris: true };
}
function effDep(p, c, k, x) {
  if (p.dep[c] !== undefined) return { v: p.dep[c], own: true };
  const a = avantLui(p, k, x); if (a) return Object.assign(effDep(a.p, c, k, a.x), { own: false });
  return { v: cible(k, x, c === 'coulee' ? 'depCoulee' : 'depProp'), repris: true };
}
/** Tranches d'un passage, valeurs suivies comprises. r = champs repris de la dernière séance, pas observés aujourd'hui. */
function splitsDe(p, k, x) {
  const l = [], mettre = (s, c, e, vide) => { const v = e.v; if (v === undefined || v === '' || v === 0 || (Array.isArray(v) && !v.length)) { s[c] = vide; return; } s[c] = v; if (e.repris) s.r.push(c); };
  if (!sans(x, 'coulee')) { const s = { m: 0, ms: 0, virage: '', r: [] }; mettre(s, 'coulee', effDep(p, 'coulee', k, x), 0); mettre(s, 'prop', effDep(p, 'prop', k, x), []); if (s.coulee || s.prop.length) l.push(s); }
  p.touches.forEach((o, i) => {
    const s = { m: metres(i, p.d, p.b), ms: o.ms, virage: '', coulee: 0, prop: [], coups: 0, r: [] }, v = i <= dernierVirage(p);
    if (v && !sans(x, 'virage')) mettre(s, 'virage', eff(p, i, 'virage', k, x), ''); if (v && !sans(x, 'coulee')) { mettre(s, 'coulee', eff(p, i, 'coulee', k, x), 0); mettre(s, 'prop', eff(p, i, 'prop', k, x), []); }
    if (!sans(x, 'coups')) mettre(s, 'coups', eff(p, i, 'coups', k, x), 0); l.push(s);
  });
  return l;
}

// ----- Chronos : un par nageur, chacun sur son exercice -----
const RECUP_MAX = 30 * 6e4;      // au-delà, ce n'est plus une récupération
const recupDe = k => { const f = S.fins[k]; return f && Date.now() - f < RECUP_MAX ? f : 0; };
/** Prochaine ligne de ce nageur dans ce bloc : celle visée par Cairn, sinon la suivante après sa dernière mesure. */
function suivant(k, b) {
  let l = b.l.filter(x => !sans(x, 'chrono')); if (!l.length) l = b.l; const vise = l.find(x => x.id === S.vise); if (vise) return vise;
  let der = null, t = 0; l.forEach(x => finis(x.id, k).forEach(p => { if (p.t0 > t) { t = p.t0; der = x; } })); return der ? l[(l.indexOf(der) + 1) % l.length] : l[0];
}
function lancer(k, x, t) {
  const r = recupDe(k), p = { id: 'p' + t.toString(36), t0: t, d: x.d || 0, b: S.bassin, touches: [], dep: {}, recup: r ? t - r : 0, fini: false, prec: S.cours[k] || null }, m = S.mesures[x.id] = S.mesures[x.id] || {};
  (m[k] = m[k] || []).push(p); S.cours[k] = { x: x.id, id: p.id }; veiller();
}
function finir(k, p) { p.fini = true; p.finAv = S.fins[k] || 0; S.fins[k] = p.t0 + msDe(p); }
function rouvrir(k, p) { p.fini = false; if (p.finAv) S.fins[k] = p.finAv; else delete S.fins[k]; }
/** Une touche sur un nageur : départ, mur, arrivée ou relance. Deux touches en moins de 1,5 s : la seconde est un rebond du doigt. */
function toucher(k, b) {
  const t = Date.now(), e = enCours(k), p = e && e.p; if (p && t - p.t0 - msDe(p) < 1500) return;
  if (!p || p.fini) { lancer(k, suivant(k, b), t); if (S.nageurs.every(n => court1(cleN(n)))) S.vise = ''; }
  else { p.touches.push({ ms: t - p.t0 }); if (p.touches.length >= nbMurs(p.d, p.b)) finir(k, p); }
  sauver(true); maj();
}
function arreter(k) { const e = enCours(k); if (!e || e.p.fini) return; const p = e.p, t = Date.now() - p.t0; if (!p.touches.length || t - msDe(p) >= 1500) p.touches.push({ ms: t }); finir(k, p); sauver(true); maj(); }
function annuler(k) {
  const e = enCours(k); if (!e) return; const p = e.p;
  if (p.fini) { rouvrir(k, p); p.touches.pop(); } else if (p.touches.length) p.touches.pop(); else { retirerPassage(e.x.id, k, p); S.cours[k] = p.prec; }
  sauver(true); maj();
}
function retirerPassage(idx, k, p) { const l = passages(idx, k), i = l.indexOf(p); if (i >= 0) l.splice(i, 1); return i; }
function ratee(k, idx, p) {
  const e = enCours(k), actuel = !!e && e.p === p, fin = S.fins[k], sid = S.sid, i = retirerPassage(idx, k, p), av = S.cours[k];
  if (actuel) { if (p.fini) { if (p.finAv) S.fins[k] = p.finAv; else delete S.fins[k]; } S.cours[k] = p.prec; }
  sauver(true); if (S.vue === 'seance') redessinerIci(); else maj();
  toast('Mesure retirée.', 'Remettre', () => { if (S.sid !== sid) return; const m = S.mesures[idx] = S.mesures[idx] || {}; (m[k] = m[k] || []).splice(i, 0, p); if (actuel && !court1(k)) { S.cours[k] = av; if (fin) S.fins[k] = fin; } else if (!p.fini) m[k].splice(m[k].indexOf(p), 1); sauver(true); redessinerIci(); });
}
let boucle = 0, veille = null;
function arreterHorloge() { cancelAnimationFrame(boucle); boucle = 0; }
function battre() { arreterHorloge(); if (!document.querySelector('[data-t],[data-rc]')) return; const tic = () => { const t = Date.now(); document.querySelectorAll('[data-t]').forEach(z => { z.textContent = temps(t - z.dataset.t); }); document.querySelectorAll('[data-rc]').forEach(z => { z.textContent = court(t - z.dataset.rc); }); boucle = requestAnimationFrame(tic); }; tic(); }
function redessinerIci() { const y = window.scrollY; dessiner(); window.scrollTo(0, y); }
/** Après une touche : seulement ce qui change. Un exercice en train d'être écrit dans le sommaire n'est pas effacé. */
function maj() { if ($('#blocs')) dessinerBlocs(); if (S.vue === 'chrono') S.nageurs.forEach((n, i) => colonne(i)); if ($('#ens')) ensemble(); dock(); battre(); }

/** Barre des chronos en bas de tous les autres écrans : temps intermédiaire et arrêt restent sous la main. */
function dock() {
  const z = $('#dock'), voir = S.vue !== 'chrono' && S.nageurs.some(n => court1(cleN(n)) || (S.vue === 'seance' && recupDe(cleN(n)) && enCours(cleN(n))));
  document.body.classList.toggle('avecdock', voir); z.hidden = !voir; if (!voir) { z.innerHTML = ''; return; }
  z.innerHTML = '<div class="large">' + S.nageurs.map((n, i) => { const k = cleN(n), e = enCours(k), p = e && e.p, r = recupDe(k);
    return '<div class="dk"><button class="tuile' + (p && !p.fini ? '' : ' fini') + '" data-dk="' + i + '"' + (e ? '' : ' disabled') + '><b>' + h(n.nom) + '</b>' + (p && !p.fini ? '<span class="t" data-t="' + p.t0 + '"></span><span>' + prochainMur(p) + '</span>' : e && r ? '<span class="t">Récup <span data-rc="' + r + '"></span></span><span>Relancer</span>' : '<span>Pas de chrono</span>') + '</button>' + (p && !p.fini ? '<button data-ar="' + i + '">Arrêter</button>' : '') + '</div>'; }).join('')
    + '<button data-voir>Voir</button></div>';
  z.querySelectorAll('[data-dk]').forEach(b => b.onclick = () => { const k = cleN(S.nageurs[b.dataset.dk]); toucher(k, blocDe(S.cours[k].x)); });
  z.querySelectorAll('[data-ar]').forEach(b => b.onclick = () => arreter(cleN(S.nageurs[b.dataset.ar])));
  z.querySelector('[data-voir]').onclick = () => { const k = S.nageurs.map(cleN).find(court1) || S.nageurs.map(cleN).find(enCours); ouvrir(S.cours[k].x); };
}
const prochainMur = p => !p.d ? 'Touche à la fin' : p.touches.length === nbMurs(p.d, p.b) - 1 ? 'Touche à l\'arrivée' : 'Mur des ' + metres(p.touches.length, p.d, p.b) + ' m';
function ouvrir(idx) { S.ligne = idx; const b = blocDe(idx); S.vise = b.l.length > 1 && b.l[0].id !== idx ? idx : ''; aller('chrono'); }

// ----- Sommaire -----
let grouper = false, ou = 'fin';
const plie = () => S.plie !== undefined ? S.plie : S.vue === 'chrono' && innerWidth < 1000;
function cadre(contenu) {
  return '<div class="poste' + (plie() ? ' plie' : '') + (S.vue === 'chrono' ? ' surchrono' : '') + '"><aside id="som" aria-label="Sommaire de la séance"><div class="tetesom"><h2>Séance</h2><button id="plier" aria-expanded="' + !plie() + '" aria-label="' + (plie() ? 'Ouvrir' : 'Réduire') + ' le sommaire">' + (plie() ? '»' : '«') + '</button></div>'
    + '<button id="tdb" class="' + (S.vue === 'seance' ? 'choisi' : '') + '"><span class="long">Tableau de bord</span><span class="bref">TB</span></button><div id="blocs"></div><div id="ajout"></div></aside><div class="plan">' + contenu + '</div></div>';
}
function dessinerBlocs() {
  const B = blocs(), z = $('#blocs'), actif = S.vue === 'chrono' && exo(S.ligne) ? blocDe(S.ligne) : null, cA = actif && cleBloc(actif), qui = x => S.nageurs.filter(n => { const e = enCours(cleN(n)); return e && !e.p.fini && e.x === x; }).map(n => n.nom), f = totalFait(), t = totalMetres();
  z.innerHTML = (t ? '<p class="note long">' + (f ? f.toLocaleString('fr-FR') + ' m faits sur ' : '') + t.toLocaleString('fr-FR') + ' m</p>' : '')
    + B.map((b, i) => { const T = tours(b), c = cleBloc(b); return '<div class="bl' + (c === cA ? ' actif' : '') + (T.every(Boolean) ? ' fait' : '') + '"><button class="bref num2" data-o="' + b.l[0].id + '" aria-label="' + h(b.fois + ' fois ' + b.l.map(x => x.texte).join(', ')) + '">' + (i + 1) + '</button><span class="fois long">' + b.fois + '×</span><div class="long">'
        + b.l.map(x => { const q = qui(x); return grouper ? '<label class="cochel"><input type="checkbox" data-ch="' + x.id + '"' + (choisis.includes(x.id) ? ' checked' : '') + '>' + h(x.texte) + '</label>' : '<button class="ln" data-o="' + x.id + '">' + h(x.texte) + (q.length ? '<small>En cours : ' + h(q.join(', ')) + '</small>' : '') + '</button>'; }).join('')
        + '<div class="pads" role="group" aria-label="Séries faites">' + T.map((v, j) => '<button data-pad="' + c + '#' + j + '" aria-pressed="' + v + '" aria-label="Série ' + (j + 1) + (v ? ', faite' : ', à faire') + '" class="' + (v ? 'r2' : '') + '">' + (v ? '✓' : j + 1) + '</button>').join('') + '</div></div></div>'; }).join('')
    + (S.exos.length ? '<div class="long">' + (grouper ? '<div class="choix"><p class="note">Coche les lignes, puis :</p><div class="rang"><select id="fois" aria-label="Nombre de fois">' + [1].concat(FOIS).map(x => '<option value="' + x + '"' + (x === foisChoix ? ' selected' : '') + '>' + x + ' fois</option>').join('') + '</select><button class="principal" id="rep">Répéter</button><button id="haut">Monter</button><button id="ret">Retirer</button><button id="rien">Terminer</button></div></div>' : '<button id="grp">Répéter, déplacer, retirer</button>') + '</div>' : '');
  const re = () => { sauver(true); if (S.vue === 'chrono' && !exo(S.ligne)) aller('seance'); else redessinerIci(); }, il = f2 => { if (!choisis.length) { toast('Coche d\'abord une ligne.'); return; } f2(); };
  z.querySelectorAll('[data-o]').forEach(b => b.onclick = () => ouvrir(b.dataset.o));
  z.querySelectorAll('[data-pad]').forEach(b => b.onclick = () => { const p = b.dataset.pad.split('#'); S.tours[p[0]] = Object.assign({}, S.tours[p[0]], { [p[1]]: b.getAttribute('aria-pressed') !== 'true' }); sauver(true); dessinerBlocs(); });
  z.querySelectorAll('[data-ch]').forEach(b => b.onchange = () => { choisis = b.checked ? choisis.concat(b.dataset.ch) : choisis.filter(i => i !== b.dataset.ch); });
  if ($('#grp')) $('#grp').onclick = () => { grouper = true; choisis = []; dessinerBlocs(); };
  if (!grouper || !$('#rep')) return;
  $('#fois').onchange = e => { foisChoix = +e.target.value; };
  $('#rep').onclick = () => il(() => { repeter(choisis, foisChoix); grouper = false; choisis = []; re(); });
  $('#haut').onclick = () => il(() => { S.exos.filter(x => choisis.includes(x.id)).forEach((x, i, l) => { if (!i || x.g !== l[0].g || !x.g) monter(x.id); }); re(); });
  $('#rien').onclick = () => { grouper = false; choisis = []; dessinerBlocs(); };
  $('#ret').onclick = () => il(() => {
    if (S.exos.some(x => choisis.includes(x.id) && qui(x).length)) { toast('Un chrono tourne sur cet exercice. Arrête-le d\'abord.'); return; }
    const av = S.exos.slice(), sid = S.sid, nb = choisis.length; S.exos = S.exos.filter(x => !choisis.includes(x.id)); choisis = []; grouper = false; re();
    toast(nb > 1 ? nb + ' exercices retirés.' : 'Exercice retiré.', 'Remettre', () => { if (S.sid !== sid) return; S.exos = av.concat(S.exos.filter(x => !av.includes(x))); re(); });
  });
}
function dessinerAjout() {
  const conseil = []; S.nageurs.forEach(n => { const p = priorite(cleN(n)); if (p) p.e.ateliers.slice(0, 3).forEach(a => { if (!conseil.some(x => x.nom === a.nom) && !S.exos.some(x => x.texte === a.nom)) conseil.push(a); }); });
  const f = laForme(brouillon.forme), prec = precisions(brouillon), act = S.vue === 'chrono' && exo(S.ligne), z = $('#ajout'); if (!act) ou = 'fin';
  const choix = (c, l, nom, vide) => l.length ? '<label class="note">' + nom + '<select data-br="' + c + '">' + (vide ? '<option value="">' + vide + '</option>' : '') + l.map(x => { const v = x.id || x, t = x.nom || x; return '<option value="' + h(v) + '"' + (String(v) === String(brouillon[c]) ? ' selected' : '') + '>' + h(t) + (c === 'd' ? ' m' : '') + '</option>'; }).join('') + '</select></label>' : '';
  z.innerHTML = '<h3>Ajouter un exercice</h3><p><input id="xt" maxlength="150" placeholder="Écris, par exemple 50 crawl" aria-label="Nouvel exercice" autocomplete="off" enterkeyhint="done"></p><div id="sug" class="clients"></div>'
    + (act ? '<label class="note">Où<select id="ou">' + [['fin', 'À la fin'], ['apres', 'Juste après l\'exercice ouvert']].concat(act.g ? [['dans', 'Dans la série ouverte']] : []).map(x => '<option value="' + x[0] + '"' + (ou === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>' : '')
    + '<details id="menus"' + (ouverts.menus ? ' open' : '') + '><summary>Choisir dans des menus</summary><div class="deux">' + choix('d', DISTANCES, 'Distance') + choix('nage', NAGES, 'Nage') + choix('forme', FORMES, 'Forme') + choix('prec', prec, 'Précision', 'aucune') + choix('plus', f.plus, 'Matériel', 'aucun') + choix('allure', ALLURES, 'Allure', 'libre') + '</div><p><button class="principal" id="xok">Ajouter ' + h(textePartie(brouillon)) + '</button></p></details>'
    + (conseil.length ? '<details id="cons"><summary>Ateliers pour leur priorité</summary><div class="rang">' + conseil.slice(0, 6).map(a => '<button data-at="' + h(a.nom) + '">' + h(a.nom) + '</button>').join('') + '</div></details>' : '');
  const ajouter = (o, fois) => {
    const x = Object.assign({ id: 'e' + Date.now().toString(36) + S.exos.length }, o), B = act ? blocDe(act.id) : null, i = !B || ou === 'fin' ? S.exos.length : S.exos.indexOf(ou === 'dans' ? act : B.l[B.l.length - 1]) + 1;
    if (B && ou === 'dans') { x.g = act.g; fois = 1; } S.exos.splice(i, 0, x); if (fois > 1) repeter([x.id], fois); sauver(true); redessinerIci(); toast('Ajouté : ' + (fois > 1 ? fois + ' fois ' : '') + x.texte + '.');
  };
  const libre = () => { const t = $('#xt').value; if (!t.trim()) return; const c = comprendre(t); ajouter({ d: c.d, nage: c.nage, texte: c.texte }, c.fois); };
  $('#xt').oninput = () => {
    const t = $('#xt').value, c = comprendre(t), l = suggestions(t), y = $('#sug'), pareil = l.some(s => plat(s.x.texte) === plat(c.texte));
    y.innerHTML = !t.trim() ? '' : l.map((s, i) => '<button data-su="' + i + '"><span>' + (s.fois > 1 ? s.fois + ' fois ' : '') + h(s.x.texte) + '</span><small></small><small>' + (s.x.n ? 'fait ' + s.x.n + ' fois' : '') + '</small></button>').join('') + (pareil || !c.texte ? '' : '<button id="xl"><span>' + (c.fois > 1 ? c.fois + ' fois ' : '') + h(c.texte) + '</span><small></small><small>nouveau</small></button>');
    y.querySelectorAll('[data-su]').forEach(b => b.onclick = () => { const s = l[b.dataset.su]; ajouter({ d: s.x.d, nage: s.x.nage, texte: s.x.texte }, s.fois); });
    if ($('#xl')) $('#xl').onclick = libre;
  };
  $('#xt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); libre(); } };
  if ($('#ou')) $('#ou').onchange = e => { ou = e.target.value; };
  $('#menus').ontoggle = e => { ouverts.menus = e.target.open; };
  z.querySelectorAll('[data-br]').forEach(b => b.onchange = () => { const c = b.dataset.br; brouillon[c] = c === 'd' ? +b.value : b.value; if (c === 'forme') { brouillon.prec = ''; brouillon.plus = ''; } if (c === 'nage' && brouillon.forme === 'educatif') brouillon.prec = ''; dessinerAjout(); });
  $('#xok').onclick = () => ajouter({ d: brouillon.d, nage: nomNage(brouillon.nage), texte: textePartie(brouillon) });
  z.querySelectorAll('[data-at]').forEach(b => b.onclick = () => ajouter({ d: 0, nage: '', texte: b.dataset.at }));
}
function brancherCadre() {
  dessinerBlocs(); dessinerAjout(); menu(); brancherNotes();
  $('#plier').onclick = () => { S.plie = !plie(); sauver(); redessinerIci(); }; $('#tdb').onclick = () => aller('seance');
}
const ouverts = { menus: false };

// ----- Tableau de bord -----
function seance() {
  if (!S.nageurs.length) { aller('qui'); return; }
  S.vueSeance = true; choisis = choisis.filter(exo);
  const rc = S.nageurs.filter(n => recupDe(cleN(n)) && !court1(cleN(n)));
  app.innerHTML = cadre('<h2>' + S.nageurs.map(y => h(y.nom)).join(', ') + '</h2><div class="rang" style="align-items:center"><span class="note">' + h(S.type === 'Diagnostic' ? 'Premier diagnostic' : S.type) + ', ' + jourFr(S.date) + (rc.length ? ' · Récupération : ' + rc.map(n => h(n.nom) + ' <b data-rc="' + recupDe(cleN(n)) + '"></b>').join(', ') : '') + '</span><button id="modif">Modifier</button></div>'
    + (S.exos.length ? blocs().map(b => '<section class="carte tb"><span class="fois">' + b.fois + '×</span><div>' + b.l.map(x => '<div class="lexo"><div class="exo"><div><b>' + h(x.texte) + '</b></div><button data-x="' + x.id + '" class="principal">Ouvrir</button></div>' + (Object.values(S.mesures[x.id] || {}).some(l => l.length) ? mesures(x) : '') + cadreNote(x) + '</div>').join('') + '</div></section>').join('')
      : '<p>Ajoute un premier exercice dans le sommaire. Tu pourras en ajouter à tout moment, sans arrêter les chronos.</p>'));
  brancherCadre(); $('#modif').onclick = () => aller('qui');
  app.querySelectorAll('[data-x]').forEach(b => b.onclick = () => ouvrir(b.dataset.x));
  app.querySelectorAll('[data-ann]').forEach(b => b.onclick = () => { const p = passages(b.dataset.ann, b.dataset.k).find(y => y.id === b.dataset.id); if (p) ratee(b.dataset.k, b.dataset.ann, p); });
}
const temps = ms => { const d = Math.round(ms / 100), m = Math.floor(d / 600), s = d - m * 600; return m + ':' + String(Math.floor(s / 10)).padStart(2, '0') + ',' + s % 10; };
const ecart = ms => (ms > 0 ? '+' : ms < 0 ? '−' : '') + String((Math.abs(Math.round(ms / 100)) / 10).toFixed(1)).replace('.', ',') + ' s';
const court = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const cleRec = (x, d) => d + '|' + (x.nage || '') + '|' + x.texte;
function record(n, x, d) { const f = D.nageurs.find(y => cleN(y) === cleN(n)); return ((f || {}).records || {})[cleRec(x, d)] || 0; }
function tableauPassage(p, k, x) {
  const s = splitsDe(p, k, x), t = s.filter(y => y.m), g = (y, c, v) => y.r.includes(c) ? '<i>' + v + '</i>' : v, cp = !sans(x, 'coups'), vi = !sans(x, 'virage') || !sans(x, 'coulee');
  return '<table><tr><th>Mètres</th><th>Tranche</th>' + (cp ? '<th>Coups</th>' : '') + (vi ? '<th>Virage, coulée</th>' : '') + '</tr>' + s.map(y => '<tr><td>' + (y.m || (y.ms ? '' : 'Départ')) + '</td><td>' + (y.ms ? temps(y.ms - ((t[t.indexOf(y) - 1] || {}).ms || 0)) : '') + '</td>' + (cp ? '<td>' + (y.coups ? g(y, 'coups', y.coups) : '') + '</td>' : '')
    + (vi ? '<td>' + [y.virage && g(y, 'virage', y.virage.toLowerCase()), y.coulee && g(y, 'coulee', m1(y.coulee)), y.prop.length && g(y, 'prop', propT(y.prop))].filter(Boolean).join(', ') + '</td>' : '') + '</tr>').join('') + '</table>' + (s.some(y => y.r.length) ? '<p class="note"><i>En italique : repris de l\'objectif ou de la dernière séance, pas confirmé.</i></p>' : '');
}
function mesures(x) {
  if (!S.nageurs.some(n => finis(x.id, cleN(n)).length)) return '';
  return '<div class="cols">' + S.nageurs.map(n => { const k = cleN(n), l = finis(x.id, k); return '<div><b>' + h(n.nom) + '</b>' + (l.length ? l.map(p => {
    const ms = msDe(p), d = distDe(p), rec = record(n, x, d), ci = d === x.d ? cible(k, x, 'chrono') : 0;
    return '<details><summary>' + temps(ms) + (d ? ' sur ' + d + ' m' : '') + (ci ? ' (' + ecart(ms - ci) + ')' : '') + '</summary>' + (rec ? '<p class="note">' + (ms < rec ? 'Record battu, avant ' : 'Record ') + temps(rec) + '</p>' : '') + (p.recup ? '<p class="note">Parti après ' + court(p.recup) + ' de récup</p>' : '') + tableauPassage(p, k, x) + '<p><button data-ann="' + x.id + '" data-id="' + p.id + '" data-k="' + h(k) + '">Retirer cette mesure</button></p></details>'; }).join('') : '<p class="note">Pas de temps</p>') + '</div>'; }).join('') + '</div>';
}

// ----- Un exercice : prescription ou évaluation, une colonne par nageur -----
const PROPULSIONS = ['Brasse', 'Battement', 'Laisse glisser', 'Ondulation'];
function chrono() {
  const x = exo(S.ligne); if (!x || !S.nageurs.length) { aller('seance'); return; }
  const b = blocDe(x.id), presc = S.part === 'presc';
  app.innerHTML = cadre('<div class="tetex"><span class="fois">' + b.fois + '×</span><div class="puces">' + b.l.map(y => '<button data-li="' + y.id + '" aria-pressed="' + (y === x) + '" class="' + (y === x ? 'choisi' : '') + '">' + h(y.texte) + '</button>').join('') + '</div>'
      + (presc ? '' : (S.nageurs.length > 1 ? '<p id="ens"><button class="principal" id="tous"></button></p>' : ''))
      + '<div class="onglets2" role="tablist"><button role="tab" data-pa="presc" aria-selected="' + presc + '" class="' + (presc ? 'choisi' : '') + '">Prescription</button><button role="tab" data-pa="eval" aria-selected="' + !presc + '" class="' + (presc ? '' : 'choisi') + '">Évaluation</button></div></div>'
    + (presc ? relever(x) : '')
    + '<div class="cols' + (presc ? ' presc' : '') + '">' + S.nageurs.map((n, i) => '<section class="carte col" data-i="' + i + '"></section>').join('') + '</div>' + cadreNote(x));
  brancherCadre(); S.nageurs.forEach((n, i) => colonne(i)); if ($('#ens')) ensemble();
  app.querySelectorAll('[data-li]').forEach(z => z.onclick = () => { S.ligne = z.dataset.li; S.vise = S.ligne; sauver(); redessinerIci(); });
  app.querySelectorAll('[data-pa]').forEach(z => z.onclick = () => { S.part = z.dataset.pa; sauver(); redessinerIci(); });
  brancherRelever(x);
}
function ensemble() {
  const libres = !S.nageurs.some(n => court1(cleN(n))), z = $('#tous'); z.parentNode.hidden = !libres; z.textContent = S.nageurs.some(n => enCours(cleN(n))) ? 'Relancer ensemble' : 'Départ ensemble';
  z.onclick = () => { const t = Date.now(), b = blocDe(S.ligne); if (S.nageurs.some(n => { const e = enCours(cleN(n)); return e && t - e.p.t0 - msDe(e.p) < 1500; })) return; S.nageurs.map(n => [cleN(n), suivant(cleN(n), b)]).forEach(y => lancer(y[0], y[1], t)); S.vise = ''; sauver(true); maj(); };
}
function relever(x) {
  return '<div class="relever"><label class="note">Distance<select id="cd"><option value="0">sans distance</option>' + [...new Set(DISTANCES.concat(x.d || []))].sort((a, c) => a - c).map(d => '<option value="' + d + '"' + (d === x.d ? ' selected' : '') + '>' + d + ' m</option>').join('') + '</select></label><label class="note">Bassin<select id="cb">' + [25, 50].map(d => '<option value="' + d + '"' + (d === S.bassin ? ' selected' : '') + '>' + d + ' m</option>').join('') + '</select></label>'
    + '<div><span class="note">Données à relever (touche pour enlever ou remettre)</span><div class="rang">' + Object.keys(DONNEES).map(c => '<button data-re2="' + c + '" aria-pressed="' + !sans(x, c) + '" class="' + (sans(x, c) ? 'barre' : 'choisi') + '">' + DONNEES[c] + '</button>').join('') + '</div></div></div>';
}
function changerSans(x, c, oui) {
  mettreSans(x, c, oui, false); sauver(true); redessinerIci();
  toast(DONNEES[c] + (oui ? ' : sans objet pour cette série.' : ' : à relever pour cette série.'), 'Toujours pour ce type', () => { mettreSans(x, c, oui, true); sauver(true); redessinerIci(); toast(DONNEES[c] + (oui ? ' : sans objet' : ' : à relever') + ' pour « ' + typeDe(x) + ' », dans toutes les séances.'); });
}
function brancherRelever(x) {
  app.querySelectorAll('[data-re2]').forEach(z => z.onclick = () => changerSans(x, z.dataset.re2, !sans(x, z.dataset.re2)));
  if ($('#cd')) $('#cd').onchange = e => { x.d = +e.target.value; if (x.d) x.texte = x.texte.replace(/^\d+ m /, x.d + ' m '); sauver(true); redessinerIci(); };
  if ($('#cb')) $('#cb').onchange = e => { S.bassin = +e.target.value; sauver(); redessinerIci(); };
}
const pas = (c, v, txt, nom, p) => '<div class="pas"><button data-pas="' + c + '" data-s="-' + p + '" aria-label="' + nom + ', moins">−</button><span>' + (v ? txt : '–') + '</span><button data-pas="' + c + '" data-s="' + p + '" aria-label="' + nom + ', plus">+</button></div>';
const rubrique = (x, c, titre, contenu) => '<div class="rub"><div class="trub"><span>' + titre + '</span>' + (c ? '<button data-so="' + c + '" aria-label="' + DONNEES[c] + ' : sans objet">Sans objet</button>' : '') + '</div>' + contenu + '</div>';
const typeV = (c, v, suivi) => '<div class="paire">' + ['Culbute', 'Main'].map(t => '<button data-ty="' + c + '" data-v="' + t + '" aria-pressed="' + (v === t) + '" class="' + (v === t ? 'choisi' + (suivi ? ' suivi' : '') : '') + '">' + t + '</button>').join('') + '</div>';
const props = (c, l, suivi) => '<div class="paire">' + PROPULSIONS.map(t => { const o = (l || []).includes(t); return '<button data-pr="' + c + '" data-v="' + t + '" aria-pressed="' + o + '" class="' + (o ? 'choisi' + (suivi ? ' suivi' : '') : '') + '">' + t + '</button>'; }).join('') + '</div>';
const bouger = (v, s, dep, max) => v ? Math.max(0, Math.min(max, Math.round((v + s) * 10) / 10)) : dep;
function lireTemps(t) { const m = String(t).trim().replace(',', '.').match(/^(?:(\d+)\s*(?::|min|m|')\s*)?(\d+(?:\.\d+)?)\s*s?$/); return m ? Math.round(((+m[1] || 0) * 60 + +m[2]) * 1000) : 0; }

function colonne(i) { if (S.part === 'presc') colPresc(i); else colEval(i); }
function colPresc(i) {
  const n = S.nageurs[i], k = cleN(n), x = exo(S.ligne), z = app.querySelector('.col[data-i="' + i + '"]'), c = y => cible(k, x, y), v = x.d > S.bassin;
  z.innerHTML = '<h3>' + h(n.nom) + '</h3>'
    + (sans(x, 'chrono') ? '' : rubrique(x, '', 'Chrono cible', '<input data-cc inputmode="decimal" placeholder="1:30" aria-label="Chrono cible" value="' + (c('chrono') ? temps(c('chrono')) : '') + '">'))
    + (sans(x, 'coups') ? '' : rubrique(x, '', 'Coups de bras par longueur', pas('coups', c('coups'), c('coups'), 'Coups de bras', 1)))
    + (sans(x, 'coulee') ? '' : rubrique(x, '', 'Coulée de départ', pas('depCoulee', c('depCoulee'), m1(c('depCoulee')), 'Coulée de départ', 0.5) + props('depProp', c('depProp'))))
    + (v && !sans(x, 'virage') ? rubrique(x, '', 'Virages', typeV('virage', c('virage'))) : '') + (v && !sans(x, 'coulee') ? rubrique(x, '', 'Coulée après virage', pas('coulee', c('coulee'), m1(c('coulee')), 'Coulée', 0.5) + props('prop', c('prop'))) : '')
    + rubrique(x, '', 'Récupération', pas('recup', c('recup'), court((c('recup') || 0) * 1000), 'Récupération', 5));
  const re = (y, val) => { mettreCible(k, x, y, val); sauver(true); colPresc(i); };
  z.querySelectorAll('[data-pas]').forEach(b => b.onclick = () => { const y = b.dataset.pas; re(y, y === 'recup' ? bouger(c(y), +b.dataset.s, 20, 600) : y === 'coups' ? bouger(c(y), +b.dataset.s, 20, 99) : bouger(c(y), +b.dataset.s, 5, 25)); });
  z.querySelectorAll('[data-ty]').forEach(b => b.onclick = () => re('virage', c('virage') === b.dataset.v ? '' : b.dataset.v));
  z.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => { const y = b.dataset.pr, l = c(y) || []; re(y, l.includes(b.dataset.v) ? l.filter(t => t !== b.dataset.v) : l.concat(b.dataset.v)); });
  const cc = z.querySelector('[data-cc]'); if (cc) cc.onchange = () => { const t = lireTemps(cc.value); if (cc.value.trim() && !t) { toast('Écris le temps comme 1:30 ou 45,5.'); return; } re('chrono', t); };
}
function colEval(i) {
  const n = S.nageurs[i], k = cleN(n), z = app.querySelector('.col[data-i="' + i + '"]'), b = blocDe(S.ligne), e = enCours(k), p = e && e.p, court2 = !!p && !p.fini, ici = !!e && b.l.includes(e.x), sv = suivant(k, b), rc = recupDe(k);
  const x = court2 ? e.x : sv, tour = y => finis(y.id, k).length + 1, ci = cible(k, x, 'chrono'), der = p && p.touches[p.touches.length - 1];
  const nomme = y => (b.l.length > 1 || !b.l.includes(y) ? h(y.texte) + ', ' : '') + (blocDe(y.id).fois > 1 ? tour(y) + ' sur ' + blocDe(y.id).fois : tour(y) > 1 ? 'passage ' + tour(y) : 'premier passage');
  const cp = p && ici && p.d ? cible(k, e.x, 'chrono') * distDe(p) / p.d : 0, ec = der && cp && !sans(e.x, 'chrono') ? ' (' + ecart(der.ms - cp) + ')' : '', obj = cibleTexte(k, x);
  const j = p ? dernierVirage(p) : -1, y = e && e.x, note = p && (court2 || ici), ouvert = z.querySelector('details') && z.querySelector('details').open;
  let r = '';
  if (note) {
    const suivi = q => !q.own;
    if (!sans(y, 'coups') && p.touches.length) { const q = eff(p, p.touches.length - 1, 'coups', k, y); r += rubrique(y, 'coups', 'Coups de bras' + (p.d ? ', ' + distDe(p) + ' m' : ''), '<div class="' + (suivi(q) ? 'suivi' : '') + '">' + pas('coups', q.v, q.v, 'Coups de bras', 1) + '</div>'); }
    if (j >= 0) {
      const m = metres(j, p.d, p.b) + ' m';
      if (!sans(y, 'virage')) { const q = eff(p, j, 'virage', k, y); r += rubrique(y, 'virage', 'Virage des ' + m, typeV('virage', q.v, suivi(q))); }
      if (!sans(y, 'coulee')) { const q = eff(p, j, 'coulee', k, y), q2 = eff(p, j, 'prop', k, y); r += rubrique(y, 'coulee', 'Coulée des ' + m, '<div class="' + (suivi(q) ? 'suivi' : '') + '">' + pas('coulee', q.v, m1(q.v), 'Coulée', 0.5) + '</div>' + props('prop', q2.v, suivi(q2))); }
    } else if (!sans(y, 'coulee')) { const q = effDep(p, 'coulee', k, y), q2 = effDep(p, 'prop', k, y); r += rubrique(y, 'coulee', 'Coulée de départ', '<div class="' + (suivi(q) ? 'suivi' : '') + '">' + pas('dep', q.v, m1(q.v), 'Coulée de départ', 0.5) + '</div>' + props('dep', q2.v, suivi(q2))); }
  }
  const hist = b.l.map(q => { const l = finis(q.id, k); return l.length ? '<p class="note">' + (b.l.length > 1 ? h(q.texte) + ' : ' : '') + l.map(t => temps(msDe(t)) + (t.recup ? ' (récup ' + court(t.recup) + ')' : '')).join(' · ') + '</p>' : ''; }).join('');
  z.innerHTML = '<p class="obj">' + (obj ? 'Objectif : ' + obj : 'Pas encore d\'objectif') + '</p><button class="tuile' + (p && p.fini && rc ? ' fini' : '') + '"><b>' + h(n.nom) + '</b>'
    + (court2 ? '<span class="t" data-t="' + p.t0 + '"></span><span>' + nomme(x) + '</span><span>' + prochainMur(p) + (der ? ', dernier ' + temps(der.ms) + ec : '') + '</span>'
      : p && p.fini && rc ? '<span class="t">Récup <span data-rc="' + rc + '"></span></span>' + (ici ? '<span>Arrivé en ' + temps(msDe(p)) + ec + '</span>' : '') + '<span>Relancer : ' + nomme(sv) + '</span>' : '<span class="t">Départ</span><span>' + nomme(sv) + '</span>') + '</button>'
    + (p ? '<div class="gestes">' + (court2 ? '<button data-stop>Arrêter</button>' : '') + (court2 || ici ? '<button data-un aria-label="' + (p.touches.length ? 'Annuler la touche' : 'Annuler le départ') + '">Annuler</button><button data-zero>Ratée</button>' : '') + '</div>' : '')
    + r + hist + (note && p.touches.length ? '<details' + (ouvert ? ' open' : '') + '><summary>Tout le passage</summary>' + toutRevoir(p, k, y) + '</details>' : '');
  z.querySelector('.tuile').onclick = () => toucher(k, b);
  const st = z.querySelector('[data-stop]'), un = z.querySelector('[data-un]'), ze = z.querySelector('[data-zero]');
  if (st) st.onclick = () => arreter(k); if (un) un.onclick = () => annuler(k); if (ze) ze.onclick = () => ratee(k, y.id, p);
  if (!note) return;
  const dt = p.touches.length - 1, re = () => { sauver(true); colEval(i); battre(); };
  // Sur le détail, data-j dit quelle touche ; ailleurs, c'est la dernière
  const cib = q => { const d = q.closest('[data-j]'); return d ? +d.dataset.j : null; };
  z.querySelectorAll('[data-pas]').forEach(q => q.onclick = () => { const c = q.dataset.pas, s = +q.dataset.s, a = cib(q);
    if (c === 'dep') p.dep.coulee = bouger(effDep(p, 'coulee', k, y).v, s, 5, 25);
    else if (c === 'coups') { const u = a === null ? dt : a; p.touches[u].coups = bouger(eff(p, u, 'coups', k, y).v, s, 20, 99); } else { const u = a === null ? j : a; p.touches[u].coulee = bouger(eff(p, u, 'coulee', k, y).v, s, 5, 25); } re(); });
  z.querySelectorAll('[data-ty]').forEach(q => q.onclick = () => { const a = cib(q), u = a === null ? j : a, v = eff(p, u, 'virage', k, y); p.touches[u].virage = v.own && v.v === q.dataset.v ? '' : q.dataset.v; re(); });
  // Toucher une valeur suivie la confirme ; retoucher l'enlève. Plusieurs propulsions possibles dans une coulée.
  z.querySelectorAll('[data-pr]').forEach(q => q.onclick = () => { const a = cib(q), u = a === null ? j : a, dep = q.dataset.pr === 'dep', v = dep ? effDep(p, 'prop', k, y) : eff(p, u, 'prop', k, y), l = v.v || [], t = q.dataset.v; const nv = l.includes(t) ? (v.own ? l.filter(w => w !== t) : l) : l.concat(t); if (dep) p.dep.prop = nv; else p.touches[u].prop = nv; re(); });
  z.querySelectorAll('[data-so]').forEach(q => q.onclick = () => changerSans(y, q.dataset.so, true));
}
/** Chaque longueur du passage, modifiable. */
function toutRevoir(p, k, x) {
  return p.touches.map((o, u) => { const v = u <= dernierVirage(p), t = (p.d ? metres(u, p.d, p.b) + ' m, ' : '') + temps(o.ms - (u ? p.touches[u - 1].ms : 0)), cp = sans(x, 'coups') ? null : eff(p, u, 'coups', k, x), ty = v && !sans(x, 'virage') ? eff(p, u, 'virage', k, x) : null, co = v && !sans(x, 'coulee') ? eff(p, u, 'coulee', k, x) : null, pr = co ? eff(p, u, 'prop', k, x) : null;
    return '<div class="rub" data-j="' + u + '"><div class="trub"><span>' + t + '</span></div>' + (cp ? '<span class="note">Coups</span>' + pas('coups', cp.v, cp.v, 'Coups de bras', 1) : '') + (ty ? typeV('virage', ty.v, !ty.own) : '') + (co ? pas('coulee', co.v, m1(co.v), 'Coulée', 0.5) + props('prop', pr.v, !pr.own) : '') + '</div>'; }).join('');
}
function veiller() { try { navigator.wakeLock.request('screen').then(v => { veille = v; }, () => {}); } catch (e) { /* écran allumé non disponible */ } }

// ----- Qui est dans l'eau -----
function qui() {
  const pris = S.nageurs.map(cleN), duJour = coursRestants().map(c => c.id);
  const tous = D.nageurs.concat(S.nageurs.filter(n => !D.nageurs.some(x => cleN(x) === cleN(n))));
  const tri = tous.slice().sort((a, b) => (duJour.includes(b.id) - duJour.includes(a.id)) || a.nom.localeCompare(b.nom, 'fr'));
  const bouton = n => '<button data-n="' + h(cleN(n)) + '" aria-pressed="' + pris.includes(cleN(n)) + '" class="' + (pris.includes(cleN(n)) ? 'choisi' : '') + '">' + image(n.niveau) + '<span>' + h(n.nom) + '</span></button>';
  const A = tri.filter(n => duJour.includes(n.id)), B = tri.filter(n => !duJour.includes(n.id));
  app.innerHTML = '<h2>Qui est dans l\'eau ?</h2>' + (A.length ? '<p class="note">Cours du jour</p><div class="rang nageurs">' + A.map(bouton).join('') + '</div>' : '')
    + (B.length ? (A.length ? '<p class="note">Tes autres nageurs</p>' : '') + '<div class="rang nageurs">' + B.map(bouton).join('') + '</div>' : '')
    + '<details id="ajout"><summary>Ajouter un nageur</summary><p><input id="prenom" placeholder="Prénom" autocomplete="off" aria-label="Prénom"></p><p><select id="client" aria-label="Client"><option value="">Rattaché à quel client ?</option>' + D.clients.map(c => '<option value="' + h(c.id) + '">' + h(c.nom) + '</option>').join('') + '</select></p><div class="rang"><button data-p="Enfant">Enfant : ajouter</button><button data-p="Adulte">Adulte : ajouter</button></div></details>'
    + '<h2>Quel type de séance ?</h2><div class="rang">' + [['Diagnostic', 'Premier diagnostic'], ['Suivi', 'Séance de suivi'], ['Bilan', 'Bilan']].map(t => '<button data-t="' + t[0] + '" class="' + (S.type === t[0] ? 'choisi' : '') + '" aria-pressed="' + (S.type === t[0]) + '">' + t[1] + '</button>').join('') + '</div>'
    + '<p style="margin-top:16px"><label>Date du cours <input type="date" id="date" max="' + auj() + '" value="' + S.date + '"></label></p>';
  pied.innerHTML = '<div class="pied"><div class="large"><button id="acc">Accueil</button><button class="principal" id="go"' + (S.nageurs.length ? '' : ' disabled') + '>' + (S.nageurs.length ? 'Aller à la séance' : 'Choisis 1 à 3 nageurs') + '</button></div></div>';
  app.querySelectorAll('[data-n]').forEach(b => b.onclick = () => basculer(tous.find(n => cleN(n) === b.dataset.n)));
  app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.type = b.dataset.t; sauver(); dessiner(); });
  app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => {
    const nom = $('#prenom').value.trim(), id = $('#client').value; if (!nom || !id) { toast('Il manque le prénom ou le client.'); return; }
    const n = { id, nom, public: b.dataset.p, niveau: '', notes: {} }; if (tous.some(x => cleN(x) === cleN(n))) { toast(nom + ' est déjà dans la liste.'); return; } basculer(n);
  });
  $('#date').onchange = e => { if (e.target.value && e.target.value <= auj()) { S.date = e.target.value; sauver(); } else e.target.value = S.date; };
  $('#go').onclick = () => { if (!S.frise) S.frise = depart(); aller('seance'); };
  $('#acc').onclick = () => aller('accueil');
}
function basculer(n) {
  const k = cleN(n), i = S.nageurs.findIndex(x => cleN(x) === k);
  if (i >= 0) { if (Object.keys(S.rep[k] || {}).length || Object.values(S.mesures).some(m => (m[k] || []).length)) { toast(n.nom + ' a déjà des notes dans cette séance.', 'Retirer', () => { S.nageurs.splice(i, 1); delete S.rep[k]; Object.values(S.mesures).forEach(m => { delete m[k]; }); sauver(true); dessiner(); }); return; } S.nageurs.splice(i, 1); }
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
  menu();
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.frise = b.dataset.f; sauver(); dessiner(); window.scrollTo(0, 0); });
  const actif = app.querySelector('.onglets .choisi'); if (actif) actif.parentNode.scrollLeft = actif.offsetLeft - 40;
  app.querySelectorAll('section').forEach(s => brancher(s, f, f.etapes[+s.dataset.i]));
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
    sauver(true); z.innerHTML = lignes(f, e); brancher(sec, f, e);
    if (r === 2 && R[c] === 2 && f.nom === 'Grand débutant') proposerAvant(k, f, e);
  });
  z.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const x = [...z.querySelectorAll('[data-champ]')].find(y => y.dataset.champ === b.dataset.d); x.hidden = !x.hidden; if (!x.hidden) x.firstChild.focus(); });
  z.querySelectorAll('[data-v]').forEach(i => i.oninput = () => { S.defaut[i.dataset.v] = i.value; sauver(true); });
}
/** Les étapes du grand débutant se suivent : on propose de valider d'un coup celles d'avant, jamais automatiquement. */
function proposerAvant(k, f, e) {
  const l = []; f.etapes.filter(x => x.n < e.n).forEach(x => sensDe(x).forEach(s => { const c = cleE(f, x, s); if (resultat(k, c) === undefined) l.push(c); }));
  if (!l.length) return;
  toast('Les étapes d\'avant ne sont pas notées pour ' + nageur(k).nom + '.', 'Toutes acquises', () => { l.forEach(c => { S.rep[k][c] = 2; }); sauver(true); const y = window.scrollY; dessiner(); window.scrollTo(0, y); });
}

function bilan() {
  const vus = S.nageurs.filter(n => Object.values(S.rep[cleN(n)] || {}).some(r => r !== null)), ids = [...new Set(S.nageurs.map(n => n.id))];
  app.innerHTML = '<h2>' + (S.type === 'Bilan' ? 'Bilan' : S.type === 'Suivi' ? 'Suivi' : 'Diagnostic') + ' du ' + S.date.split('-').reverse().join('/') + '</h2>'
    + (vus.length < S.nageurs.length ? '<p class="avis">Aucune étape notée aujourd\'hui pour ' + S.nageurs.filter(n => !vus.includes(n)).map(n => h(n.nom)).join(', ') + '.</p>' : '')
    + '<div class="cols">' + S.nageurs.map(n => {
      const k = cleN(n), nv = niveauDe(k), pr = niveauPropose(k), p = priorite(k), l = aTravailler(k), pg = progres(k);
      return '<section class="carte"><div class="profil">' + (nv ? '<img alt="" src="animaux/' + nv.toLowerCase() + '.webp">' : '') + '<div><h3>' + h(n.nom) + '</h3><p>' + (nv ? h(nv) + (S.niveau[k] ? ', choisi par toi' : pr === nv && n.niveau !== nv ? ', niveau proposé' : '') : 'Pas encore de niveau') + '</p></div></div>'
        + '<div class="niveaux">' + NIVEAUX.map(a => '<button data-nv="' + a + '" data-k="' + h(k) + '" aria-pressed="' + (a === nv) + '" class="' + (a === nv ? 'choisi' : '') + '">' + image(a) + a + '</button>').join('') + '</div>'
        + D.frises.filter(f => f.etapes.some(e => etatEtape(k, f, e) !== undefined)).map(f => '<p style="margin-top:16px"><b>' + h(f.nom) + '</b> : ' + f.etapes.filter(e => etatEtape(k, f, e) === 2).length + ' étapes acquises sur ' + f.etapes.length + '</p><div class="frise">' + f.etapes.map(e => { const r = etatEtape(k, f, e); return '<i title="' + h(e.titre) + '" class="' + (r === undefined ? '' : 'r' + r) + '"></i>'; }).join('') + '</div>').join('')
        + (pg.length ? '<p><b>Progrès depuis le départ</b></p><ul style="margin:4px 0;padding-left:22px">' + pg.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '')
        + (p ? '<p style="margin-top:14px"><b>À travailler en premier</b></p><div class="rang">' + l.slice(0, 5).map(x => '<button data-tr="' + h(x.c) + '" data-k="' + h(k) + '" aria-pressed="' + (x.c === p.c) + '" class="' + (x.c === p.c ? 'choisi' : '') + '">' + h(x.e.titre) + '</button>').join('') + '</div><p>' + h(p.e.texte) + '</p>'
          + (p.e.ateliers.length ? '<details open><summary>Ateliers de ta bibliothèque</summary>' + p.e.ateliers.slice(0, 3).map(atelier).join('') + '</details>' : '<p class="note">Pas encore d\'atelier pour cette étape dans ta bibliothèque.</p>') : '')
        + autonomie(k) + '</section>';
    }).join('') + '</div><div class="cols">'
    + ids.map(reglement).join('') + '</div>'
    + (contenu() ? '<p><button class="principal" id="ranger" style="width:100%;min-height:60px">' + (S.range && !S.change ? 'Rangé. Ranger à nouveau' : 'Ranger dans le Carnet') + '</button></p><h2>Résumé pour l\'agenda</h2><p class="note">Colle-le dans la description du cours. Il deviendra un SMS à relire dans ton Journal.</p>' + ids.map((id, i) => '<p><textarea id="res' + i + '" aria-label="Résumé">' + h(resume(id)) + '</textarea></p><p><button data-copie="res' + i + '">Copier le résumé</button></p>').join('') : '');
  menu();
  const redessiner = () => { const y = window.scrollY; sauver(true); dessiner(); window.scrollTo(0, y); };
  app.querySelectorAll('[data-nv]').forEach(b => b.onclick = () => { S.niveau[b.dataset.k] = b.dataset.nv; redessiner(); });
  app.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { S.travail[b.dataset.k] = b.dataset.tr; redessiner(); });
  app.querySelectorAll('[data-seul]').forEach(b => b.onclick = () => { S.seul[b.dataset.seul] = !!b.dataset.o; redessiner(); });
  app.querySelectorAll('[data-au]').forEach(b => b.onchange = () => { const a = S.auto[b.dataset.k] = Object.assign({}, S.auto[b.dataset.k]), c = b.dataset.au; a[c] = +b.value; if (c === 'nb') delete a.freq; if (c === 'duree') delete a.volume; redessiner(); });
  app.querySelectorAll('[data-re]').forEach(b => b.onclick = () => { if (S.regle[b.dataset.re] === b.dataset.v) delete S.regle[b.dataset.re]; else S.regle[b.dataset.re] = b.dataset.v; redessiner(); });
  // Date du prochain cours et règlements : la fiche du client
  ids.filter(id => !frais[id]).forEach(id => { frais[id] = 'Lecture en cours'; ouvrirFiche(id).then(() => { if (S.vue === 'bilan' && frais[id] === true) { const y = window.scrollY; dessiner(); window.scrollTo(0, y); } }); });
  app.querySelectorAll('[data-copie]').forEach(b => b.onclick = () => {
    const z = $('#' + b.dataset.copie), aLaMain = () => { z.focus(); z.select(); toast('Texte sélectionné : copie-le à la main.'); };
    try { navigator.clipboard.writeText(z.value).then(() => toast('Résumé copié.'), aLaMain); } catch (e) { aLaMain(); }
  });
  if ($('#ranger')) $('#ranger').onclick = () => {
    mettreEnFile(); toast(DEMO ? 'Version d\'essai : ici, tout serait rangé dans ton Carnet.' : 'Je range…');
  };
}

// ===== 5. Départ =====
window.addEventListener('online', viderFile);
if (!S.sid || !S.exos || (S.date !== auj() && !contenu())) S = neuve();
S = Object.assign(neuve(), S); if (S.ch !== undefined) { delete S.ch; S.mesures = {}; }   // essai d'avant l'iPad
if (!D && S.vue !== 'accueil') S.vue = 'accueil';
dessiner();
if (!DEMO) { viderFile(); rafraichir(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
