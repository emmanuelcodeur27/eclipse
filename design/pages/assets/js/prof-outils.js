/* =====================================================================
   SARAH - Pages professeur AJOUTÉES (absentes de design/codeexple)
   T2 classe, T4 recommandations, T5 à suivre, T6 groupes,
   T7 modifier une activité, T8 contenus à vérifier, T9 banque,
   T10 graphe des compétences (fenêtre ouverte depuis T2 et T4).
   Se charge APRÈS prof.js : ajoute des entrées à PROF_PAGES.
   Données : demo-data.js (toutes simulées, étiquette « Simulé »).
   Les décisions du professeur sont gardées dans localStorage
   (clé sarah_prof_etat_v1) ; dans l'application finale elles partent
   dans la file de synchronisation (POST /api/sync, version + UUID).
   ===================================================================== */

const ETAT_KEY = 'sarah_prof_etat_v1';
function loadEtat() {
  try { return Object.assign({ recos: {}, contenus: {}, groupes: null, banqueAjouts: [], suivis: {} }, JSON.parse(localStorage.getItem(ETAT_KEY)) || {}); }
  catch (_) { return { recos: {}, contenus: {}, groupes: null, banqueAjouts: [], suivis: {} }; }
}
function saveEtat(e) { localStorage.setItem(ETAT_KEY, JSON.stringify(e)); }

const ORIGINE_TAG = {
  ia: '<span class="tag tag-ia">Généré par IA</span>',
  banque: '<span class="tag tag-banque">Banque validée</span>',
  prof: '<span class="tag tag-prof">Rédigé par un enseignant</span>'
};
function niveauHTML(p) { const n = SIM.niveau(p); return '<span class="m-level m-' + n + '">' + SIM.niveauMot[n] + '</span>'; }
function confHTML(c) { return '<span class="conf" data-level="' + c + '" title="' + esc(SIM.confPhrase[c]) + '">Confiance : ' + SIM.confMot[c] + ' <span class="conf-bar"><span></span><span></span><span></span></span></span>'; }
function moyenneComp(code) { const l = SIM.classe.eleves; return Math.round(l.reduce((n, e) => n + e.maitrise[code], 0) / l.length); }

/* ========================= T10 : GRAPHE DES COMPÉTENCES ========================= */
function grapheSVG(selected) {
  const W = 160, H = 56;
  const couleur = { revoir: ['rgba(234,88,12,.35)', '#fb923c'], encours: ['rgba(245,158,11,.28)', '#fbbf24'], maitrise: ['rgba(16,185,129,.3)', '#34d399'] };
  const edges = SIM.prerequis.map(([c, p]) => {
    const a = SIM.comp(p), b = SIM.comp(c);
    return '<line x1="' + (a.x + W) + '" y1="' + (a.y + H / 2) + '" x2="' + b.x + '" y2="' + (b.y + H / 2) + '" stroke="#7C8BD6" stroke-width="2" marker-end="url(#fl)"/>';
  }).join('');
  const nodes = SIM.competences.map((c) => {
    const m = moyenneComp(c.code), col = couleur[SIM.niveau(m)];
    return '<g class="graph-node' + (c.code === selected ? ' selected' : '') + '" data-code="' + c.code + '" tabindex="0">' +
      '<rect x="' + c.x + '" y="' + c.y + '" width="' + W + '" height="' + H + '" rx="12" fill="' + col[0] + '" stroke="' + col[1] + '"/>' +
      '<text x="' + (c.x + 10) + '" y="' + (c.y + 22) + '" fill="#fff" font-size="12" font-weight="700">' + c.code + ' • ' + m + '%</text>' +
      '<text x="' + (c.x + 10) + '" y="' + (c.y + 40) + '" fill="#cbd5f5" font-size="10">' + esc(c.titre.length > 26 ? c.titre.slice(0, 25) + '…' : c.titre) + '</text></g>';
  }).join('');
  return '<svg viewBox="0 0 ' + SIM.graphe.largeur + ' ' + SIM.graphe.hauteur + '" class="graph-svg" role="img" aria-label="Graphe des compétences et prérequis">' +
    '<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#7C8BD6"/></marker></defs>' + edges + nodes + '</svg>';
}
function openGraphe(selected) {
  openModal({
    title: 'Graphe des compétences (T10)', wide: true, hideConfirm: true, cancelLabel: 'Fermer',
    body: '<p class="muted text-xs">Une flèche va du prérequis vers la compétence qui en dépend. Couleur = maîtrise moyenne de la classe.' + (SIM.classe.eleves.some((e) => String(e.id).startsWith('sim')) ? ' <span class="tag tag-simule">Simulé</span>' : ' (calculée par le serveur)') + '</p>' +
      '<div class="card-in p-2 overflow-x-auto">' + grapheSVG(selected) + '</div><div id="grapheDetail" class="card-in p-3 text-xs"></div>'
  });
  const detail = (code) => {
    const c = SIM.comp(code), m = moyenneComp(code);
    const nbRevoir = SIM.classe.eleves.filter((e) => e.maitrise[code] < 50).length;
    $('#grapheDetail').innerHTML = '<div class="font-bold text-sm mb-1">' + esc(c.titre) + ' ' + niveauHTML(m) + '</div>' +
      '<div>Prérequis : ' + (SIM.prerequisDe(code).map((p) => esc(SIM.comp(p).titre)).join(', ') || 'aucun') + '</div>' +
      '<div>Débloque : ' + (SIM.dependantsDe(code).map((p) => esc(SIM.comp(p).titre)).join(', ') || 'rien') + '</div>' +
      '<div class="mt-1">' + nbRevoir + ' élève(s) à revoir sur cette compétence.</div>';
    $$('#shModalBody .graph-node').forEach((g) => g.classList.toggle('selected', g.dataset.code === code));
  };
  $$('#shModalBody .graph-node').forEach((g) => {
    g.addEventListener('click', () => detail(g.dataset.code));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') detail(g.dataset.code); });
  });
  detail(selected || SIM.competences[0].code);
}

/* ========================= T2 : TABLEAU DE BORD DE LA CLASSE ========================= */
/* T2 branché sur le serveur : GET /api/classes/ puis /api/classes/<id>/maitrises/
   (maîtrise calculée par le moteur BKT à partir des vraies réponses). Les élèves
   simulés de la maquette ne sont plus affichés. */
