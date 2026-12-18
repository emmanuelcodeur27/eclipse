/* =====================================================================
   SARAH - DONNÉES DE DÉMONSTRATION (TOUTES SIMULÉES)
   Utilisées par les pages manquantes en attendant l'API Django.
   Chaque écran qui les affiche porte l'étiquette « Simulé ».
   Aucune donnée réelle d'élève (exigence du cahier, section 07).

   Dans l'application finale :
   - packs, graphe, questions, explications : fichiers packs/serie_X/...
   - classe, recommandations, signaux : API (/api/classe, /api/recommandations...)
   - résultats R1 / R2 : simuler_cohorte(), comparer_profils() du moteur.
   ===================================================================== */

/* Générateur pseudo-aléatoire avec graine : mêmes valeurs à chaque ouverture. */
function rngSeed(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SIM = {};

/* Langue africaine : décision encore ouverte (spec section 14). */
SIM.langueAfricaine = { code: 'af', nom: 'Langue africaine (à choisir)' };

/* ---------- Packs de matière (un par matière et par série) ---------- */
SIM.packs = [
  { id: 'A-math', matiere: 'Mathématiques', icone: '📐', serie: 'A', completude: 'complet', competences: 5, exercices: 42, version: '1.2', dispo: '1.3', taille: '180 Ko' },
  { id: 'A-fr', matiere: 'Français', icone: '📖', serie: 'A', completude: 'reduit', competences: 3, exercices: 14, version: '0.4', dispo: null, taille: '95 Ko' },
  { id: 'A-hg', matiere: 'Histoire-Géographie', icone: '🌍', serie: 'A', completude: 'squelette', competences: 0, exercices: 0, version: '0.1', dispo: null, taille: '8 Ko' },
  { id: 'C-math', matiere: 'Mathématiques', icone: '📐', serie: 'C', completude: 'complet', competences: 5, exercices: 48, version: '1.2', dispo: null, taille: '190 Ko' },
  { id: 'C-pc', matiere: 'Physique-Chimie', icone: '⚗️', serie: 'C', completude: 'reduit', competences: 3, exercices: 12, version: '0.3', dispo: null, taille: '70 Ko' },
  { id: 'C-svt', matiere: 'SVT', icone: '🌱', serie: 'C', completude: 'squelette', competences: 0, exercices: 0, version: '0.1', dispo: null, taille: '6 Ko' }
];
/* Séries de seconde retenues : A et C uniquement (pas de B ni de D). */
SIM.series = ['A', 'C'];
SIM.packsDeSerie = (serie) => SIM.packs.filter((p) => p.serie === serie);

/* ---------- Graphe de compétences (pack Mathématiques, exemple) ---------- */
SIM.competences = [
  { code: 'FR1', titre: 'Fractions de même dénominateur', x: 20, y: 20 },
  { code: 'FR2', titre: 'Fractions de dénominateurs différents', x: 20, y: 120 },
  { code: 'CL1', titre: 'Calcul littéral', x: 250, y: 70 },
  { code: 'EQ1', titre: 'Résoudre une équation du 1er degré', x: 480, y: 20 },
  { code: 'IN1', titre: 'Inégalités et intervalles', x: 480, y: 120 }
];
SIM.prerequis = [ // [compétence, prérequis]
  ['FR2', 'FR1'], ['CL1', 'FR2'], ['EQ1', 'CL1'], ['EQ1', 'FR1'], ['IN1', 'EQ1']
];
SIM.comp = (code) => SIM.competences.find((c) => c.code === code);
SIM.prerequisDe = (code) => SIM.prerequis.filter((p) => p[0] === code).map((p) => p[1]);
SIM.dependantsDe = (code) => SIM.prerequis.filter((p) => p[1] === code).map((p) => p[0]);

/* ---------- Test de départ (E2) : 8 questions, une par compétence ou plus ---------- */
SIM.testDepart = [
  { comp: 'FR1', q: 'Calcule : 2/7 + 3/7', choices: ['5/14', '5/7', '6/7'], answer: 1 },
  { comp: 'FR1', q: 'Calcule : 5/9 − 2/9', choices: ['3/9', '3/0', '7/9'], answer: 0 },
  { comp: 'FR2', q: 'Calcule : 1/2 + 1/3', choices: ['2/5', '5/6', '1/6'], answer: 1 },
  { comp: 'CL1', q: 'Développe : 3(x + 2)', choices: ['3x + 2', '3x + 6', 'x + 6'], answer: 1 },
  { comp: 'CL1', q: 'Réduis : 2x + 5x', choices: ['7x', '10x', '7x²'], answer: 0 },
  { comp: 'EQ1', q: 'Résous : x + 4 = 9', choices: ['x = 13', 'x = 5', 'x = 4'], answer: 1 },
  { comp: 'EQ1', q: 'Résous : 2x = 1/2', choices: ['x = 1', 'x = 1/4', 'x = 4'], answer: 1 },
  { comp: 'IN1', q: 'Si x + 1 > 4, alors :', choices: ['x > 3', 'x < 3', 'x > 5'], answer: 0 }
];

/* ---------- Explications courtes (E5) ---------- */
SIM.explications = {
  FR1: {
    titre: 'Additionner des fractions de même dénominateur',
    fr: 'Quand deux fractions ont le même nombre en bas (le dénominateur), on additionne seulement les nombres du haut (les numérateurs). Le nombre du bas ne change pas. On ne l\'additionne jamais.',
    simple: 'Même nombre en bas ? On ajoute les nombres du haut. Le nombre du bas reste le même.',
    exemple: '2/7 + 3/7 = (2 + 3)/7 = 5/7. Attention : ce n\'est pas 5/14.',
    traduction: null, // à rédiger et faire relire par un locuteur (spec section 11)
    origine: 'prof', source: 'Programme officiel de seconde, chapitre Nombres et calculs (banque validée)',
    glossaire: [{ fr: 'numérateur', af: '' }, { fr: 'dénominateur', af: '' }, { fr: 'fraction', af: '' }]
  }
};

/* ---------- Classe simulée pour le tableau de bord (T2) ---------- */
SIM.classe = (function () {
  const r = rngSeed(42);
  const eleves = [];
  for (let i = 1; i <= 24; i++) {
    const m = {};
    SIM.competences.forEach((c, k) => { m[c.code] = Math.round(Math.min(100, Math.max(5, r() * 100 - k * 6 + 10))); });
    eleves.push({ id: 'sim' + i, nom: 'Élève simulé ' + String(i).padStart(2, '0'), maitrise: m, derniere: Math.floor(r() * 10) });
  }
  return { nom: 'Seconde A1', serie: 'A', matiere: 'Mathématiques', effectif: eleves.length, eleves: eleves };
})();
SIM.niveau = (p) => (p < 50 ? 'revoir' : p < 75 ? 'encours' : 'maitrise');
SIM.niveauMot = { revoir: 'À revoir', encours: 'En cours', maitrise: 'Maîtrisé' };

/* ---------- Recommandations à traiter (T4) ---------- */
SIM.recommandations = [
  { id: 'r1', eleve: 'Élève simulé 03', comp: 'FR1', statut: 'en_attente', urgence: 'élevée', confiance: 3, version: 2,
    proposition: 'Donner 5 exercices sur les fractions de même dénominateur.',
    pourquoi: ['4 erreurs sur 5 questions de fractions de même dénominateur', 'Erreur typique : additionne aussi les dénominateurs (2/7 + 3/7 = 5/14)', 'Bloque « Résoudre une équation », qui en dépend'],
    exercices: [{ titre: 'Calcule 1/5 + 2/5', origine: 'banque' }, { titre: 'Calcule 4/9 − 1/9', origine: 'banque' }, { titre: 'Complète 3/8 + … = 7/8', origine: 'ia', modele: 'qwen2.5:3b' }] },
  { id: 'r2', eleve: 'Élève simulé 11', comp: 'CL1', statut: 'en_attente', urgence: 'moyenne', confiance: 2, version: 1, delaiDepasse: true,
    proposition: 'Donner 4 exercices de calcul littéral (développer, réduire).',
    pourquoi: ['3 erreurs sur 4 en calcul littéral', 'Fractions maîtrisées : la lacune est bien le calcul littéral'],
    exercices: [{ titre: 'Développe 2(x + 5)', origine: 'banque' }, { titre: 'Réduis 3x + 4x − x', origine: 'banque' }] },
  { id: 'r3', eleve: 'Élève simulé 07', comp: 'FR2', statut: 'contestation', urgence: 'moyenne', confiance: 1, version: 1,
    motifContestation: 'Ordinateur partagé',
    proposition: 'Revoir les fractions de dénominateurs différents.',
    pourquoi: ['2 erreurs sur 3', 'Peu de réponses : confiance faible'],
    exercices: [{ titre: 'Calcule 1/2 + 1/4', origine: 'banque' }] },
  { id: 'r4', eleve: 'Élève simulé 18', comp: 'EQ1', statut: 'en_attente', urgence: 'faible', confiance: 3, version: 1,
    proposition: 'Donner 3 exercices d\'équations simples.',
    pourquoi: ['Prérequis maîtrisés', '3 erreurs sur 4 en équations'],
    exercices: [{ titre: 'Résous x − 3 = 8', origine: 'banque' }] }
];
SIM.confMot = { 1: 'Faible', 2: 'Moyenne', 3: 'Élevée' };
SIM.confPhrase = {
  1: 'Peu de réponses ou réponses contradictoires : à vérifier avec l\'élève.',
  2: 'Plusieurs réponses vont dans le même sens, mais quelques doutes restent.',
  3: 'Beaucoup de réponses concordantes sur cette compétence et ses prérequis.'
};

/* ---------- Élèves à suivre (T5) ---------- */
SIM.signaux = [
  { eleve: 'Élève simulé 05', risque: 'élevé', confiance: 2, signaux: ['4 échecs sur la même compétence', 'Séances de plus en plus courtes'], action: 'Échange de 5 minutes' },
  { eleve: 'Élève simulé 14', risque: 'moyen', confiance: 1, signaux: ['Pas connecté depuis 8 jours'], action: 'Fiche papier' },
  { eleve: 'Élève simulé 21', risque: 'moyen', confiance: 2, signaux: ['« Je n\'ai pas compris » 3 fois'], action: 'Exercice court de reprise' },
  { eleve: 'Élève simulé 09', risque: 'faible', confiance: 1, signaux: ['Baisse de maîtrise en équations'], action: 'Exercice court de reprise' }
];
SIM.alerteEquite = { ecart: 18, profilA: 'élèves qui choisissent la langue africaine', profilB: 'élèves qui choisissent le français', indicateur: 'recommandations validées' };

/* ---------- Contenus à vérifier (T8) ---------- */
/* Le 1er exemple reprend une vraie erreur du modèle llama3.2:3b relevée lors de
   notre test (docs/Choix_modele_IA_local.md) : un cas idéal pour le scénario 5. */
SIM.contenusAVerifier = [
  { id: 'c1', type: 'explication', comp: 'FR1', priorite: 'sans source', modele: 'llama3.2:3b',
    affirmations: [
      { texte: 'Tu as essayé de faire une addition simple, mais il y a une petite erreur.', source: null, neutre: true },
      { texte: 'La bonne façon de procéder serait de d\'abord ajouter les dénominateurs.', source: null, erreur: true },
      { texte: 'Tu dois ajouter les numérateurs (1 + 2 = 3) et garder le dénominateur commun (4).', source: 'Banque validée FR1, explication §1 : « on additionne seulement les numérateurs ; le dénominateur ne change pas ».' }
    ] },
  { id: 'c2', type: 'exercice', comp: 'FR1', priorite: 'nouveau', modele: 'qwen2.5:3b',
    affirmations: [
      { texte: 'Complète : 3/8 + … = 7/8. Réponse attendue : 4/8.', source: 'Banque validée FR1, exercice 6 (même structure).' }
    ] },
  { id: 'c3', type: 'traduction', comp: 'FR1', priorite: 'signalé', modele: 'qwen2.5:3b',
    affirmations: [
      { texte: 'Traduction du mot « dénominateur » proposée par l\'IA.', source: null, terme: true }
    ] }
];

/* ---------- Banque de contenu validé (T9) ---------- */
SIM.banque = [
  { titre: 'Explication : fractions de même dénominateur', matiere: 'Mathématiques', comp: 'FR1', langue: 'fr', origine: 'Rédigé par un enseignant', statut: 'validé', par: 'Enseignant (simulé)', date: '15/12/2026' },
  { titre: 'Calcule 1/5 + 2/5', matiere: 'Mathématiques', comp: 'FR1', langue: 'fr', origine: 'Importé d\'un manuel', statut: 'validé', par: 'Enseignant (simulé)', date: '15/12/2026' },
  { titre: 'Complète 3/8 + … = 7/8', matiere: 'Mathématiques', comp: 'FR1', langue: 'fr', origine: 'Généré puis validé', statut: 'brouillon', par: '—', date: '—' },
  { titre: 'Développe 2(x + 5)', matiere: 'Mathématiques', comp: 'CL1', langue: 'fr', origine: 'Rédigé par un enseignant', statut: 'validé', par: 'Enseignant (simulé)', date: '16/12/2026' },
  { titre: 'Glossaire : numérateur', matiere: 'Mathématiques', comp: 'FR1', langue: 'af', origine: 'Rédigé par un enseignant', statut: 'brouillon', par: '—', date: '—' }
];

/* ---------- Administration (A1, A2) ---------- */
SIM.appareils = [
  { nom: 'PC salle info n°1', derniere: 'il y a 3 min', attente: 0 },
  { nom: 'PC salle info n°2', derniere: 'il y a 2 h', attente: 14 },
  { nom: 'Téléphone enseignant', derniere: 'il y a 10 min', attente: 1 }
];
SIM.conflits = [
  { objet: 'Recommandation r1 (Élève simulé 03)', quand: 'aujourd\'hui 10:42', versions: 'v2 (Enseignant A) / v2 (Enseignant B)' }
];
SIM.modelesIA = [
  { id: 'externe', nom: 'Service externe par API (à choisir)', type: 'externe', etat: 'non configuré' },
  { id: 'local', nom: 'Modèle local qwen2.5:3b (Ollama)', type: 'local', etat: 'ok' },
  { id: 'aucun', nom: 'Sans IA (banque validée uniquement)', type: 'aucun', etat: 'ok' }
];

/* ---------- Résultats R1 : VALEURS D'EXEMPLE en attendant simuler_cohorte() ---------- */
SIM.r1 = {
  avertissement: 'Valeurs d\'exemple pour la maquette. Elles seront remplacées par les sorties de simuler_cohorte() (graine et paramètres enregistrés).',
  comparaison: [
    { groupe: 'Parcours adaptatif', n: 80, avant: 41, apres: 63, ecartType: 11, ic: '± 3' },
    { groupe: 'Parcours classique', n: 80, avant: 42, apres: 52, ecartType: 12, ic: '± 3' }
  ],
  couts: [ // FCFA par mois, hypothèses écrites (à vérifier sur le terrain)
    { poste: 'Hébergement', parApprenant: 150, hypothese: 'Serveur régional mutualisé, 150 FCFA par apprenant et par mois' },
    { poste: 'IA externe', parApprenant: 100, hypothese: '10 explications générées par apprenant et par mois' },
    { poste: 'Maintenance', parApprenant: 80, hypothese: 'Un technicien pour 5 000 apprenants' },
    { poste: 'Formation', parApprenant: 50, hypothese: '1 journée par enseignant et par an, répartie' },
    { poste: 'Connectivité', parApprenant: 120, hypothese: '2 h de connexion par jour et par établissement' }
  ],
  decisions: [
    { fonction: 'Diagnostic par règles', decision: 'garder', raison: 'Cœur pédagogique, coût nul', poste: null },
    { fonction: 'Remédiation par règles', decision: 'garder', raison: 'Cœur pédagogique, coût nul', poste: null },
    { fonction: 'Synchronisation différée', decision: 'garder', raison: 'Continuité des données', poste: null },
    { fonction: 'Banque validée locale', decision: 'garder', raison: 'Fonctionne hors ligne', poste: null },
    { fonction: 'IA générative externe', decision: 'couper', raison: 'Coût variable, non essentiel', poste: 'IA externe' },
    { fonction: 'Hébergement cloud', decision: 'remplacer', raison: 'Hébergement local ou régional', poste: 'Hébergement', economie: 0.6 },
    { fonction: 'Formation présentielle', decision: 'remplacer', raison: 'Formation de formateurs relais', poste: 'Formation', economie: 0.5 }
  ]
};

/* ---------- Équité R2 : VALEURS D'EXEMPLE en attendant comparer_profils() ---------- */
SIM.equite = {
  serie: { A: { label: 'Série A', n: 40, progression: 19, validees: 71, refus: 9, pasCompris: 12 }, B: { label: 'Série C', n: 38, progression: 22, validees: 74, refus: 8, pasCompris: 10 } },
  langue: { A: { label: 'Langue africaine', n: 22, progression: 15, validees: 58, refus: 14, pasCompris: 19 }, B: { label: 'Français', n: 58, progression: 21, validees: 76, refus: 7, pasCompris: 9 } },
  lecture: { A: { label: 'Niveau de lecture 1', n: 18, progression: 17, validees: 69, refus: 10, pasCompris: 16 }, B: { label: 'Niveau de lecture 3', n: 25, progression: 20, validees: 72, refus: 8, pasCompris: 8 } },
  equipement: { A: { label: 'Ordinateur partagé', n: 50, progression: 18, validees: 70, refus: 9, pasCompris: 11 }, B: { label: 'Téléphone personnel', n: 30, progression: 20, validees: 73, refus: 8, pasCompris: 10 } },
  faussesAlertes: 22
};
