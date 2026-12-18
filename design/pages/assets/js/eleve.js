/* =====================================================================
   SARAH - Espace élève
   Repris de design/codeexple/interface élève/app.js. Changements :
   - le nom vient du compte connecté (plus de formulaire « nom facultatif ») ;
   - la progression est gardée PAR élève (clé localStorage + id élève) ;
   - le lecteur de questions est devenu la page E6 (exercice.html) ;
   - ajouts : E1 matières, E2 test, E3 complété, E4 parcours, E5 explication,
     E7 fin de séance, E8 accessibilité, contestation, sélecteur de langue.
   Le calcul de maîtrise ci-dessous est un calcul de maquette : il sera
   remplacé par maj_maitrise() du moteur (copie JS pour le hors ligne).
   ===================================================================== */

const LOGIN_URL = 'connexion.html';
const PROTECTED = document.documentElement.dataset.public !== '1';
let student = null;
if (PROTECTED) student = requireRole('student', LOGIN_URL);

const STORAGE_KEY = 'sarah_eleve_v4:' + (student ? student.id : 'anonyme');

/* Banque d'exercices (reprise de app.js, avec indice et explication d'erreur pour E6) */
const EXERCISES_BANK = {
  '14': { titre: 'Vecteurs : coordonnées', comp: 'VE4', items: [
    { q: 'A(1 ; 2) et B(4 ; 7). Coordonnées du vecteur AB ?', choices: ['(5 ; 9)', '(3 ; 5)', '(−3 ; −5)'], answer: 1, hint: 'Arrivée moins départ : B moins A.', erreur: 'AB = (4 − 1 ; 7 − 2) = (3 ; 5).' },
    { q: 'A(3 ; 6) et B(1 ; 2). Coordonnées du vecteur AB ?', choices: ['(−2 ; −4)', '(2 ; 4)', '(4 ; 8)'], answer: 0, hint: 'Toujours B moins A, même si c\'est négatif.', erreur: 'AB = (1 − 3 ; 2 − 6) = (−2 ; −4). A moins B donne le vecteur BA.' },
    { q: 'u(1 ; 3) et v(2 ; −1). Coordonnées de u + v ?', choices: ['(2 ; −3)', '(3 ; 4)', '(3 ; 2)'], answer: 2, hint: 'Additionne les x entre eux, puis les y.', erreur: '1 + 2 = 3 et 3 + (−1) = 2 : (3 ; 2).' },
    { q: 'A(1 ; 1) et AB(2 ; −3). Coordonnées de B ?', choices: ['(3 ; −2)', '(−1 ; 4)', '(1 ; −3)'], answer: 0, hint: 'xB − 1 = 2 et yB − 1 = −3.', erreur: 'xB = 3 et yB = −2 : B(3 ; −2).' },
    { q: 'A(0 ; 0) et B(5 ; −2). Coordonnées du vecteur AB ?', choices: ['(−5 ; 2)', '(5 ; −2)', '(5 ; 2)'], answer: 1, hint: 'Quand A est l\'origine, AB a les coordonnées de B.', erreur: 'AB = (5 − 0 ; −2 − 0) = (5 ; −2).' }
  ] },
  '12': { titre: 'Somme et produit par un réel', comp: 'VE2', items: [
    { q: 'Vecteur AB + vecteur BC =', choices: ['le vecteur CA', 'le vecteur AC', 'le vecteur BA'], answer: 1, hint: 'Relation de Chasles.', erreur: 'La lettre du milieu disparaît : AB + BC = AC.' },
    { q: 'Vecteur AB + vecteur BA =', choices: ['le vecteur nul', '2 fois le vecteur AB', 'le vecteur BA'], answer: 0, hint: 'On revient au point de départ.', erreur: 'AB + BA = AA : le vecteur nul.' },
    { q: 'u(2 ; −1). Coordonnées de 3u ?', choices: ['(5 ; 2)', '(6 ; −1)', '(6 ; −3)'], answer: 2, hint: 'Multiplie chaque coordonnée par 3.', erreur: '3 × 2 = 6 et 3 × (−1) = −3 : (6 ; −3).' },
    { q: 'u(4 ; 6). Coordonnées de (1/2)u ?', choices: ['(2 ; 3)', '(8 ; 12)', '(4,5 ; 6,5)'], answer: 0, hint: 'Multiplier par 1/2, c\'est diviser par 2.', erreur: '4 ÷ 2 = 2 et 6 ÷ 2 = 3 : (2 ; 3).' }
  ] },
  '13': { titre: 'Colinéarité et alignement', comp: 'VE5', items: [
    { q: 'u(2 ; 3) et v(4 ; 6) sont-ils colinéaires ?', choices: ['Non', 'Oui, car v = 2u', 'On ne peut pas savoir'], answer: 1, hint: 'Compare : 4 = 2 × 2 et 6 = 2 × 3.', erreur: 'v = 2u : ils sont colinéaires.' },
    { q: 'u(1 ; 2) et v(3 ; 5). Que vaut x·y′ − y·x′ ?', choices: ['1', '11', '−1'], answer: 2, hint: '1 × 5 − 2 × 3.', erreur: '5 − 6 = −1 ≠ 0 : u et v ne sont pas colinéaires.' },
    { q: 'Pour quel k les vecteurs u(3 ; k) et v(6 ; 4) sont-ils colinéaires ?', choices: ['k = 2', 'k = 4', 'k = 8'], answer: 0, hint: 'Écris 3 × 4 − k × 6 = 0.', erreur: '12 − 6k = 0, donc k = 2.' },
    { q: 'A(1 ; 2), B(3 ; 6), C(4 ; 8). Les points sont-ils alignés ?', choices: ['Non', 'Seulement si A est le milieu', 'Oui, AB et AC sont colinéaires'], answer: 2, hint: 'Calcule AB et AC, puis teste la colinéarité.', erreur: 'AB = (2 ; 4), AC = (3 ; 6) : 2 × 6 − 4 × 3 = 0, donc alignés.' }
  ] }
};
const SUJET_DE_COMP = { VE1: '12', VE2: '12', VE3: '12', VE4: '14', VE5: '13', VE6: '13' };

const INITIAL_STATE = {
  xp: 0, startMastery: 0, finishedExercises: 0, totalExercises: 12,
  completedSubjects: 0, totalSubjects: 5, todoSubjects: 0,
  s14Done: 0, s12Done: false, s13Done: false,
  prefs: { audio: false, offline: false, voice: false, taille: 1, contraste: false, simplifie: false, langue: 'fr' },
  test: {},          // E2 : { [packId]: { pos, reponses: [] , fini } }
  diag: null,        // E3 : { pack, maitrise: {comp: pct}, lacune, confiance }
  explicationsLues: {}
};

