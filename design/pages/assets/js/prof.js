/* =====================================================================
   SARAH - Espace professeur
   Repris de design/codeexple/sarah.html (ESPACE PROFESSEUR). Les 4 vues
   de la page unique (accueil, élèves, sujets, profil) sont devenues 4
   fichiers HTML ; l'en-tête et la navigation sont injectés ici pour être
   identiques sur toutes les pages, y compris les pages ajoutées.
   Changements :
   - setActiveTab() ouvre la page correspondante ;
   - la classe et l'élève choisis passent dans l'adresse (?classe=&eleve=) ;
   - une classe a maintenant une série (A ou C) (spec T1) ;
   - un élève ajouté par le prof reçoit un code d'activation (spec PC3).
   ===================================================================== */

const teacher = requireRole('teacher', 'connexion.html');

const TYPES = {
  remediation: { label: 'Sujet de remédiation', niveau: '1', exos: 5, hint: 'Explications bilingues audio' },
  evaluation: { label: "Devoir d'évaluation", niveau: '2', exos: 4, hint: 'Évaluation notée sur 20' },
  consolidation: { label: 'Sujet de consolidation', niveau: '1', exos: 3, hint: 'Exercices simples pour fixer les acquis' }
};
const TONES = [
  'bg-orange-500/15 border-orange-500/30 text-orange-400',
  'bg-cyan-500/15 border-cyan-500/30 text-cyan-300',
  'bg-indigo-500/20 border-indigo-400/30 text-indigo-300',
  'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
];
const PAGE_URL = { accueil: 'acceuil.html', eleves: 'eleves.html', sujets: 'sujets.html', profil: 'profil.html', suivi: 'suivi.html', messages: 'messages.html' };

const state = {
  tab: document.body.dataset.page,
  classFilter: param('classe') || 'ALL', studentId: param('eleve'), statusFilter: 'ALL',
  subjectType: 'remediation',
  toggles: Object.assign({ bilingual: true, offline: true, ai: false }, (teacher && teacher.settings) || {})
};

const myClasses = () => { const t = me(); return t ? db.classes.filter((c) => c.teacherId === t.id) : []; };
const myStudents = () => { const t = me(); return t ? db.students.filter((s) => s.teacherId === t.id) : []; };
const myAssignments = () => { const t = me(); return t ? db.assignments.filter((a) => a.teacherId === t.id) : []; };

