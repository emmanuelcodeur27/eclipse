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
  '14': { titre: 'Calculs & Fractions', comp: 'FR1', items: [
    { q: 'Calcule : 2/5 + 1/5', choices: ['3/10', '3/5', '1/5'], answer: 1, hint: 'Le nombre du bas est le même : on ne le change pas.', erreur: 'On additionne seulement les numérateurs : 2 + 1 = 3. Le dénominateur reste 5.' },
    { q: 'Calcule : 4/7 - 1/7', choices: ['3/7', '3/0', '5/7'], answer: 0, hint: 'On soustrait les nombres du haut.', erreur: '4 − 1 = 3 en haut, et 7 reste en bas : 3/7.' },
    { q: 'Complète : 1/4 + ... = 3/4', choices: ['1/4', '2/4', '4/4'], answer: 1, hint: 'Combien faut-il ajouter à 1 pour faire 3 ?', erreur: '1 + 2 = 3, donc il manque 2/4.' },
    { q: 'Calcule : 3/8 + 2/8', choices: ['5/16', '5/8', '1/8'], answer: 1, hint: 'Ne touche pas au 8.', erreur: 'Erreur fréquente : additionner aussi les 8. Le bon résultat est 5/8.' },
    { q: 'Simplifie 4/8', choices: ['1/2', '2/3', '3/4'], answer: 0, hint: 'Divise le haut et le bas par le même nombre.', erreur: '4 et 8 se divisent par 4 : 4/8 = 1/2.' }
  ] },
  '12': { titre: 'Inégalités & Intervalles', comp: 'IN1', items: [
    { q: 'Si x + 3 > 7, alors :', choices: ['x > 4', 'x < 4', 'x > 10'], answer: 0, hint: 'Enlève 3 des deux côtés.', erreur: 'x + 3 > 7 donne x > 7 − 3, donc x > 4.' },
    { q: "L'intervalle ]1 ; 4] contient :", choices: ['1 mais pas 4', '4 mais pas 1', 'ni 1 ni 4'], answer: 1, hint: 'Regarde le sens des crochets.', erreur: 'Le crochet ] devant 1 l\'exclut ; le crochet ] après 4 l\'inclut.' },
    { q: 'Si 2x <= 10, alors :', choices: ['x <= 5', 'x >= 5', 'x <= 20'], answer: 0, hint: 'Divise par 2 (nombre positif).', erreur: 'On divise par 2 sans changer le sens : x ≤ 5.' },
    { q: 'Quel nombre appartient à [0 ; 3] ?', choices: ['-1', '2', '5'], answer: 1, hint: 'Entre 0 et 3.', erreur: 'Seul 2 est entre 0 et 3.' }
  ] },
  '13': { titre: 'Équations linéaires', comp: 'EQ1', items: [
    { q: 'Résous : x + 5 = 12', choices: ['x = 7', 'x = 17', 'x = 5'], answer: 0, hint: 'Enlève 5 des deux côtés.', erreur: 'x = 12 − 5 = 7.' },
    { q: 'Résous : 3x = 15', choices: ['x = 3', 'x = 5', 'x = 45'], answer: 1, hint: 'Divise par 3.', erreur: 'x = 15 ÷ 3 = 5.' },
    { q: 'Résous : 2x - 4 = 6', choices: ['x = 1', 'x = 5', 'x = 10'], answer: 1, hint: 'Ajoute 4, puis divise par 2.', erreur: '2x = 10, donc x = 5.' },
    { q: 'Si x - 2 = 9, alors x vaut :', choices: ['7', '11', '18'], answer: 1, hint: 'Ajoute 2.', erreur: 'x = 9 + 2 = 11.' }
  ] }
};
const SUJET_DE_COMP = { FR1: '14', FR2: '14', CL1: '13', EQ1: '13', IN1: '12' };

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
  return { s14Pct: s14Pct, s12Pct: s12Pct, s13Pct: s13Pct, mastery: Math.max(subjectAvg, xpPct) };
}
function speakText(text) {
  if (!('speechSynthesis' in window)) { showToast('Audio indisponible sur cet appareil.'); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'fr-FR';
  window.speechSynthesis.speak(u);
}

let state = loadState();

/* Classe et série de l'élève (la série vient de son compte, il ne la choisit pas) */
function maClasse() { return student && student.classId ? db.classes.find((c) => c.id === student.classId) : null; }
function maSerie() { const c = maClasse(); return (c && c.serie) || 'A'; }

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
  const labels = { fractions: 'Fractions (Base)', equations: 'Équations 1er d.', inegalites: 'Inégalités' };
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
  const btnSimExo = $('#btnSimExo');
  if (btnSimExo) btnSimExo.addEventListener('click', () => {
    state.xp += 10; state.finishedExercises += 1; if (state.s14Done < 5) state.s14Done += 1;
    saveState(state); renderUI(); showToast('+10 XP • ' + computeLevelInfo(state.xp).label);
  });
  const btnReset = $('#btnResetZero');
  if (btnReset) btnReset.addEventListener('click', () => {
    const prefs = state.prefs; state = JSON.parse(JSON.stringify(INITIAL_STATE)); state.prefs = prefs;
    saveState(state); renderUI(); showToast('Toutes les valeurs remises à 0.');
  });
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
  const t = state.test[packId] = state.test[packId] || { pos: 0, reponses: [], fini: false };
  const total = SIM.testDepart.length;
  let choix = null;
  function render() {
    if (t.pos >= total) return finir();
    const item = SIM.testDepart[t.pos];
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
    t.reponses.push({ q: t.pos, comp: SIM.testDepart[t.pos].comp, choix: i, correct: i === SIM.testDepart[t.pos].answer, id: uid('rep_') });
    t.pos += 1; saveState(state); render();
  }
  function finir() {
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
    if (choix === null && SARAH_SIMULATION) { repondre(-1); return; } // simulation : on avance sans répondre
    if (choix === null) { showToast('Choisis une réponse, ou « Je ne sais pas ».'); return; }
    repondre(choix);
  });
  $('#btnJeNeSaisPas').addEventListener('click', () => repondre(-1));
  $('#btnAudio').addEventListener('click', () => { const it = SIM.testDepart[Math.min(t.pos, total - 1)]; speakText(it.q + '. Choix : ' + it.choices.join(', ')); });
  render();
};

