/* =====================================================================
   SARAH - Espace administrateur (ENTIÈREMENT AJOUTÉ : absent de codeexple)
   A1 accueil (synchro, modèle d'IA, sauvegardes, paramètres)
   A2 comptes, A3 packs de matière, R1 résultats, R2 équité.
   Même style que l'espace professeur (staff.css + Tailwind).
   R2 est aussi ouvert en LECTURE SEULE aux professeurs (?lecture=1).
   ===================================================================== */

const PAGE = document.body.dataset.page;
const LECTURE = param('lecture') === '1';
const PARAMS_KEY = 'sarah_admin_params_v1';
let admin = null;
if (PAGE === 'equite' && LECTURE) {
  db = loadDB();
  admin = meAdmin() || me();
  if (!admin && SARAH_SIMULATION) admin = requireRole('teacher');
  if (!admin) location.replace('../index.html');
} else {
  admin = requireRole('admin', 'connexion.html');
}

function loadParams() {
  try { return Object.assign({ delaiValidation: 24, conservation: 7, donnees: 'simulees', sauvegardes: [] }, JSON.parse(localStorage.getItem(PARAMS_KEY)) || {}); }
  catch (_) { return { delaiValidation: 24, conservation: 7, donnees: 'simulees', sauvegardes: [] }; }
}
function saveParams(p) { localStorage.setItem(PARAMS_KEY, JSON.stringify(p)); }
const SIM_TAG = '<span class="tag tag-simule">Simulé</span>';

/* ========================= EN-TÊTE + NAVIGATION ========================= */
function buildAdminShell() {
  const root = $('#appRoot');
  const header = document.createElement('header');
  header.className = 'sticky top-0 z-30 backdrop-blur-xl bg-[#050b2a]/85 border-b border-indigo-400/15 px-4 sm:px-6 py-3.5';
  header.innerHTML = '<div class="flex items-center justify-between gap-3"><div class="min-w-0"><div class="flex items-center gap-2"><h1 class="text-base sm:text-lg font-bold truncate">' + esc(document.body.dataset.title) + '</h1>' +
    '<span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border bg-indigo-500/20 text-indigo-200 border-indigo-400/30">' + (LECTURE ? 'Lecture seule' : 'Administrateur') + '</span></div>' +
    '<p class="text-xs text-slate-300 truncate">' + esc(document.body.dataset.sub || '') + '</p></div>' +
    (LECTURE ? '<a href="../professeurs/a-suivre.html" class="btn-outline sm">Retour</a>' : '<button type="button" id="adminLogout" class="btn-outline sm">' + icon('login', 'w-4 h-4') + 'Déconnexion</button>') + '</div>';
  root.prepend(header);
  if ($('#adminLogout')) $('#adminLogout').addEventListener('click', () => logout('../index.html'));
  if (LECTURE) return;
  const tabs = [['accueil', 'acceuil.html', 'home', 'Accueil'], ['comptes', 'comptes.html', 'users', 'Comptes'], ['packs', 'packs.html', 'book', 'Packs'], ['resultats', 'resultats.html', 'board', 'Résultats'], ['equite', 'equite.html', 'grid', 'Équité']];
  const nav = document.createElement('nav');
  nav.className = 'fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl bg-[#030718]/90 border-t border-indigo-400/15 no-print';
  nav.setAttribute('aria-label', 'Navigation administrateur');
  nav.innerHTML = '<div class="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto grid grid-cols-5 px-2 py-1.5">' + tabs.map((t) =>
    '<a href="' + t[1] + '" class="nav-btn ' + (PAGE === t[0] ? 'active' : '') + ' flex flex-col items-center justify-center py-2 px-1 rounded-2xl">' + icon(t[2], 'w-5 h-5 mb-0.5') + '<span class="text-[11px] font-semibold">' + t[3] + '</span></a>').join('') + '</div>';
  root.appendChild(nav);
}

const ADMIN_PAGES = {};

