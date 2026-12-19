/* =====================================================================
   SARAH - Espace administrateur (ENTIÈREMENT AJOUTÉ : absent de codeexple)
   A1 accueil (synchro, modèle d'IA, sauvegardes, paramètres)
   A2 comptes, A3 packs de matière, R1 résultats, R2 équité.
   BRANCHÉ SUR L'API (Emmanuelcodeur) : A2 en entier ; dans A1 les compteurs,
   les sauvegardes, l'export et les paramètres. Le modèle d'IA est branché sur
   /api/admin/ia/ (JD). La synchronisation (Sarah) reste simulée (« Simulé »).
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
  /* Seul le choix « Données affichées » reste sur l'appareil ; délai et durée viennent du serveur. */
  try { return Object.assign({ donnees: 'simulees' }, JSON.parse(localStorage.getItem(PARAMS_KEY)) || {}); }
  catch (_) { return { donnees: 'simulees' }; }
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
  const tabs = [['accueil', 'acceuil.html', 'home', 'Accueil'], ['comptes', 'comptes.html', 'users', 'Comptes'], ['packs', 'packs.html', 'book', 'Packs']];
  /* R1 (résultats) et R2 (équité) retirés du menu : encore simulés (partie P2 non faite). */
  const nav = document.createElement('nav');
  nav.className = 'fixed bottom-0 inset-x-0 z-40 backdrop-blur-xl bg-[#030718]/90 border-t border-indigo-400/15 no-print';
  nav.setAttribute('aria-label', 'Navigation administrateur');
  nav.innerHTML = '<div class="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto grid grid-cols-3 px-2 py-1.5">' + tabs.map((t) =>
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

  // Modèle d'IA (interface FournisseurIA : externe / local / aucun), branché sur
  // GET/PUT /api/admin/ia/ et POST /api/admin/ia/tester/ (partie de JD).
  const ETAT_IA = { ok: 'OK', degrade: 'dégradé', hors_service: 'hors service' };
  function appliquerIA(d) {
    localStorage.setItem(IA_MODE_KEY, d.actif); refreshIABanner();
    $('#iaChoix').innerHTML = d.fournisseurs.map((f) => '<label class="radio-row"><input type="radio" name="ia" value="' + f.type + '"' + (f.actif ? ' checked' : '') + '> ' +
      '<span class="flex-1">' + esc(f.nom) + (f.modele ? ' : ' + esc(f.modele) : '') + '</span><span class="text-[11px] ' + (f.etat === 'ok' ? 'text-emerald-300' : 'text-amber-300') + '">' +
      esc(f.type === 'externe' && !f.derniere_verif ? 'non configuré' : ETAT_IA[f.etat] || f.etat) + '</span></label>').join('');
    document.querySelectorAll('input[name="ia"]').forEach((r) => r.addEventListener('change', () => {
      Serveur.put('/api/admin/ia/', { type: r.value }).then((rep) => {
        if (!rep.ok) { showToast(Serveur.erreur(rep, 'Changement refusé.'), 6000); chargerIA(); return; }
        appliquerIA(rep.data);
        showToast(r.value === 'aucun' ? 'Mode sans IA : Sarah n\'utilise que la banque validée.' : 'Modèle d\'IA changé (journalisé).');
      });
    }));
  }
  function chargerIA() {
    Serveur.get('/api/admin/ia/').then((r) => { if (r.ok) appliquerIA(r.data); else $('#iaChoix').innerHTML = '<p class="text-xs text-rose-300">' + esc(Serveur.erreur(r, 'IA indisponible.')) + '</p>'; });
  }
  $('#btnTesterIA').addEventListener('click', () => {
    $('#iaTest').textContent = 'Test en cours…';
    Serveur.post('/api/admin/ia/tester/', {}).then((r) => {
      if (!r.ok) { $('#iaTest').textContent = Serveur.erreur(r, 'Test impossible.'); return; }
      const d = r.data;
      $('#iaTest').textContent = d.type === 'aucun' ? 'Mode sans IA : aucune génération, banque validée uniquement.' :
        d.ok ? '✓ ' + d.nom + (d.modele ? ' (' + d.modele + ')' : '') + ' répond (' + d.duree_ms + ' ms). Une génération prend 1 à 2 min sur ce processeur.' :
          '⚠ ' + d.nom + ' ne répond pas : état « hors service », l\'application continue sans IA.';
      chargerIA();
    });
  });
  chargerIA();

  // Sauvegardes (serveur : JSON vérifié) et export
  async function renderSauvegardes() {
    const r = await Serveur.get('/api/admin/sauvegardes/');
    if (!r.ok) { $('#sauvListe').innerHTML = '<li class="text-rose-300">' + esc(Serveur.erreur(r, 'Liste indisponible.')) + '</li>'; return; }
    $('#sauvListe').innerHTML = r.data.slice(0, 5).map((s) => '<li>' + fmtDate(s.cree_le) + ' • ' + (Math.round(s.taille / 1024 * 10) / 10) + ' Ko • ' +
      (s.verifiee ? '<span class="text-emerald-300">vérifiée ✓</span>' : '<span class="text-amber-300">non vérifiée</span>') + '</li>').join('') || '<li class="text-slate-400">Aucune sauvegarde pour le moment.</li>';
  }
  $('#btnSauver').addEventListener('click', async () => {
    $('#btnSauver').disabled = true;
    const r = await Serveur.post('/api/admin/sauvegardes/');
    $('#btnSauver').disabled = false;
    if (!r.ok) return showToast(Serveur.erreur(r, 'Sauvegarde impossible.'));
    showToast('Sauvegarde créée et vérifiée : ' + r.data.objets + ' objets.');
    renderSauvegardes();
  });
  renderSauvegardes();

  // Paramètres (serveur) ; « Données affichées » reste local
  const err = $('#paramErreur');
  function choisir(sel, valeur) {
    if (!Array.from(sel.options).some((o) => o.value === String(valeur))) sel.add(new Option(valeur + (sel.id === 'paramDelai' ? ' heures' : ' jours'), valeur));
    sel.value = String(valeur);
  }
  Serveur.get('/api/admin/parametres/').then((r) => {
    if (!r.ok) { err.textContent = Serveur.erreur(r, 'Paramètres indisponibles.'); err.classList.remove('hidden'); return; }
    const v = {}; r.data.forEach((x) => { v[x.cle] = x.valeur; });
    choisir($('#paramDelai'), v.delai_validation_h);
    choisir($('#paramConservation'), v.blocage_refus_j);
  });
  $('#paramDonnees').value = p.donnees;
  $('#btnParams').addEventListener('click', async () => {
    err.classList.add('hidden');
    p.donnees = $('#paramDonnees').value; saveParams(p);
    const r = await Serveur.put('/api/admin/parametres/', { delai_validation_h: Number($('#paramDelai').value), blocage_refus_j: Number($('#paramConservation').value) });
    if (!r.ok) { err.textContent = Serveur.erreur(r, 'Enregistrement impossible.'); err.classList.remove('hidden'); return; }
    showToast('Paramètres enregistrés.');
  });

  // Compteurs (serveur)
  Serveur.get('/api/admin/comptes/').then((r) => {
    if (!r.ok) return;
    $('#cntProfs').textContent = r.data.filter((c) => c.role === 'enseignant').length;
    $('#cntEleves').textContent = r.data.filter((c) => c.role === 'eleve').length;
  });
  Serveur.get('/api/admin/classes/').then((r) => { if (r.ok) $('#cntClasses').textContent = r.data.length; });
};