PROF_PAGES.classe = function () {
  $('#classeTitre').textContent = 'Chargement…';
  Serveur.get('/api/classes/').then((r) => {
    const c = r.ok && r.data[0];
    if (!c) { $('#classeTitre').textContent = r.ok ? 'Aucune classe ne vous est affectée.' : Serveur.erreur(r, 'Classe indisponible.'); return; }
    return Serveur.get('/api/classes/' + c.id + '/maitrises/').then((m) => {
      if (!m.ok) { $('#classeTitre').textContent = Serveur.erreur(m, 'Classe indisponible.'); return; }
      SIM.classe = { nom: m.data.classe.nom, serie: m.data.classe.serie, matiere: m.data.classe.matiere,
        effectif: m.data.eleves.length, eleves: m.data.eleves };
      tableauClasse();
    });
  });
};
function tableauClasse() {
  const classe = SIM.classe;
  let tri = null, sens = 1, seulementRevoir = false;
  $('#classeTitre').textContent = classe.nom + ' • Série ' + classe.serie + ' • ' + classe.matiere;
  $('#classeEffectif').textContent = classe.effectif + ' élèves';
  // Compteurs par compétence
  $('#classeCompteurs').innerHTML = SIM.competences.map((c) => {
    const n = classe.eleves.filter((e) => e.maitrise[c.code] < 50).length;
    return '<button type="button" class="card-in p-3 text-left" data-graphe="' + c.code + '"><div class="text-[11px] text-slate-300">' + esc(c.titre) + '</div>' +
      '<div class="text-lg font-extrabold mt-0.5">' + n + ' <span class="text-xs font-semibold text-slate-300">à revoir</span></div>' + niveauHTML(moyenneComp(c.code)) + '</button>';
  }).join('');
  $$('[data-graphe]').forEach((b) => b.addEventListener('click', () => openGraphe(b.dataset.graphe)));
  function render() {
    let rows = classe.eleves.slice();
    if (seulementRevoir) rows = rows.filter((e) => SIM.competences.some((c) => e.maitrise[c.code] < 50));
    if (tri) rows.sort((a, b) => (tri === 'nom' ? a.nom.localeCompare(b.nom) : a.maitrise[tri] - b.maitrise[tri]) * sens);
    const sym = { revoir: '✗', encours: '◐', maitrise: '✓' };
    $('#heatmap').innerHTML =
      '<thead><tr><th data-tri="nom">Élève ' + (tri === 'nom' ? (sens > 0 ? '▲' : '▼') : '') + '</th>' +
      SIM.competences.map((c) => '<th data-tri="' + c.code + '" title="' + esc(c.titre) + '">' + c.code + ' ' + (tri === c.code ? (sens > 0 ? '▲' : '▼') : '') + '</th>').join('') + '<th>Dernière activité</th></tr></thead>' +
      '<tbody>' + rows.map((e) => '<tr><th data-eleve="' + e.id + '">' + esc(e.nom) + '</th>' +
        SIM.competences.map((c) => { const p = e.maitrise[c.code], n = SIM.niveau(p); return '<td><span class="hm-cell hm-' + n + '" title="' + SIM.niveauMot[n] + ' (' + p + '%)">' + sym[n] + '</span></td>'; }).join('') +
        '<td class="text-slate-300">' + (e.derniere == null ? 'jamais' : e.derniere === 0 ? 'aujourd\'hui' : 'il y a ' + e.derniere + ' j') + '</td></tr>').join('') + '</tbody>';
    $$('#heatmap [data-tri]').forEach((th) => th.addEventListener('click', () => { if (tri === th.dataset.tri) sens = -sens; else { tri = th.dataset.tri; sens = 1; } render(); }));
    $$('#heatmap [data-eleve]').forEach((th) => th.addEventListener('click', () => {
      const e = classe.eleves.find((x) => x.id === th.dataset.eleve);
      openModal({
        title: e.nom, hideConfirm: true, cancelLabel: 'Fermer',
        body: SIM.competences.map((c) => '<div class="flex justify-between items-center gap-2 text-xs py-1"><span>' + esc(c.titre) + '</span>' + niveauHTML(e.maitrise[c.code]) + '</div>').join('') +
          '<p class="muted text-xs mt-2">Maîtrise calculée par le serveur à partir des réponses de l\'élève (0 % = pas encore travaillé).</p>'
      });
    }));
  }
  $('#filtreRevoir').addEventListener('change', (e) => { seulementRevoir = e.target.checked; render(); });
  $('#btnGraphe').addEventListener('click', () => openGraphe());
  $('#btnImprimer').addEventListener('click', () => window.print());
  render();
};

/* ========================= T4 : RECOMMANDATIONS À TRAITER ========================= */
/* T4 branché sur le serveur : une recommandation par élève dont le moteur (BKT + graphe des
   prérequis) a trouvé une lacune, à partir de ses VRAIES réponses. Les recommandations
   simulées de la maquette ne sont plus affichées. La décision du prof reste enregistrée
   sur cet appareil (l'envoi au serveur n'est pas encore fait). */