/* ========================= A1 : ACCUEIL ADMINISTRATEUR ========================= */
ADMIN_PAGES.accueil = function () {
  const p = loadParams();
  // Synchronisation
  function renderSync() {
    $('#syncEtat').innerHTML = (isOffline() ? '<span class="text-amberbrand-400 font-bold">Hors ligne</span>' : '<span class="text-tealbrand-400 font-bold">En ligne</span>') + ' ' + SIM_TAG;
    $('#syncAppareils').innerHTML = '<thead><tr><th>Appareil</th><th>Dernière synchro</th><th>En attente</th></tr></thead><tbody>' +
      SIM.appareils.map((a) => '<tr><td>' + esc(a.nom) + '</td><td>' + esc(a.derniere) + '</td><td>' + (a.attente ? '<span class="text-amberbrand-400 font-bold">' + a.attente + ' écriture(s)</span>' : '0') + '</td></tr>').join('') + '</tbody>';
    $('#syncConflits').innerHTML = SIM.conflits.map((c, i) => '<div class="card-in p-3 text-xs flex flex-wrap justify-between items-center gap-2"><div><strong>' + esc(c.objet) + '</strong><br>' + esc(c.quand) + ' • ' + esc(c.versions) + '</div>' +
      (c.resolu ? '<span class="text-emerald-300">✓ ' + esc(c.resolu) + '</span>' : '<button type="button" class="btn-grad sm" data-conflit="' + i + '">Résoudre</button>') + '</div>').join('') || '<p class="text-xs text-slate-300">Aucun conflit.</p>';
    $$('[data-conflit]').forEach((b) => b.addEventListener('click', () => {
      const c = SIM.conflits[Number(b.dataset.conflit)];
      openConflict({
        objet: c.objet, mine: { label: 'Version Enseignant A', lignes: ['Statut : validée', '5 exercices'] }, theirs: { label: 'Version Enseignant B', lignes: ['Statut : modifiée', '4 exercices'] },
        onChoice: (v) => { c.resolu = v === 'mienne' ? 'Version A gardée' : v === 'sienne' ? 'Version B gardée' : 'Fusion manuelle'; renderSync(); showToast('Conflit résolu. Les deux versions restent dans l\'historique.'); }
      });
    }));
  }
  $('#btnCoupure').addEventListener('click', () => { window.SarahNet.simulerCoupure(!isOffline()); renderSync(); });
  $('#btnSync').addEventListener('click', () => { window.SarahNet.synchroniser(false); });
  $('#btnSyncInterrompue').addEventListener('click', () => { window.SarahNet.synchroniser(true); });
  renderSync();

  // Modèle d'IA (interface FournisseurIA : externe / local / aucun)
  function renderIA() {
    $('#iaChoix').innerHTML = SIM.modelesIA.map((m) => '<label class="radio-row' + (m.etat !== 'ok' ? ' opacity-60' : '') + '"><input type="radio" name="ia" value="' + m.id + '"' + (iaMode() === m.id ? ' checked' : '') + (m.etat !== 'ok' ? ' disabled' : '') + '> ' +
      '<span class="flex-1">' + esc(m.nom) + '</span><span class="text-[11px] ' + (m.etat === 'ok' ? 'text-emerald-300' : 'text-amber-300') + '">' + esc(m.etat) + '</span></label>').join('');
    $$('input[name="ia"]').forEach((r) => r.addEventListener('change', () => {
      localStorage.setItem(IA_MODE_KEY, r.value); refreshIABanner();
      showToast(r.value === 'aucun' ? 'Mode sans IA : le bandeau s\'affiche sur E5, T4, T6, T8.' : 'Modèle d\'IA changé.');
    }));
  }
  $('#btnTesterIA').addEventListener('click', () => {
    $('#iaTest').textContent = 'Test en cours…';
    setTimeout(() => { $('#iaTest').textContent = iaMode() === 'aucun' ? 'Mode sans IA : aucune génération, banque validée uniquement.' : 'Réponse reçue en 18 s (exemple : le modèle local tourne sur le processeur, c\'est lent mais hors ligne).'; }, 1200);
  });
  renderIA();

  // Sauvegardes
  function renderSauvegardes() {
    $('#sauvListe').innerHTML = p.sauvegardes.slice(-5).reverse().map((s) => '<li>' + fmtDate(s.date) + ' • ' + s.taille + '</li>').join('') || '<li class="text-slate-400">Aucune sauvegarde pour le moment.</li>';
  }
  $('#btnSauver').addEventListener('click', () => {
    const data = JSON.stringify(loadDB(), null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = 'sarah-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    p.sauvegardes.push({ date: Date.now(), taille: Math.round(data.length / 1024 * 10) / 10 + ' Ko' }); saveParams(p); renderSauvegardes();
    showToast('Sauvegarde téléchargée.');
  });
  $('#fichierRestaurer').addEventListener('change', (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(rd.result);
        openModal({ title: 'Restaurer la sauvegarde ?', body: '<p class="text-sm">Les données actuelles de cet appareil seront remplacées par celles du fichier « ' + esc(f.name) + ' ».</p>', confirmLabel: 'Restaurer',
          onConfirm: () => { localStorage.setItem(DB_KEY, JSON.stringify(Object.assign(defaultDB(), data))); showToast('Sauvegarde restaurée.'); } });
      } catch (_) { showToast('Fichier illisible : ce n\'est pas une sauvegarde Sarah.'); }
    };
    rd.readAsText(f);
  });
  renderSauvegardes();

  // Paramètres
  $('#paramDelai').value = p.delaiValidation;
  $('#paramConservation').value = p.conservation;
  $('#paramDonnees').value = p.donnees;
  $('#btnParams').addEventListener('click', () => {
    p.delaiValidation = Number($('#paramDelai').value); p.conservation = Number($('#paramConservation').value); p.donnees = $('#paramDonnees').value;
    saveParams(p); showToast('Paramètres enregistrés.');
  });
  // Compteurs
  db = loadDB();
  $('#cntProfs').textContent = db.teachers.length;
  $('#cntEleves').textContent = db.students.length;
  $('#cntClasses').textContent = db.classes.length;
};