function computeLevelInfo(xp) {
  const level = Math.min(5, 1 + Math.floor(xp / 25));
  const titles = { 1: 'Niveau 1 • Débutant', 2: 'Niveau 2 • Apprenti', 3: 'Niveau 3 • Intermédiaire', 4: 'Niveau 4 • Avancé', 5: 'Niveau 5 • Expert' };
  const xpInLevel = xp % 25;
  return { level: level, label: titles[level], levelPct: xp >= 125 ? 100 : Math.round((xpInLevel / 25) * 100), nextXp: Math.max(0, 25 - xpInLevel) };
}
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const st = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(INITIAL_STATE));
    st.prefs = Object.assign({}, INITIAL_STATE.prefs, st.prefs || {});
    return Object.assign(JSON.parse(JSON.stringify(INITIAL_STATE)), st);
  } catch (_) { return JSON.parse(JSON.stringify(INITIAL_STATE)); }
}
function saveState(st) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (_) {} }
function recomputeAll(st) {
  const s14Pct = Math.round((st.s14Done / 5) * 100);
  const s12Pct = st.s12Done ? 100 : 0;
  const s13Pct = st.s13Done ? 100 : 0;
  st.completedSubjects = (st.s14Done >= 5 ? 1 : 0) + (st.s12Done ? 1 : 0) + (st.s13Done ? 1 : 0);
  const subjectAvg = Math.round((s14Pct + s12Pct + s13Pct) / 3);
  const xpPct = Math.min(100, Math.round((st.xp / 100) * 100));
  if (typeof PROGRESSION !== 'undefined' && PROGRESSION) {
    return { s14Pct: s14Pct, s12Pct: s12Pct, s13Pct: s13Pct, mastery: Math.round(PROGRESSION.maitrise_globale * 100) };
  }
  return { s14Pct: s14Pct, s12Pct: s12Pct, s13Pct: s13Pct, mastery: Math.max(subjectAvg, xpPct) };
}
/* Aucune voix de synthèse ne parle dioula, swahili ou wolof : dans ces langues, le bouton
   « Écouter » lit le texte EN FRANÇAIS et le dit à l'élève (jamais de lecture d'un texte
   africain avec une voix française). Les textes lus viennent du contenu, en français. */
const AUDIO_EN_FRANCAIS = {
  dyu: 'A bɛ kalan tubabukan na. Julakan kumakan bɛ na sɔɔni.',
  sw: 'Inasomwa kwa Kifaransa. Sauti ya Kiswahili inakuja hivi karibuni.',
  wo: 'Mu ngi koy jàng ci faranse. Baat bu wolof di na ñëw.'
};
function speakText(text) {
  if (!('speechSynthesis' in window)) { showToast('Audio indisponible sur cet appareil.'); return; }
  const l = window.SarahI18n ? window.SarahI18n.langue() : 'fr';
  if (l !== 'fr') showToast((AUDIO_EN_FRANCAIS[l] ? AUDIO_EN_FRANCAIS[l] + ' ' : '') + '(Lecture en français, l\'audio en ' + (window.SarahI18n.LANGUES[l] || { nom: l }).nom + ' arrive bientôt.)', 5000);
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  window.speechSynthesis.speak(u);
}

let state = loadState();

/* Classe et série de l'élève (la série vient de son compte, il ne la choisit pas) */
function maClasse() { return student && student.classId ? db.classes.find((c) => c.id === student.classId) : null; }
function maSerie() { const c = maClasse(); return (c && c.serie) || 'C'; }

/* ========================= AFFICHAGE COMMUN (repris de app.js) ========================= */
function renderUI() {
  const comp = recomputeAll(state);
  const lvl = computeLevelInfo(state.xp);
  const name = student ? student.name : 'Élève';
  const set = (sel, fn) => $$(sel).forEach(fn);
  set("[data-student='name']", (el) => { el.textContent = name; });
  set("[data-student='firstname']", (el) => { el.textContent = name.split(' ')[0]; });
  set("[data-student='initials']", (el) => { el.textContent = initials(name); });
  set("[data-student='mastery']", (el) => { el.textContent = comp.mastery + '%'; });
  set("[data-student='subjects']", (el) => { el.textContent = state.completedSubjects + '/' + state.totalSubjects + ' sujets complétés'; });
  set("[data-student='todo-num']", (el) => { el.textContent = String(state.todoSubjects); });
  set("[data-student='finished-num']", (el) => { el.textContent = String(state.finishedExercises); });
  set("[data-student='level-badge']", (el) => { el.textContent = lvl.label; });
  set("[data-student='serie']", (el) => { const c = maClasse(); el.textContent = (c ? c.name + ' • ' : '') + 'Série ' + maSerie(); });
  set("[data-student='level-progress-text']", (el) => {
    el.textContent = state.xp === 0 ? '0 XP • Commence un exercice pour monter de niveau' : state.xp + ' XP • Encore ' + lvl.nextXp + ' XP pour le niveau suivant';
  });
  set("[data-student='evolution-label']", (el) => {
    el.textContent = 'Départ : ' + state.startMastery + '% • Actuel : ' + comp.mastery + '% (+' + (comp.mastery - state.startMastery) + '%)';
  });
  const levelBar = $('#levelBar'); if (levelBar) levelBar.style.width = lvl.levelPct + '%';
  set('[data-ring]', (ring) => { ring.style.background = 'conic-gradient(var(--orange) 0% ' + comp.mastery + '%, var(--bg) ' + comp.mastery + '% 100%)'; });
  set('[data-net-status]', (pill) => { const off = isOffline(); pill.textContent = off ? 'Hors-ligne' : 'En ligne'; pill.classList.toggle('offline', off); });

  // Sujets de la page Exercices (E3 du code)
  const byId = (id) => document.getElementById(id);
  if (byId('barSujet14')) byId('barSujet14').style.width = comp.s14Pct + '%';
  if (byId('countSujet14')) byId('countSujet14').textContent = state.s14Done + '/5 exercices faits';
  if (byId('pctSujet14')) byId('pctSujet14').textContent = comp.s14Pct + '%';
  if (byId('badgeSujet14')) byId('badgeSujet14').textContent = state.s14Done >= 5 ? 'Terminé' : state.s14Done > 0 ? 'En cours' : 'À faire';
  if (byId('btnSujet14')) byId('btnSujet14').textContent = state.s14Done >= 5 ? 'Refaire le Sujet #14' : state.s14Done > 0 ? 'Continuer (' + state.s14Done + '/5 faits) →' : 'Commencer le sujet (0/5 faits) →';
  if (byId('barSujet12')) byId('barSujet12').style.width = comp.s12Pct + '%';
  if (byId('pctSujet12')) byId('pctSujet12').textContent = comp.s12Pct + '%';
  if (byId('badgeSujet12')) byId('badgeSujet12').textContent = state.s12Done ? 'Terminé' : 'À faire';
  if (byId('btnSujet12')) byId('btnSujet12').textContent = state.s12Done ? 'Terminé ✓ (refaire)' : 'Commencer le sujet';
  if (byId('barSujet13')) byId('barSujet13').style.width = comp.s13Pct + '%';
  if (byId('pctSujet13')) byId('pctSujet13').textContent = comp.s13Pct + '%';
  if (byId('badgeSujet13')) byId('badgeSujet13').textContent = state.s13Done ? 'Terminé' : 'À faire';
  if (byId('subSujet13')) byId('subSujet13').textContent = state.s13Done ? '100% complet' : '0% complet • Non commencé';

  // Matières (profil) et compétences (diagnostic)
  const mats = { math: comp.s14Pct, physique: comp.s12Pct, francais: comp.s13Pct };
  Object.keys(mats).forEach((k) => {
    const pct = mats[k];
    if (byId('barMat_' + k)) byId('barMat_' + k).style.width = pct + '%';
    if (byId('pctMat_' + k)) byId('pctMat_' + k).textContent = pct + '% maîtrise';
    if (byId('badgeMat_' + k)) byId('badgeMat_' + k).textContent = pct === 100 ? 'Acquis' : pct > 0 ? 'En cours' : '0%';
  });
  const comps = { fractions: comp.s14Pct, equations: comp.s13Pct, inegalites: comp.s12Pct };
  if (typeof PROGRESSION !== 'undefined' && PROGRESSION) {   // maîtrise calculée par le serveur
    const pc = (c) => { const m = PROGRESSION.maitrises.find((x) => x.competence === c); return m && m.p_maitrise != null ? Math.round(m.p_maitrise * 100) : 0; };
    comps.fractions = pc('VE4'); comps.equations = pc('VE5'); comps.inegalites = Math.round((pc('VE2') + pc('VE3')) / 2);
  }
  const labels = { fractions: 'Coordonnées (VE4)', equations: 'Colinéarité (VE5)', inegalites: 'Somme et produit (VE2, VE3)' };
  Object.keys(comps).forEach((k) => {
    const pct = comps[k];
    if (byId('comp_' + k)) byId('comp_' + k).textContent = labels[k] + ' : ' + pct + '%';
    if (byId('compBadge_' + k)) byId('compBadge_' + k).textContent = pct === 100 ? 'Maîtrisé' : pct > 0 ? 'En cours' : '0%';
  });
  ['Audio', 'Offline', 'Voice'].forEach((k) => { const el = byId('toggle' + k); if (el) el.checked = Boolean(state.prefs[k.toLowerCase()]); });
  // Messages du professeur pas encore lus (messagerie, axe 1)
  const nl = student ? loadDB().messages.filter((m) => m.studentId === student.id && m.auteur === 'prof' && !m.lu).length : 0;
  set('[data-msg-nonlus]', (el) => { el.textContent = String(nl); el.hidden = nl === 0; });
}