function recosServeur() {
  return Serveur.get('/api/classes/').then((r) => {
    const c = r.ok && r.data[0];
    if (!c) return null;
    return Promise.all([Serveur.get('/api/classes/' + c.id + '/maitrises/'), Serveur.get('/api/contenus/?statut=valide')]).then(([m, b]) => {
      if (!m.ok) return null;
      const banque = b.ok ? b.data.filter((x) => x.type === 'exercice') : [];
      const titreDe = (code) => { const x = m.data.competences.find((k) => k.code === code); return x ? x.titre : code; };
      return m.data.eleves.filter((e) => e.lacune && e.lacune.competence).map((e) => {
        const code = e.lacune.competence, p = e.maitrise[code], n = (e.nb_reponses || {})[code] || 0;
        const dep = SIM.dependantsDe(code).map((x) => titreDe(x));
        const exos = banque.filter((x) => x.competence === code).slice(0, 4)
          .map((x) => ({ titre: (x.contenu && (x.contenu.question || x.contenu.titre)) || 'Exercice ' + code, origine: x.source === 'ia' ? 'ia' : 'banque', modele: x.modele }));
        return { id: 'srv-' + e.id + '-' + code, eleve: e.nom, comp: code, statut: 'en_attente', reelle: true, version: 1,
          urgence: p < 25 ? 'élevée' : p < 40 ? 'moyenne' : 'faible',
          confiance: e.lacune.confiance >= 0.75 ? 3 : e.lacune.confiance >= 0.5 ? 2 : 1,
          proposition: 'Donner ' + Math.max(exos.length, 1) + ' exercices sur « ' + titreDe(code) + ' ».',
          pourquoi: [(e.lacune.facteurs && e.lacune.facteurs.raison) || 'Lacune trouvée par le moteur',
            'Maîtrise ' + p + ' % après ' + n + ' réponse' + (n > 1 ? 's' : '') + ' (calcul du serveur)'].concat(dep.length ? ['Bloque « ' + dep.join(' », « ') + ' », qui en dépendent'] : []),
          exercices: exos };
      });
    });
  });
}
PROF_PAGES.recommandations = function () {
  recosServeur().then((l) => {
    if (l) { SIM.recommandations = l; try { sessionStorage.setItem('sarah_recos', JSON.stringify(l)); } catch (_) {} }
    afficherRecos();
  });
};
function afficherRecos() {
  const etat = loadEtat();
  db = loadDB();
  // Contestations réelles envoyées par les élèves (E3 / E4) ajoutées à la liste
  const contest = db.contestations.filter((c) => c.statut === 'ouverte').map((c) => ({
    id: c.id, eleve: c.eleve, comp: 'VE4', statut: 'contestation', urgence: 'moyenne', confiance: 1, version: c.version || 1, motifContestation: c.motif, reelle: true,
    proposition: 'L\'élève conteste : ' + c.cible, pourquoi: ['Contestation envoyée depuis l\'appareil de l\'élève'], exercices: []
  }));
  const liste = SIM.recommandations.concat(contest);
  let actif = liste[0] ? liste[0].id : null;
  let filtre = 'a_traiter';
  const statutDe = (r) => (etat.recos[r.id] && etat.recos[r.id].statut) || r.statut;
  const libStatut = { en_attente: 'En attente', contestation: 'Contestation', validee: 'Validée', refusee: 'Refusée', reportee: 'Reportée', modifiee: 'Modifiée' };

  function renderListe() {
    const vis = liste.filter((r) => filtre === 'tout' || ['en_attente', 'contestation'].indexOf(statutDe(r)) !== -1);
    $('#recoCompteur').textContent = liste.filter((r) => ['en_attente', 'contestation'].indexOf(statutDe(r)) !== -1).length + ' à traiter';
    $('#recoListe').innerHTML = vis.map((r) =>
      '<button type="button" data-reco="' + r.id + '" class="list-item card-in w-full text-left p-3 ' + (r.id === actif ? 'active' : '') + '">' +
      '<div class="flex justify-between gap-2"><span class="text-sm font-bold">' + esc(r.eleve) + '</span><span class="text-[11px] text-slate-300">' + libStatut[statutDe(r)] + '</span></div>' +
      '<div class="text-xs text-slate-300 mt-0.5">' + esc(SIM.comp(r.comp).titre) + ' • urgence ' + r.urgence + '</div>' +
      '<div class="flex flex-wrap gap-1 mt-1.5">' + (r.delaiDepasse ? '<span class="tag tag-retard">Délai dépassé</span>' : '') + (statutDe(r) === 'contestation' ? '<span class="tag tag-contest">Contestée</span>' : '') + (r.reelle ? '' : '<span class="tag tag-simule">Simulé</span>') + '</div></button>'
    ).join('') || '<div class="card-in p-4 text-xs text-slate-300 text-center">Rien à traiter. Bravo !</div>';
    $$('[data-reco]').forEach((b) => b.addEventListener('click', () => { actif = b.dataset.reco; renderListe(); renderDetail(); }));
  }
  function decider(r, statut, extra) {
    etat.recos[r.id] = Object.assign({ statut: statut, version: r.version + 1, date: Date.now() }, extra || {});
    saveEtat(etat);
    if (r.reelle) mutate((d) => { const c = d.contestations.find((x) => x.id === r.id); if (c) { c.statut = 'traitee'; c.decision = statut; } });
    renderListe(); renderDetail();
  }
  function renderDetail() {
    const r = liste.find((x) => x.id === actif);
    const box = $('#recoDetail');
    if (!r) { box.innerHTML = '<p class="text-xs text-slate-300">Choisissez une recommandation dans la liste.</p>'; return; }
    const st = statutDe(r);
    const sansIA = iaMode() === 'aucun';
    const exos = r.exercices.filter((x) => !(sansIA && x.origine === 'ia'));
    box.innerHTML =
      '<div class="flex flex-wrap items-center justify-between gap-2"><div><div class="text-xs text-tealbrand-400 font-semibold uppercase">Recommandation • v' + r.version + '</div>' +
      '<h2 class="text-lg font-extrabold">' + esc(r.eleve) + '</h2><div class="text-xs text-slate-300">' + esc(SIM.comp(r.comp).titre) + '</div></div>' + confHTML(r.confiance) + '</div>' +
      (r.delaiDepasse ? '<div class="card-in p-3 text-xs border-amber-400/50"><span class="tag tag-retard">Délai dépassé</span> Pas de réponse depuis plus de 24 h. L\'élève continue avec des exercices de révision de la banque validée en attendant (règle A1).</div>' : '') +
      (st === 'contestation' ? '<div class="card-in p-3 text-xs"><span class="tag tag-contest">Contestation de l\'élève</span> Motif : « ' + esc(r.motifContestation) + ' ». Vous décidez : maintenir ou corriger le diagnostic.</div>' : '') +
      '<div class="card-in p-3"><div class="sec-title mb-1">Ce que Sarah propose</div><p class="text-sm">' + esc(r.proposition) + '</p></div>' +
      '<div class="card-in p-3"><div class="sec-title mb-1">Pourquoi</div><ul class="text-xs space-y-1 list-disc pl-4">' + r.pourquoi.map((p) => '<li>' + esc(p) + '</li>').join('') + '</ul>' +
      '<button type="button" id="btnVoirGraphe" class="text-xs text-tealbrand-400 font-semibold mt-2">Voir sur le graphe des compétences →</button></div>' +
      (r.exercices.length ? '<div class="card-in p-3"><div class="sec-title mb-1">Exercices proposés</div>' + exos.map((x) => '<div class="flex justify-between items-center gap-2 text-xs py-1"><span>' + esc(x.titre) + '</span>' + ORIGINE_TAG[x.origine] + (x.modele ? ' <span class="text-[10px] text-slate-400">' + esc(x.modele) + '</span>' : '') + '</div>').join('') +
        (sansIA && exos.length < r.exercices.length ? '<p class="text-[11px] text-slate-400 mt-1">Mode sans IA : les exercices générés sont masqués.</p>' : '') + '</div>' : '') +
      (['en_attente', 'contestation'].indexOf(st) !== -1 ?
        '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' +
        (st === 'contestation' ? '<button type="button" class="btn-grad sm" data-act="maintenir">Maintenir</button><button type="button" class="btn-outline sm" data-act="corriger">Corriger le diagnostic</button>'
          : '<button type="button" class="btn-grad sm" data-act="valider">Valider</button><a href="modifier-activite.html?reco=' + r.id + '" class="btn-outline sm">Modifier</a>') +
        '<button type="button" class="btn-outline sm" data-act="refuser">Refuser</button><button type="button" class="btn-outline sm" data-act="reporter">Reporter</button></div>' +
        '<button type="button" class="text-[11px] text-slate-400 underline" data-act="conflit">Démo : simuler une validation au même moment par un collègue (conflit 409)</button>'
        : '<div class="card-in p-3 text-xs">Décision : <strong>' + libStatut[st] + '</strong>' + (etat.recos[r.id] && etat.recos[r.id].motif ? ' • motif : ' + esc(etat.recos[r.id].motif) : '') + ' • version ' + (etat.recos[r.id] ? etat.recos[r.id].version : r.version) +
          ' <button type="button" class="text-amberbrand-400 font-semibold ml-2" data-act="annuler">Annuler</button></div>');
    $('#btnVoirGraphe').addEventListener('click', () => openGraphe(r.comp));
    const on = (act, fn) => { const b = $('[data-act="' + act + '"]', box); if (b) b.addEventListener('click', fn); };
    on('valider', () => { decider(r, 'validee'); showToast('Validée. L\'élève recevra les exercices à la prochaine synchronisation.'); });
    on('maintenir', () => { decider(r, 'validee', { motif: 'Diagnostic maintenu' }); showToast('Diagnostic maintenu. L\'élève est prévenu.'); });
    on('corriger', () => { decider(r, 'refusee', { motif: 'Diagnostic corrigé après contestation' }); showToast('Diagnostic corrigé. Sarah refera une proposition.'); });
    on('refuser', () => openModal({
      title: 'Refuser la recommandation',
      body: '<p class="muted text-xs">Le motif aide Sarah à mieux proposer (il est compté dans les résultats R2).</p>' +
        ['Diagnostic faux', 'Exercices inadaptés', 'Je connais une autre cause', 'Autre'].map((m, i) => '<label class="radio-row"><input type="radio" name="mr" value="' + m + '"' + (i === 0 ? ' checked' : '') + '> ' + m + '</label>').join('') +
        '<textarea id="mrTexte" class="inp" rows="2" placeholder="Précision (facultatif)"></textarea>',
      confirmLabel: 'Refuser',
      onConfirm: (b) => { decider(r, 'refusee', { motif: $('input[name="mr"]:checked', b).value + ($('#mrTexte', b).value ? ' : ' + $('#mrTexte', b).value : '') }); showToast('Recommandation refusée.'); }
    }));
    on('reporter', () => { decider(r, 'reportee'); showToast('Reportée à demain. L\'élève continue en révision.'); });
    on('annuler', () => { delete etat.recos[r.id]; saveEtat(etat); renderListe(); renderDetail(); });
    on('conflit', () => openConflict({
      objet: 'cette recommandation',
      mine: { label: 'Ma version (v' + (r.version + 1) + ')', lignes: ['Statut : validée', 'Exercices : ' + r.exercices.length, 'Par : vous, sur cet appareil'] },
      theirs: { label: 'Autre version (v' + (r.version + 1) + ')', lignes: ['Statut : modifiée', 'Exercices : 2 (un retiré)', 'Par : un collègue, autre appareil'] },
      onChoice: (c) => { decider(r, c === 'sienne' ? 'modifiee' : 'validee', { motif: c === 'fusion' ? 'Fusion manuelle' : null }); showToast('Conflit résolu : ' + (c === 'mienne' ? 'votre version gardée.' : c === 'sienne' ? 'version du collègue gardée.' : 'fusion à terminer dans « Modifier ».')); }
    }));
  }
  $$('[data-filtre-reco]').forEach((p) => p.addEventListener('click', () => {
    filtre = p.dataset.filtreReco; $$('[data-filtre-reco]').forEach((x) => x.classList.toggle('active', x === p)); renderListe();
  }));
  renderListe(); renderDetail();
};