/* ========================= A2 : COMPTES ========================= */
ADMIN_PAGES.comptes = function () {
  let onglet = 'eleves';
  const code = () => Math.random().toString(36).slice(2, 8).toUpperCase();
  function render() {
    db = loadDB();
    $$('[data-onglet]').forEach((b) => b.classList.toggle('active', b.dataset.onglet === onglet));
    const t = $('#comptesTable');
    if (onglet === 'eleves') {
      t.innerHTML = '<thead><tr><th>Nom</th><th>Matricule</th><th>Classe</th><th>État</th><th></th></tr></thead><tbody>' + db.students.map((s) => {
        const c = db.classes.find((x) => x.id === s.classId);
        return '<tr><td>' + esc(s.name) + '</td><td>' + esc(s.matricule) + '</td><td>' + esc(c ? c.name : '—') + '</td><td>' + (s.desactive ? 'Désactivé' : s.claimed ? 'Actif' : 'Code : <strong>' + esc(s.activationCode || '—') + '</strong>') + '</td>' +
          '<td class="whitespace-nowrap"><button type="button" class="pill" data-code="' + s.id + '">Nouveau code</button> <button type="button" class="pill" data-desac="' + s.id + '">' + (s.desactive ? 'Réactiver' : 'Désactiver') + '</button></td></tr>';
      }).join('') + '</tbody>';
    } else if (onglet === 'profs') {
      t.innerHTML = '<thead><tr><th>Nom</th><th>Email</th><th>Classes</th><th>État</th></tr></thead><tbody>' + db.teachers.map((x) =>
        '<tr><td>' + esc(x.name) + '</td><td>' + esc(x.email) + '</td><td>' + db.classes.filter((c) => c.teacherId === x.id).map((c) => esc(c.name)).join(', ') + '</td><td>' + (x.activationCode ? 'Code : <strong>' + esc(x.activationCode) + '</strong>' : 'Actif') + '</td></tr>').join('') + '</tbody>';
    } else {
      t.innerHTML = '<thead><tr><th>Identifiant</th><th>Créé le</th></tr></thead><tbody>' + db.admins.map((a) => '<tr><td>' + esc(a.identifiant) + '</td><td>' + fmtDate(a.createdAt) + '</td></tr>').join('') + '</tbody>';
    }
    if (!t.querySelector('tbody tr')) t.querySelector('tbody').innerHTML = '<tr><td colspan="5" class="text-slate-400">Aucun compte.</td></tr>';
    $$('[data-code]').forEach((b) => b.addEventListener('click', () => {
      const c = code();
      mutate((d) => { const s = d.students.find((x) => x.id === b.dataset.code); s.activationCode = c; s.claimed = false; s.passHash = null; });
      render(); showToast('Nouveau code d\'activation : ' + c + ' (l\'ancien mot de passe ne marche plus).');
    }));
    $$('[data-desac]').forEach((b) => b.addEventListener('click', () => { mutate((d) => { const s = d.students.find((x) => x.id === b.dataset.desac); s.desactive = !s.desactive; }); render(); }));
  }
  $$('[data-onglet]').forEach((b) => b.addEventListener('click', () => { onglet = b.dataset.onglet; render(); }));
  $('#btnCreerProf').addEventListener('click', () => openModal({
    title: 'Créer un compte professeur',
    body: '<input id="cpNom" class="inp" placeholder="Nom complet" /><input id="cpEmail" class="inp" placeholder="Email" />' +
      '<p class="text-[11px] text-slate-400">Un code d\'activation est créé. Le professeur choisit son mot de passe à la première connexion (spec PC3).</p>',
    confirmLabel: 'Créer',
    onConfirm: (b) => {
      const nom = $('#cpNom', b).value.trim(), email = $('#cpEmail', b).value.trim().toLowerCase();
      if (nom.length < 3) return 'Nom trop court.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Email invalide.';
      const c = code();
      const err = mutate((d) => {
        if (d.teachers.some((t) => t.email === email)) return 'Cet email existe déjà.';
        d.teachers.push({ id: uid('t_'), name: nom, email: email, passHash: null, activationCode: c, school: '', subject: '', settings: { bilingual: true, offline: true, ai: false }, createdAt: Date.now() });
      });
      if (err) return err;
      onglet = 'profs'; render(); showToast('Compte créé. Code d\'activation : ' + c);
    }
  }));
  $('#btnImporter').addEventListener('click', () => openModal({
    title: 'Importer une liste d\'élèves', wide: true,
    body: '<p class="text-xs text-slate-300">Une ligne par élève : <code>Nom ; Matricule</code>. Chaque élève reçoit un code d\'activation à imprimer.</p>' +
      '<textarea id="impTexte" class="inp" rows="6" placeholder="Élève simulé 01 ; 26A0001&#10;Élève simulé 02 ; 26A0002"></textarea>',
    confirmLabel: 'Importer',
    onConfirm: (b) => {
      const lignes = $('#impTexte', b).value.split('\n').map((l) => l.split(';').map((x) => x.trim())).filter((l) => l[0] && l[1]);
      if (!lignes.length) return 'Aucune ligne valide (format : Nom ; Matricule).';
      let n = 0;
      mutate((d) => {
        lignes.forEach(([nom, mat]) => {
          mat = mat.toUpperCase();
          if (d.students.some((s) => s.matricule === mat)) return;
          d.students.push({ id: uid('s_'), matricule: mat, name: nom, passHash: null, claimed: false, activationCode: code(), teacherId: null, classId: null, startScore: null, score: 0, history: [], competences: {}, results: [], notes: [], createdAt: Date.now() });
          n++;
        });
      });
      onglet = 'eleves'; render(); showToast(n + ' élève(s) importé(s).');
    }
  }));
  $('#btnImprimerCodes').addEventListener('click', () => window.print());
  render();
};