/* ========================= LOGIQUE MÉTIER (reprise telle quelle) ========================= */
function levelOf(pct) {
  if (pct < 50) return { status: 'Lacune', badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30', bar: 'bg-rose-500' };
  if (pct < 75) return { status: 'En cours', badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30', bar: 'bg-amberbrand-500' };
  return { status: 'Maîtrisé', badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', bar: 'bg-emerald-400' };
}
function weakest(s) { const e = Object.entries(s.competences || {}); if (!e.length) return null; return e.sort((a, b) => a[1] - b[1])[0]; }
function applyResultTo(d, studentId, assignmentId, competence, pct) {
  const s = d.students.find((x) => x.id === studentId);
  if (!s) return false;
  pct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  s.competences = s.competences || {};
  const prev = s.competences[competence];
  s.competences[competence] = prev == null ? pct : Math.round((prev + pct) / 2);
  const vals = Object.values(s.competences);
  s.score = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  if (s.startScore == null) s.startScore = pct;
  s.history = (s.history || []).concat(s.score).slice(-12);
  s.results = (s.results || []).concat({ assignmentId: assignmentId || null, competence: competence, pct: pct, date: Date.now() });
  if (assignmentId) {
    const a = d.assignments.find((x) => x.id === assignmentId);
    if (a) { a.submissions = a.submissions || {}; a.submissions[studentId] = { pct: pct, date: Date.now() }; }
  }
  return true;
}
const submittedCount = (a) => Object.keys(a.submissions || {}).length;
function statusOf(a) {
  const total = a.recipientIds.length, sub = submittedCount(a);
  if (total > 0 && sub >= total) return 'TERMINE';
  if (a.deadlineAt && Date.now() > a.deadlineAt) return 'RETARD';
  return 'EN_COURS';
}
const progressOf = (a) => (a.recipientIds.length ? Math.round(submittedCount(a) / a.recipientIds.length * 100) : 0);
function participationRate(list) {
  const total = list.reduce((n, a) => n + a.recipientIds.length, 0);
  const sub = list.reduce((n, a) => n + submittedCount(a), 0);
  return total ? Math.round(sub / total * 100) : 0;
}
function successRate(studs) { const res = studs.flatMap((s) => s.results || []); return res.length ? Math.round(res.filter((r) => r.pct >= 50).length / res.length * 100) : 0; }
function classAvg(classId) { const l = myStudents().filter((s) => s.classId === classId && (s.results || []).length); return l.length ? Math.round(l.reduce((n, s) => n + s.score, 0) / l.length) : 0; }
function classLacune(classId) {
  const map = {};
  myStudents().filter((s) => s.classId === classId).forEach((s) => { Object.entries(s.competences || {}).forEach(([k, v]) => { (map[k] = map[k] || []).push(v); }); });
  const e = Object.entries(map).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => a[1] - b[1]);
  if (!e.length) return 'Aucune donnée';
  return e[0][1] < 50 ? 'Lacune prioritaire : ' + e[0][0] : 'Aucune lacune critique';
}
function resolveRecipients(classId, sel) {
  const studs = myStudents().filter((s) => s.classId === classId);
  if (sel === 'all') return studs.map((s) => s.id);
  if (sel === 'lacune') return studs.filter((s) => { const w = weakest(s); return w && w[1] < 50; }).map((s) => s.id);
  if (sel && sel.indexOf('stu:') === 0) return studs.filter((s) => s.id === sel.slice(4)).map((s) => s.id);
  return [];
}

/* ========================= EN-TÊTE ET NAVIGATION ========================= */
const MENU_PLUS = [
  ['messages.html', 'chat', tr('menu.messages', 'Messages des élèves')],
  ['profil.html', 'user', tr('menu.profil', 'Mon profil')],
  ['suivi.html', 'send', tr('menu.suivi', 'Suivi des envois')],
  ['classe.html', 'grid', tr('menu.classe', 'Tableau de bord de la classe') + ' (T2)'],
  ['a-suivre.html', 'warn', tr('menu.asuivre', 'Élèves à suivre') + ' (T5)'],
  ['groupes.html', 'users', tr('menu.groupes', 'Groupes et activités') + ' (T6)'],
  ['contenus-a-verifier.html', 'spark', tr('menu.contenus', 'Contenus à vérifier') + ' (T8)'],
  ['banque.html', 'book', tr('menu.banque', 'Banque de contenu validé') + ' (T9)']
  /* Pas de lien vers l'équité ici : la spec (R2) prévoit l'accès du prof
     uniquement depuis le bandeau d'alerte de T5 (a-suivre.html). */
];
function headerMeta(tab) {
  const t = me();
  const sub = (t.school || 'Établissement non renseigné') + ' • ' + (t.subject || 'Matière non renseignée');
  return {
    accueil: { title: tr('head.accueil', 'Accueil Enseignant'), sub: sub },
    eleves: { title: tr('head.eleves', 'Élèves & statistiques'), sub: tr('head.eleves.sub', 'Choisissez une classe, puis un élève') },
    sujets: { title: tr('head.sujets', 'Envoi de Sujets & Exercices'), sub: 'Remédiation, évaluation et consolidation ciblée' },
    profil: { title: tr('head.profil', 'Mon profil'), sub: tr('head.profil.sub', 'Informations, classes et statistiques') },
    suivi: { title: tr('head.suivi', 'Suivi des envois'), sub: tr('head.suivi.sub', 'Statut des devoirs et participation des classes') },
    messages: { title: tr('head.messages', 'Messages'), sub: tr('head.messages.sub', 'Échanges pédagogiques avec vos élèves') }
  }[tab] || { title: document.body.dataset.title || 'Espace Enseignant', sub: document.body.dataset.sub || sub };
}
function buildShell() {
  const root = $('#appRoot');
  const m = headerMeta(state.tab);
  const header = document.createElement('header');
  header.className = 'sticky top-0 z-30 backdrop-blur-xl bg-[#050b2a]/85 border-b border-indigo-400/15 px-4 sm:px-6 py-3.5';
  header.innerHTML =
    '<div class="flex items-center justify-between gap-3"><div class="flex items-center gap-3 min-w-0">' +
    '<a href="acceuil.html" aria-label="Retour à l\'Accueil" class="hdr-btn shrink-0">' + icon('back', 'w-5 h-5') + '</a>' +
    '<div class="min-w-0"><div class="flex items-center gap-2"><h1 id="headerTitle" class="text-base sm:text-lg font-bold tracking-tight truncate">' + esc(m.title) + '</h1>' +
    '<span id="offlineBadge" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0"></span></div>' +
    '<p id="headerSubtitle" class="text-xs text-slate-300 truncate">' + esc(m.sub) + '</p></div></div>' +
    '<div class="flex items-center gap-2 shrink-0">' +
    '<a href="sujets.html" class="btn-grad sm hdr-send">' + icon('plus', 'w-4 h-4') + esc(tr('prof.envoyerSujet', 'Envoyer un sujet')) + '</a>' +
    '<button type="button" data-langue-ui aria-label="' + esc(tr('lang.titre', 'Langue de l\'interface')) + '" title="' + esc(tr('lang.titre', 'Langue de l\'interface')) + '" class="hdr-btn text-tealbrand-400">' + icon('globe', 'w-5 h-5') + '</button>' +
    '<a href="messages.html" aria-label="' + esc(tr('nav.messages', 'Messages')) + '" class="hdr-btn relative text-tealbrand-400">' + icon('chat', 'w-5 h-5') +
    '<span id="unreadMsgDot" class="hidden absolute -top-1 -right-1 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full grad-bg text-xs font-bold text-white items-center justify-center">0</span></a>' +
    '<a href="suivi.html" aria-label="' + esc(tr('menu.suivi', 'Suivi des envois')) + '" class="hdr-btn relative text-amberbrand-400">' + icon('bell', 'w-5 h-5') +
    '<span id="pendingCountDot" class="hidden absolute -top-1 -right-1 min-w-[1.15rem] h-[1.15rem] px-1 rounded-full grad-bg text-xs font-bold text-white items-center justify-center">0</span></a></div></div>';
  root.prepend(header);

  const tabs = [['accueil', 'acceuil.html', 'home', tr('nav.accueil', 'Accueil')], ['eleves', 'eleves.html', 'users', tr('nav.eleves', 'Élèves')], ['recommandations', 'recommandations.html', 'check', tr('nav.recos', 'Recos')], ['sujets', 'sujets.html', 'send', tr('nav.sujets', 'Sujets')]];
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Navigation principale');
  nav.className = 'fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl bg-[#030718]/90 border-t border-indigo-400/15';
  nav.innerHTML = '<div class="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto grid grid-cols-5 px-2 py-1.5">' +
    tabs.map((x) => '<a href="' + x[1] + '"' + (state.tab === x[0] ? ' aria-current="page"' : '') + ' class="nav-btn ' + (state.tab === x[0] ? 'active' : '') + ' flex flex-col items-center justify-center py-2 px-1 rounded-2xl">' + icon(x[2], 'w-6 h-6 mb-0.5') + '<span class="nav-lab font-semibold">' + esc(x[3]) + '</span></a>').join('') +
    '<button type="button" id="menuPlusBtn" class="nav-btn flex flex-col items-center justify-center py-2 px-1 rounded-2xl">' + icon('menu', 'w-6 h-6 mb-0.5') + '<span class="nav-lab font-semibold">' + esc(tr('nav.plus', 'Plus')) + '</span></button></div>';
  root.appendChild(nav);
  $('#menuPlusBtn').addEventListener('click', () => openModal({
    title: tr('menu.titre', 'Toutes les pages'), hideConfirm: true, cancelLabel: tr('commun.fermer', 'Fermer'),
    body: '<div class="menu-sheet space-y-2">' + MENU_PLUS.map((x) => '<a href="' + x[0] + '"><span class="flex items-center gap-2">' + icon(x[1], 'w-4 h-4 text-amberbrand-400') + esc(x[2]) + '</span>' + icon('chevron', 'w-4 h-4') + '</a>').join('') +
      '<a href="#" data-langue-ui><span class="flex items-center gap-2">' + icon('globe', 'w-4 h-4 text-tealbrand-400') + esc(tr('lang.titre', 'Langue de l\'interface')) + ' : ' + esc(window.SarahI18n ? SarahI18n.LANGUES[SarahI18n.langue()].natif : 'Français') + '</span>' + icon('chevron', 'w-4 h-4') + '</a>' +
      '<a href="#" id="menuLogout"><span class="flex items-center gap-2">' + icon('login', 'w-4 h-4 text-rose-300') + esc(tr('commun.deconnexion', 'Se déconnecter')) + '</span></a></div>'
  }));
  document.addEventListener('click', (e) => { if (e.target.closest('#menuLogout')) { e.preventDefault(); logout('../index.html'); } });
  applyOfflineUI();
  updateBell();
}

function updateBell() {
  const n = myAssignments().filter((a) => statusOf(a) !== 'TERMINE').length;
  const dot = $('#pendingCountDot'); if (!dot) return;
  dot.textContent = String(n); dot.classList.toggle('hidden', n === 0); dot.classList.toggle('flex', n > 0);
  const t = me(), m = $('#unreadMsgDot');
  const nl = t ? loadDB().messages.filter((x) => x.teacherId === t.id && x.auteur === 'eleve' && !x.lu).length : 0;
  if (m) { m.textContent = String(nl); m.classList.toggle('hidden', nl === 0); m.classList.toggle('flex', nl > 0); }
}

/* ========================= ACCUEIL ========================= */
function renderHome() {
  const t = me();
  const classes = myClasses(), studs = myStudents(), asg = myAssignments();
  $('#heroAvatar').textContent = initials(t.name);
  $('#heroName').textContent = t.name;
  $('#heroSubject').textContent = 'Professeur' + (t.subject ? ' de ' + t.subject : '') + (classes.length ? ' • ' + classes.map((c) => c.name).join(', ') : '');
  $('#heroSchool').innerHTML = icon('pin', 'w-3.5 h-3.5 text-tealbrand-400 shrink-0') + esc(t.school || 'Établissement non renseigné');
  $('#metricClasses').textContent = classes.length;
  $('#metricStudents').textContent = studs.length;
  $('#metricSubjects').textContent = asg.length;
  $('#metricSuccess').textContent = successRate(studs) + '%';
  const active = asg.filter((a) => statusOf(a) !== 'TERMINE').length;
  const part = participationRate(asg);
  $('#heroSummary').textContent = active + ' envoi' + (active > 1 ? 's' : '') + ' actif' + (active > 1 ? 's' : '') + ' • ' + part + '% participation';
  $('#homeActiveSubjectsCount').textContent = active;
  $('#homeParticipationRate').textContent = part + '%';

  // Mes classes (spec T1 : série, effectif, pastilles recommandations / à suivre)
  const list = $('#homeClassesList');
  const nbContest = db.contestations.filter((c) => c.statut === 'ouverte').length;
  if (!classes.length) {
    list.innerHTML = '<div class="card-in p-4 text-center text-xs text-slate-300">Aucune classe pour le moment. Créez votre première classe pour commencer.</div>';
  } else {
    list.innerHTML = '';
    classes.forEach((c, i) => {
      const n = studs.filter((s) => s.classId === c.id).length;
      const tone = TONES[i % TONES.length];
      const b = document.createElement('div');
      b.className = 'w-full p-3.5 rounded-2xl card-in hover:border-amberbrand-500/40 transition';
      b.innerHTML =
        '<a href="eleves.html?classe=' + c.id + '" class="flex items-center justify-between gap-2"><div class="flex items-center gap-3 min-w-0"><div class="w-11 h-11 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0 ' + tone + '">' + esc(c.name.length <= 4 ? c.name : initials(c.name)) + '</div>' +
        '<div class="min-w-0"><div class="text-sm font-bold truncate">' + esc(c.name) + ' <span class="text-[11px] text-slate-300 font-semibold">• Série ' + esc(c.serie || '?') + '</span></div><div class="text-xs text-slate-300 truncate">' + n + ' élève' + (n > 1 ? 's' : '') + ' • ' + esc(classLacune(c.id)) + '</div></div></div>' +
        '<div class="flex items-center gap-2 shrink-0"><span class="px-2 py-0.5 rounded-lg text-[11px] font-semibold ' + tone + ' border">' + classAvg(c.id) + '% moy.</span>' + icon('chevron', 'w-4 h-4 text-slate-300') + '</div></a>' +
        '<div class="flex flex-wrap gap-2 mt-2.5"><a href="recommandations.html" class="tag tag-retard">' + (SIM.recommandations.length + nbContest) + ' recommandations à traiter</a>' +
        '<a href="a-suivre.html" class="tag tag-banque">' + SIM.signaux.length + ' élèves à suivre</a><a href="classe.html?classe=' + c.id + '" class="tag tag-prof">Tableau de classe</a></div>';
      list.appendChild(b);
    });
  }

  // Diagnostic aperçu
  const feat = featuredStudent(studs);
  const box = $('#homeDiagPreview');
  $('#openFeaturedBtn').classList.toggle('hidden', !feat);
  if (feat) $('#openFeaturedBtn').href = 'eleves.html?eleve=' + feat.id;
  if (!feat) {
    box.innerHTML = '<div class="card-in p-4 text-center text-xs text-slate-300">Aucun élève pour le moment. Ajoutez des élèves dans l\'onglet Élèves.</div>';
  } else {
    const w = weakest(feat);
    const c = db.classes.find((x) => x.id === feat.classId);
    box.innerHTML =
      '<div class="card-in flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3.5">' +
      '<div class="flex items-center gap-3"><div class="w-12 h-12 rounded-xl grad-bg flex items-center justify-center font-bold shrink-0">' + esc(initials(feat.name)) + '</div>' +
      '<div><div class="text-sm font-bold">' + esc(feat.name) + '</div><div class="text-xs text-slate-300">' + esc(c ? c.name : 'Sans classe') + ' • Score global : <span class="text-tealbrand-400 font-semibold">' + feat.score + '%</span></div></div></div>' +
      '<div class="flex items-center gap-2"><span class="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-amberbrand-500/15 text-amberbrand-400 border border-amberbrand-500/30">' + (w ? (w[1] < 50 ? 'Lacune : ' : 'Point faible : ') + esc(w[0]) : 'Pas encore de résultats') + '</span>' +
      '<button id="quickRemediateBtn" type="button" class="btn-grad sm">Remédier</button></div></div>';
    $('#quickRemediateBtn').addEventListener('click', () => { const wk = weakest(feat); openSubjects({ classId: feat.classId, recipient: 'stu:' + feat.id, type: 'remediation', competence: wk ? wk[0] : '' }); });
  }

  // Dernier envoi
  const last = asg[0];
  const lb = $('#homeLastAssignment');
  if (!last) lb.innerHTML = '<div class="card-in p-3.5 text-center text-xs text-slate-300">Aucun envoi pour le moment.</div>';
  else {
    const p = progressOf(last);
    lb.innerHTML = '<div class="card-in p-3.5 space-y-2"><div class="flex items-center justify-between text-xs font-semibold"><span class="truncate">Sujet #' + last.num + ' : ' + esc(last.title) + '</span><span class="text-amberbrand-400 shrink-0 ml-2">' + p + '%</span></div>' +
      '<div class="text-[11px] text-slate-300">' + esc(last.recipientLabel) + ' • ' + submittedCount(last) + '/' + last.recipientIds.length + ' rendus</div>' +
      '<div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full rounded-full grad-bg progress-bar-fill" style="width:' + p + '%"></div></div></div>';
  }
  applyToggleUI();
}
function featuredStudent(studs) {
  if (!studs.length) return null;
  const withRes = studs.filter((s) => (s.results || []).length);
  if (withRes.length) return withRes.sort((a, b) => b.results[b.results.length - 1].date - a.results[a.results.length - 1].date)[0];
  return studs[0];
}

/* ========================= ÉLÈVES ET STATISTIQUES (spec T3, axe 2) =========================
   Parcours : 1. choisir une classe -> 2. choisir un élève -> 3. statistiques de l'élève.
   Seules les classes et les élèves du professeur connecté sont proposés ; une adresse
   ?eleve= qui vise l'élève d'un autre professeur affiche un refus (contrôle refait par
   le serveur dans l'application Django). Toutes les valeurs viennent des données
   réellement enregistrées : rendus saisis, résultats, envois, contestations, messages. */
function statsEleve(s) {
  const recus = myAssignments().filter((a) => a.recipientIds.indexOf(s.id) !== -1);
  const rendus = recus.filter((a) => (a.submissions || {})[s.id]);
  const retards = recus.filter((a) => !(a.submissions || {})[s.id] && a.deadlineAt && Date.now() > a.deadlineAt);
  const res = s.results || [];
  const moyenne20 = res.length ? Math.round(res.reduce((n, r) => n + r.pct, 0) / res.length / 5 * 10) / 10 : null;
  const msgs = (db.messages || []).filter((m) => m.studentId === s.id && m.teacherId === s.teacherId);
  const contest = (db.contestations || []).filter((c) => c.eleveId === s.id);
  const dates = res.map((r) => r.date).concat(rendus.map((a) => a.submissions[s.id].date), msgs.filter((m) => m.auteur === 'eleve').map((m) => m.date));
  return {
    recus: recus, rendus: rendus, retards: retards, res: res, moyenne20: moyenne20, msgs: msgs, contest: contest,
    participation: recus.length ? Math.round(rendus.length / recus.length * 100) : null,
    evolution: res.length && s.startScore != null ? s.score - s.startScore : null,
    derniere: dates.length ? Math.max.apply(null, dates) : null
  };
}
function renderStudents() {
  const classes = myClasses(), studs = myStudents();
  const empty = $('#studentsEmpty'), detail = $('#diagnosticDetailCard'), roster = $('#studentRosterList');
  /* Accès demandé par l'adresse à un élève qui n'est pas dans mes classes */
  const demande = param('eleve');
  if (demande && !studs.some((s) => s.id === demande) && !state.refusVu) {
    state.refusVu = true;
    $('#statsRefus').classList.remove('hidden');
    $('#statsRefus').textContent = tr('stats.refus', 'Accès refusé : cet élève n\'est pas dans vos classes.');
  }
  if (state.studentId && studs.some((s) => s.id === state.studentId)) state.classFilter = studs.find((s) => s.id === state.studentId).classId;
  if (!classes.some((c) => c.id === state.classFilter)) state.classFilter = classes.length ? classes[0].id : null;

  // 1. Classes
  $('#classCards').innerHTML = classes.length ? classes.map((c, i) => {
    const n = studs.filter((s) => s.classId === c.id).length, sel = c.id === state.classFilter;
    return '<button type="button" data-class-pick="' + c.id + '" aria-pressed="' + sel + '" class="p-4 rounded-2xl border text-left transition flex items-center gap-4 ' + (sel ? 'bg-navy-750 border-amberbrand-500' : 'card-in hover:border-indigo-300/50') + '">' +
      '<div class="w-14 h-14 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 ' + TONES[i % TONES.length] + '">' + esc(c.name.length <= 4 ? c.name : initials(c.name)) + '</div>' +
      '<div class="min-w-0"><div class="text-base font-bold truncate">' + esc(c.name) + '</div><div class="text-sm text-slate-300">Série ' + esc(c.serie || '?') + ' • ' + n + ' élève' + (n > 1 ? 's' : '') + '</div>' +
      '<div class="text-sm text-tealbrand-400 font-semibold">Moyenne de maîtrise : ' + classAvg(c.id) + ' %</div></div></button>';
  }).join('') : '';
  $$('[data-class-pick]').forEach((b) => b.addEventListener('click', () => { state.classFilter = b.dataset.classPick; state.studentId = null; renderStudents(); }));

  // 2. Élèves de la classe choisie
  const q = ($('#studentSearch').value || '').trim().toLowerCase();
  const list = studs.filter((s) => s.classId === state.classFilter && (!q || s.name.toLowerCase().indexOf(q) !== -1 || String(s.matricule).toLowerCase().indexOf(q) !== -1));
  roster.innerHTML = '';
  $('#rosterSection').classList.toggle('hidden', !classes.length);
  $('#statsSection').classList.toggle('hidden', !list.length);
  if (!classes.length || !list.length) {
    empty.classList.remove('hidden'); detail.classList.add('hidden');
    empty.innerHTML = !classes.length ? 'Créez d\'abord une classe, puis ajoutez vos élèves avec leur matricule.' : q ? 'Aucun élève ne correspond à la recherche.' : 'Aucun élève dans cette classe pour le moment. Utilisez « + Élève » pour en ajouter.';
    return;
  }
  empty.classList.add('hidden');
  if (!list.some((s) => s.id === state.studentId)) state.studentId = list[0].id;
  list.forEach((s) => {
    const sel = s.id === state.studentId, w = weakest(s);
    const nl = (db.messages || []).filter((m) => m.studentId === s.id && m.auteur === 'eleve' && !m.lu).length;
    const card = document.createElement('button');
    card.type = 'button'; card.setAttribute('aria-pressed', String(sel));
    card.className = 'p-4 rounded-2xl border text-left transition flex items-center gap-3.5 ' + (sel ? 'bg-navy-750 border-amberbrand-500' : 'card-in hover:border-indigo-300/50');
    card.innerHTML = '<div class="w-12 h-12 rounded-xl grad-bg flex items-center justify-center text-base font-bold shrink-0">' + esc(initials(s.name)) + '</div>' +
      '<div class="min-w-0 flex-1"><div class="text-base font-bold truncate">' + esc(s.name) + (nl ? ' <span class="badge-count" title="Messages non lus">' + nl + '</span>' : '') + '</div>' +
      '<div class="text-sm text-slate-300">' + esc(s.matricule) + ' • <span class="text-tealbrand-400 font-semibold">' + s.score + ' %</span>' +
      (s.claimed ? '' : ' • <span class="text-amber-300">en attente' + (s.activationCode ? ' (code ' + esc(s.activationCode) + ')' : '') + '</span>') + '</div>' +
      (w && w[1] < 50 ? '<div class="text-sm text-amberbrand-400 truncate">Lacune : ' + esc(w[0]) + '</div>' : '') + '</div>';
    card.addEventListener('click', () => { state.studentId = s.id; renderStudents(); $('#statsSection').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    roster.appendChild(card);
  });
  renderDiagnostic(studs.find((s) => s.id === state.studentId));
}
function renderDiagnostic(s) {
  const detail = $('#diagnosticDetailCard');
  if (!s) { detail.classList.add('hidden'); return; }
  detail.classList.remove('hidden');
  const c = db.classes.find((x) => x.id === s.classId);
  const st = statsEleve(s);
  const w = weakest(s);
  const kpi = (lab, val, sub, cls) => '<div class="kpi"><span class="kpi-lab">' + esc(lab) + '</span><span class="kpi-val ' + (cls || '') + '">' + val + '</span><span class="kpi-sub">' + esc(sub) + '</span></div>';
  const comps = Object.entries(s.competences || {}).sort((a, b) => a[1] - b[1]);
  const barres = comps.map(([name, pct]) => {
    const l = levelOf(pct);
    return '<div class="bar-h" title="' + esc(name) + ' : ' + pct + ' % (' + l.status + ')"><span class="font-semibold truncate">' + esc(name) + '</span>' +
      '<div class="bar-h-track"><div class="bar-h-fill ' + l.bar + '" style="width:' + pct + '%"></div></div>' +
      '<span class="flex items-center gap-2"><strong>' + pct + ' %</strong><span class="px-2 py-0.5 rounded-md text-xs font-bold border ' + l.badge + '">' + l.status + '</span></span></div>';
  }).join('') || '<p class="text-sm text-slate-300">Aucune compétence évaluée pour le moment.</p>';
  const lignes = st.recus.map((a) => {
    const r = (a.submissions || {})[s.id];
    const retard = !r && a.deadlineAt && Date.now() > a.deadlineAt;
    const statut = r ? '<span class="tag tag-mesure">✓ Rendu</span>' : retard ? '<span class="tag tag-retard">! En retard</span>' : '<span class="tag tag-prof">À faire</span>';
    return '<tr><td>Sujet #' + a.num + ' : ' + esc(a.title) + '</td><td>' + esc(a.competence) + '</td><td>' + (a.deadlineAt ? fmtDate(a.deadlineAt) : 'Sans délai') + '</td><td>' + statut + '</td>' +
      '<td><strong>' + (r ? (Math.round(r.pct / 5 * 10) / 10) + ' / 20' : '—') + '</strong></td></tr>';
  }).join('');
  const lacunes = comps.filter((e) => e[1] < 50), aConsolider = comps.filter((e) => e[1] >= 50 && e[1] < 75);
  const notes = (s.notes || []).slice(-3).reverse().map((n) => '<div class="p-3 rounded-xl bg-tealbrand-500/10 border border-tealbrand-500/30 text-sm text-cyan-100">“' + esc(n.text) + '” <span class="text-slate-400">• ' + fmtDate(n.date) + '</span></div>').join('');
  const nbAide = st.msgs.filter((m) => m.drapeau === 'aide').length;

  detail.innerHTML =
    '<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-indigo-300/15 pb-5"><div class="flex items-center gap-4">' +
    '<div class="w-16 h-16 rounded-2xl grad-bg flex items-center justify-center text-xl font-extrabold shrink-0">' + esc(initials(s.name)) + '</div><div>' +
    '<div class="text-sm font-semibold text-tealbrand-400 uppercase tracking-wider">' + esc(c ? c.name + ' • Série ' + (c.serie || '?') : 'Sans classe') + ' • ' + esc(s.matricule) + '</div>' +
    '<h2 class="text-xl sm:text-2xl font-extrabold">' + esc(s.name) + '</h2>' +
    '<p class="text-sm text-slate-300">' + (s.claimed ? 'Compte activé' : 'Compte en attente d\'activation') + (st.derniere ? ' • Dernière activité : ' + fmtDate(st.derniere) : ' • Aucune activité enregistrée') + '</p></div></div>' +
    '<span class="self-start sm:self-center px-3 py-1.5 rounded-full text-sm font-bold bg-amberbrand-500/20 text-amberbrand-400 border border-amberbrand-500/40">' + (st.res.length ? 'Diagnostic actif' : 'En attente de résultats') + '</span></div>' +

    '<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">' +
    kpi(tr('stats.maitrise', 'Maîtrise actuelle'), s.score + ' %', 'Départ : ' + (s.startScore == null ? '—' : s.startScore + ' %'), 'text-tealbrand-400') +
    kpi(tr('stats.moyenne', 'Moyenne des rendus'), st.moyenne20 == null ? '—' : st.moyenne20 + '<span class="text-base"> / 20</span>', st.res.length + ' résultat' + (st.res.length > 1 ? 's' : '') + ' enregistré' + (st.res.length > 1 ? 's' : '')) +
    kpi(tr('stats.participation', 'Participation'), st.participation == null ? '—' : st.participation + ' %', st.rendus.length + ' rendu' + (st.rendus.length > 1 ? 's' : '') + ' sur ' + st.recus.length + ' sujet' + (st.recus.length > 1 ? 's' : '') + ' reçu' + (st.recus.length > 1 ? 's' : '')) +
    kpi(tr('stats.evolution', 'Évolution depuis le départ'), st.evolution == null ? '—' : (st.evolution >= 0 ? '+' : '') + st.evolution + ' pts', st.evolution == null ? 'Pas encore de mesure' : st.evolution >= 0 ? 'En progrès' : 'En baisse : à accompagner', st.evolution != null && st.evolution < 0 ? 'text-amberbrand-400' : '') +
    '</div>' +

    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' +
    '<div class="card-in p-5"><div class="flex items-center justify-between mb-3"><h3 class="text-base font-bold">' + esc(tr('stats.courbe', 'Évolution de la maîtrise')) + '</h3><span class="text-sm text-slate-300">' + (s.history || []).length + ' mesure' + ((s.history || []).length > 1 ? 's' : '') + '</span></div>' +
    chartEvolution(s.history || []) + '<p class="text-xs text-slate-400 mt-2">Une mesure = un résultat enregistré (survolez un point pour sa valeur).</p></div>' +
    '<div class="card-in p-5 space-y-3"><h3 class="text-base font-bold">' + esc(tr('stats.competences', 'Maîtrise par compétence')) + '</h3><div class="space-y-3">' + barres + '</div></div>' +
    '</div>' +

    '<div class="card-in p-5 space-y-3"><h3 class="text-base font-bold">' + esc(tr('stats.resultats', 'Résultats par sujet')) + '</h3>' +
    (lignes ? '<div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Sujet</th><th>Compétence</th><th>Échéance</th><th>Statut</th><th>Note</th></tr></thead><tbody>' + lignes + '</tbody></table></div>'
      : '<p class="text-sm text-slate-300">Aucun sujet envoyé à cet élève pour le moment.</p>') + '</div>' +

    '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">' +
    '<div class="card-in p-5 space-y-3"><h3 class="text-base font-bold">' + esc(tr('stats.difficultes', 'Difficultés identifiées')) + '</h3>' +
    (lacunes.length ? '<ul class="space-y-2 text-sm">' + lacunes.map((e) => '<li class="flex justify-between gap-2"><span><span class="m-level m-revoir">Lacune</span> ' + esc(e[0]) + '</span><strong>' + e[1] + ' %</strong></li>').join('') + '</ul>'
      : '<p class="text-sm text-slate-300">' + (w ? 'Aucune lacune critique (aucune compétence sous 50 %).' : 'Les difficultés apparaîtront dès les premiers résultats.') + '</p>') +
    (aConsolider.length ? '<p class="text-sm text-slate-300">À consolider : ' + aConsolider.map((e) => esc(e[0]) + ' (' + e[1] + ' %)').join(', ') + '</p>' : '') +
    (st.retards.length ? '<p class="text-sm text-amberbrand-400">' + st.retards.length + ' sujet' + (st.retards.length > 1 ? 's' : '') + ' en retard.</p>' : '') +
    (st.contest.length ? '<p class="text-sm text-pink-300">' + st.contest.length + ' contestation' + (st.contest.length > 1 ? 's' : '') + ' de diagnostic (' + st.contest.filter((x) => x.statut === 'ouverte').length + ' ouverte' + (st.contest.filter((x) => x.statut === 'ouverte').length > 1 ? 's' : '') + ').</p>' : '') + '</div>' +
    '<div class="card-in p-5 space-y-3"><h3 class="text-base font-bold">' + esc(tr('stats.activite', 'Activités et participation')) + '</h3>' +
    '<ul class="space-y-2 text-sm">' +
    '<li class="flex justify-between gap-2"><span class="text-slate-300">Sujets reçus / rendus</span><strong>' + st.recus.length + ' / ' + st.rendus.length + '</strong></li>' +
    '<li class="flex justify-between gap-2"><span class="text-slate-300">Messages échangés</span><strong>' + st.msgs.length + '</strong></li>' +
    (nbAide ? '<li class="flex justify-between gap-2"><span class="text-slate-300">Demandes d\'aide reçues</span><strong class="text-amberbrand-400">' + nbAide + '</strong></li>' : '') +
    '<li class="flex justify-between gap-2"><span class="text-slate-300">Dernière activité</span><strong>' + (st.derniere ? fmtDate(st.derniere) : '—') + '</strong></li></ul>' +
    (notes ? '<div class="space-y-2 pt-1"><div class="text-sm font-semibold">Notes pédagogiques</div>' + notes + '</div>' : '') + '</div>' +
    '</div>' +
    '<p class="text-xs text-slate-400">Sources : rendus saisis dans le suivi des envois, résultats enregistrés, contestations et messages. Les exercices faits sur l\'appareil de l\'élève remonteront après synchronisation (application finale).</p>' +

    '<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"><button id="recordNoteBtn" type="button" class="btn-outline">' + icon('pencil', 'w-4 h-4 text-tealbrand-400') + 'Enregistrer une note</button>' +
    '<a href="messages.html?eleve=' + s.id + '" class="btn-outline">' + icon('chat', 'w-4 h-4 text-tealbrand-400') + esc(tr('stats.ecrire', 'Écrire à l\'élève')) + '</a>' +
    '<a href="recommandations.html" class="btn-outline">Recommandation en cours</a>' +
    '<button id="sendAdaptedSubjectBtn" type="button" class="btn-grad">Envoyer un sujet adapté →</button></div>';
  $('#recordNoteBtn').addEventListener('click', () => openModal({
    title: 'Enregistrer une note pédagogique',
    body: '<p class="text-sm text-slate-300">Élève : ' + esc(s.name) + '</p><textarea id="noteText" rows="3" class="inp" placeholder="Ex : bon progrès sur la mise au même dénominateur…"></textarea>' +
      '<label class="radio-row"><input type="checkbox" id="notePause"> Mettre la recommandation en pause tant que la note est active</label>',
    onConfirm: (body) => {
      const text = $('#noteText', body).value.trim();
      if (!text) return 'Veuillez saisir une note.';
      mutate((d) => { const x = d.students.find((y) => y.id === s.id); x.notes = (x.notes || []).concat({ text: text, pause: $('#notePause', body).checked, date: Date.now() }); });
      db = loadDB(); renderStudents(); showToast('Note ajoutée pour ' + s.name + '.');
    }
  }));
  $('#sendAdaptedSubjectBtn').addEventListener('click', () => openSubjects({ classId: s.classId, recipient: 'stu:' + s.id, type: 'remediation', competence: w ? w[0] : '' }));
}

/* ========================= CRÉER CLASSE / AJOUTER ÉLÈVE ========================= */
function newClassModal() {
  openModal({
    title: 'Nouvelle classe',
    body: '<label class="block text-xs font-semibold text-slate-200">Nom de la classe</label><input id="className" class="inp" placeholder="Ex : Seconde C1" maxlength="40" />' +
      '<label class="block text-xs font-semibold text-slate-200">Série</label><select id="classSerie" class="inp"><option value="C">Série C</option></select>',
    confirmLabel: 'Créer',
    onConfirm: (body) => {
      const name = $('#className', body).value.trim();
      const serie = $('#classSerie', body).value;
      if (!name) return 'Entrez un nom de classe.';
      const t = me();
      const err = mutate((d) => {
        if (d.classes.some((c) => c.teacherId === t.id && c.name.toLowerCase() === name.toLowerCase())) return 'Cette classe existe déjà.';
        d.classes.push({ id: uid('c_'), teacherId: t.id, name: name, serie: serie, createdAt: Date.now() });
      });
      if (err) return err;
      rerender(); showToast('Classe ' + name + ' (série ' + serie + ') créée.');
    }
  });
}
function addStudentModal() {
  const classes = myClasses();
  if (!classes.length) { showToast("Créez d'abord une classe."); newClassModal(); return; }
  const cur = state.classFilter !== 'ALL' ? state.classFilter : classes[0].id;
  openModal({
    title: 'Ajouter un élève',
    body: '<label class="block text-xs font-semibold text-slate-200">Nom complet</label><input id="stName" class="inp" placeholder="Ex : Koffi N\'Guessan" />' +
      '<label class="block text-xs font-semibold text-slate-200">Matricule</label><input id="stMat" class="inp" placeholder="Ex : 21A0345" />' +
      '<label class="block text-xs font-semibold text-slate-200">Classe</label><select id="stClass" class="inp">' + classes.map((c) => '<option value="' + c.id + '"' + (c.id === cur ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select>' +
      '<p class="text-[11px] text-slate-400">Si l\'élève s\'est déjà inscrit avec ce matricule, il sera simplement rattaché à votre classe. Sinon, un code d\'activation est créé : donnez-le à l\'élève (page « Activer mon compte »).</p>',
    confirmLabel: 'Ajouter',
    onConfirm: (body) => {
      const name = $('#stName', body).value.trim();
      const mat = $('#stMat', body).value.trim().toUpperCase();
      const classId = $('#stClass', body).value;
      if (mat.length < 3) return 'Entrez un matricule valide.';
      const t = me();
      let code = null;
      const err = mutate((d) => {
        let s = d.students.find((x) => x.matricule === mat);
        if (s) {
          if (s.teacherId && s.teacherId !== t.id) return 'Cet élève est déjà rattaché à un autre professeur.';
          s.teacherId = t.id; s.classId = classId;
          if (!s.name && name) s.name = name;
        } else {
          if (name.length < 3) return "Entrez le nom complet de l'élève.";
          code = Math.random().toString(36).slice(2, 8).toUpperCase();
          d.students.push({ id: uid('s_'), matricule: mat, name: name, passHash: null, claimed: false, activationCode: code, teacherId: t.id, classId: classId, startScore: null, score: 0, history: [], competences: {}, results: [], notes: [], createdAt: Date.now() });
        }
      });
      if (err) return err;
      state.classFilter = classId; state.studentId = null;
      rerender(); showToast(code ? 'Élève ajouté. Code d\'activation : ' + code : 'Élève rattaché à la classe.');
    }
  });
}

/* ========================= SUJETS ========================= */
function renderTypeCards() {
  const box = $('#subjectTypeCards');
  box.innerHTML = Object.entries(TYPES).map(([k, ty]) =>
    '<div data-type="' + k + '" class="subject-card rounded-2xl p-4 ' + (state.subjectType === k ? 'active' : '') + '"><div class="flex items-start justify-between gap-2"><div>' +
    '<div class="text-sm font-bold">' + ty.label + '</div><div class="text-xs text-slate-300 mt-1">• Niveau ' + ty.niveau + ' • ' + ty.exos + ' exercices</div>' +
    '<div class="text-xs text-tealbrand-300 mt-0.5">• ' + ty.hint + '</div></div>' +
    '<span class="px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0 ' + (state.subjectType === k ? 'grad-bg text-white' : 'bg-slate-800 text-slate-300') + '">' + (state.subjectType === k ? 'Sélectionné' : 'Choisir') + '</span></div></div>').join('');
  $$('.subject-card', box).forEach((c) => c.addEventListener('click', () => {
    state.subjectType = c.dataset.type;
    const ty = TYPES[state.subjectType];
    $('#subjectExos').value = ty.exos; $('#subjectNiveau').value = ty.niveau;
    renderTypeCards();
  }));
}
function refreshRecipientOptions(keep) {
  const classId = $('#subjectClasse').value;
  const sel = $('#subjectDestinataires');
  const studs = myStudents().filter((s) => s.classId === classId);
  const lac = resolveRecipients(classId, 'lacune').length;
  sel.innerHTML = '<option value="all">Classe entière (' + studs.length + ' élève' + (studs.length > 1 ? 's' : '') + ')</option>' +
    '<option value="lacune">Groupe Lacune (' + lac + ' élève' + (lac > 1 ? 's' : '') + ')</option>' +
    studs.map((s) => '<option value="stu:' + s.id + '">' + esc(s.name) + '</option>').join('');
  if (keep && Array.from(sel.options).some((o) => o.value === keep)) sel.value = keep;
}
function renderSubjects() {
  const t = me(); if (!t) return;
  const classes = myClasses();
  $('#noClassBanner').classList.toggle('hidden', classes.length > 0);
  const cs = $('#subjectClasse');
  const keepClass = cs.value;
  cs.innerHTML = classes.map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
  if (classes.some((c) => c.id === keepClass)) cs.value = keepClass;
  refreshRecipientOptions($('#subjectDestinataires').value);
  if (!$('#subjectMatiere').value) $('#subjectMatiere').value = t.subject || '';
  renderTypeCards();
}
/* Ouvre la page Sujets pré-remplie (avant : changement d'onglet dans la page unique) */
function openSubjects(pre) {
  const q = new URLSearchParams();
  if (pre) { if (pre.classId) q.set('classe', pre.classId); if (pre.recipient) q.set('dest', pre.recipient); if (pre.type) q.set('type', pre.type); if (pre.competence) q.set('comp', pre.competence); }
  location.href = 'sujets.html' + (q.toString() ? '?' + q : '');
}
function prefillSubjects() {
  const classId = param('classe'), dest = param('dest'), type = param('type'), comp = param('comp');
  if (classId && Array.from($('#subjectClasse').options).some((o) => o.value === classId)) $('#subjectClasse').value = classId;
  refreshRecipientOptions(dest);
  if (type && TYPES[type]) { state.subjectType = type; $('#subjectExos').value = TYPES[type].exos; $('#subjectNiveau').value = TYPES[type].niveau; renderTypeCards(); }
  if (comp) { $('#subjectCompetence').value = comp; if (!$('#subjectTitle').value) $('#subjectTitle').value = TYPES[state.subjectType].label + ' : ' + comp; }
}
function switchOn(id) { return $(id).getAttribute('aria-checked') === 'true'; }
function sendSubject() {
  const t = me();
  const classId = $('#subjectClasse').value;
  if (!classId) { showToast("Créez d'abord une classe."); return; }
  if (SARAH_SIMULATION) { // simulation : champs vides remplis automatiquement
    if (!$('#subjectTitle').value.trim()) $('#subjectTitle').value = TYPES[state.subjectType].label + ' (démo)';
    if (!$('#subjectCompetence').value.trim()) $('#subjectCompetence').value = 'Coordonnées d\'un vecteur';
  }
  const title = $('#subjectTitle').value.trim();
  const comp = $('#subjectCompetence').value.trim();
  if (!title) { showToast('Donnez un titre au sujet.'); $('#subjectTitle').focus(); return; }
  if (!comp) { showToast('Indiquez la compétence visée.'); $('#subjectCompetence').focus(); return; }
  const ids = resolveRecipients(classId, $('#subjectDestinataires').value);
  if (!ids.length) { showToast('Aucun élève dans cette sélection. Ajoutez des élèves à la classe.'); return; }
  const cls = db.classes.find((c) => c.id === classId);
  const label = (cls ? cls.name + ' • ' : '') + $('#subjectDestinataires').selectedOptions[0].textContent;
  const hours = switchOn('#optDeadlineBtn') ? Number($('#subjectDelay').value) : 0;
  const exos = Math.max(1, Math.min(30, Number($('#subjectExos').value) || 1));
  const matiere = $('#subjectMatiere').value.trim();
  mutate((d) => {
    const num = d.assignments.filter((a) => a.teacherId === t.id).length + 1;
    d.assignments.unshift({
      id: uid('a_'), num: num, teacherId: t.id, title: title, type: state.subjectType, matiere: matiere, competence: comp,
      classId: classId, recipientIds: ids, recipientLabel: label, exos: exos, niveau: $('#subjectNiveau').value,
      createdAt: Date.now(), deadlineAt: hours ? Date.now() + hours * 3600000 : null,
      offline: switchOn('#optOfflineBtn'), bilingual: switchOn('#optBilingualBtn'),
      instruction: $('#teacherInstructionInput').value.trim(), relances: 0, submissions: {}
    });
    if (matiere) { const tt = d.teachers.find((x) => x.id === t.id); if (tt && !tt.subject) tt.subject = matiere; }
  });
  showToast('Sujet envoyé à ' + ids.length + ' élève' + (ids.length > 1 ? 's' : '') + ' !');
  setTimeout(() => { location.href = 'suivi.html'; }, 700);
}

/* ========================= SUIVI & PROFIL ========================= */
function renderTracking() {
  const asg = myAssignments();
  $('#trackingInProgressCount').textContent = asg.filter((a) => statusOf(a) !== 'TERMINE').length;
  $('#trackingParticipationPct').textContent = participationRate(asg) + '%';
  $$('.status-pill').forEach((p) => p.classList.toggle('active', p.dataset.statusFilter === state.statusFilter));
  const items = state.statusFilter === 'ALL' ? asg : asg.filter((a) => statusOf(a) === state.statusFilter);
  const feed = $('#assignmentsFeedList');
  if (!items.length) { feed.innerHTML = '<div class="card-in p-4 text-xs text-slate-300 text-center">' + (asg.length ? 'Aucun sujet dans cette catégorie.' : 'Aucun sujet envoyé pour le moment.') + '</div>'; return; }
  feed.innerHTML = '';
  const badge = { EN_COURS: ['En cours', 'bg-amber-500/20 text-amber-300 border-amber-500/30', 'grad-bg'], TERMINE: ['Terminé', 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30', 'bg-emerald-400'], RETARD: ['En retard', 'bg-rose-500/20 text-rose-300 border-rose-500/30', 'bg-rose-500'] };
  items.forEach((a) => {
    const st = statusOf(a), p = progressOf(a), b = badge[st];
    const remaining = a.recipientIds.filter((id) => !(a.submissions || {})[id]);
    const div = document.createElement('div');
    div.className = 'card-in p-4 space-y-2';
    div.innerHTML =
      '<div class="flex items-center justify-between gap-2"><div class="text-xs sm:text-sm font-bold">Sujet #' + a.num + ' : ' + esc(a.title) + '</div><span class="text-xs font-extrabold text-amberbrand-400 shrink-0">' + p + '%</span></div>' +
      '<div class="text-xs text-slate-300">' + esc(a.recipientLabel) + ' • ' + submittedCount(a) + '/' + a.recipientIds.length + ' rendus • ' + (a.deadlineAt ? 'Échéance ' + fmtDate(a.deadlineAt) : 'Sans délai') + (a.relances ? ' • ' + a.relances + ' relance' + (a.relances > 1 ? 's' : '') : '') + '</div>' +
      '<div class="flex items-center gap-2"><span class="px-2 py-0.5 rounded-md text-[10px] font-bold border ' + b[1] + '">' + b[0] + '</span><span class="text-[11px] text-slate-400">Compétence : ' + esc(a.competence) + '</span></div>' +
      '<div class="w-full h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full rounded-full ' + b[2] + ' progress-bar-fill" style="width:' + p + '%"></div></div>' +
      '<div class="flex flex-wrap gap-2 pt-1">' +
      (remaining.length ? '<button type="button" data-act="rendu" class="btn-grad sm">Saisir un rendu</button>' : '') +
      (st !== 'TERMINE' ? '<button type="button" data-act="relance" class="btn-outline sm">Relancer</button>' : '') +
      '<button type="button" data-act="suppr" class="btn-outline sm !text-rose-300">Supprimer</button></div>';
    const q = (act) => div.querySelector('[data-act="' + act + '"]');
    if (q('rendu')) q('rendu').addEventListener('click', () => recordSubmissionModal(a.id));
    if (q('relance')) q('relance').addEventListener('click', () => {
      mutate((d) => { const x = d.assignments.find((y) => y.id === a.id); x.relances = (x.relances || 0) + 1; });
      renderTracking(); showToast('Relance envoyée à ' + remaining.length + ' élève' + (remaining.length > 1 ? 's' : '') + '.');
    });
    q('suppr').addEventListener('click', () => openModal({
      title: 'Supprimer ce sujet ?',
      body: '<p class="text-sm text-slate-200">Le sujet #' + a.num + ' « ' + esc(a.title) + ' » sera retiré du suivi. Les résultats déjà enregistrés pour les élèves sont conservés.</p>',
      confirmLabel: 'Supprimer',
      onConfirm: () => { mutate((d) => { d.assignments = d.assignments.filter((y) => y.id !== a.id); }); renderTracking(); updateBell(); showToast('Sujet supprimé.'); }
    }));
    feed.appendChild(div);
  });
}
function recordSubmissionModal(assignmentId) {
  const a = db.assignments.find((x) => x.id === assignmentId); if (!a) return;
  const rem = a.recipientIds.map((id) => db.students.find((s) => s.id === id)).filter((s) => s && !(a.submissions || {})[s.id]);
  openModal({
    title: 'Saisir un rendu',
    body: '<p class="text-xs text-slate-300">Sujet #' + a.num + ' • compétence : ' + esc(a.competence) + '</p>' +
      '<label class="block text-xs font-semibold text-slate-200">Élève</label><select id="rdStudent" class="inp">' + rem.map((s) => '<option value="' + s.id + '">' + esc(s.name) + '</option>').join('') + '</select>' +
      '<label class="block text-xs font-semibold text-slate-200">Note sur 20</label><input id="rdScore" type="number" min="0" max="20" step="0.5" class="inp" placeholder="Ex : 14" />',
    confirmLabel: 'Valider le rendu',
    onConfirm: (body) => {
      const sid = $('#rdStudent', body).value;
      const raw = $('#rdScore', body).value;
      const sc = Number(raw);
      if (raw === '' || isNaN(sc) || sc < 0 || sc > 20) return 'Entrez une note valide entre 0 et 20.';
      mutate((d) => { applyResultTo(d, sid, a.id, a.competence, sc / 20 * 100); });
      renderTracking(); updateBell(); showToast('Rendu enregistré (' + Math.round(sc / 20 * 100) + '%).');
    }
  });
}
/* Profil du professeur (axe 5) : informations personnelles, classes, statistiques.
   Le professeur ne voit ici que SES classes et SES élèves. */
function renderProfile() {
  const t = me(); if (!t) return;
  $('#profAvatar').textContent = initials(t.name);
  $('#profName').textContent = t.name;
  $('#profEmail').textContent = t.email;
  $('#profMeta').textContent = (t.school || 'Établissement non renseigné') + ' • ' + (t.subject || 'Matière non renseignée');
  const classes = myClasses(), studs = myStudents(), asg = myAssignments();
  const L = window.SarahI18n ? SarahI18n.LANGUES[SarahI18n.langue()] : { natif: 'Français', statut: 'valide' };
  const ligne = (lab, val) => '<div class="flex justify-between gap-4 py-3 border-b border-indigo-300/10"><dt class="text-slate-300">' + esc(lab) + '</dt><dd class="font-semibold text-right">' + val + '</dd></div>';
  if ($('#profInfos')) $('#profInfos').innerHTML =
    ligne(tr('profil.nom', 'Nom complet'), esc(t.name)) + ligne(tr('profil.email', 'Adresse e-mail'), esc(t.email || '—')) +
    ligne(tr('profil.etablissement', 'Établissement'), esc(t.school || 'Non renseigné')) + ligne(tr('profil.matiere', 'Matière enseignée'), esc(t.subject || 'Non renseignée')) +
    ligne('Compte créé le', t.createdAt ? new Date(t.createdAt).toLocaleDateString('fr-FR') : '—') +
    ligne(tr('profil.langue', 'Langue de l\'interface'), esc(L.natif) + (L.statut === 'brouillon' ? ' <span class="tag tag-simule">Brouillon</span>' : '') + ' <button type="button" data-langue-ui class="ml-2 text-tealbrand-400 underline">' + esc(tr('commun.modifier', 'Modifier')) + '</button>');
  if ($('#profClasses')) $('#profClasses').innerHTML = classes.length ? classes.map((c, i) => {
    const n = studs.filter((s) => s.classId === c.id).length;
    return '<a href="eleves.html?classe=' + c.id + '" class="card-in p-4 flex items-center justify-between gap-3 hover:border-amberbrand-500/40">' +
      '<div class="flex items-center gap-3 min-w-0"><div class="w-12 h-12 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 ' + TONES[i % TONES.length] + '">' + esc(c.name.length <= 4 ? c.name : initials(c.name)) + '</div>' +
      '<div class="min-w-0"><div class="text-base font-bold truncate">' + esc(c.name) + '</div><div class="text-sm text-slate-300 truncate">Série ' + esc(c.serie || '?') + ' • ' + n + ' élève' + (n > 1 ? 's' : '') + ' • ' + esc(classLacune(c.id)) + '</div></div></div>' +
      '<span class="text-sm font-bold text-tealbrand-400 shrink-0">' + classAvg(c.id) + ' %</span></a>';
  }).join('') : '<p class="text-sm text-slate-300">Aucune classe pour le moment.</p>';
  const nl = (db.messages || []).filter((m) => m.teacherId === t.id && m.auteur === 'eleve' && !m.lu).length;
  const ouvertes = (db.contestations || []).filter((c) => c.statut === 'ouverte' && studs.some((s) => s.id === c.eleveId)).length;
  const kpi = (lab, val, href) => '<a href="' + href + '" class="kpi hover:border-amberbrand-500/40"><span class="kpi-lab">' + esc(lab) + '</span><span class="kpi-val">' + val + '</span></a>';
  if ($('#profStats')) $('#profStats').innerHTML =
    kpi('Classes', classes.length, 'eleves.html') + kpi('Élèves suivis', studs.length, 'eleves.html') + kpi('Sujets envoyés', asg.length, 'suivi.html') +
    kpi('Participation', participationRate(asg) + ' %', 'suivi.html') + kpi('Taux de réussite', successRate(studs) + ' %', 'eleves.html') +
    kpi('Messages non lus', nl, 'messages.html') + kpi('Contestations ouvertes', ouvertes, 'recommandations.html');
}

/* ========================= MESSAGES (axe 1) ========================= */
/* Branché sur le serveur (partie de JD) : GET /api/messages/conversations/ donne les
   élèves des classes où vous enseignez ; state.studentId = matricule de l'élève. */
let CONVS = [];
function renderMsgListe() {
  return Serveur.get('/api/messages/conversations/').then((r) => {
    if (!r.ok) { $('#msgListe').innerHTML = '<p class="text-sm text-rose-300">' + esc(Serveur.erreur(r, 'Messagerie indisponible.')) + '</p>'; return; }
    CONVS = r.data;
    const classes = [...new Set(CONVS.map((c) => c.classe))];
    const sel = $('#msgClasse');
    const choisi = CONVS.find((c) => c.identifiant === state.studentId);
    if (choisi) state.classFilter = choisi.classe;
    if (!classes.includes(state.classFilter)) state.classFilter = classes[0] || null;
    sel.innerHTML = classes.map((c) => '<option value="' + esc(c) + '"' + (c === state.classFilter ? ' selected' : '') + '>' + esc(c) + '</option>').join('');
    const list = CONVS.filter((c) => c.classe === state.classFilter)
      .sort((x, y) => ((y.dernier || {}).date || '').localeCompare((x.dernier || {}).date || '') || x.nom.localeCompare(y.nom));
    $('#msgListe').innerHTML = !classes.length ? '<p class="text-sm text-slate-300">Aucune classe ne vous est affectée pour le moment.</p>' : list.length ? list.map((c) => {
      const d = c.dernier;
      return '<button type="button" data-conv="' + esc(c.identifiant) + '" aria-pressed="' + (c.identifiant === state.studentId) + '" class="w-full p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ' + (c.identifiant === state.studentId ? 'bg-navy-750 border-amberbrand-500' : 'card-in hover:border-indigo-300/50') + '">' +
        '<div class="w-11 h-11 rounded-xl grad-bg flex items-center justify-center font-bold shrink-0">' + esc(initials(c.nom)) + '</div>' +
        '<div class="min-w-0 flex-1"><div class="flex items-center gap-2 flex-wrap"><span class="text-base font-bold truncate">' + esc(c.nom) + '</span>' + (c.non_lus ? '<span class="badge-count">' + c.non_lus + '</span>' : '') + (c.aide ? '<span class="tag tag-retard">' + esc(tr('msg.aide', 'Demande d\'aide')) + '</span>' : '') + '</div>' +
        '<div class="text-sm text-slate-300 truncate">' + (d ? (d.auteur === 'prof' ? 'Vous : ' : '') + esc(d.texte) : 'Aucun message') + '</div></div></button>';
    }).join('') : '<p class="text-sm text-slate-300">Aucun élève dans cette classe.</p>';
    $$('[data-conv]').forEach((b) => b.addEventListener('click', () => { state.studentId = b.dataset.conv; ouvrirConversation(); }));
  });
}
function ouvrirConversation() {
  const box = $('#msgFil');
  if (!state.studentId) return;
  const c = CONVS.find((x) => x.identifiant === state.studentId);
  window.SarahMessagerie.monterServeur(box, { role: 'teacher', avec: state.studentId, interlocuteur: c ? c.nom + ' • ' + c.classe : state.studentId, onEnvoi: renderMsgListe });
  setTimeout(renderMsgListe, 800); // les messages reçus viennent d'être marqués lus
  if (window.innerWidth < 1024) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function editProfileModal() {
  const t = me();
  openModal({
    title: 'Modifier le profil',
    body: '<label class="block text-xs font-semibold text-slate-200">Nom complet</label><input id="pfName" class="inp" value="' + esc(t.name) + '" />' +
      '<label class="block text-xs font-semibold text-slate-200">Établissement</label><input id="pfSchool" class="inp" value="' + esc(t.school) + '" placeholder="Ex : Lycée Moderne d\'Abidjan" />' +
      '<label class="block text-xs font-semibold text-slate-200">Matière enseignée</label><input id="pfSubject" class="inp" value="' + esc(t.subject) + '" placeholder="Ex : Mathématiques" />',
    onConfirm: (body) => {
      const name = $('#pfName', body).value.trim();
      if (name.length < 3) return 'Le nom doit contenir au moins 3 caractères.';
      mutate((d) => { const x = d.teachers.find((y) => y.id === t.id); x.name = name; x.school = $('#pfSchool', body).value.trim(); x.subject = $('#pfSubject', body).value.trim(); });
      renderProfile(); showToast('Profil mis à jour.');
    }
  });
}

/* ========================= PARAMÈTRES (interrupteurs de l'accueil) ========================= */
function saveToggles() { const t = me(); if (!t) return; mutate((d) => { const x = d.teachers.find((y) => y.id === t.id); if (x) x.settings = Object.assign({}, state.toggles); }); }
function applyOfflineUI() {
  const badge = $('#offlineBadge'); if (!badge) return;
  const off = isOffline();
  badge.className = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ' +
    (off ? 'bg-amberbrand-500/15 text-amberbrand-400 border-amberbrand-500/30' : 'bg-tealbrand-500/15 text-tealbrand-400 border-tealbrand-500/30');
  badge.innerHTML = off ? '<span class="w-1.5 h-1.5 rounded-full bg-amberbrand-400"></span>' + esc(tr('net.horsligne', 'Hors ligne')) : '<span class="w-1.5 h-1.5 rounded-full bg-tealbrand-400 animate-pulse"></span>' + esc(tr('net.ajour', 'À jour'));
  if ($('#offlineToggleDesc')) $('#offlineToggleDesc').textContent = off ? 'Coupure simulée : modifications gardées sur l\'appareil' : 'Synchronisation locale prête';
  if ($('#toggleOffline')) $('#toggleOffline').setAttribute('aria-checked', String(off));
}
function applyToggleUI() {
  if (!$('#toggleBilingual')) return;
  $('#toggleBilingual').setAttribute('aria-checked', String(state.toggles.bilingual));
  $('#toggleAI').setAttribute('aria-checked', String(state.toggles.ai));
  $('#langToggleDesc').textContent = state.toggles.bilingual ? 'Audio & indices bilingues activés' : 'Français uniquement (indices désactivés)';
  $('#aiToggleDesc').textContent = iaMode() === 'aucun' ? 'Mode sans IA (choisi par l\'administrateur)' : state.toggles.ai ? 'Assistance IA de secours activée' : 'Désactivé (correction manuelle active)';
  applyOfflineUI();
}

/* ========================= INITIALISATION PAR PAGE ========================= */
function rerender() {
  db = loadDB();
  const p = state.tab;
  if (p === 'accueil') renderHome();
  if (p === 'eleves') renderStudents();
  if (p === 'sujets') renderSubjects();
  if (p === 'profil') renderProfile();
  if (p === 'suivi') renderTracking();
  if (p === 'messages') renderMsgListe();
  updateBell();
}
const PROF_PAGES = {
  accueil() {
    renderHome();
    $('#heroSendSubjectBtn').addEventListener('click', () => openSubjects());
    $('#homeNewClassBtn').addEventListener('click', newClassModal);
    $('#toggleBilingual').addEventListener('click', () => {
      state.toggles.bilingual = !state.toggles.bilingual; saveToggles(); applyToggleUI();
      showToast(state.toggles.bilingual ? 'Explications bilingues activées.' : 'Mode Français uniquement activé.');
    });
    $('#toggleAI').addEventListener('click', () => {
      state.toggles.ai = !state.toggles.ai; saveToggles(); applyToggleUI();
      showToast(state.toggles.ai ? 'IA (Mode de secours) activée.' : 'IA (Mode de secours) désactivée.');
    });
    $('#toggleOffline').addEventListener('click', () => { window.SarahNet.simulerCoupure(!isOffline()); applyOfflineUI(); showToast(isOffline() ? 'Coupure réseau simulée.' : 'Connexion rétablie : synchronisation.'); if (!isOffline()) window.SarahNet.synchroniser(); });
  },
  eleves() {
    renderStudents();
    $('#studentSearch').addEventListener('input', () => renderStudents());
    $('#newClassBtn').addEventListener('click', newClassModal);
    $('#addStudentBtn').addEventListener('click', addStudentModal);
  },
  sujets() {
    renderSubjects(); prefillSubjects();
    $('#noClassCreateBtn').addEventListener('click', newClassModal);
    ['#optDeadlineBtn', '#optOfflineBtn', '#optBilingualBtn'].forEach((id) => $(id).addEventListener('click', () => { $(id).setAttribute('aria-checked', String(!switchOn(id))); }));
    $('#subjectClasse').addEventListener('change', () => refreshRecipientOptions());
    $('#confirmSendSubjectBtn').addEventListener('click', sendSubject);
  },
  profil() {
    renderProfile();
    $('#editProfileBtn').addEventListener('click', editProfileModal);
    $('#logoutBtn').addEventListener('click', () => logout('../index.html'));
  },
  suivi() {
    renderTracking();
    $$('.status-pill').forEach((p) => p.addEventListener('click', () => { state.statusFilter = p.dataset.statusFilter; renderTracking(); }));
  },
  messages() {
    if (param('eleve')) state.studentId = param('eleve'); // matricule ; le serveur refuse s'il n'est pas dans vos classes
    renderMsgListe().then(() => { if (state.studentId) ouvrirConversation(); });
    $('#msgClasse').addEventListener('change', (e) => { state.classFilter = e.target.value; state.studentId = null; renderMsgListe(); });
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (!teacher) return;
  buildShell();
  if (PROF_PAGES[state.tab]) PROF_PAGES[state.tab]();
  // Synchronisation avec l'espace élève (autre onglet du même navigateur)
  window.addEventListener('storage', (e) => { if (e.key === DB_KEY) rerender(); if (e.key === NET_SIM_KEY) applyOfflineUI(); });
  window.addEventListener('online', applyOfflineUI);
  window.addEventListener('offline', applyOfflineUI);
});