/* ========================= T5 : ÉLÈVES À SUIVRE ========================= */
PROF_PAGES['a-suivre'] = function () {
  const etat = loadEtat();
  db = loadDB();
  const reels = db.signaux.map((s) => ({ id: s.id, eleve: s.eleve, risque: s.type === 'difficulte_persistante' ? 'élevé' : 'moyen', confiance: 1,
    signaux: [s.type === 'pas_compris' ? '« Je n\'ai pas compris » sur ' + (SIM.comp(s.comp) || {}).titre : '3 échecs de suite sur ' + (SIM.comp(s.comp) || {}).titre], action: 'Échange de 5 minutes', reel: true }));
  const liste = reels; // seulement les vrais signaux (les élèves simulés de la maquette sont retirés)
  const a = SIM.alerteEquite;
  $('#alerteEquite').hidden = true; // analyse d'équité encore simulée (P2) : masquée
  if (false) $('#alerteEquite').innerHTML = '<div class="flex items-start gap-3"><span class="text-amberbrand-400">' + icon('warn', 'w-5 h-5') + '</span><div class="text-xs">' +
    '<div class="font-bold text-sm text-amberbrand-300">Écart possible entre groupes <span class="tag tag-simule">Simulé</span></div>' +
    'Les ' + esc(a.profilA) + ' ont ' + a.ecart + ' points de moins en ' + esc(a.indicateur) + ' que les ' + esc(a.profilB) + '. Ce n\'est pas une preuve : à vérifier. ' +
    '<a href="../administrateur/equite.html?lecture=1" class="text-tealbrand-400 font-semibold">Voir l\'analyse d\'équité →</a></div></div>';
  function render() {
    $('#suivreListe').innerHTML = liste.map((s) => {
      const traite = etat.suivis[s.id];
      return '<div class="card-in p-4 space-y-2' + (traite ? ' opacity-60' : '') + '"><div class="flex flex-wrap justify-between gap-2"><div><div class="text-sm font-bold">' + esc(s.eleve) + '</div>' +
        '<div class="text-xs text-slate-300">Risque ' + s.risque + '</div></div>' + confHTML(s.confiance) + '</div>' +
        '<ul class="text-xs list-disc pl-4">' + s.signaux.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        '<div class="text-xs">Action proposée : <strong>' + esc(s.action) + '</strong> ' + (s.reel ? '' : '<span class="tag tag-simule">Simulé</span>') + '</div>' +
        '<div class="flex flex-wrap gap-2">' + (traite ? '<span class="text-xs text-emerald-300">✓ ' + esc(traite) + '</span>' :
          '<button type="button" class="btn-grad sm" data-suivi="' + s.id + '" data-v="Action planifiée">Planifier l\'action</button><button type="button" class="btn-outline sm" data-suivi="' + s.id + '" data-v="Fausse alerte">Fausse alerte</button><button type="button" class="btn-outline sm" data-suivi="' + s.id + '" data-v="Déjà géré en classe">Déjà géré</button>') + '</div></div>';
    }).join('');
    $$('[data-suivi]').forEach((b) => b.addEventListener('click', () => { etat.suivis[b.dataset.suivi] = b.dataset.v; saveEtat(etat); render(); showToast(b.dataset.v + ' (compté dans les fausses alertes R2 si besoin).'); }));
  }
  render();
};