/* ========================= A3 : PACKS DE MATIÈRE ========================= */
ADMIN_PAGES.packs = function () {
  const comp = { complet: ['Complet', 'tag-banque'], reduit: ['Réduit', 'tag-retard'], squelette: ['Squelette (en préparation)', 'tag-contest'] };
  $('#packsListe').innerHTML = SIM.series.map((s) =>
    '<div class="card p-4 space-y-2"><div class="sec-title">Série ' + s + '</div>' + SIM.packsDeSerie(s).map((p) =>
      '<div class="card-in p-3 flex flex-wrap justify-between items-center gap-2"><div><div class="text-sm font-bold">' + p.icone + ' ' + esc(p.matiere) + ' <span class="tag ' + comp[p.completude][1] + '">' + comp[p.completude][0] + '</span></div>' +
      '<div class="text-[11px] text-slate-300">v' + p.version + ' • ' + p.competences + ' compétences • ' + p.exercices + ' exercices • ' + p.taille + '</div></div>' +
      '<div class="flex gap-2">' + (p.dispo ? '<button type="button" class="btn-grad sm" data-maj="' + p.id + '">Mettre à jour (v' + p.dispo + ')</button>' : '<span class="text-[11px] text-emerald-300">À jour</span>') +
      '<button type="button" class="btn-outline sm" data-verif="' + p.id + '">Vérifier</button></div></div>').join('') + '</div>').join('');
  $$('[data-maj]').forEach((b) => b.addEventListener('click', () => {
    const p = SIM.packs.find((x) => x.id === b.dataset.maj);
    openModal({ title: 'Mettre à jour ' + p.matiere + ' (série ' + p.serie + ')', body: '<p class="text-sm">v' + p.version + ' → v' + p.dispo + '. Les progrès des élèves sont conservés : seules les compétences modifiées sont recalculées. Les appareils recevront le pack à leur prochaine synchronisation.</p>',
      confirmLabel: 'Installer', onConfirm: () => { p.version = p.dispo; p.dispo = null; ADMIN_PAGES.packs(); showToast('Pack mis à jour.'); } });
  }));
  $$('[data-verif]').forEach((b) => b.addEventListener('click', () => {
    const p = SIM.packs.find((x) => x.id === b.dataset.verif);
    const ok = (t, v) => '<div class="flex justify-between text-xs py-1"><span>' + t + '</span><span class="' + (v ? 'text-emerald-300' : 'text-amber-300') + '">' + (v ? '✓ OK' : '⚠ à faire') + '</span></div>';
    openModal({ title: 'Vérification du pack ' + p.id, hideConfirm: true, cancelLabel: 'Fermer',
      body: ok('Fichier conforme au schéma JSON', true) + ok('Graphe sans cycle (prérequis)', p.completude !== 'squelette') + ok('Chaque compétence a au moins 3 exercices', p.completude === 'complet') +
        ok('Explication dans la langue africaine relue par un locuteur', false) + ok('Sources renseignées pour chaque explication', p.completude === 'complet') });
  }));
  // Graphe du pack Mathématiques (même dessin que T10)
  const W = 160, H = 50;
  $('#packGraphe').innerHTML = '<svg viewBox="0 0 660 190" class="graph-svg"><defs><marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7C8BD6"/></marker></defs>' +
    SIM.prerequis.map(([c, p]) => { const a = SIM.comp(p), b = SIM.comp(c); return '<line x1="' + (a.x + W) + '" y1="' + (a.y + H / 2) + '" x2="' + b.x + '" y2="' + (b.y + H / 2) + '" stroke="#7C8BD6" stroke-width="2" marker-end="url(#fa)"/>'; }).join('') +
    SIM.competences.map((c) => '<g><rect x="' + c.x + '" y="' + c.y + '" width="' + W + '" height="' + H + '" rx="12" fill="rgba(40,55,130,.5)" stroke="#7C8BD6"/><text x="' + (c.x + 10) + '" y="' + (c.y + 22) + '" fill="#fff" font-size="12" font-weight="700">' + c.code + '</text>' +
      '<text x="' + (c.x + 10) + '" y="' + (c.y + 38) + '" fill="#cbd5f5" font-size="10">' + esc(c.titre.slice(0, 26)) + '</text></g>').join('') + '</svg>';
};