/* ========================= E8 : ACCESSIBILITÉ (partout) ========================= */
function applyPrefs() {
  document.documentElement.dataset.size = String(state.prefs.taille || 1);
  document.documentElement.classList.toggle('contrast-high', !!state.prefs.contraste);
  $$('[data-lang-switch] button').forEach((b) => b.classList.toggle('active', b.dataset.lang === state.prefs.langue));
}
function openA11y() {
  const p = state.prefs;
  openModal({
    title: tr('profil.reglages', 'Réglages d\'accessibilité'),
    body:
      '<div><div class="muted" style="margin-bottom:6px">Taille du texte</div><div class="size-picker">' +
      [1, 2, 3].map((n) => '<button type="button" data-size="' + n + '" class="' + (p.taille === n ? 'active' : '') + '" style="font-size:' + (0.8 + n * 0.12) + 'rem">A</button>').join('') + '</div></div>' +
      '<label class="radio-row"><input type="checkbox" id="a11yContrast"' + (p.contraste ? ' checked' : '') + '> Contraste élevé</label>' +
      '<label class="radio-row"><input type="checkbox" id="a11yAudio"' + (p.audio ? ' checked' : '') + '> Audio activé (bouton haut-parleur)</label>' +
      '<label class="radio-row"><input type="checkbox" id="a11ySimple"' + (p.simplifie ? ' checked' : '') + '> Texte simplifié</label>' +
      '<button type="button" class="radio-row" data-langue-ui style="background:none;color:inherit;width:100%;text-align:left">&#127760; ' + esc(tr('lang.titre', 'Langue de l\'interface')) + ' : <strong>' + esc(window.SarahI18n ? SarahI18n.LANGUES[SarahI18n.langue()].natif : 'Français') + '</strong></button>' +
      '<div class="muted" style="margin-top:4px">Langue des explications de cours</div>' +
      '<label class="radio-row"><input type="radio" name="a11yLang" value="fr"' + (p.langue === 'fr' ? ' checked' : '') + '> Français</label>' +
      '<label class="radio-row"><input type="radio" name="a11yLang" value="af"' + (p.langue === 'af' ? ' checked' : '') + '> ' + esc(SIM.langueAfricaine.nom) + '</label>' +
      '<button type="button" class="link-discret" id="a11yReset">Remettre les réglages par défaut</button>',
    confirmLabel: 'Fermer', hideCancel: true,
    onConfirm: () => {}
  });
  // Chaque réglage s'applique tout de suite
  $$('#shModalBody [data-size]').forEach((b) => b.addEventListener('click', () => {
    state.prefs.taille = Number(b.dataset.size); saveState(state); applyPrefs();
    $$('#shModalBody [data-size]').forEach((x) => x.classList.toggle('active', x === b));
  }));
  const bind = (id, key) => $(id).addEventListener('change', (e) => { state.prefs[key] = e.target.checked; saveState(state); applyPrefs(); });
  bind('#a11yContrast', 'contraste'); bind('#a11yAudio', 'audio'); bind('#a11ySimple', 'simplifie');
  $$('#shModalBody input[name="a11yLang"]').forEach((r) => r.addEventListener('change', () => { state.prefs.langue = r.value; saveState(state); applyPrefs(); }));
  $('#a11yReset').addEventListener('click', () => {
    state.prefs = Object.assign({}, INITIAL_STATE.prefs); saveState(state); applyPrefs(); closeModal(); showToast('Réglages remis par défaut.');
  });
}

/* ========================= CONTESTATION (E3, E4) ========================= */
function openContestation(cible) {
  openModal({
    title: 'Ce résultat ne me semble pas juste',
    body: '<p class="muted">Pourquoi ? Ton professeur lira ta demande et décidera.</p>' +
      ['J\'ai cliqué par erreur', 'Énoncé mal compris', 'Ordinateur partagé'].map((m, i) =>
        '<label class="radio-row"><input type="radio" name="motif" value="' + esc(m) + '"' + (i === 0 ? ' checked' : '') + '> ' + esc(m) + '</label>').join(''),
    confirmLabel: 'Envoyer',
    onConfirm: (b) => {
      const motif = $('input[name="motif"]:checked', b).value;
      // Créée sur l'appareil, puis synchronisée (POST /api/contestation) : visible en T4.
      mutate((d) => { d.contestations.push({ id: uid('ct_'), eleveId: student.id, eleve: student.name, cible: cible, motif: motif, statut: 'ouverte', version: 1, date: Date.now() }); });
      showToast('Ton professeur sera prévenu.');
    }
  });
}

/* ========================= MOTEUR DE MAQUETTE ========================= */
/* trouver_lacune() : remonte le graphe jusqu'à la compétence non maîtrisée
   dont tous les prérequis sont maîtrisés. */
function trouverLacune(maitrise) {
  const nonMaitrisees = SIM.competences.filter((c) => (maitrise[c.code] || 0) < 50);
  for (const c of nonMaitrisees) {
    if (SIM.prerequisDe(c.code).every((p) => (maitrise[p] || 0) >= 50)) return c.code;
  }
  return nonMaitrisees.length ? nonMaitrisees[0].code : null;
}

/* ========================= PAGES ========================= */
const PAGES = {};