/* Spec E3 : résultat du diagnostic (complète la page diagnostic du code) */
PAGES.diagnostic = function () {
  $('#btnContest').addEventListener('click', () => openContestation('diagnostic'));
  const box = $('#diagBlocks');
  if (!state.diag) {
    box.innerHTML ='<section class="card"><p class="muted">Tu n\'as pas encore passé de test de départ.</p><a href="matieres.html" class="btn btn-primary" style="margin-top:10px">Choisir une matière</a></section>';
    return;
  }
  const d = state.diag;
  const ligne = (c) => { const p = d.maitrise[c.code]; const n = SIM.niveau(p); return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:8px;font-size:.84rem"><span>' + esc(c.titre) + '</span><span class="m-level m-' + n + '">' + SIM.niveauMot[n] + '</span></div>'; };
  const ok = SIM.competences.filter((c) => d.maitrise[c.code] >= 75);
  const ko = SIM.competences.filter((c) => d.maitrise[c.code] < 75);
  const lac = d.lacune ? SIM.comp(d.lacune) : null;
  const dep = lac ? SIM.dependantsDe(lac.code).map((x) => SIM.comp(x).titre) : [];
  box.innerHTML =
    '<section class="card"><h2 class="card-title">Voici où tu en es <span class="tag tag-simule">Simulé</span></h2>' +
    (lac ? '<p style="font-size:.9rem;line-height:1.45;margin-bottom:10px">Le point qui bloque : <strong>' + esc(lac.titre) + '</strong>' + (dep.length ? ', qui est nécessaire pour « ' + esc(dep[0]) + ' ».' : '.') + '</p>' : '<p style="margin-bottom:10px">Bravo, aucune lacune bloquante trouvée.</p>') +
    '<div class="conf" data-level="' + d.confiance + '">Confiance du résultat : ' + SIM.confMot[d.confiance] + ' <span class="conf-bar"><span></span><span></span><span></span></span></div></section>' +
    '<section class="card"><h3 class="card-title">Ce que tu maîtrises</h3>' + (ok.map(ligne).join('') || '<p class="muted">Pas encore de compétence maîtrisée.</p>') + '</section>' +
    '<section class="card"><h3 class="card-title">Ce que tu dois revoir</h3>' + (ko.map(ligne).join('') || '<p class="muted">Rien à revoir.</p>') + '</section>' +
    '<section class="card" style="border-color:rgba(31,200,255,.45)"><p style="font-size:.84rem">Ton professeur vérifie ton parcours. En attendant, voici des exercices de révision.</p></section>' +
    (lac ? '<a href="explication.html?comp=' + lac.code + '" class="btn btn-primary" style="margin-bottom:10px">Commencer la révision →</a>' : '') +
    '<div class="btn-row" style="margin-bottom:10px"><a href="parcours.html" class="btn btn-secondary">Voir mon parcours</a><button type="button" class="btn btn-secondary" id="btnEcouter">🔊 Écouter ce résultat</button></div>';
  $('#btnEcouter').addEventListener('click', () => speakText(lac ? 'Le point qui bloque est : ' + lac.titre : 'Aucune lacune bloquante.'));
};

/* Spec E4 : mon parcours (prérequis d'abord) */
PAGES.parcours = function () {
  const packs = SIM.packsDeSerie(maSerie()).filter((p) => p.completude !== 'squelette');
  $('#parcoursTabs').innerHTML = packs.map((p, i) => '<button type="button" class="pill' + (i === 0 ? ' active' : '') + '">' + esc(p.matiere) + '</button>').join('');
  const m = state.diag ? state.diag.maitrise : {};
  const lacune = state.diag ? state.diag.lacune : SIM.competences[0].code;
  $('#parcoursSteps').innerHTML = SIM.competences.map((c, i) => {
    const p = m[c.code] || 0;
    const maitrise = p >= 75;
    const locked = !maitrise && c.code !== lacune && SIM.prerequisDe(c.code).some((x) => (m[x] || 0) < 50);
    const current = c.code === lacune;
    const etat = maitrise ? 'Maîtrisée' : current ? 'En cours' : locked ? 'Verrouillée' : 'À faire';
    const href = locked ? '#' : current && !state.explicationsLues[c.code] ? 'explication.html?comp=' + c.code : 'exercice.html?sujet=' + (SUJET_DE_COMP[c.code] || '14');
    return '<div><a href="' + href + '" class="step' + (current ? ' current' : '') + (locked ? ' locked' : '') + '">' +
      '<span class="step-num">' + (maitrise ? '✓' : locked ? '🔒' : i + 1) + '</span><span style="flex:1"><span class="list-item-title">' + esc(c.titre) + '</span><br><span class="muted">' + etat +
      (current && state.diag ? ' • Choisi par ton professeur (en attente de validation)' : '') + '</span></span></a>' +
      '<button type="button" class="link-discret" data-contest="' + c.code + '" style="margin:-4px 0 8px 6px">Cette étape ne me semble pas juste</button></div>';
  }).join('');
  $$('[data-contest]').forEach((b) => b.addEventListener('click', () => openContestation('etape:' + b.dataset.contest)));
};

/* Spec E5 : explication courte bilingue */
PAGES.explication = function () {
  const code = param('comp') || 'FR1';
  const c = SIM.comp(code) || SIM.competences[0];
  const e = SIM.explications[code] || { titre: c.titre, fr: 'Explication validée à rédiger par l\'équipe pour cette compétence.', simple: 'Explication simplifiée à rédiger.', exemple: '', traduction: null, origine: 'banque', source: 'Banque validée', glossaire: [] };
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
    $('#expGlossaire').innerHTML = '<tr><th>Français</th><th>' + esc(SIM.langueAfricaine.nom) + '</th></tr>' +
      e.glossaire.map((g) => '<tr><td>' + esc(g.fr) + '</td><td>' + (g.af ? esc(g.af) : '<span class="muted">à compléter</span>') + '</td></tr>').join('');
    if (iaMode() === 'aucun') $('#expModeIA').style.display = 'block';
  }
  $('#btnAudioExp').addEventListener('click', () => speakText($('#expTexte').textContent));
  $('#btnCompris').addEventListener('click', () => { state.explicationsLues[code] = true; saveState(state); location.href = 'exercice.html?sujet=' + (SUJET_DE_COMP[code] || '14'); });
  $('#btnPasCompris').addEventListener('click', () => {
    // POST /api/signal (type « pas compris ») : visible en T5
    mutate((d) => { d.signaux.push({ id: uid('sg_'), eleveId: student.id, eleve: student.name, type: 'pas_compris', comp: code, date: Date.now() }); });
    simple = true; render(); showToast('Ton professeur sera prévenu. Voici une explication plus simple.');
  });
  window.addEventListener('sarah:langue', render);
  render();
};