/* ========================= R1 : RÉSULTATS ET COÛTS ========================= */
ADMIN_PAGES.resultats = function () {
  const r = SIM.r1;
  $('#r1Avert').textContent = r.avertissement;
  $('#r1Comparaison').innerHTML = '<thead><tr><th>Groupe</th><th>Élèves</th><th>Maîtrise avant</th><th>Après</th><th>Gain</th><th>Écart-type</th><th>Marge</th></tr></thead><tbody>' +
    r.comparaison.map((g) => '<tr><td>' + esc(g.groupe) + '</td><td>' + g.n + '</td><td>' + g.avant + ' %</td><td>' + g.apres + ' %</td><td class="font-bold text-amberbrand-400">+' + (g.apres - g.avant) + ' pts</td><td>' + g.ecartType + '</td><td>' + g.ic + '</td></tr>').join('') + '</tbody>';
  const max = Math.max.apply(null, r.comparaison.map((g) => g.apres));
  $('#r1Barres').innerHTML = r.comparaison.map((g) => '<div class="text-xs mb-2"><div class="flex justify-between"><span>' + esc(g.groupe) + '</span><span>' + g.avant + ' % → ' + g.apres + ' %</span></div>' +
    '<div class="w-full h-3 rounded-full bg-slate-800 overflow-hidden relative"><div class="h-full bg-slate-500 absolute" style="width:' + (g.avant / max * 100) + '%"></div><div class="h-full grad-bg opacity-80" style="width:' + (g.apres / max * 100) + '%"></div></div></div>').join('');

  const decisions = {};
  r.decisions.forEach((d) => { decisions[d.fonction] = d.decision; });
  function renderCouts() {
    const n = Number($('#r1Apprenants').value), budget = Number($('#r1Budget').value);
    $('#r1ApprenantsVal').textContent = n.toLocaleString('fr-FR');
    $('#r1BudgetVal').textContent = budget.toLocaleString('fr-FR') + ' FCFA';
    let total = 0, apres = 0;
    $('#r1Couts').innerHTML = '<thead><tr><th>Poste</th><th>Par apprenant / mois</th><th>Total / mois</th><th>Hypothèse</th></tr></thead><tbody>' + r.couts.map((c) => {
      const t = c.parApprenant * n; total += t;
      const dec = r.decisions.find((d) => d.poste === c.poste);
      let facteur = 1;
      if (dec && decisions[dec.fonction] === 'couper') facteur = 0;
      if (dec && decisions[dec.fonction] === 'remplacer') facteur = 1 - (dec.economie || 0);
      apres += t * facteur;
      return '<tr><td>' + esc(c.poste) + '</td><td>' + c.parApprenant + ' FCFA</td><td>' + t.toLocaleString('fr-FR') + ' FCFA</td><td class="text-slate-300">' + esc(c.hypothese) + '</td></tr>';
    }).join('') + '<tr class="font-bold"><td>Total</td><td></td><td>' + total.toLocaleString('fr-FR') + ' FCFA</td><td></td></tr></tbody>';
    $('#r1Apres').innerHTML = 'Avec vos choix : <strong class="text-amberbrand-400">' + Math.round(apres).toLocaleString('fr-FR') + ' FCFA / mois</strong> (au lieu de ' + total.toLocaleString('fr-FR') + ') • ' +
      (apres <= budget ? '<span class="text-emerald-300">dans le budget ✓</span>' : '<span class="text-amber-300">au-dessus du budget de ' + Math.round(apres - budget).toLocaleString('fr-FR') + ' FCFA</span>');
  }
  $('#r1Decisions').innerHTML = '<thead><tr><th>Fonction</th><th>Décision</th><th>Raison</th></tr></thead><tbody>' + r.decisions.map((d, i) =>
    '<tr><td>' + esc(d.fonction) + '</td><td><select class="inp !py-1" data-dec="' + i + '">' + ['garder', 'couper', 'remplacer'].map((o) => '<option' + (o === d.decision ? ' selected' : '') + '>' + o + '</option>').join('') + '</select></td><td class="text-slate-300">' + esc(d.raison) + '</td></tr>').join('') + '</tbody>';
  $$('[data-dec]').forEach((s) => s.addEventListener('change', () => { decisions[r.decisions[Number(s.dataset.dec)].fonction] = s.value; renderCouts(); }));
  $('#r1Apprenants').addEventListener('input', renderCouts);
  $('#r1Budget').addEventListener('input', renderCouts);
  $('#r1Export').addEventListener('click', () => {
    const csv = 'groupe;n;avant;apres;ecart_type\n' + r.comparaison.map((g) => [g.groupe, g.n, g.avant, g.apres, g.ecartType].join(';')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'sarah-r1-exemple.csv'; a.click();
  });
  renderCouts();
};

/* ========================= R2 : ÉQUITÉ ========================= */
ADMIN_PAGES.equite = function () {
  const e = SIM.equite;
  const DIM = { serie: 'Série', langue: 'Langue choisie', lecture: 'Niveau de lecture', equipement: 'Équipement' };
  const IND = [['progression', 'Progression (pts)', false], ['validees', 'Recommandations validées (%)', false], ['refus', 'Recommandations refusées (%)', true], ['pasCompris', '« Je n\'ai pas compris » (%)', true]];
  let dim = 'langue';
  $('#eqDims').innerHTML = Object.keys(DIM).map((k) => '<button type="button" class="pill' + (k === dim ? ' active' : '') + '" data-dim="' + k + '">' + DIM[k] + '</button>').join('');
  function render() {
    $$('[data-dim]').forEach((b) => b.classList.toggle('active', b.dataset.dim === dim));
    const A = e[dim].A, B = e[dim].B;
    $('#eqTitre').textContent = A.label + ' (' + A.n + ' élèves) / ' + B.label + ' (' + B.n + ' élèves)';
    $('#eqBlocs').innerHTML = IND.map(([k, lib, inverse]) => {
      const ecart = A[k] - B[k], alerte = Math.abs(ecart) >= 10 || (k === 'progression' && Math.abs(ecart) >= 5);
      const max = Math.max(A[k], B[k], 1);
      return '<div class="card-in p-3 space-y-1.5' + (alerte ? ' border-amber-400/60' : '') + '"><div class="flex justify-between text-xs font-bold"><span>' + lib + '</span>' +
        '<span class="' + (alerte ? 'text-amber-300' : 'text-slate-300') + '">écart ' + (ecart > 0 ? '+' : '') + ecart + (alerte ? ' ⚠' : '') + '</span></div>' +
        [A, B].map((g, i) => '<div class="text-[11px]"><div class="flex justify-between"><span>' + esc(g.label) + '</span><span>' + g[k] + '</span></div><div class="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ' + (i ? 'bg-tealbrand-400' : 'bg-amberbrand-500') + '" style="width:' + (g[k] / max * 100) + '%"></div></div></div>').join('') +
        (inverse ? '<div class="text-[10px] text-slate-400">Plus bas = mieux</div>' : '') + '</div>';
    }).join('');
    const petit = A.n < 30 || B.n < 30;
    $('#eqPrudence').innerHTML = (petit ? '⚠ Petit groupe (moins de 30 élèves) : un écart peut venir du hasard. ' : '') + 'Un écart n\'est pas une preuve de discrimination : il signale une piste à vérifier (contenu traduit, niveau de lecture, accès au matériel).';
  }
  $$('[data-dim]').forEach((b) => b.addEventListener('click', () => { dim = b.dataset.dim; render(); }));
  $('#eqFausses').textContent = e.faussesAlertes + ' %';
  if (LECTURE) $$('.admin-only').forEach((x) => x.remove());
  render();
};

document.addEventListener('DOMContentLoaded', () => {
  if (!admin) return;
  buildAdminShell();
  if (ADMIN_PAGES[PAGE]) ADMIN_PAGES[PAGE]();
});