/* ========================= A2 : COMPTES ========================= */
ADMIN_PAGES.comptes = function () {
  let onglet = 'eleves';
  let comptes = [], classes = [];
  const codes = []; // codes créés pendant cette visite : affichés une seule fois, à imprimer
  const STATUT = { actif: 'Actif', en_attente: 'En attente d\'activation', desactive: 'Désactivé' };
  const optionsClasses = () => classes.map((c) => '<option value="' + c.id + '">' + esc(c.nom) + ' (série ' + esc(c.serie) + ', ' + c.effectif + ' élèves)</option>').join('');

  function garderCode(f) {
    codes.push({ nom: f.nom_affichage, identifiant: f.identifiant, classe: f.classe, code: f.code_activation, expire: f.code_expire_le });
    renderCodes();
  }
  function renderCodes() {
    $('#codesSection').style.display = codes.length ? '' : 'none';
    $('#comptesTable').closest('section').classList.toggle('no-print', codes.length > 0);
    $('#codesTable').innerHTML = '<thead><tr><th>Nom</th><th>Identifiant</th><th>Classe</th><th>Code d\'activation</th><th>Valable jusqu\'au</th></tr></thead><tbody>' +
      codes.map((c) => '<tr><td>' + esc(c.nom) + '</td><td>' + esc(c.identifiant) + '</td><td>' + esc(c.classe || '—') + '</td><td><strong class="text-amberbrand-400 text-base">' + esc(c.code) + '</strong></td><td>' + (c.expire ? fmtDate(c.expire) : '') + '</td></tr>').join('') + '</tbody>';
  }

  async function charger() {
    const [r, rc] = await Promise.all([Serveur.get('/api/admin/comptes/'), Serveur.get('/api/admin/classes/')]);
    if (!r.ok) { showToast(Serveur.erreur(r, 'Liste des comptes indisponible.')); return; }
    comptes = r.data; classes = rc.ok ? rc.data : [];
    render();
  }

  function render() {
    $$('[data-onglet]').forEach((b) => b.classList.toggle('active', b.dataset.onglet === onglet));
    const t = $('#comptesTable');
    const actions = (c) => '<td class="whitespace-nowrap"><button type="button" class="pill" data-code="' + c.id + '">Nouveau code</button> ' +
      '<button type="button" class="pill" data-desac="' + c.id + '" data-etat="' + c.statut + '">' + (c.statut === 'desactive' ? 'Réactiver' : 'Désactiver') + '</button></td>';
    const etat = (c) => STATUT[c.statut] + (c.statut === 'en_attente' && c.code_expire_le ? '<br><span class="text-[11px] text-slate-400">code valable jusqu\'au ' + fmtDate(c.code_expire_le) + '</span>' : '');
    if (onglet === 'eleves') {
      t.innerHTML = '<thead><tr><th>Nom</th><th>Matricule</th><th>Classe</th><th>État</th><th></th></tr></thead><tbody>' + comptes.filter((c) => c.role === 'eleve').map((c) =>
        '<tr><td>' + esc(c.nom_affichage) + '</td><td>' + esc(c.identifiant) + '</td><td>' + esc(c.classe ? c.classe + ' (' + c.serie + ')' : '—') + '</td><td>' + etat(c) + '</td>' + actions(c) + '</tr>').join('') + '</tbody>';
    } else if (onglet === 'profs') {
      t.innerHTML = '<thead><tr><th>Nom</th><th>Email</th><th>État</th><th></th></tr></thead><tbody>' + comptes.filter((c) => c.role === 'enseignant').map((c) =>
        '<tr><td>' + esc(c.nom_affichage) + '</td><td>' + esc(c.identifiant) + '</td><td>' + etat(c) + '</td>' + actions(c) + '</tr>').join('') + '</tbody>';
    } else {
      t.innerHTML = '<thead><tr><th>Identifiant</th><th>Note</th></tr></thead><tbody><tr><td>' + esc(admin.identifiant) + ' (vous)</td>' +
        '<td class="text-slate-300">Les comptes administrateurs sont créés sur le serveur (commande createsuperuser) : ils ne se gèrent pas depuis cette page.</td></tr></tbody>';
    }
    if (!t.querySelector('tbody tr')) t.querySelector('tbody').innerHTML = '<tr><td colspan="5" class="text-slate-400">Aucun compte.</td></tr>';
    $$('[data-code]').forEach((b) => b.addEventListener('click', () => {
      const c = comptes.find((x) => x.id === b.dataset.code);
      openModal({ title: 'Nouveau code pour ' + c.nom_affichage + ' ?', confirmLabel: 'Créer le code',
        body: '<p class="text-sm">L\'ancien code et l\'ancien mot de passe ne marcheront plus. Le compte repasse « en attente d\'activation ».</p>',
        onConfirm: () => { Serveur.post('/api/admin/comptes/' + c.id + '/code/').then((r) => {
          if (!r.ok) return showToast(Serveur.erreur(r, 'Opération impossible.'));
          garderCode(r.data); charger(); showToast('Nouveau code : ' + r.data.code_activation);
        }); } });
    }));
    $$('[data-desac]').forEach((b) => b.addEventListener('click', async () => {
      const action = b.dataset.etat === 'desactive' ? 'reactiver' : 'desactiver';
      const r = await Serveur.post('/api/admin/comptes/' + b.dataset.desac + '/' + action + '/');
      if (!r.ok) return showToast(Serveur.erreur(r, 'Opération impossible.'));
      showToast(action === 'desactiver' ? 'Compte désactivé : il ne peut plus se connecter.' : 'Compte réactivé.');
      charger();
    }));
  }
  $$('[data-onglet]').forEach((b) => b.addEventListener('click', () => { onglet = b.dataset.onglet; render(); }));

  /* La fenêtre reste ouverte (onConfirm renvoie false) tant que le serveur n'a pas
     répondu ; en cas d'erreur, le message s'affiche dedans. */
  function messageModal(t) { const e = $('#shModalErr'); e.textContent = t; e.style.display = 'block'; }
  function creer(corps, b, ongletApres) {
    const zone = { set textContent(t) { messageModal(t); } };
    zone.textContent = 'Création en cours…';
    Serveur.post('/api/admin/comptes/', corps).then((r) => {
      if (!r.ok) { zone.textContent = Serveur.erreur(r, 'Création impossible.'); return; }
      closeModal(); garderCode(r.data); onglet = ongletApres; charger();
      showToast('Compte créé. Code d\'activation : ' + r.data.code_activation);
    });
    return false; // fermée par closeModal() après la réponse
  }
  $('#btnCreerProf').addEventListener('click', () => openModal({
    title: 'Créer un compte professeur',
    body: '<input id="cpNom" class="inp" placeholder="Nom complet" /><input id="cpEmail" class="inp" placeholder="Email" />' +
      '<input id="cpClasse" class="inp" placeholder="Nouvelle classe à lui confier (ex : Seconde C3), facultatif" />' +
      '<p class="text-[11px] text-slate-400">La classe est créée en série C, avec le pack de mathématiques. Ensuite, créez ses élèves dans cette classe (+ Élève).</p>' +
      '<p class="text-[11px] text-slate-400">Un code d\'activation est créé. Le professeur choisit son mot de passe à la première connexion (spec PC3).</p>',
    confirmLabel: 'Créer',
    onConfirm: (b) => creer({ role: 'enseignant', nom_affichage: $('#cpNom', b).value.trim(), identifiant: $('#cpEmail', b).value.trim(), nouvelle_classe: $('#cpClasse', b).value.trim() }, b, 'profs')
  }));
  $('#btnCreerEleve').addEventListener('click', () => {
    if (!classes.length) return showToast('Aucune classe sur le serveur : créez d\'abord une classe.');
    openModal({
      title: 'Créer un compte élève',
      body: '<input id="ceNom" class="inp" placeholder="Nom complet" /><input id="ceMat" class="inp" placeholder="Matricule (ex : 26C0101)" />' +
        '<select id="ceClasse" class="inp">' + optionsClasses() + '</select>' +
        '<p class="text-[11px] text-slate-400">Un code d\'activation est créé. L\'élève choisit son mot de passe à la première connexion.</p>',
      confirmLabel: 'Créer',
      onConfirm: (b) => creer({ role: 'eleve', nom_affichage: $('#ceNom', b).value.trim(), identifiant: $('#ceMat', b).value.trim(), classe_id: $('#ceClasse', b).value }, b, 'eleves')
    });
  });
  $('#btnImporter').addEventListener('click', () => {
    if (!classes.length) return showToast('Aucune classe sur le serveur : créez d\'abord une classe.');
    let apercu = null;
    openModal({
      title: 'Importer une liste d\'élèves', wide: true,
      body: '<select id="impClasse" class="inp">' + optionsClasses() + '</select>' +
        '<p class="text-xs text-slate-300">Une ligne par élève : <code>Nom ; Matricule</code> (80 au maximum). Chaque élève reçoit un code d\'activation à imprimer.</p>' +
        '<textarea id="impTexte" class="inp" rows="6" placeholder="Élève simulé 01 ; 26C0101&#10;Élève simulé 02 ; 26C0102"></textarea>' +
        '<div id="impApercu" class="text-xs space-y-1"></div>',
      confirmLabel: 'Vérifier la liste',
      onConfirm: (b) => {
        const corps = { classe_id: $('#impClasse', b).value, csv: $('#impTexte', b).value };
        const zone = $('#impApercu', b);
        const bouton = $('#shModalOk');
        if (!apercu || apercu.csv !== corps.csv || apercu.classe_id !== corps.classe_id) {
          zone.textContent = 'Vérification…';
          Serveur.post('/api/admin/comptes/import/', corps).then((r) => {
            if (!r.ok) { zone.innerHTML = '<p class="text-rose-300">' + esc(Serveur.erreur(r, 'Liste refusée.')) + '</p>'; return; }
            apercu = corps;
            zone.innerHTML = '<p class="text-emerald-300 font-bold">' + r.data.valides.length + ' élève(s) prêts à créer dans ' + esc(r.data.classe) + '.</p>' +
              (r.data.erreurs.length ? '<p class="text-amber-300 font-bold">' + r.data.erreurs.length + ' ligne(s) ignorée(s) :</p>' + r.data.erreurs.map((e) => '<p>Ligne ' + e.ligne + ' : ' + esc(e.motif) + ' <span class="text-slate-400">(' + esc(e.texte) + ')</span></p>').join('') : '') +
              (r.data.valides.length ? '<p>Cliquez à nouveau pour créer les comptes.</p>' : '');
            if (bouton && r.data.valides.length) bouton.textContent = 'Créer les comptes';
          });
          return false;
        }
        zone.textContent = 'Création des comptes…';
        Serveur.post('/api/admin/comptes/import/', Object.assign({ confirmer: true }, corps)).then((r) => {
          if (!r.ok) { zone.innerHTML = '<p class="text-rose-300">' + esc(Serveur.erreur(r, 'Import impossible.')) + '</p>'; return; }
          closeModal(); r.data.crees.forEach(garderCode); onglet = 'eleves'; charger();
          showToast(r.data.crees.length + ' élève(s) importé(s). Leurs codes sont en bas de la page.');
        });
        return false;
      }
    });
  });
  $('#btnImprimerCodes').addEventListener('click', () => {
    if (!codes.length) return showToast('Aucun code à imprimer : les codes ne sont affichés qu\'à leur création (créez un compte ou demandez un nouveau code).');
    window.print();
  });
  charger();
};