/* Spec E6 : exercice (le lecteur de questions de app.js, complété) */
PAGES.exercice = function () {
  const sujet = param('sujet') || '14';
  const bank = EXERCISES_BANK[sujet] || EXERCISES_BANK['14'];
  const list = bank.items;
  let idx = sujet === '14' ? Math.min(state.s14Done, list.length - 1) : 0;
  let choix = null, reussis = 0, echecsSuite = 0, faits = 0;
  $('#exoTitre').textContent = bank.titre;
  function render() {
    const item = list[idx]; choix = null;
    $('#exoCompteur').textContent = 'Exercice ' + (idx + 1) + ' sur ' + list.length;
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
  function apresReponse(ok) {
    const item = list[idx]; faits += 1;
    if (ok) {
      reussis += 1; echecsSuite = 0;
      state.xp += 10; state.finishedExercises += 1;
      if (sujet === '14' && state.s14Done < 5) state.s14Done += 1;
      if (sujet === '12' && idx === list.length - 1) state.s12Done = true;
      if (sujet === '13' && idx === list.length - 1) state.s13Done = true;
      $('#exoFeedback').innerHTML = '<div class="feedback ok">Juste ! +10 XP • ' + esc(computeLevelInfo(state.xp).label) + '</div>';
    } else {
      echecsSuite += 1;
      $('#exoFeedback').innerHTML = '<div class="feedback ko">' + esc(item.erreur) + '</div>';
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
  $('#btnValider').addEventListener('click', () => {
    if (choix === null && SARAH_SIMULATION) { apresReponse(true); return; } // simulation : compté juste, on avance
    if (choix === null) { showToast('Choisis une réponse.'); return; }
    apresReponse(choix === list[idx].answer);
  });
  $('#btnPasser').addEventListener('click', () => { apresReponse(false); });
  $('#btnIndice').addEventListener('click', () => { $('#exoIndice').textContent = '💡 ' + list[idx].hint; $('#exoIndice').style.display = 'block'; });
  $('#btnAudioExo').addEventListener('click', () => speakText(list[idx].q + '. Choix : ' + list[idx].choices.join(', ')));
  $('#btnSuivantExo').addEventListener('click', () => {
    if (idx + 1 < list.length) { idx += 1; render(); }
    else location.href = 'fin-seance.html?sujet=' + sujet + '&ok=' + reussis + '&n=' + faits;
  });
  render();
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
  db = loadDB();
  const moi = db.students.find((x) => x.id === student.id) || student;
  const t = moi.teacherId ? db.teachers.find((x) => x.id === moi.teacherId) : null;
  if (!t) {
    $('#msgFil').innerHTML = '<p class="msg-vide">Tu n\'es pas encore rattaché(e) à un professeur. Donne ton matricule (' + esc(moi.matricule) + ') à ton professeur : la messagerie s\'ouvrira ensuite.</p>';
    return;
  }
  window.SarahMessagerie.monter($('#msgFil'), { role: 'student', teacherId: t.id, studentId: moi.id, interlocuteur: t.name + (t.subject ? ' • ' + t.subject : ''), onEnvoi: renderUI });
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
  window.addEventListener('online', renderUI);
  window.addEventListener('offline', renderUI);
});