/* E1 du code : accueil élève */
PAGES.accueil = function () {
  /* Les boutons « +1 Exercice réussi » et « Remettre à 0% » de la maquette sont retirés :
     le niveau ne bouge qu'en répondant aux exercices. */
  const close = $('#closeHeroBanner');
  if (close) close.addEventListener('click', () => { close.closest('.card-hero').style.display = 'none'; });
};

/* Spec E1 : choix de la matière (packs de la série) */
PAGES.matieres = function () {
  const serie = maSerie();
  const box = $('#matieresGrid');
  box.innerHTML = SIM.packsDeSerie(serie).map((p) => {
    const prep = p.completude === 'squelette';
    const t = state.test[p.id];
    const etat = prep ? 'En préparation' : t && t.fini ? (state.diag && state.diag.pack === p.id && state.diag.lacune ? 'À revoir' : 'En cours') : 'Pas encore commencé';
    const href = prep ? '#' : t && t.fini ? 'parcours.html?pack=' + p.id : 'test-depart.html?pack=' + p.id;
    return '<a href="' + href + '" class="tile subject-tile' + (prep ? ' disabled' : '') + '"' + (prep ? ' aria-disabled="true"' : '') + '>' +
      '<div class="tile-icon">' + p.icone + '</div><div class="tile-title">' + esc(p.matiere) + '</div>' +
      '<div class="muted">' + etat + '</div>' + (p.completude === 'reduit' ? '<div class="muted" style="font-size:.66rem">Pack réduit</div>' : '') + '</a>';
  }).join('');
};

/* Spec E2 : test de départ adaptatif court (8 questions dans la maquette) */
PAGES['test-depart'] = function () {
  const packId = param('pack') || SIM.packsDeSerie(maSerie())[0].id;
  const pack = SIM.packs.find((p) => p.id === packId);
  $('#testTitre').textContent = 'Test de départ, ' + (pack ? pack.matiere : '');
  let t = state.test[packId] = state.test[packId] || { pos: 0, reponses: [], fini: false };
  /* Questions : 2 exercices validés par compétence, pris sur le serveur ; chaque réponse est
     envoyée à POST /api/reponses/ et c'est le serveur qui corrige (rien n'est montré pendant
     le test, spec E2). Sans serveur : questions de secours sur l'appareil, comme avant. */
  let QUESTIONS = SIM.testDepart, enLigne = false;
  let total = QUESTIONS.length;
  let choix = null;
  function render() {
    if (t.pos >= total) return finir();
    const item = QUESTIONS[t.pos];
    choix = null;
    $('#testProgress').textContent = 'Question ' + (t.pos + 1) + ' sur ' + total;
    $('#testBar').style.width = Math.round((t.pos / total) * 100) + '%';
    $('#testQuestion').textContent = item.q;
    $('#testChoices').innerHTML = '';
    item.choices.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'choice-btn'; b.textContent = c;
      b.addEventListener('click', () => { choix = i; $$('#testChoices .choice-btn').forEach((x) => x.classList.toggle('selected', x === b)); });
      $('#testChoices').appendChild(b);
    });
  }
  function repondre(i) {
    // Aucune note ni correction pendant le test (spec E2). Réponse enregistrée sur l'appareil.
    const it = QUESTIONS[t.pos];
    if (enLigne) {
      $('#btnSuivant').disabled = true;
      Serveur.post('/api/reponses/', { exercice: it.id, choix: i < 0 ? null : i, appareil_id: 'web' }).then((r) => {
        $('#btnSuivant').disabled = false;
        if (!r.ok) { showToast(r.status === 0 ? 'Serveur injoignable : réessaie.' : Serveur.erreur(r, 'Réponse refusée.'), 5000); return; }
        t.reponses.push({ q: t.pos, comp: it.comp, choix: i, id: r.data.id });
        t.pos += 1; saveState(state); render();
      });
      return;
    }
    t.reponses.push({ q: t.pos, comp: it.comp, choix: i, correct: i === it.answer, id: uid('rep_') });
    t.pos += 1; saveState(state); render();
  }
  function finir() {
    if (enLigne) {
      t.fini = true; saveState(state);
      $('#testZone').innerHTML = '<p class="question-text">Calcul de ton résultat…</p><div class="skeleton" style="height:12px;margin-top:10px"></div>';
      setTimeout(() => { location.href = 'diagnostic.html'; }, 900);
      return;
    }
    $('#testZone').innerHTML = '<p class="question-text">Calcul de ton résultat…</p><div class="skeleton" style="height:12px;margin-top:10px"></div>';
    const maitrise = {};
    SIM.competences.forEach((c) => {
      const rs = t.reponses.filter((r) => r.comp === c.code);
      maitrise[c.code] = rs.length ? Math.round(rs.filter((r) => r.correct).length / rs.length * 100) : 50;
    });
    const lacune = trouverLacune(maitrise);
    t.fini = true;
    state.diag = { pack: packId, maitrise: maitrise, lacune: lacune, confiance: t.reponses.length >= 8 ? 2 : 1, date: Date.now() };
    state.startMastery = Math.round(Object.values(maitrise).reduce((a, b) => a + b, 0) / Object.keys(maitrise).length);
    saveState(state);
    setTimeout(() => { location.href = 'diagnostic.html'; }, 900);
  }
  $('#btnSuivant').addEventListener('click', () => {
    if (choix === null) { showToast('Choisis une réponse, ou « Je ne sais pas ».'); return; }
    repondre(choix);
  });
  $('#btnJeNeSaisPas').addEventListener('click', () => repondre(-1));
  $('#btnAudio').addEventListener('click', () => { const it = QUESTIONS[Math.min(t.pos, total - 1)]; speakText(it.q + '. Choix : ' + it.choices.join(', ')); });
  $('#testQuestion').textContent = 'Chargement des questions…';
  const comps = SIM.competences.map((c) => c.code);
  Promise.all(comps.map((c) => Serveur.get('/api/exercices/?competence=' + c))).then((reps) => {
    if (reps.every((r) => r.ok)) {
      const qs = [];
      reps.forEach((r, k) => r.data.slice(0, 2).forEach((x) => qs.push({ id: x.id, comp: comps[k], q: x.question, choices: x.choix })));
      if (qs.length) {
        enLigne = true; QUESTIONS = qs; total = qs.length;
        if (t.enLigne !== true || t.fini) t = state.test[packId] = { pos: 0, reponses: [], fini: false, enLigne: true };
      }
    }
    render();
  });
};