/* ========================= A3 : PACKS DE MATIÈRE ========================= */
ADMIN_PAGES.packs = function () {
  /* Packs réels du serveur (GET /api/admin/packs/, partie de Raphaël). */
  const comp = { complet: 'tag-banque', reduit: 'tag-retard', squelette: 'tag-contest' };
  const W = 160, H = 50;
  /* Position des compétences : celle du design si elle existe (SIM.comp), sinon par
     profondeur dans le graphe (une colonne par niveau de prérequis). */
  function positions(comps) {
    const prof = {};
    const calc = (c) => { if (prof[c.code] === undefined) { prof[c.code] = 0; prof[c.code] = Math.max(0, ...c.prerequis.map((p) => calc(comps.find((x) => x.code === p)) + 1)); } return prof[c.code]; };
    comps.forEach(calc);
    const ligne = {};
    const pos = {};
    comps.forEach((c) => {
      const s = typeof SIM !== 'undefined' && SIM.comp(c.code);
      if (s) { pos[c.code] = { x: s.x, y: s.y }; return; }
      const col = prof[c.code]; ligne[col] = (ligne[col] || 0) + 1;
      pos[c.code] = { x: 10 + col * 220, y: 5 + (ligne[col] - 1) * 70 };
    });
    return pos;
  }
  function dessiner(p) {
    if (!p || !p.competences.length) { $('#packGraphe').innerHTML = '<p class="text-xs text-slate-400 p-2">Aucune compétence dans ce pack.</p>'; return; }
    const pos = positions(p.competences);
    const larg = Math.max(...Object.values(pos).map((q) => q.x)) + W + 10, haut = Math.max(...Object.values(pos).map((q) => q.y)) + H + 10;
    $('#packGrapheTitre').textContent = 'Graphe des compétences : ' + p.matiere + ' (série ' + p.serie + ', v' + p.version + ')';
    $('#packGraphe').innerHTML = '<svg viewBox="0 0 ' + larg + ' ' + haut + '" class="graph-svg"><defs><marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7C8BD6"/></marker></defs>' +
      p.competences.map((c) => c.prerequis.map((pr) => { const a = pos[pr], b = pos[c.code]; return '<line x1="' + (a.x + W) + '" y1="' + (a.y + H / 2) + '" x2="' + b.x + '" y2="' + (b.y + H / 2) + '" stroke="#7C8BD6" stroke-width="2" marker-end="url(#fa)"/>'; }).join('')).join('') +
      p.competences.map((c) => { const q = pos[c.code]; return '<g><rect x="' + q.x + '" y="' + q.y + '" width="' + W + '" height="' + H + '" rx="12" fill="rgba(40,55,130,.5)" stroke="#7C8BD6"/><text x="' + (q.x + 10) + '" y="' + (q.y + 22) + '" fill="#fff" font-size="12" font-weight="700">' + esc(c.code) + '</text>' +
        '<text x="' + (q.x + 10) + '" y="' + (q.y + 38) + '" fill="#cbd5f5" font-size="10">' + esc(c.titre.length > 27 ? c.titre.slice(0, 26) + '…' : c.titre) + '</text></g>'; }).join('') + '</svg>';
  }
  Serveur.get('/api/admin/packs/').then((r) => {
    if (!r.ok) { $('#packsListe').innerHTML = '<p class="text-sm text-rose-300">' + esc(Serveur.erreur(r, 'Packs indisponibles.')) + '</p>'; return; }
    const packs = r.data;
    if (!packs.length) { $('#packsListe').innerHTML = '<p class="text-sm text-slate-300">Aucun pack installé. Lancez : <code>python manage.py importer_packs --valide-par &lt;enseignant&gt;</code></p>'; dessiner(null); return; }
    const series = [...new Set(packs.map((p) => p.serie))];
    $('#packsListe').innerHTML = series.map((s) =>
      '<div class="card p-4 space-y-2"><div class="sec-title">Série ' + esc(s) + '</div>' + packs.filter((p) => p.serie === s).map((p) =>
        '<div class="card-in p-3 flex flex-wrap justify-between items-center gap-2"><div><div class="text-sm font-bold">' + esc(p.matiere) + ' <span class="tag ' + comp[p.completude] + '">' + esc(p.completude_libelle) + '</span></div>' +
        '<div class="text-[11px] text-slate-300">v' + esc(p.version) + ' • ' + p.nb_competences + ' compétences • ' + p.nb_exercices + ' exercices validés • langues : ' + esc(p.langues.join(', ')) + '</div></div>' +
        '<div class="flex gap-2"><button type="button" class="btn-outline sm" data-graphe="' + p.id + '">Graphe</button><button type="button" class="btn-outline sm" data-verif="' + p.id + '">Vérifier</button></div></div>').join('') + '</div>').join('');
    $$('[data-graphe]').forEach((b) => b.addEventListener('click', () => dessiner(packs.find((p) => p.id === b.dataset.graphe))));
    $$('[data-verif]').forEach((b) => b.addEventListener('click', () => {
      const p = packs.find((x) => x.id === b.dataset.verif);
      const ok = (t, v, note) => '<div class="flex justify-between text-xs py-1"><span>' + t + '</span><span class="' + (v ? 'text-emerald-300' : 'text-amber-300') + '">' + (v ? '✓ OK' : '⚠ ' + (note || 'à faire')) + '</span></div>';
      openModal({ title: 'Vérification : ' + p.matiere + ' série ' + p.serie + ' v' + p.version, hideConfirm: true, cancelLabel: 'Fermer',
        body: ok('Fichiers conformes aux schémas JSON (vérifié à l\'import)', true) + ok('Graphe sans cycle (vérifié à l\'import)', true) +
          ok('Au moins 3 exercices par compétence', p.nb_competences > 0 && p.nb_exercices >= 3 * p.nb_competences) +
          ok('Explications en langue africaine relues par un locuteur', p.langues.some((l) => l !== 'fr'), 'non : le français est affiché') +
          '<p class="text-[11px] text-slate-400 mt-2">Mise à jour : déposer la nouvelle version dans packs/ puis relancer importer_packs (les progrès des élèves sont conservés).</p>' });
    }));
    dessiner(packs.find((p) => p.completude !== 'squelette' && p.nb_competences) || packs[0]);
  });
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
  const DIM = { langue: 'Langue choisie', lecture: 'Niveau de lecture', equipement: 'Équipement' };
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
