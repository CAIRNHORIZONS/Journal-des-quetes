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
function neuve() { return { sid: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), exos: [], mesures: {}, bassin: 25, vue: 'accueil', date: auj(), type: 'Diagnostic', nageurs: [], frise: '', rep: {}, defaut: {}, niveau: {}, travail: {}, seul: {}, auto: {}, regle: {}, series: {}, fins: {} }; }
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
  const l = [], B = blocs(), G = B.filter(b => b.g), serie = x => x.g ? 'Série ' + (G.findIndex(b => b.g === x.g) + 1) + ' : ' + S.series[x.g] + ' fois' : '';
  S.exos.forEach((x, i) => S.nageurs.forEach(n => {
    const base = { id: n.id, nageur: n.nom, ref: x.id, ordre: i + 1, texte: x.texte, d: x.d || 0, nage: x.nage || '', remarque: x.remarque || '', serie: serie(x) }, m = (S.mesures[x.id] || {})[cleN(n)] || [];
    if (!m.length) l.push(Object.assign({ passage: 0, ms: 0, splits: [] }, base));
    m.forEach((c, j) => l.push(Object.assign({}, base, { d: c.d, passage: j + 1, ms: c.ms, splits: c.splits, recup: Math.round((c.recup || 0) / 1000) })));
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
  return { sid: S.sid, date: S.date, type: S.type, notes, exercices: exosEnvoi(), autonomie: S.nageurs.filter(n => seulDe(cleN(n))).map(n => { const k = cleN(n), a = autoDe(k), p = priorite(k); return { id: n.id, nageur: n.nom, nb: a.nb, duree: a.duree, volume: a.volume, freq: a.freq, travail: p ? p.e.titre : '' }; }),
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
function dessiner() { arreterHorloge(); finDictee(); ({ accueil, client, qui, seance, chrono, observer, bilan })[S.vue](); }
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
    + '<h2>Cours d\'aujourd\'hui</h2>' + ((jours[auj()] || []).length ? '<div class="clients">' + jours[auj()].map(c => bouton('<span class="h">' + h(c.heure) + '</span><span>' + h(nomC(c.id)) + '</span><small>' + h(c.lieu) + '</small>', c.id)).join('') + '</div>' : '<p>' + (finis ? 'Tous les cours du jour sont faits.' : 'Pas de cours particulier aujourd\'hui.') + '</p>')
    + (finis && (jours[auj()] || []).length ? '<p class="note">' + (finis > 1 ? finis + ' cours déjà faits, retirés de la liste.' : '1 cours déjà fait, retiré de la liste.') + '</p>' : '')
    + (Object.keys(jours).some(d => d > auj()) ? '<details><summary>Les 7 prochains jours</summary>' + Object.keys(jours).filter(d => d > auj()).sort().map(d => '<p><b>' + jourFr(d) + '</b></p><div class="clients">' + jours[d].map(c => bouton('<span class="h">' + h(c.heure) + '</span><span>' + h(nomC(c.id)) + '</span><small>' + h(c.lieu) + '</small>', c.id)).join('') + '</div>').join('') + '</details>' : '')
    + '<h2>Tous tes clients</h2><p><input id="cherche" type="search" placeholder="Chercher un client ou un nageur" aria-label="Chercher un client ou un nageur" autocomplete="off"></p><div class="clients" id="tous"></div>';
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
      + '<div class="deux"><div class="carte"><p class="note">Règlements</p><p class="solde">' + (f.reste > 0 ? 'Reste ' + euros(f.reste) : 'À jour') + '</p><p class="note">' + euros(f.regle) + ' réglés' + (f.avance > 0 ? ', ' + euros(f.avance) + ' d\'avance' : '') + '</p></div>'
      + '<div class="carte"><p class="note">Prochain cours</p>' + (f.avenir.length ? '<p class="solde" style="font-size:20px">' + jourFr(f.avenir[0].date) + '</p><p class="note">' + h(f.avenir[0].heure + ', ' + f.avenir[0].lieu) + '</p>' : '<p class="solde" style="font-size:20px">Rien de prévu</p>') + '</div></div>'
      + (f.avenir.length > 1 ? '<details><summary>Tous les cours à venir (' + f.avenir.length + ')</summary><ul class="liste">' + pl(f.avenir.map(a => jourFr(a.date) + ' à ' + a.heure + ', ' + a.lieu)) + '</ul></details>' : '')
      + (f.versements.length ? '<details><summary>Derniers règlements reçus</summary><ul class="liste">' + pl(f.versements.map(v => jourFr(v.date) + ' : ' + euros(v.montant) + ', ' + v.mode)) + '</ul></details>' : '')
      + '<h2>Historique (' + f.nb + ' cours faits)</h2>' + (f.seances.length ? f.seances.map((s, i) => histoire(s, f.jours[s.date] && f.seances.findIndex(y => y.date === s.date) === i ? f.jours[s.date] : null, ns.length > 1)).join('') : '<p>Pas encore de séance.</p>'));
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
      + (Object.keys(ex).length ? '<ul class="liste">' + Object.values(ex).map(e => '<li><b>' + h(e.x.texte) + '</b>' + (e.x.serie ? ', ' + h(e.x.serie.replace(/^.*: /, '')) : '') + (e.x.remarque ? ' (' + h(e.x.remarque) + ')' : '') + e.t.filter(t => t.temps).map(t => '<br>' + q(t.nageur) + h(t.temps) + '<br><span class="note">' + h([t.tranches, t.virages && 'virages ' + t.virages, t.coulees && 'coulées en m, ' + t.coulees, t.propulsion && 'propulsion ' + t.propulsion, t.recup && 'parti après ' + court(t.recup * 1000) + ' de récup'].filter(Boolean).join(' ; ')) + '</span>').join('') + '</li>').join('') + '</ul>' : '')
      + (j.etapes.length ? '<ul class="liste">' + j.etapes.map(e => '<li>' + q(e.nageur) + h(e.titre + (e.sens ? ' (' + e.sens.toLowerCase() + ')' : '')) + ' : ' + h(e.resultat.toLowerCase()) + (e.defaut ? '<br><span class="note">Défaut vu : ' + h(e.defaut) + '</span>' : '') + '</li>').join('') + '</ul>' : '') + ((j.autonomie || []).length ? '<ul class="liste">' + j.autonomie.map(a => '<li>' + q(a.nageur) + 'en autonomie, ' + a.nb + ' × ' + a.duree + ' min, ' + a.volume + ' m, ' + a.freq + ' fois par semaine</li>').join('') + '</ul>' : '') + '</details>' : '<p class="note">Pas de contenu noté.</p>') + '</div>';
}
/** Nouvelle séance pour ce client. La séance ouverte est d'abord rangée toute seule : rien ne se perd. */
function commencer(id) {
  if (S.nageurs.some(n => n.id === id) && S.date === auj() && contenu()) { aller('seance'); return; }
  if (contenu() && (S.change || !S.range)) { mettreEnFile(); toast('La séance précédente a été gardée.'); }
  S = neuve(); choisis = []; S.client = id; S.vueSeance = true;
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

function ligneExo(x, n, seul) {
  const fait = S.nageurs.map(y => ((S.mesures[x.id] || {})[cleN(y)] || []).length).reduce((a, b) => Math.max(a, b), 0);
  return '<div class="lexo"><label class="coche"><input type="checkbox" data-ch="' + x.id + '"' + (choisis.includes(x.id) ? ' checked' : '') + ' aria-label="Choisir ' + h(x.texte) + '"></label><div><b>' + n + '. ' + h(x.texte) + '</b>' + (fait ? '<br><span class="note">Chronométré ' + fait + ' fois</span>' : '') + '</div>' + (seul ? '<button data-x="' + x.id + '" class="principal">Chrono</button>' : '') + '</div>'
    + cadreNote(x) + (fait ? '<details data-ex="' + x.id + '"' + (ouverts.t === x.id ? ' open' : '') + '><summary>Temps</summary>' + mesures(x) + '</details>' : '');
}
const ouverts = { t: '', menus: false };
function seance() {
  if (!S.nageurs.length) { aller('qui'); return; }
  S.vueSeance = true; choisis = choisis.filter(i => S.exos.some(x => x.id === i));
  const conseil = []; S.nageurs.forEach(n => { const p = priorite(cleN(n)); if (p) p.e.ateliers.slice(0, 3).forEach(a => { if (!conseil.some(x => x.nom === a.nom) && !S.exos.some(x => x.texte === a.nom)) conseil.push(a); }); });
  const f = laForme(brouillon.forme), prec = precisions(brouillon);
  const choix = (c, l, nom, vide) => l.length ? '<label class="note">' + nom + '<select data-br="' + c + '">' + (vide ? '<option value="">' + vide + '</option>' : '') + l.map(x => { const v = x.id || x, t = x.nom || x; return '<option value="' + h(v) + '"' + (String(v) === String(brouillon[c]) ? ' selected' : '') + '>' + h(t) + (c === 'd' ? ' m' : '') + '</option>'; }).join('') + '</select></label>' : '';
  let n = 0;
  app.innerHTML = '<h2>' + S.nageurs.map(y => h(y.nom)).join(', ') + '</h2><div class="rang" style="align-items:center"><span class="note">' + h(S.type === 'Diagnostic' ? 'Premier diagnostic' : S.type) + ', ' + jourFr(S.date) + '</span><button id="modif">Modifier</button></div>'
    + recups()
    + '<h2>Exercices' + (totalMetres() ? ' <small class="note">' + totalMetres().toLocaleString('fr-FR') + ' m</small>' : '') + '</h2>'
    + (S.exos.length ? blocs().map(b => '<section class="carte' + (b.g ? ' serie' : '') + '">' + (!b.g ? '' : '<div class="exo"><div>' + '<h3>' + b.fois + ' fois</h3>' + (b.l.some(x => x.d) ? '<span class="note">' + b.fois + ' × ' + b.l.reduce((s, x) => s + (x.d || 0), 0) + ' m</span>' : '') + '</div>'
        + '<button data-sep="' + b.g + '">Séparer</button>'
        + '<button data-x="' + b.l[0].id + '" class="principal">Chrono</button></div>') + b.l.map(x => ligneExo(x, ++n, !b.g)).join('') + '</section>').join('')
        + (choisis.length ? '<section class="carte choix"><b>' + (choisis.length > 1 ? choisis.length + ' lignes choisies' : '1 ligne choisie') + '</b><div class="rang" style="align-items:center;margin-top:8px"><label class="note">À faire<select id="fois">' + [1].concat(FOIS).map(x => '<option value="' + x + '"' + (x === foisChoix ? ' selected' : '') + '>' + x + ' fois</option>').join('') + '</select></label><button class="principal" id="rep">Répéter</button></div><div class="rang petits">' + (choisis.length === 1 && S.exos[0].id !== choisis[0] ? '<button data-haut="' + choisis[0] + '">Monter</button>' : '') + '<button id="ret">Retirer</button><button id="rien">Fermer</button></div></section>'
          : '<p class="note">Coche une ou plusieurs lignes pour écrire « 3 fois », les déplacer ou les retirer.</p>') : '<p>Ajoute ce que tu fais, au fur et à mesure.</p>')
    + '<section class="carte"><h3>Ajouter un exercice</h3><p><input id="xt" maxlength="150" placeholder="Écris, par exemple 50 crawl" aria-label="Nouvel exercice" autocomplete="off" enterkeyhint="done"></p><div id="sug" class="clients"></div>'
      + '<details id="menus"' + (ouverts.menus ? ' open' : '') + '><summary>Choisir dans des menus</summary><div class="deux">' + choix('d', DISTANCES, 'Distance') + choix('nage', NAGES, 'Nage') + choix('forme', FORMES, 'Forme') + choix('prec', prec, 'Précision', 'aucune') + choix('plus', f.plus, 'Matériel', 'aucun') + choix('allure', ALLURES, 'Allure', 'libre') + '</div>'
      + '<p><button class="principal" id="xok">Ajouter ' + h(textePartie(brouillon)) + '</button></p></details>'
      + (conseil.length ? '<p class="note">Pour leur priorité, dans tes ateliers</p><div class="rang">' + conseil.slice(0, 6).map(a => '<button data-at="' + h(a.nom) + '">' + h(a.nom) + '</button>').join('') + '</div>' : '') + '</section>';
  menu(); battre();
  const re = () => { const y = window.scrollY; sauver(true); dessiner(); window.scrollTo(0, y); };
  const ajouter = (o, fois) => { const x = Object.assign({ id: 'e' + Date.now().toString(36) + S.exos.length }, o); S.exos.push(x); if (fois > 1) repeter([x.id], fois); re(); toast('Ajouté : ' + (fois > 1 ? fois + ' fois ' : '') + x.texte + '.'); };
  const libre = () => { const t = $('#xt').value; if (!t.trim()) return; const c = comprendre(t); ajouter({ d: c.d, nage: c.nage, texte: c.texte }, c.fois); };
  $('#xt').oninput = () => {
    const t = $('#xt').value, c = comprendre(t), l = suggestions(t), z = $('#sug'), pareil = l.some(s => plat(s.x.texte) === plat(c.texte));
    z.innerHTML = !t.trim() ? '' : l.map((s, i) => '<button data-su="' + i + '"><span>' + (s.fois > 1 ? s.fois + ' fois ' : '') + h(s.x.texte) + '</span><small></small><small>' + (s.x.n ? 'déjà fait ' + s.x.n + ' fois' : 'bibliothèque') + '</small></button>').join('') + (pareil || !c.texte ? '' : '<button id="xl"><span>' + (c.fois > 1 ? c.fois + ' fois ' : '') + h(c.texte) + '</span><small></small><small>nouveau</small></button>');
    z.querySelectorAll('[data-su]').forEach(b => b.onclick = () => { const s = l[b.dataset.su]; ajouter({ d: s.x.d, nage: s.x.nage, texte: s.x.texte }, s.fois); });
    if ($('#xl')) $('#xl').onclick = libre;
  };
  $('#xt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); libre(); } };
  $('#modif').onclick = () => aller('qui'); $('#menus').ontoggle = e => { ouverts.menus = e.target.open; };
  app.querySelectorAll('[data-br]').forEach(b => b.onchange = () => { const c = b.dataset.br; brouillon[c] = c === 'd' ? +b.value : b.value; if (c === 'forme') { brouillon.prec = ''; brouillon.plus = ''; } if (c === 'nage' && brouillon.forme === 'educatif') brouillon.prec = ''; const y = window.scrollY; dessiner(); window.scrollTo(0, y); });
  $('#xok').onclick = () => ajouter({ d: brouillon.d, nage: nomNage(brouillon.nage), texte: textePartie(brouillon) });
  app.querySelectorAll('[data-at]').forEach(b => b.onclick = () => ajouter({ d: 0, nage: '', texte: b.dataset.at }));
  app.querySelectorAll('[data-x]').forEach(b => b.onclick = () => ouvrirChrono(b.dataset.x));
  app.querySelectorAll('[data-ex]').forEach(d => d.ontoggle = () => { if (d.open) ouverts.t = d.dataset.ex; else if (ouverts.t === d.dataset.ex) ouverts.t = ''; });
  app.querySelectorAll('[data-ch]').forEach(b => b.onchange = () => { choisis = b.checked ? choisis.concat(b.dataset.ch) : choisis.filter(i => i !== b.dataset.ch); const y = window.scrollY; dessiner(); window.scrollTo(0, y); });
  if ($('#fois')) { $('#fois').onchange = e => { foisChoix = +e.target.value; }; $('#rep').onclick = () => { if (chronoSur(choisis)) return; repeter(choisis, foisChoix); choisis = []; re(); }; $('#rien').onclick = () => { choisis = []; dessiner(); }; }
  app.querySelectorAll('[data-sep]').forEach(b => b.onclick = () => { const l = S.exos.filter(x => x.g === b.dataset.sep); if (chronoSur(l.map(x => x.id))) return; l.forEach(x => { x.g = ''; }); re(); });
  app.querySelectorAll('[data-haut]').forEach(b => b.onclick = () => { if (chronoSur([b.dataset.haut])) return; monter(b.dataset.haut); re(); });
  if ($('#ret')) $('#ret').onclick = () => { if (chronoSur(choisis)) return; const av = S.exos.slice(), sid = S.sid, nb = choisis.length; S.exos = S.exos.filter(x => !choisis.includes(x.id)); choisis = []; re(); toast(nb > 1 ? nb + ' exercices retirés.' : 'Exercice retiré.', 'Remettre', () => { if (S.sid !== sid) return; S.exos = av.concat(S.exos.filter(x => !av.includes(x))); re(); }); };
  brancherMesures(re); brancherNotes();
}
/** Un chrono en route sur ces lignes : on ne change pas la série sous ses pieds. */
function chronoSur(ids) { const oui = !!S.ch && S.ch.exos.some(i => ids.includes(i)); if (oui) toast('Un chrono est ouvert sur cet exercice.', 'Y aller', () => aller('chrono')); return oui; }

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

// ----- Temps gardés -----
const temps = ms => { const d = Math.round(ms / 100), m = Math.floor(d / 600), s = d - m * 600; return m + ':' + String(Math.floor(s / 10)).padStart(2, '0') + ',' + s % 10; };
const court = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const cleRec = (x, d) => d + '|' + (x.nage || '') + '|' + x.texte;
function record(n, x, d) { const f = D.nageurs.find(y => cleN(y) === cleN(n)); return ((f || {}).records || {})[cleRec(x, d)] || 0; }
function mesures(x) {
  return S.nageurs.map(n => ((S.mesures[x.id] || {})[cleN(n)] || []).map((c, i) => {
    const rec = record(n, x, c.d), t = c.splits.filter(p => p.m);
    return '<div class="virage"><div class="exo"><div><b>' + h(n.nom) + '</b> ' + temps(c.ms) + (c.d ? ' sur ' + c.d + ' m' : '') + (c.recup ? '<br><span class="note">Parti après ' + court(c.recup) + ' de récup</span>' : '') + (rec ? '<br><span class="note">' + (c.ms < rec ? 'Record battu, avant ' : 'Record ') + temps(rec) + '</span>' : '') + '</div><button data-ann="' + x.id + '#' + i + '" data-k="' + h(cleN(n)) + '">Annuler</button></div>'
      + (c.splits.length ? '<details><summary>Détail</summary><table><tr><th>Mètres</th><th>Tranche</th><th>Virage</th><th>Coulée</th></tr>' + c.splits.map(p => '<tr><td>' + (p.m || 'Départ') + '</td><td>' + (p.m ? temps(p.ms - ((t[t.indexOf(p) - 1] || {}).ms || 0)) : '') + '</td><td>' + (p.virage || '') + '</td><td>' + (p.coulee ? String(p.coulee).replace('.', ',') + ' m' : '') + ((p.prop || []).length ? '<br>' + p.prop.join(' + ').toLowerCase() : '') + '</td></tr>').join('') + '</table></details>' : '') + '</div>';
  }).join('')).join('');
}
function brancherMesures(re) {
  app.querySelectorAll('[data-ann]').forEach(b => b.onclick = () => { const p = b.dataset.ann.split('#'), l = S.mesures[p[0]][b.dataset.k], x = l.splice(+p[1], 1)[0], sid = S.sid; re(); toast('Chrono annulé.', 'Remettre', () => { if (S.sid !== sid) return; l.splice(+p[1], 0, x); re(); }); });
}

// ----- Chrono : une tuile par nageur. Chaque touche = un mur ; à l'arrivée la récupération tourne, et Cairn relance quand il veut.
// Dans une série (« 3 fois »), chaque départ passe à la ligne suivante, nageur par nageur. L'heure est gardée : un écran éteint n'arrête rien. -----
let boucle = 0, veille = null;
const RECUP_MAX = 30 * 6e4;      // au-delà, ce n'est plus une récupération
function arreterHorloge() { cancelAnimationFrame(boucle); boucle = 0; }
function battre() { arreterHorloge(); if (!app.querySelector('[data-t],[data-rc]')) return; const tic = () => { const t = Date.now(); app.querySelectorAll('[data-t]').forEach(z => { z.textContent = temps(t - z.dataset.t); }); app.querySelectorAll('[data-rc]').forEach(z => { z.textContent = court(t - z.dataset.rc); }); boucle = requestAnimationFrame(tic); }; tic(); }
const recupDe = k => { const f = S.fins[k]; return f && Date.now() - f < RECUP_MAX ? f : 0; };
function recups() {
  if (S.ch && Object.values(S.ch.par).some(p => p.t0 || p.faits.length)) return '<div class="carte exo"><div><b>Chrono en route</b></div><button class="principal" data-x="' + S.ch.exos[0] + '">Y retourner</button></div>';
  const l = S.nageurs.filter(n => recupDe(cleN(n)));
  return l.length ? '<p class="note">Récupération : ' + l.map(n => h(n.nom) + ' <b data-rc="' + recupDe(cleN(n)) + '"></b>').join(', ') + '</p>' : '';
}
const vierge = () => ({ t0: 0, touches: [], dep: {}, pas: 0, recup: 0, faits: [] });
const PROPULSIONS = ['Brasse', 'Battement', 'Laisse glisser', 'Ondulation'];
function ouvrirChrono(idx) {
  const enCours = S.ch && Object.values(S.ch.par).some(p => p.t0 || p.faits.length);
  if (enCours && !S.ch.exos.includes(idx)) { toast('Un chrono est déjà ouvert sur un autre exercice.', 'Y aller', () => aller('chrono')); return; }
  if (!enCours) { const b = blocs().find(y => y.l.some(x => x.id === idx)); S.ch = { exos: b.l.map(x => x.id), fois: b.fois, serie: !!b.g, dist: {}, par: {}, fins: Object.assign({}, S.fins) }; b.l.forEach(x => { S.ch.dist[x.id] = x.d || 0; }); S.nageurs.forEach(n => { S.ch.par[cleN(n)] = vierge(); }); }
  aller('chrono');
}
const exoDuPas = pas => S.exos.find(x => x.id === S.ch.exos[pas % S.ch.exos.length]);
const distDuPas = pas => S.ch.dist[S.ch.exos[pas % S.ch.exos.length]] || 0;
const nbMurs = d => Math.max(1, Math.ceil(d / S.bassin));
const metres = (i, d) => Math.min((i + 1) * S.bassin, d);
const arrive = p => !!p.t0 && p.touches.length >= nbMurs(distDuPas(p.pas));
const tour = pas => { const C = S.ch, nb = C.exos.length, t = Math.floor(pas / nb) + 1; return C.serie ? t + ' sur ' + C.fois : 'passage ' + t; };
function chrono() {
  const C = S.ch; if (!C || !C.exos.every(i => S.exos.some(x => x.id === i))) { S.ch = null; aller('seance'); return; }
  S.nageurs.forEach(n => { C.par[cleN(n)] = C.par[cleN(n)] || vierge(); });
  const parti = S.nageurs.some(n => { const p = C.par[cleN(n)]; return p.t0 || p.faits.length; }), xs = C.exos.map(i => S.exos.find(x => x.id === i)), l = [...new Set(DISTANCES.concat(C.dist[C.exos[0]]))].filter(Boolean).sort((a, b) => a - b);
  const prets = S.nageurs.filter(n => { const p = C.par[cleN(n)]; return !p.t0 || arrive(p); });
  app.innerHTML = '<h2>' + (C.serie ? C.fois + ' fois' : h(xs[0].texte)) + '</h2>' + (C.serie ? '<ol class="liste">' + xs.map(x => '<li>' + h(x.texte) + '</li>').join('') + '</ol>' : '')
    + (parti ? '<p class="note">Touche le nageur à chaque mur. À l\'arrivée, sa récupération tourne ; touche-le pour le relancer.</p>'
      : '<div class="deux">' + (C.serie ? '' : '<label class="note">Distance<select id="cd"><option value="0">sans distance</option>' + l.map(d => '<option value="' + d + '"' + (d === C.dist[C.exos[0]] ? ' selected' : '') + '>' + d + ' m</option>').join('') + '</select></label>') + '<label class="note">Bassin<select id="cb">' + [25, 50].map(d => '<option value="' + d + '"' + (d === S.bassin ? ' selected' : '') + '>' + d + ' m</option>').join('') + '</select></label></div>')
    + (S.nageurs.length > 1 ? '<p id="ens"' + (prets.length === S.nageurs.length ? '' : ' hidden') + '><button class="principal" id="tous" style="width:100%;min-height:72px;font-size:21px">' + (parti ? 'Relancer ensemble' : 'Départ ensemble') + '</button></p>' : '')
    + S.nageurs.map((n, i) => '<section class="carte" data-i="' + i + '"></section>').join('')
    + '<h2>Notes</h2>' + xs.map(x => (C.serie ? '<p><b>' + h(x.texte) + '</b></p>' : '') + cadreNote(x)).join('');
  pied.innerHTML = '<div class="pied"><div class="large"><button id="raz">Annuler le chrono</button><button class="principal" id="ok">Garder les temps</button></div></div>';
  S.nageurs.forEach((n, i) => tuile(i)); brancherNotes();
  if ($('#cd')) $('#cd').onchange = e => { C.dist[C.exos[0]] = +e.target.value; sauver(); };
  if ($('#cb')) $('#cb').onchange = e => { S.bassin = +e.target.value; sauver(); };
  if ($('#tous')) $('#tous').onclick = () => { const t = Date.now(); if (S.nageurs.some(n => { const p = C.par[cleN(n)]; return p.t0 && !arrive(p); })) return; S.nageurs.forEach(n => lancer(cleN(n), t)); sauver(); veiller(); dessiner(); };
  $('#raz').onclick = () => { const av = S.ch, fins = Object.assign({}, S.fins), sid = S.sid; S.ch = null; S.fins = av.fins; sauver(); aller('seance'); if (parti || av.faits) toast('Chrono annulé.', 'Remettre', () => { if (S.sid !== sid || S.ch) return; S.ch = av; S.fins = fins; aller('chrono'); }); };
  $('#ok').onclick = garderTemps;
  battre();
}
/** Départ, ou nouveau départ après une arrivée : la récupération mesurée est celle depuis la dernière arrivée, même sur un autre exercice. */
function lancer(k, t) {
  const p = S.ch.par[k], r = recupDe(k);
  if (p.t0) { p.faits.push({ pas: p.pas, t0: p.t0, touches: p.touches, dep: p.dep, recup: p.recup }); p.pas++; p.touches = []; p.dep = {}; }
  p.t0 = t; p.recup = r ? t - r : 0;
}
function annulerTouche(k) {
  const p = S.ch.par[k];
  if (p.touches.length) { if (arrive(p)) { if (p.finAv) S.fins[k] = p.finAv; else delete S.fins[k]; } p.touches.pop(); return; }
  p.t0 = 0; const f = p.faits[p.faits.length - 1];
  if (f && f.pas === p.pas - 1) { p.faits.pop(); Object.assign(p, f); }   // retour à la récupération
}
function tuile(i) {
  const n = S.nageurs[i], k = cleN(n), p = S.ch.par[k], z = app.querySelector('section[data-i="' + i + '"]'), d = distDuPas(p.pas), der = p.touches[p.touches.length - 1], a = arrive(p), rc = recupDe(k), av = p.faits[p.faits.length - 1], suite = S.ch.exos.length > 1;
  // Ce qui se note : le dernier virage d'abord, puis les autres, puis le passage d'avant
  const entrees = (q, pre) => { const dq = distDuPas(q.pas), l = q.touches.map((o, j) => j < nbMurs(dq) - 1 ? { o, t: pre + metres(j, dq) + ' m : ' + temps(o.ms), virage: true } : null).filter(Boolean).reverse(); return l.concat(q.t0 ? { o: q.dep, t: pre + 'Départ' } : []); };
  const E = entrees(p, '').concat(av ? entrees(av, 'Avant, ') : []);
  const ligne = (e, j) => { const o = e.o; return '<div class="virage"><b>' + e.t + '</b>' + (e.virage ? '<div class="rang" style="margin:6px 0">' + ['Culbute', 'Main'].map(v => '<button data-vi="' + j + '" data-ty="' + v + '" aria-pressed="' + (o.virage === v) + '" class="' + (o.virage === v ? 'choisi' : '') + '">' + (v === 'Main' ? 'Virage main' : v) + '</button>').join('') + '</div>' : '')
    + '<div class="rang" style="align-items:center;margin-top:6px"><span class="note">Coulée</span><div class="pas"><button data-co="' + j + '" data-s="-0.5" aria-label="Coulée, moins 0,5 m">−</button><span>' + (o.coulee ? String(o.coulee).replace('.', ',') + ' m' : 'non notée') + '</span><button data-co="' + j + '" data-s="0.5" aria-label="Coulée, plus 0,5 m">+</button></div></div><div class="rang prop">' + PROPULSIONS.map(x => { const oui = (o.prop || []).includes(x); return '<button data-pr="' + j + '" data-x="' + x + '" aria-pressed="' + oui + '" class="' + (oui ? 'choisi' : '') + '">' + x + '</button>'; }).join('') + '</div></div>'; };
  const pasSuivant = p.t0 ? p.pas + 1 : p.pas, quoi = q => (suite ? h(exoDuPas(q).texte) + ', ' : '') + tour(q);
  z.innerHTML = '<button class="tuile' + (a ? ' fini' : '') + '"><b>' + h(n.nom) + '</b>'
    + (!p.t0 ? '<span class="t">Départ</span><span>' + quoi(p.pas) + (rc ? ', récup <b data-rc="' + rc + '"></b>' : '') + '</span>'
      : a ? '<span class="t">Récup <span data-rc="' + (S.fins[k] || p.t0 + der.ms) + '"></span></span><span>Arrivé en ' + temps(der.ms) + '. ' + (S.ch.serie && pasSuivant >= S.ch.exos.length * S.ch.fois ? 'Série finie' : 'Touche pour relancer : ' + quoi(pasSuivant)) + '</span>'
      : '<span class="t" data-t="' + p.t0 + '"></span><span>' + quoi(p.pas) + '</span><span>' + (p.touches.length === nbMurs(d) - 1 ? 'Touche à l\'arrivée' : 'Touche au mur des ' + metres(p.touches.length, d) + ' m') + (der ? ', dernier ' + temps(der.ms) : '') + '</span>') + '</button>'
    + (p.t0 ? '<div class="rang" style="margin-top:8px"><button data-un>' + (der ? 'Annuler la dernière touche' : 'Annuler le départ') + '</button><button data-zero>Mesure ratée</button></div>' : '')
    + (E.length ? ligne(E[0], 0) : '') + (E.length > 1 ? '<details' + (p.ouvert ? ' open' : '') + '><summary>Coulées et virages d\'avant</summary>' + E.slice(1).map((e, j) => ligne(e, j + 1)).join('') + '</details>' : '')
    + (p.faits.length ? '<p class="note">' + p.faits.map(f => temps(f.touches[f.touches.length - 1].ms) + (f.recup ? ' (récup ' + court(f.recup) + ')' : '')).join(' · ') + '</p>' : '');
  const re = () => { sauver(); tuile(i); const e = $('#ens'); if (e) { e.hidden = S.nageurs.some(m => { const q = S.ch.par[cleN(m)]; return q.t0 && !arrive(q); }); e.firstChild.textContent = S.nageurs.some(m => S.ch.par[cleN(m)].t0) ? 'Relancer ensemble' : 'Départ ensemble'; } battre(); };
  z.querySelector('.tuile').onclick = () => {
    const t = Date.now(), depuis = t - (der ? p.t0 + der.ms : p.t0);
    if (p.t0 && depuis < 1500) return;   // deux touches en moins de 1,5 s = un rebond du doigt
    if (!p.t0 || a) { const premier = !S.nageurs.some(m => { const q = S.ch.par[cleN(m)]; return q.t0 || q.faits.length; }); lancer(k, t); veiller(); if (premier) { sauver(); dessiner(); } else re(); return; }
    p.touches.push({ ms: t - p.t0 }); if (arrive(p)) { p.finAv = S.fins[k] || 0; S.fins[k] = t; } re();
  };
  const un = z.querySelector('[data-un]'); if (un) un.onclick = () => { annulerTouche(k); re(); };
  // Mesure ratée : ce passage seulement ; les précédents restent
  const ze = z.querySelector('[data-zero]'); if (ze) ze.onclick = () => { const copie = JSON.stringify(p), fin = S.fins[k], ch = S.ch; if (a) { if (p.finAv) S.fins[k] = p.finAv; else delete S.fins[k]; } Object.assign(p, { t0: 0, touches: [], dep: {}, recup: 0 }); re(); toast('Passage de ' + n.nom + ' annulé.', 'Remettre', () => { if (S.ch !== ch || p.t0) return; Object.assign(p, JSON.parse(copie)); if (fin) S.fins[k] = fin; sauver(); if (S.vue === 'chrono') dessiner(); }); };
  const det = z.querySelector('details'); if (det) det.ontoggle = () => { p.ouvert = det.open; };
  z.querySelectorAll('[data-vi]').forEach(b => b.onclick = () => { const o = E[b.dataset.vi].o; o.virage = o.virage === b.dataset.ty ? '' : b.dataset.ty; re(); });
  // Plusieurs propulsions possibles dans une même coulée (ondulation puis battement)
  z.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => { const o = E[b.dataset.pr].o, x = b.dataset.x, l = o.prop || []; o.prop = l.includes(x) ? l.filter(y => y !== x) : l.concat(x); re(); });
  // Premier appui : 5 m, une valeur courante, puis on ajuste de 0,5 en 0,5
  z.querySelectorAll('[data-co]').forEach(b => b.onclick = () => { const o = E[b.dataset.co].o; o.coulee = o.coulee ? Math.max(0, Math.min(25, o.coulee + +b.dataset.s)) : 5; re(); });
}
function garderTemps() {
  const C = S.ch, passages = n => { const p = C.par[cleN(n)]; return p.faits.concat(p.t0 && p.touches.length ? p : []); }, ok = S.nageurs.filter(n => passages(n).length), encours = S.nageurs.filter(n => { const p = C.par[cleN(n)]; return p.t0 && !arrive(p); });
  if (!ok.length) { toast('Aucun temps à garder pour le moment.'); return; }
  const faire = () => {
    ok.forEach(n => passages(n).forEach(p => {
      const d = distDuPas(p.pas), murs = nbMurs(d), l = p.touches, idx = C.exos[p.pas % C.exos.length], M = S.mesures[idx] = S.mesures[idx] || {}, dep = p.dep || {};
      const sp = d ? l.map((o, i) => { const v = i < murs - 1; return { m: metres(i, d), ms: o.ms, virage: v ? o.virage || '' : '', coulee: v ? o.coulee || 0 : 0, prop: v ? o.prop || [] : [] }; }) : [];
      if (dep.coulee || (dep.prop || []).length) sp.unshift({ m: 0, ms: 0, virage: '', coulee: dep.coulee || 0, prop: dep.prop || [] });
      (M[cleN(n)] = M[cleN(n)] || []).push({ d: d ? metres(l.length - 1, d) : 0, ms: l[l.length - 1].ms, splits: sp, recup: p.recup || 0 });
    }));
    S.ch = null; sauver(true); if (veille) { veille.release().catch(() => {}); veille = null; } aller('seance'); toast('Temps gardés.');
  };
  if (encours.length) toast(encours.map(n => n.nom).join(', ') + ' : pas encore à l\'arrivée.', 'Garder quand même', () => { if (S.ch === C) faire(); }); else faire();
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
    + S.nageurs.map(n => {
      const k = cleN(n), nv = niveauDe(k), pr = niveauPropose(k), p = priorite(k), l = aTravailler(k), pg = progres(k);
      return '<section class="carte"><div class="profil">' + (nv ? '<img alt="" src="animaux/' + nv.toLowerCase() + '.webp">' : '') + '<div><h3>' + h(n.nom) + '</h3><p>' + (nv ? h(nv) + (S.niveau[k] ? ', choisi par toi' : pr === nv && n.niveau !== nv ? ', niveau proposé' : '') : 'Pas encore de niveau') + '</p></div></div>'
        + '<div class="niveaux">' + NIVEAUX.map(a => '<button data-nv="' + a + '" data-k="' + h(k) + '" aria-pressed="' + (a === nv) + '" class="' + (a === nv ? 'choisi' : '') + '">' + image(a) + a + '</button>').join('') + '</div>'
        + D.frises.filter(f => f.etapes.some(e => etatEtape(k, f, e) !== undefined)).map(f => '<p style="margin-top:16px"><b>' + h(f.nom) + '</b> : ' + f.etapes.filter(e => etatEtape(k, f, e) === 2).length + ' étapes acquises sur ' + f.etapes.length + '</p><div class="frise">' + f.etapes.map(e => { const r = etatEtape(k, f, e); return '<i title="' + h(e.titre) + '" class="' + (r === undefined ? '' : 'r' + r) + '"></i>'; }).join('') + '</div>').join('')
        + (pg.length ? '<p><b>Progrès depuis le départ</b></p><ul style="margin:4px 0;padding-left:22px">' + pg.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '')
        + (p ? '<p style="margin-top:14px"><b>À travailler en premier</b></p><div class="rang">' + l.slice(0, 5).map(x => '<button data-tr="' + h(x.c) + '" data-k="' + h(k) + '" aria-pressed="' + (x.c === p.c) + '" class="' + (x.c === p.c ? 'choisi' : '') + '">' + h(x.e.titre) + '</button>').join('') + '</div><p>' + h(p.e.texte) + '</p>'
          + (p.e.ateliers.length ? '<details open><summary>Ateliers de ta bibliothèque</summary>' + p.e.ateliers.slice(0, 3).map(atelier).join('') + '</details>' : '<p class="note">Pas encore d\'atelier pour cette étape dans ta bibliothèque.</p>') : '')
        + autonomie(k) + '</section>';
    }).join('')
    + ids.map(reglement).join('')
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
S = Object.assign(neuve(), S); if (S.ch && !S.ch.exos) S.ch = null;
if (!D && S.vue !== 'accueil') S.vue = 'accueil';
dessiner();
if (!DEMO) { viderFile(); rafraichir(); if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
})();