/* Spec E3 : résultat du diagnostic (complète la page diagnostic du code) */
/* Diagnostic venant du serveur : maîtrise (0-100) par compétence et lacune trouvée par le moteur. */
function diagServeur() {
  if (!PROGRESSION || !PROGRESSION.reponses) return null;
  const maitrise = {};
  PROGRESSION.maitrises.forEach((m) => { maitrise[m.competence] = m.p_maitrise == null ? 0 : Math.round(m.p_maitrise * 100); });
  const lac = PROGRESSION.lacune;
  const c = lac ? lac.confiance : 1;
  return { maitrise: maitrise, lacune: lac && lac.competence, confiance: c >= 0.75 ? 3 : c >= 0.5 ? 2 : 1, raison: lac && lac.facteurs && lac.facteurs.raison };
}
PAGES.diagnostic = function () {
  $('#btnContest').addEventListener('click', () => openContestation('diagnostic'));
  window.addEventListener('sarah:progression', dessinerDiagnostic);
  dessinerDiagnostic();
};
function dessinerDiagnostic() {
  const box = $('#diagBlocks');
  const d = diagServeur() || state.diag;   // sans serveur : résultat calculé sur l'appareil
  if (!d) {
    box.innerHTML = '<section class="card"><p class="muted">Pas encore de résultat : réponds à quelques exercices, le diagnostic se calcule à partir de tes réponses.</p><a href="exercices.html" class="btn btn-primary" style="margin-top:10px">Mes exercices →</a></section>';
    return;
  }
  const ligne = (c) => { const p = d.maitrise[c.code]; const n = SIM.niveau(p); return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px;font-size:.84rem"><span>' + esc(c.titre) + '</span><span class="m-level m-' + n + '">' + SIM.niveauMot[n] + '</span></div>'; };
  const ok = SIM.competences.filter((c) => d.maitrise[c.code] >= 75);
  const ko = SIM.competences.filter((c) => d.maitrise[c.code] < 75);
  const lac = d.lacune ? SIM.comp(d.lacune) : null;
  const dep = lac ? SIM.dependantsDe(lac.code).map((x) => SIM.comp(x).titre) : [];
  box.innerHTML =
    '<section class="card"><h2 class="card-title">Voici où tu en es</h2>' +
    (lac ? '<p style="font-size:.9rem;line-height:1.45;margin-bottom:10px">Le point qui bloque : <strong>' + esc(lac.titre) + '</strong>' + (dep.length ? ', qui est nécessaire pour « ' + esc(dep[0]) + ' ».' : '.') + '</p>' : '<p style="margin-bottom:10px">Bravo, aucune lacune bloquante trouvée.</p>') +
    '<div class="conf" data-level="' + d.confiance + '">Confiance du résultat : ' + SIM.confMot[d.confiance] + ' <span class="conf-bar"><span></span><span></span><span></span></span></div></section>' +
    '<section class="card"><h3 class="card-title">Ce que tu maîtrises</h3>' + (ok.map(ligne).join('') || '<p class="muted">Pas encore de compétence maîtrisée.</p>') + '</section>' +
    '<section class="card"><h3 class="card-title">Ce que tu dois revoir</h3>' + (ko.map(ligne).join('') || '<p class="muted">Rien à revoir.</p>') + '</section>' +
    '<section class="card" style="border-color:rgba(31,200,255,.45)"><p style="font-size:.84rem">Ton professeur vérifie ton parcours. En attendant, voici des exercices de révision.</p></section>' +
    (lac ? '<a href="explication.html?comp=' + lac.code + '" class="btn btn-primary" style="margin-bottom:10px">Commencer la révision →</a>' : '') +
    '<div class="btn-row" style="margin-bottom:10px"><a href="parcours.html" class="btn btn-secondary">Voir mon parcours</a><button type="button" class="btn btn-secondary" id="btnEcouter">🔊 Écouter ce résultat</button></div>';
  if (d.raison) box.querySelector('.conf').insertAdjacentHTML('afterend', '<p class="muted" style="font-size:.78rem;margin-top:6px">Pourquoi : ' + esc(d.raison) + ' (calculé à partir de tes ' + PROGRESSION.reponses + ' réponses)</p>');
  $('#btnEcouter').addEventListener('click', () => speakText(lac ? 'Le point qui bloque est : ' + lac.titre : 'Aucune lacune bloquante.'));
}

/* Spec E4 : mon parcours (prérequis d'abord) */
PAGES.parcours = function () {
  const packs = SIM.packsDeSerie(maSerie()).filter((p) => p.completude !== 'squelette');
  $('#parcoursTabs').innerHTML = packs.map((p, i) => '<button type="button" class="pill' + (i === 0 ? ' active' : '') + '">' + esc(p.matiere) + '</button>').join('');
  window.addEventListener('sarah:progression', dessinerParcours, { once: true });
  dessinerParcours();
};
function dessinerParcours() {
  const d = diagServeur();
  const m = d ? d.maitrise : {};
  const lacune = d && d.lacune ? d.lacune : SIM.competences[0].code;
  $('#parcoursSteps').innerHTML = SIM.competences.map((c, i) => {
    const p = m[c.code] || 0;
    const maitrise = p >= 75;
    const locked = !maitrise && c.code !== lacune && SIM.prerequisDe(c.code).some((x) => (m[x] || 0) < 50);
    const current = c.code === lacune;
    const etat = maitrise ? 'Maîtrisée' : current ? 'En cours' : locked ? 'Verrouillée' : 'À faire';
    const href = locked ? '#' : current && !state.explicationsLues[c.code] ? 'explication.html?comp=' + c.code : 'exercice.html?sujet=' + (SUJET_DE_COMP[c.code] || '14');
    return '<div><a href="' + href + '" class="step' + (current ? ' current' : '') + (locked ? ' locked' : '') + '">' +
      '<span class="step-num">' + (maitrise ? '✓' : locked ? '🔒' : i + 1) + '</span><span style="flex:1"><span class="list-item-title">' + esc(c.titre) + '</span><br><span class="muted">' + etat +
      (current && d ? ' • Point qui bloque, trouvé à partir de tes réponses' : '') + '</span></span></a>' +
      '<button type="button" class="link-discret" data-contest="' + c.code + '" style="margin:-4px 0 8px 6px">Cette étape ne me semble pas juste</button></div>';
  }).join('');
  $$('[data-contest]').forEach((b) => b.addEventListener('click', () => openContestation('etape:' + b.dataset.contest)));
}

/* Spec E5 : explication courte bilingue */
PAGES.explication = function () {
  const code = param('comp') || 'VE4';
  const c = SIM.comp(code) || SIM.competences[0];
  let e = SIM.explications[code] || { titre: c.titre, fr: 'Explication validée à rédiger par l\'équipe pour cette compétence.', simple: 'Explication simplifiée à rédiger.', exemple: '', traduction: null, origine: 'banque', source: 'Banque validée', glossaire: [] };
  let simple = !!state.prefs.simplifie;
  function render() {
    const af = state.prefs.langue === 'af';
    const texte = af ? (e.traduction || '[Traduction dans la langue africaine à rédiger puis à faire relire par un locuteur. En attendant, le texte français s\'affiche.]\n\n' + e.fr) : (simple ? e.simple : e.fr);
    $('#expTitre').textContent = e.titre;
    $('#expTexte').textContent = texte;
    $('#expExemple').textContent = e.exemple;
    $('#expOrigine').innerHTML = (e.origine === 'ia' ? '<span class="tag tag-ia">Généré par IA</span>' : e.origine === 'prof' ? '<span class="tag tag-prof">Rédigé par un enseignant</span>' : '<span class="tag tag-banque">Banque validée</span>') +
      ' <button type="button" class="link-discret" id="expSource" style="margin:0">Source</button>';
    $('#expSource').addEventListener('click', () => showToast('Source : ' + e.source));
    if (e.validePar) $('#expOrigine').insertAdjacentHTML('beforeend', '<span class="muted" style="font-size:.78rem">Validé par ' + esc(e.validePar) + '</span>');
    $('#expGlossaire').innerHTML = '<tr><th>Français</th><th>' + esc(SIM.langueAfricaine.nom) + '</th></tr>' +
      e.glossaire.map((g) => '<tr><td>' + esc(g.fr) + '</td><td>' + (g.af ? esc(g.af) : '<span class="muted">à compléter</span>') + '</td></tr>').join('');
    if (iaMode() === 'aucun') $('#expModeIA').style.display = 'block';
  }
  /* Contenu réel du serveur (GET /api/explication/<code>/) : seulement ce qu'un prof a validé.
     Sans réseau, on garde le texte enregistré dans la page. */
  function chargerServeur() {
    const langue = state.prefs.langue === 'af' ? SIM.langueAfricaine.code : 'fr';
    Serveur.get('/api/explication/' + encodeURIComponent(code) + '/?langue=' + langue).then((r) => {
      if (!r.ok || !r.data) return;
      const d = r.data;
      e = { titre: d.titre, fr: d.texte, simple: d.simple || d.texte, exemple: d.exemple || '',
        traduction: d.traduction_disponible && d.langue !== 'fr' ? d.texte : null,
        origine: 'banque', source: d.source + ' • validé par ' + d.valide_par, validePar: d.valide_par,
        glossaire: (d.glossaire || []).filter((g) => g.langue === 'fr').map((g) => ({ fr: g.terme, af: '' })) };
      render();
    });
  }
  $('#btnAudioExp').addEventListener('click', () => speakText($('#expTexte').textContent));
  $('#btnCompris').addEventListener('click', () => { state.explicationsLues[code] = true; saveState(state); location.href = 'exercice.html?sujet=' + (SUJET_DE_COMP[code] || '14'); });
  $('#btnPasCompris').addEventListener('click', () => {
    // POST /api/signal (type « pas compris ») : visible en T5
    mutate((d) => { d.signaux.push({ id: uid('sg_'), eleveId: student.id, eleve: student.name, type: 'pas_compris', comp: code, date: Date.now() }); });
    simple = true; render(); showToast('Ton professeur sera prévenu. Voici une explication plus simple.');
    demanderIA();
  });
  /* Règle 3b : l'IA reformule l'explication VALIDÉE (POST /api/explication/<code>/reformuler/).
     Montrée à cet élève seulement, avec l'étiquette « pas encore vérifiée » ; elle part
     aussi en relecture chez le prof (T8). IA indisponible : on garde la version simple. */
  function demanderIA() {
    let box = $('#expIA');
    if (!box) { box = document.createElement('div'); box.id = 'expIA'; box.className = 'card'; box.style.marginTop = '10px'; $('#expTexte').closest('.card, section, div').after(box); }
    if (box.dataset.encours) return;
    box.dataset.encours = '1';
    box.innerHTML = '<p class="muted" style="font-size:.85rem">L\'IA prépare une autre façon de te l\'expliquer… (cela peut prendre une ou deux minutes)</p>';
    Serveur.post('/api/explication/' + encodeURIComponent(code) + '/reformuler/', { langue: 'fr' }).then((r) => {
      delete box.dataset.encours;
      if (!r.ok) {
        box.innerHTML = '<p class="muted" style="font-size:.85rem">' + (r.status === 503 ? 'L\'IA n\'est pas disponible pour le moment : garde l\'explication simple ci-dessus.' : esc(Serveur.erreur(r, 'Reformulation impossible.'))) + '</p>';
        return;
      }
      box.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px"><span class="tag tag-ia">Généré par IA</span><span class="tag tag-retard">Pas encore vérifié par ton professeur</span></div>' +
        '<p class="explain-text">' + esc(r.data.texte) + '</p>' +
        '<p class="muted" style="font-size:.75rem;margin-top:6px">Modèle : ' + esc(r.data.modele) + '. Si cette version te semble différente de l\'explication validée, fie-toi à celle de ton professeur.</p>';
    });
  }
  window.addEventListener('sarah:langue', () => { render(); chargerServeur(); });
  render();
  chargerServeur();
};

/* Spec E6 : exercice (le lecteur de questions de app.js, complété) */
PAGES.exercice = function () {
  const sujet = param('sujet') || '14';
  const bank = EXERCISES_BANK[sujet] || EXERCISES_BANK['14'];
  let list = bank.items;
  let idx = sujet === '14' ? Math.min(state.s14Done, list.length - 1) : 0;
  let choix = null, reussis = 0, echecsSuite = 0, faits = 0;
  $('#exoTitre').textContent = bank.titre;
  function render() {
    const item = list[idx]; choix = null;
    $('#exoCompteur').innerHTML = 'Exercice ' + (idx + 1) + ' sur ' + list.length +
      (item.source === 'ia' ? ' <span class="tag tag-ia">Généré par IA</span> <span style="font-size:.78rem">validé par ' + esc(item.validePar) + '</span>' + (item.simule ? ' <span class="tag tag-simule">Simulé</span>' : '') :
        item.validePar ? ' <span style="font-size:.78rem">• banque validée</span>' : '');
    $('#exoQuestion').textContent = item.q;
    $('#exoFeedback').innerHTML = ''; $('#exoIndice').style.display = 'none';
    $('#btnValider').style.display = ''; $('#btnSuivantExo').style.display = 'none';
    $('#exoChoices').innerHTML = '';
    item.choices.forEach((c, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'choice-btn'; b.textContent = c;
      b.addEventListener('click', () => { choix = i; $$('#exoChoices .choice-btn').forEach((x) => x.classList.toggle('selected', x === b)); });
      $('#exoChoices').appendChild(b);
    });
  }
  function apresReponse(ok, d) {
    const item = list[idx]; faits += 1;
    if (d) {
      appliquerProgression(d.progression);
      $$('#exoChoices .choice-btn').forEach((b, i) => { b.disabled = true; if (i === d.bonne_reponse) b.classList.add('correct'); });
      if (d.explication_erreur) item.erreur = d.explication_erreur;
    }
    if (ok) {
      reussis += 1; echecsSuite = 0;
      if (sujet === '14' && state.s14Done < 5) state.s14Done += 1;
      if (sujet === '12' && idx === list.length - 1) state.s12Done = true;
      if (sujet === '13' && idx === list.length - 1) state.s13Done = true;
      $('#exoFeedback').innerHTML = '<div class="feedback ok">Juste ! +10 XP • ' + esc(computeLevelInfo(state.xp).label) + '</div>' +
        (d ? '<div class="muted" style="font-size:.8rem;margin-top:4px">Maîtrise ' + esc(d.competence) + ' : ' + Math.round(d.maitrise_avant * 100) + '% → ' + Math.round(d.maitrise * 100) + '%</div>' : '');
    } else {
      echecsSuite += 1;
      $('#exoFeedback').innerHTML = '<div class="feedback ko">' + esc(item.erreur) + '</div>' +
        (d ? '<div class="muted" style="font-size:.8rem;margin-top:4px">Maîtrise ' + esc(d.competence) + ' : ' + Math.round(d.maitrise_avant * 100) + '% → ' + Math.round(d.maitrise * 100) + '%</div>' : '');
      if (echecsSuite >= 3) {
        // 3 échecs de suite : retour au prérequis + signal « difficulté persistante » (T5)
        const pre = SIM.prerequisDe(bank.comp)[0] || bank.comp;
        mutate((d) => { d.signaux.push({ id: uid('sg_'), eleveId: student.id, eleve: student.name, type: 'difficulte_persistante', comp: bank.comp, date: Date.now() }); });
        $('#exoFeedback').innerHTML += '<div class="feedback ko">3 erreurs de suite : on revoit d\'abord une notion plus simple. <a href="explication.html?comp=' + pre + '" style="color:#ffc14d;font-weight:700">Voir l\'explication →</a></div>';
      }
    }
    saveState(state); renderUI();
    $('#btnValider').style.display = 'none'; $('#btnSuivantExo').style.display = '';
  }
  /* POST /api/reponses/ : on envoie le CHOIX, le serveur dit juste ou faux et met à jour
     la maîtrise (moteur BKT). Sans serveur, la réponse n'est pas comptée. */
  let envoi = false;
  function envoyer(c) {
    const item = list[idx];
    if (envoi) return;
    if (!item.id) { showToast('Connexion nécessaire : cette réponse ne peut pas être corrigée hors ligne.', 5000); return; }
    envoi = true; $('#btnValider').disabled = true;
    Serveur.post('/api/reponses/', { exercice: item.id, choix: c, appareil_id: 'web' }).then((r) => {
      envoi = false; $('#btnValider').disabled = false;
      if (!r.ok) { showToast(r.status === 0 ? 'Serveur injoignable : réponse non enregistrée, réessaie.' : Serveur.erreur(r, 'Réponse refusée.'), 5000); return; }
      apresReponse(r.data.correct, r.data);
    });
  }
  $('#btnValider').addEventListener('click', () => {
    if (choix === null) { showToast('Choisis une réponse.'); return; }
    envoyer(choix);
  });
  $('#btnPasser').addEventListener('click', () => { envoyer(null); });
  $('#btnIndice').addEventListener('click', () => { $('#exoIndice').textContent = '💡 ' + list[idx].hint; $('#exoIndice').style.display = 'block'; });
  $('#btnAudioExo').addEventListener('click', () => speakText(list[idx].q + '. Choix : ' + list[idx].choices.join(', ')));
  $('#btnSuivantExo').addEventListener('click', () => {
    if (idx + 1 < list.length) { idx += 1; render(); }
    else location.href = 'fin-seance.html?sujet=' + sujet + '&ok=' + reussis + '&n=' + faits;
  });
  /* Exercices réels du serveur (GET /api/exercices/?competence=) : seulement ceux qu'un prof
     a validés, y compris ceux de l'IA. Sans réseau, on garde les exercices de la page. */
  const comps = Object.keys(SUJET_DE_COMP).filter((k) => SUJET_DE_COMP[k] === sujet);
  $('#exoQuestion').textContent = 'Chargement des exercices…';
  Promise.all(comps.map((c) => Serveur.get('/api/exercices/?competence=' + c))).then((reps) => {
    if (reps.every((r) => r.ok)) {
      const items = [].concat(...reps.map((r) => r.data)).map((x) => ({ id: x.id, q: x.question, choices: x.choix,
        hint: x.indice, erreur: x.explication_erreur, source: x.source, simule: x.simule, validePar: x.valide_par }));
      if (items.length) { list = items; idx = sujet === '14' ? Math.min(state.s14Done, list.length - 1) : 0; }
    }
    render();
  });
};

/* Spec E7 : fin de séance */
PAGES['fin-seance'] = function () {
  const sujet = EXERCISES_BANK[param('sujet') || '14'] || EXERCISES_BANK['14'];
  const ok = Number(param('ok') || 0), n = Number(param('n') || 0);
  $('#finResume').textContent = n + ' exercice' + (n > 1 ? 's' : '') + ' faits, ' + ok + ' réussi' + (ok > 1 ? 's' : '') + '.';
  $('#finComp').textContent = sujet.titre;
  $('#finAvant').textContent = state.startMastery + '%';
  $('#finApres').textContent = recomputeAll(state).mastery + '%';
  $('#finMessage').textContent = ok >= n / 2 ? 'Beau travail, continue comme ça !' : 'Chaque essai compte. On revoit ça ensemble la prochaine fois.';
  if (isOffline()) $('#finLocal').style.display = 'block';
  $('#btnTerminer').addEventListener('click', () => logout('../index.html'));
  if (!isOffline()) window.SarahNet.synchroniser();
};

/* Exercices (E3 du code) : liste des sujets, les boutons ouvrent E6 */
PAGES.exercices = function () {
  $$('[data-open-subject]').forEach((btn) => btn.addEventListener('click', () => { location.href = 'exercice.html?sujet=' + btn.dataset.openSubject; }));
  $$('[data-filter]').forEach((pill) => pill.addEventListener('click', () => {
    $$('[data-filter]').forEach((p) => p.classList.remove('active')); pill.classList.add('active');
    const f = pill.dataset.filter;
    $$('.exo-card').forEach((card) => { card.style.display = f === 'all' || card.dataset.status === f ? 'block' : 'none'; });
  }));
};

/* Profil (E4 du code) */
PAGES.profil = function () {
  ['toggleAudio', 'toggleOffline', 'toggleVoice'].forEach((id) => {
    const el = document.getElementById(id); if (!el) return;
    el.addEventListener('change', () => {
      if (id === 'toggleAudio') state.prefs.audio = el.checked;
      if (id === 'toggleVoice') state.prefs.voice = el.checked;
      if (id === 'toggleOffline') { state.prefs.offline = el.checked; window.SarahNet.simulerCoupure(el.checked); }
      saveState(state); showToast('Préférence enregistrée.');
    });
  });
  db = loadDB();
  const moi = db.students.find((x) => x.id === student.id) || student;   // l'élève ne voit que SES données
  const c = maClasse();
  const t = moi.teacherId ? db.teachers.find((x) => x.id === moi.teacherId) : null;
  if ($('#profTeacherName')) $('#profTeacherName').textContent = t ? t.name : 'Pas encore rattaché';
  if ($('#profTeacherInitials') && t) $('#profTeacherInitials').textContent = initials(t.name);
  if ($('#profTeacherMeta')) $('#profTeacherMeta').textContent = t ? (t.subject || 'Matière non renseignée') : 'Donne ton matricule à ton professeur pour être rattaché(e).';
  if ($('#profMsgBtn') && !t) { $('#profMsgBtn').classList.add('disabled'); $('#profMsgBtn').setAttribute('aria-disabled', 'true'); $('#profMsgBtn').addEventListener('click', (e) => { e.preventDefault(); showToast('Tu n\'es pas encore rattaché(e) à un professeur.'); }); }
  if ($('#profMatricule')) $('#profMatricule').textContent = 'Matricule ' + moi.matricule + (c ? ' • ' + c.name : '');

  // Ma scolarité
  const row = (lab, val) => '<div class="info-row"><span>' + esc(lab) + '</span><strong>' + esc(val) + '</strong></div>';
  if ($('#profScolarite')) $('#profScolarite').innerHTML =
    row(tr('profil.nom', 'Nom'), moi.name) + row(tr('profil.matricule', 'Matricule'), moi.matricule) +
    row(tr('profil.classe', 'Classe'), c ? c.name : 'Non rattaché(e)') + row(tr('profil.serie', 'Série'), c ? 'Série ' + (c.serie || '?') : '—') +
    row(tr('profil.etablissement', 'Établissement'), t && t.school ? t.school : '—') + row(tr('profil.referent', 'Professeur référent'), t ? t.name : '—');

  // Mes résultats (enregistrés par le professeur : mêmes données que sa fiche élève)
  const res = moi.results || [];
  const recus = db.assignments.filter((a) => a.recipientIds.indexOf(moi.id) !== -1);
  const rendus = recus.filter((a) => (a.submissions || {})[moi.id]);
  const moy = res.length ? Math.round(res.reduce((n, r) => n + r.pct, 0) / res.length / 5 * 10) / 10 : null;
  const box = (val, lab, col) => '<div class="stat-box"><div class="stat-value" style="color:' + col + '">' + val + '</div><div class="stat-label">' + esc(lab) + '</div></div>';
  if ($('#profResultatsKpi')) $('#profResultatsKpi').innerHTML =
    box(res.length ? moi.score + '%' : '—', 'Maîtrise enregistrée', 'var(--orange)') +
    box(moy == null ? '—' : moy + '/20', 'Moyenne des rendus', 'var(--cyan)') +
    box(rendus.length + '/' + recus.length, 'Sujets rendus', 'var(--cyan)');
  if ($('#profResultatsCourbe')) $('#profResultatsCourbe').innerHTML = res.length
    ? '<div class="muted" style="margin-bottom:6px">Évolution de ta maîtrise' + (moi.startScore != null ? ' (départ : ' + moi.startScore + ' %)' : '') + '</div>' + chartEvolution(moi.history || [])
    : '<p class="muted">Pas encore de résultat enregistré. Fais les sujets envoyés par ton professeur.</p>';
  const comps = Object.entries(moi.competences || {}).sort((a, b) => a[1] - b[1]);
  const niveau = (p) => (p < 50 ? ['À revoir', 'badge-danger'] : p < 75 ? ['En cours', 'badge-simule'] : ['Maîtrisé', 'badge-success']);
  if ($('#profResultatsComp')) $('#profResultatsComp').innerHTML = comps.map(([nom, p]) => {
    const n = niveau(p);
    return '<div class="subject-row"><div class="subject-head"><div class="list-item-title">' + esc(nom) + '</div><span class="badge ' + n[1] + '">' + p + ' % • ' + n[0] + '</span></div>' +
      '<div class="bar-track"><div class="bar-fill ' + (p < 50 ? 'orange' : p < 75 ? '' : 'green') + '" style="width:' + p + '%"></div></div></div>';
  }).join('');

  $$('[data-profile-action]').forEach((btn) => btn.addEventListener('click', () => {
    const act = btn.dataset.profileAction;
    if (act === 'edit') openA11y();
    if (act === 'logout') logout('../index.html');
  }));
};

/* Messages (axe 1) : conversation avec le professeur référent, vérifiée avant envoi */
PAGES.messages = function () {
  /* Branché sur le serveur (partie de JD) : le professeur vient de GET /api/messages/conversations/
     (celui qui enseigne dans ta classe), les messages de GET/POST /api/messages/. */
  db = loadDB();
  const moi = db.students.find((x) => x.id === student.id) || student;
  Serveur.get('/api/messages/conversations/').then((r) => {
    const t = r.ok ? r.data[0] : null;
    if (!t) {
      $('#msgFil').innerHTML = '<p class="msg-vide">' + (r.status === 0 ? 'Serveur injoignable : la messagerie n\'est pas disponible hors connexion.'
        : 'Tu n\'es pas encore rattaché(e) à un professeur. Donne ton matricule (' + esc(moi.matricule) + ') à ton professeur : la messagerie s\'ouvrira ensuite.') + '</p>';
      return;
    }
    window.SarahMessagerie.monterServeur($('#msgFil'), { role: 'student', avec: t.identifiant, interlocuteur: t.nom + ' • ' + t.classe, onEnvoi: renderUI });
  });
  renderUI();
};

/* Sujets reçus (espace élève provisoire de sarah.html) */
PAGES.sujets = function () {
  db = loadDB();
  const s = meStudent();
  $('#stuMatricule').textContent = s.matricule;
  const t = s.teacherId ? db.teachers.find((x) => x.id === s.teacherId) : null;
  const c = s.classId ? db.classes.find((x) => x.id === s.classId) : null;
  $('#stuLink').textContent = t ? 'Rattaché à ' + t.name + (c ? ' • ' + c.name : '') : 'Pas encore rattaché à un professeur. Donne ton matricule à ton professeur.';
  const list = window.SarahAPI.assignmentsFor(s.id);
  $('#stuAssignments').innerHTML = list.length ? list.map((a) => {
    const rendu = a.submissions && a.submissions[s.id];
    return '<section class="card"><div style="display:flex;justify-content:space-between;gap:8px"><div><div class="list-item-title">Sujet #' + a.num + ' : ' + esc(a.title) + '</div>' +
      '<div class="muted">' + esc(a.matiere || '') + ' • ' + esc(a.competence) + ' • ' + a.exos + ' exercices' + (a.deadlineAt ? ' • Échéance ' + fmtDate(a.deadlineAt) : '') + '</div>' +
      (a.instruction ? '<div class="muted" style="margin-top:4px">« ' + esc(a.instruction) + ' »</div>' : '') + '</div>' +
      '<span class="badge ' + (rendu ? 'badge-success' : 'badge-info') + '">' + (rendu ? 'Rendu (' + rendu.pct + '%)' : 'À faire') + '</span></div></section>';
  }).join('') : '<section class="card"><p class="muted">Aucun sujet reçu pour le moment.</p></section>';
};

/* Le niveau vient du SERVEUR (GET /api/progression/) : points = 10 par réponse juste,
   corrigée par le serveur. Le navigateur ne fait que l'afficher (correction B, 18/12). */
let PROGRESSION = null;
function appliquerProgression(pr) {
  PROGRESSION = pr;
  state.xp = pr.points; state.finishedExercises = pr.reponses_justes;
  saveState(state); renderUI();
  window.dispatchEvent(new Event('sarah:progression'));
}
function chargerProgression() {
  return Serveur.get('/api/progression/').then((r) => { if (r.ok) appliquerProgression(r.data); return r; });
}

/* ========================= INITIALISATION ========================= */
document.addEventListener('DOMContentLoaded', () => {
  if (PROTECTED && !student) return;
  applyPrefs();
  renderUI();
  // Bouton d'accessibilité fixe (E8) et bascule réseau du code d'origine
  $$('[data-a11y]').forEach((b) => b.addEventListener('click', openA11y));
  $$('[data-toggle-net]').forEach((btn) => btn.addEventListener('click', () => {
    window.SarahNet.simulerCoupure(!isOffline()); renderUI();
    showToast(isOffline() ? 'Mode hors-ligne activé.' : 'Mode connecté actif.');
  }));
  $$('[data-lang-switch] button').forEach((b) => b.addEventListener('click', () => {
    state.prefs.langue = b.dataset.lang; saveState(state); applyPrefs(); window.dispatchEvent(new Event('sarah:langue'));
  }));
  const page = document.body.dataset.page;
  if (PAGES[page]) PAGES[page]();
  if (!SARAH_SIMULATION && student) chargerProgression();
  window.addEventListener('online', renderUI);
  window.addEventListener('offline', renderUI);
});