/* ========================= T6 : GROUPES ET ACTIVITÉS ========================= */
PROF_PAGES.groupes = function () {
  const etat = loadEtat();
  const comp = param('comp');
  // Proposition automatique : un groupe par compétence-lacune (la plus faible de chaque élève)
  function proposer() {
    const g = {};
    SIM.classe.eleves.forEach((e) => {
      const faibles = SIM.competences.filter((c) => e.maitrise[c.code] < 50);
      const code = faibles.length ? faibles[0].code : 'OK';
      (g[code] = g[code] || []).push(e.id);
    });
    return g;
  }
  let groupes = etat.groupes || proposer();
  const nom = (id) => SIM.classe.eleves.find((e) => e.id === id).nom.replace('Élève simulé ', 'É.');
  function render() {
    $('#groupesZone').innerHTML = Object.keys(groupes).map((code) => {
      const titre = code === 'OK' ? 'Approfondissement (aucune lacune)' : SIM.comp(code).titre;
      return '<div class="card p-4 space-y-2' + (comp === code ? ' border-amberbrand-500' : '') + '"><div class="flex justify-between gap-2"><div class="text-sm font-bold">' + esc(titre) + '</div><span class="text-xs text-slate-300">' + groupes[code].length + ' élèves</span></div>' +
        '<div class="drop-zone card-in p-2" data-groupe="' + code + '">' + groupes[code].map((id) => '<span class="chip" draggable="true" data-chip="' + id + '">' + esc(nom(id)) + '</span>').join('') + '</div>' +
        '<div class="text-xs" data-activite="' + code + '"></div></div>';
    }).join('');
    $$('[data-chip]').forEach((c) => c.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/plain', c.dataset.chip)));
    $$('[data-groupe]').forEach((z) => {
      z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
      z.addEventListener('dragleave', () => z.classList.remove('over'));
      z.addEventListener('drop', (e) => {
        e.preventDefault(); z.classList.remove('over');
        const id = e.dataTransfer.getData('text/plain');
        Object.keys(groupes).forEach((k) => { groupes[k] = groupes[k].filter((x) => x !== id); });
        groupes[z.dataset.groupe].push(id);
        etat.groupes = groupes; saveEtat(etat); render();
      });
    });
  }
  $('#btnGenerer').addEventListener('click', () => {
    const sansIA = iaMode() === 'aucun';
    Object.keys(groupes).forEach((code) => {
      const el = $('[data-activite="' + code + '"]');
      const exos = SIM.banque.filter((b) => b.comp === code && b.statut === 'validé').map((b) => b.titre);
      el.innerHTML = '<div class="sec-title mt-1">Activité proposée</div>' + (exos.length ? exos.map((t) => '<div>• ' + esc(t) + ' ' + ORIGINE_TAG.banque + '</div>').join('') : '<div class="text-slate-300">Exercices d\'approfondissement de la banque</div>') +
        (sansIA ? '' : '<div>• Exercice complémentaire ' + ORIGINE_TAG.ia + ' <span class="text-[10px] text-slate-400">à vérifier (T8)</span></div>') +
        '<a href="modifier-activite.html?groupe=' + code + '" class="text-amberbrand-400 font-semibold">Modifier l\'activité →</a>';
    });
    showToast('Activités générées' + (sansIA ? ' (banque validée uniquement).' : '.'));
  });
  $('#btnReproposer').addEventListener('click', () => { groupes = proposer(); etat.groupes = null; saveEtat(etat); render(); showToast('Groupes recalculés.'); });
  $('#btnImprimerFiches').addEventListener('click', () => {
    $('#ficheImpression').innerHTML = Object.keys(groupes).map((code) => '<div class="print-sheet"><h2>' + esc(code === 'OK' ? 'Approfondissement' : SIM.comp(code).titre) + '</h2><p>' + groupes[code].map(nom).join(', ') + '</p>' +
      '<ol>' + SIM.banque.filter((b) => b.comp === code).map((b) => '<li>' + esc(b.titre) + '</li>').join('') + '</ol></div>').join('');
    window.print();
  });
  render();
};

/* ========================= T7 : MODIFIER UNE ACTIVITÉ ========================= */
PROF_PAGES['modifier-activite'] = function () {
  const recoId = param('reco'), groupe = param('groupe');
  try { const l = JSON.parse(sessionStorage.getItem('sarah_recos') || 'null'); if (l) SIM.recommandations = l; } catch (_) {}
  const r = SIM.recommandations.find((x) => x.id === recoId);
  const code = r ? r.comp : groupe && groupe !== 'OK' ? groupe : 'VE4';
  let exos = r ? r.exercices.slice() : SIM.banque.filter((b) => b.comp === code).map((b) => ({ titre: b.titre, origine: 'banque' }));
  $('#actCible').textContent = (r ? r.eleve + ' • ' : groupe ? 'Groupe • ' : '') + SIM.comp(code).titre;
  $('#actConsigne').value = r ? r.proposition : 'Faire les exercices dans l\'ordre, sans calculatrice.';
  function render() {
    $('#actExos').innerHTML = exos.map((x, i) => '<div class="card-in p-2.5 flex justify-between items-center gap-2 text-xs"><span>' + (i + 1) + '. ' + esc(x.titre) + ' ' + ORIGINE_TAG[x.origine] + '</span>' +
      '<span class="flex gap-1"><button type="button" class="pill" data-up="' + i + '" aria-label="Monter">↑</button><button type="button" class="pill" data-del="' + i + '" aria-label="Retirer">✕</button></span></div>').join('') || '<p class="text-xs text-slate-300">Aucun exercice.</p>';
    $$('[data-del]').forEach((b) => b.addEventListener('click', () => { exos.splice(Number(b.dataset.del), 1); render(); }));
    $$('[data-up]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.up); if (i > 0) { const t = exos[i]; exos[i] = exos[i - 1]; exos[i - 1] = t; render(); } }));
    const dispo = SIM.banque.filter((b) => b.statut === 'validé' && !exos.some((x) => x.titre === b.titre));
    $('#actAjout').innerHTML = '<option value="">+ Ajouter depuis la banque validée…</option>' + dispo.map((b) => '<option>' + esc(b.titre) + '</option>').join('');
  }
  $('#actAjout').addEventListener('change', (e) => { if (e.target.value) { exos.push({ titre: e.target.value, origine: 'banque' }); render(); } });
  $('#actRediger').addEventListener('click', () => openModal({
    title: 'Rédiger un exercice', body: '<textarea id="nvExo" class="inp" rows="3" placeholder="Énoncé de l\'exercice"></textarea>',
    confirmLabel: 'Ajouter', onConfirm: (b) => { const t = $('#nvExo', b).value.trim(); if (!t) return 'Écrivez un énoncé.'; exos.push({ titre: t, origine: 'prof' }); render(); }
  }));
  $('#actEnregistrer').addEventListener('click', () => {
    if (!exos.length) { showToast('Gardez au moins un exercice.'); return; }
    if (r) { const etat = loadEtat(); etat.recos[r.id] = { statut: 'modifiee', version: r.version + 1, date: Date.now(), motif: 'Activité modifiée (' + exos.length + ' exercices)' }; saveEtat(etat); }
    showToast('Activité enregistrée (nouvelle version). Envoi à la prochaine synchronisation.');
    setTimeout(() => { location.href = r ? 'recommandations.html' : 'classe.html'; }, 900);
  });
  render();
};

/* ========================= T8 : CONTENUS À VÉRIFIER ========================= */
/* Branché sur GET /api/contenus/ et POST /api/contenus/<id>/decision/ (partie de Raphaël).
   Seuls les packs que le prof enseigne. Chaque décision porte la version lue : si un autre
   enseignant a décidé entre-temps, le serveur répond 409 et rien n'est écrasé. */
function affirmationsDe(c) {
  if (c.contenu.affirmations) return c.contenu.affirmations;
  if (c.type === 'exercice') return [{ texte: c.contenu.question + ' Réponse attendue : ' + ((c.reponse_attendue || {}).texte || '?') + '.', source: null }];
  return [{ texte: c.contenu.texte || c.contenu.definition || '', source: null }];
}
PROF_PAGES['contenus-a-verifier'] = function () {
  let liste = [], actif = null;
  const decisions = {}; // décisions prises pendant cette visite (id -> fiche renvoyée par le serveur)
  const sansSource = (c) => affirmationsDe(c).some((a) => !a.source && !a.neutre && !a.terme);
  /* L'IA propose un exercice (POST /api/contenus/generer/, partie de JD). Il arrive en
     brouillon, vérifié par calcul quand c'est possible ; le prof décide ensuite. */
  function barreIA() {
    if ($('#cavIA')) return;
    const bloc = document.createElement('div');
    bloc.id = 'cavIA'; bloc.className = 'card-in p-3 space-y-2';
    bloc.innerHTML = '<div class="text-sm font-bold">Demander un exercice à l\'IA</div>' +
      '<div class="flex gap-2"><select id="cavComp" class="inp" style="flex:1">' + SIM.competences.map((c) => '<option value="' + c.code + '"' + (c.code === 'VE4' ? ' selected' : '') + '>' + c.code + ' • ' + esc(c.titre) + '</option>').join('') + '</select>' +
      '<button type="button" id="cavGenerer" class="btn-grad sm">Générer</button></div>' +
      '<p id="cavIAEtat" class="text-[11px] text-slate-400">Le modèle local tourne sur le processeur : 1 à 2 minutes. Seuls des exercices validés du pack lui sont envoyés, jamais de données d\'élève.</p>';
    $('#cavListe').parentElement.before(bloc); // au-dessus de la grille liste + détail, pleine largeur
    $('#cavGenerer').addEventListener('click', () => {
      const btn = $('#cavGenerer'), etat = $('#cavIAEtat'), debut = Date.now();
      btn.disabled = true; btn.textContent = 'En cours…';
      const chrono = setInterval(() => { etat.textContent = 'L\'IA rédige un exercice… ' + Math.round((Date.now() - debut) / 1000) + ' s'; }, 1000);
      Serveur.post('/api/contenus/generer/', { competence: $('#cavComp').value }).then((r) => {
        clearInterval(chrono); btn.disabled = false; btn.textContent = 'Générer';
        if (r.status === 503) { etat.textContent = '⚠ ' + r.data.message; showToast('IA indisponible : la banque validée reste utilisée.', 6000); return; }
        if (!r.ok) { etat.textContent = Serveur.erreur(r, 'Génération impossible.'); return; }
        const v = r.data.contenu.verification;
        etat.textContent = 'Exercice reçu en ' + Math.round(r.data.contenu.duree_s) + ' s. ' + (v === 'faux' ? '⚠ Le calcul automatique a trouvé une erreur.' : v === 'verifie' ? '✓ Calcul vérifié automatiquement.' : 'À vérifier par vous.');
        actif = r.data.id; charger();
      });
    });
  }
  function charger() {
    barreIA();
    Serveur.get('/api/contenus/').then((r) => {
      if (!r.ok) { $('#cavListe').innerHTML = '<p class="text-sm text-rose-300">' + esc(Serveur.erreur(r, 'Contenus indisponibles.')) + '</p>'; $('#cavDetail').innerHTML = ''; return; }
      liste = r.data.concat(liste.filter((c) => decisions[c.id] && !r.data.some((x) => x.id === c.id)));
      if (!liste.some((c) => c.id === actif)) actif = liste.length ? liste[0].id : null;
      render();
    });
  }
  function decider(c, decision, motif) {
    return Serveur.post('/api/contenus/' + c.id + '/decision/', { decision: decision, version: c.version, motif: motif || '' }).then((r) => {
      if (r.status === 409) { closeModal(); setTimeout(() => conflit(c, decision, motif, r.data), 250); return; }
      if (!r.ok) { showToast(Serveur.erreur(r, 'Décision non enregistrée.')); return; }
      closeModal();
      decisions[c.id] = r.data; Object.assign(c, { version: r.data.version, statut: r.data.statut });
      showToast(decision === 'valider' ? 'Contenu validé : il entre dans la banque (T9).' : 'Contenu rejeté. Il ne sera jamais montré aux élèves.');
      render();
    });
  }
  /* Fenêtre de conflit (spécification : « Hors ligne et synchronisation ») : un autre
     enseignant a décidé entre-temps. On montre les deux décisions ; rien n'est écrasé
     sans un choix explicite. */
  function conflit(c, decision, motif, d) {
    const mot = (x) => x === 'valider' ? 'Valider' : 'Rejeter';
    const autre = d.derniere_decision || {};
    const quand = autre.date ? new Date(autre.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '?';
    openConflict({
      objet: 'cette décision',
      mine: { label: 'Ma décision (basée sur la version ' + d.version_client + ')', lignes: [mot(decision), motif ? 'Motif : ' + motif : 'Sans motif', 'Par : vous'] },
      theirs: { label: 'Décision enregistrée (version ' + d.version_serveur + ')', lignes: [autre.decision ? mot(autre.decision) : 'Statut : ' + d.actuel.statut, autre.motif ? 'Motif : ' + autre.motif : 'Sans motif', 'Par : ' + (autre.par || 'un autre enseignant'), 'Le : ' + quand] },
      choix: [{ v: 'sienne', l: 'Garder la décision enregistrée' }, { v: 'mienne', l: 'Appliquer ma décision quand même (version ' + d.version_serveur + ')' }],
      onChoice: (v) => {
        if (v === 'mienne') { c.version = d.version_serveur; decider(c, decision, motif); }
        else { showToast('Décision de ' + (autre.par || 'l\'autre enseignant') + ' gardée. Rien n\'a été modifié.'); charger(); }
      }
    });
  }
  function render() {
    if (!liste.length) {
      $('#cavListe').innerHTML = '<div class="card-in p-3 text-sm text-slate-300">Aucun contenu à vérifier.</div>';
      $('#cavDetail').innerHTML = '<p class="text-sm text-slate-300">Rien à relire pour vos classes : tout ce que l\'IA a proposé a été traité.</p>';
      return;
    }
    $('#cavListe').innerHTML = liste.map((c) => {
      const d = decisions[c.id], prio = sansSource(c) ? 'sans source' : 'nouveau';
      return '<button type="button" data-cav="' + c.id + '" class="list-item card-in w-full text-left p-3 ' + (c.id === actif ? 'active' : '') + '"><div class="flex justify-between gap-2"><span class="text-sm font-bold">' + esc(c.type) + ' • ' + esc(c.competence) + '</span>' +
        '<span class="text-[11px] ' + (d ? 'text-emerald-300' : prio === 'sans source' ? 'text-rose-300' : 'text-slate-300') + '">' + esc(d ? (d.statut === 'valide' ? 'validé' : 'rejeté') : prio) + '</span></div><div class="text-[11px] text-slate-400">' + (c.source === 'ia' ? ORIGINE_TAG.ia + ' ' + esc(c.modele || '') : 'Rédigé par un enseignant') + '</div></button>';
    }).join('');
    $$('[data-cav]').forEach((b) => b.addEventListener('click', () => { actif = b.dataset.cav; render(); }));
    const c = liste.find((x) => x.id === actif), d = decisions[c.id];
    $('#cavDetail').innerHTML =
      '<div class="flex flex-wrap justify-between gap-2"><div><div class="text-xs text-tealbrand-400 font-semibold uppercase">' + esc(c.type) + ' • ' + esc(c.titre_competence || '') + '</div>' +
      '<div class="text-xs text-slate-300">' + (c.source === 'ia' ? 'Modèle : ' + esc(c.modele || '?') + ' ' + ORIGINE_TAG.ia + (c.contenu.duree_s ? ' • généré en ' + Math.round(c.contenu.duree_s) + ' s' : '') + (c.contenu.enregistre ? '<div class="text-[11px] text-slate-400 mt-0.5">' + esc(c.contenu.enregistre) + '</div>' : '') : 'Rédigé par un enseignant') + ' • version ' + c.version + '</div></div>' + (c.simule ? '<span class="tag tag-simule" title="Exemple de démonstration : la génération par l\'IA n\'est pas encore branchée">Simulé</span>' : '') + '</div>' +
      (c.contenu.titre ? '<div class="text-sm font-bold">' + esc(c.contenu.titre) + '</div>' : '') +
      '<p class="text-xs text-slate-300">Chaque affirmation est reliée à sa source dans la banque validée. Une affirmation sans source est signalée : à vérifier en priorité.</p>' +
      affirmationsDe(c).map((a) => '<div class="card-in p-3 text-sm ' + (!a.source && !a.neutre && !a.terme ? 'border-rose-400/60' : '') + '"><div>' + esc(a.texte) + '</div>' +
        '<div class="text-[11px] mt-1 ' + (a.source ? 'text-emerald-300' : a.erreur ? 'text-rose-300 font-semibold' : 'text-rose-300') + '">' + (a.source ? (a.source.indexOf('Vérifié par calcul') === 0 ? '✓ ' : 'Source : ') + esc(a.source) : a.verification ? esc(a.verification) : a.neutre ? 'Phrase d\'encouragement (pas de source nécessaire)' : a.terme ? 'Terme à faire relire par un locuteur' : '⚠ Aucune source dans la banque validée') + '</div></div>').join('') +
      (d ? '<div class="card-in p-3 text-xs">Décision enregistrée sur le serveur : <strong>' + (d.statut === 'valide' ? 'validé par ' + esc(d.valide_par) : 'rejeté') + '</strong> (version ' + d.version + ')</div>' :
        '<div class="grid grid-cols-2 gap-2"><button type="button" class="btn-grad sm" id="cavValider">Valider</button><button type="button" class="btn-outline sm" id="cavRejeter">Rejeter</button></div>');
    if (d) return;
    $('#cavValider').addEventListener('click', () => {
      if (!sansSource(c)) { decider(c, 'valider'); return; }
      openModal({
        title: affirmationsDe(c).some((a) => a.erreur) ? 'Valider un contenu où le calcul est faux ?' : 'Valider un contenu sans source ?',
        body: affirmationsDe(c).some((a) => a.erreur)
          ? '<p class="text-sm">⚠ Le calcul automatique a trouvé une <strong>erreur</strong> dans ce contenu. Si vous le validez, des élèves recevront une réponse fausse. Nous vous conseillons de le rejeter.</p>'
          : '<p class="text-sm">Au moins une affirmation n\'a aucune source dans la banque validée. Vérifiez-la vous-même : une fois validé, ce contenu pourra être montré aux élèves.</p>',
        confirmLabel: 'Je l\'ai vérifié : valider', onConfirm: () => { decider(c, 'valider'); return false; }
      });
    });
    $('#cavRejeter').addEventListener('click', () => openModal({
      title: 'Rejeter le contenu',
      body: ['Erreur mathématique', 'Hors programme', 'Mal formulé', 'Traduction incorrecte'].map((m, i) => '<label class="radio-row"><input type="radio" name="rj" value="' + m + '"' + (i === 0 ? ' checked' : '') + '> ' + m + '</label>').join(''),
      confirmLabel: 'Rejeter', onConfirm: (b) => { decider(c, 'rejeter', $('input[name="rj"]:checked', b).value); return false; }
    }));
  }
  charger();
};

/* ========================= T9 : BANQUE DE CONTENU VALIDÉ ========================= */
PROF_PAGES.banque = function () {
  const etat = loadEtat();
  /* Contenus réels du serveur (GET /api/contenus/?statut=valide et a_verifier) ;
     les ajouts faits sur cette page restent locaux (simulés). */
  let serveur = null;
  const titreDe = (c) => c.type === 'exercice' ? c.contenu.question : c.type === 'glossaire' ? 'Glossaire : ' + c.contenu.terme : 'Explication : ' + (c.contenu.titre || c.titre_competence);
  const dateFr = (iso) => iso ? new Date(iso).toLocaleDateString('fr-FR') : '';
  const versLigne = (c) => ({ titre: titreDe(c), matiere: 'Mathématiques', comp: c.competence, langue: c.langue === 'fr' ? 'fr' : 'af',
    origine: c.source === 'ia' ? 'Généré par IA' + (c.statut === 'valide' ? ' puis validé' : '') : 'Banque du pack (importé)',
    statut: c.statut === 'valide' ? 'validé' : 'brouillon', par: c.valide_par || '—', date: dateFr(c.date_validation) });
  Promise.all([Serveur.get('/api/contenus/?statut=valide'), Serveur.get('/api/contenus/')]).then(([v, a]) => {
    if (v.ok && a.ok) { serveur = v.data.concat(a.data).map(versLigne); render(); }
  });
  const all = () => (serveur || SIM.banque).concat(etat.banqueAjouts.map((x) => ({ titre: x.titre, matiere: 'Mathématiques', comp: x.comp, langue: x.langue || 'fr', origine: x.origine || 'Généré puis validé', statut: 'validé', par: 'Vous', date: new Date().toLocaleDateString('fr-FR') })));
  $('#bqComp').innerHTML = '<option value="">Toutes les compétences</option>' + SIM.competences.map((c) => '<option value="' + c.code + '">' + esc(c.titre) + '</option>').join('');
  function render() {
    const q = $('#bqRecherche').value.trim().toLowerCase(), comp = $('#bqComp').value, langue = $('#bqLangue').value, statut = $('#bqStatut').value;
    const rows = all().filter((b) => (!q || b.titre.toLowerCase().indexOf(q) !== -1) && (!comp || b.comp === comp) && (!langue || b.langue === langue) && (!statut || b.statut === statut));
    $('#bqTable').innerHTML = '<thead><tr><th>Contenu</th><th>Compétence</th><th>Langue</th><th>Origine</th><th>Statut</th><th>Validé par</th></tr></thead><tbody>' +
      rows.map((b) => '<tr><td>' + esc(b.titre) + '</td><td>' + b.comp + '</td><td>' + (b.langue === 'af' ? 'Langue africaine' : 'Français') + '</td><td>' + esc(b.origine) + '</td>' +
        '<td>' + (b.statut === 'validé' ? '<span class="tag tag-banque">Validé</span>' : '<span class="tag tag-retard">Brouillon</span>') + '</td><td>' + esc(b.par) + ' ' + esc(b.date) + '</td></tr>').join('') + '</tbody>';
    $('#bqCompte').textContent = rows.length + ' contenu(s)';
  }
  ['#bqRecherche', '#bqComp', '#bqLangue', '#bqStatut'].forEach((id) => $(id).addEventListener('input', render));
  $('#bqAjouter').addEventListener('click', () => openModal({
    title: 'Ajouter un contenu',
    body: '<input id="nbTitre" class="inp" placeholder="Titre ou énoncé" />' +
      '<select id="nbComp" class="inp">' + SIM.competences.map((c) => '<option value="' + c.code + '">' + esc(c.titre) + '</option>').join('') + '</select>' +
      '<select id="nbLangue" class="inp"><option value="fr">Français</option><option value="af">Langue africaine</option></select>' +
      '<select id="nbOrigine" class="inp"><option>Rédigé par un enseignant</option><option>Importé d\'un manuel</option></select>',
    confirmLabel: 'Ajouter',
    onConfirm: (b) => {
      const t = $('#nbTitre', b).value.trim(); if (!t) return 'Donnez un titre.';
      etat.banqueAjouts.push({ titre: t, comp: $('#nbComp', b).value, langue: $('#nbLangue', b).value, origine: $('#nbOrigine', b).value }); saveEtat(etat); render(); showToast('Contenu ajouté et validé.');
    }
  }));
  render();
};
