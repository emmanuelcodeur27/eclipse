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
  { id: 'C-math', matiere: 'Mathématiques', icone: '📐', serie: 'C', completude: 'complet', competences: 6, exercices: 24, version: '1.0', dispo: null, taille: '40 Ko' },
  { id: 'C-pc', matiere: 'Physique-Chimie', icone: '⚗️', serie: 'C', completude: 'reduit', competences: 3, exercices: 12, version: '0.3', dispo: null, taille: '70 Ko' },
  { id: 'C-svt', matiere: 'SVT', icone: '🌱', serie: 'C', completude: 'squelette', competences: 0, exercices: 0, version: '0.1', dispo: null, taille: '6 Ko' }
];
/* Série de seconde retenue : C uniquement (décision d'équipe du 18/12). */
SIM.series = ['C'];
SIM.packsDeSerie = (serie) => SIM.packs.filter((p) => p.serie === serie);

/* ---------- Graphe de compétences (pack Mathématiques série C, chapitre Vecteurs) ----------
   Mêmes codes et mêmes prérequis que backend/packs/serie_C/mathematiques/competences.json
   (partie de Raphaël). x, y : position dans le dessin du graphe (A3, T10). */
SIM.competences = [
  { code: 'VE1', titre: 'Notion de vecteur', x: 10, y: 75 },
  { code: 'VE2', titre: 'Somme de vecteurs (Chasles)', x: 230, y: 5 },
  { code: 'VE3', titre: 'Produit par un réel', x: 230, y: 75 },
  { code: 'VE4', titre: 'Coordonnées d\'un vecteur', x: 230, y: 145 },
  { code: 'VE5', titre: 'Colinéarité', x: 450, y: 110 },
  { code: 'VE6', titre: 'Alignement et parallélisme', x: 670, y: 40 }
];
SIM.graphe = { largeur: 840, hauteur: 210 };
SIM.prerequis = [ // [compétence, prérequis]
  ['VE2', 'VE1'], ['VE3', 'VE1'], ['VE4', 'VE1'], ['VE5', 'VE3'], ['VE5', 'VE4'], ['VE6', 'VE5'], ['VE6', 'VE2']
];
SIM.comp = (code) => SIM.competences.find((c) => c.code === code);
SIM.prerequisDe = (code) => SIM.prerequis.filter((p) => p[0] === code).map((p) => p[1]);
SIM.dependantsDe = (code) => SIM.prerequis.filter((p) => p[1] === code).map((p) => p[0]);

/* ---------- Test de départ (E2) : 8 questions, au moins une par compétence ---------- */
SIM.testDepart = [
  { comp: 'VE1', q: 'ABCD est un parallélogramme. Quel vecteur est égal au vecteur AB ?', choices: ['le vecteur CD', 'le vecteur DC', 'le vecteur BC'], answer: 1 },
  { comp: 'VE1', q: 'Le vecteur BA est :', choices: ['égal au vecteur AB', 'le vecteur nul', 'l\'opposé du vecteur AB'], answer: 2 },
  { comp: 'VE2', q: 'Vecteur AB + vecteur BC =', choices: ['le vecteur AC', 'le vecteur CA', 'le vecteur BA'], answer: 0 },
  { comp: 'VE3', q: 'u(2 ; −1). Coordonnées de 3u ?', choices: ['(5 ; 2)', '(6 ; −3)', '(6 ; −1)'], answer: 1 },
  { comp: 'VE4', q: 'A(1 ; 2) et B(4 ; 7). Coordonnées du vecteur AB ?', choices: ['(3 ; 5)', '(5 ; 9)', '(−3 ; −5)'], answer: 0 },
  { comp: 'VE4', q: 'A(3 ; 6) et B(1 ; 2). Coordonnées du vecteur AB ?', choices: ['(2 ; 4)', '(4 ; 8)', '(−2 ; −4)'], answer: 2 },
  { comp: 'VE5', q: 'u(2 ; 3) et v(4 ; 6) sont-ils colinéaires ?', choices: ['Non', 'Oui, car v = 2u', 'On ne peut pas savoir'], answer: 1 },
  { comp: 'VE6', q: 'A(1 ; 2), B(3 ; 6), C(4 ; 8). Les points sont-ils alignés ?', choices: ['Oui, AB et AC sont colinéaires', 'Non', 'Seulement si A est le milieu de [BC]'], answer: 0 }
];

/* ---------- Explications courtes (E5) : textes de explications.json (banque validée) ---------- */
SIM.explications = {
  VE4: {
    titre: 'Les coordonnées d\'un vecteur',
    fr: 'Dans un repère, les coordonnées du vecteur AB s\'obtiennent en faisant « arrivée moins départ » : AB = (xB − xA ; yB − yA). Pour additionner deux vecteurs, on additionne leurs coordonnées une à une.',
    simple: 'Vecteur AB = B moins A, pour x puis pour y.',
    exemple: 'A(1 ; 2) et B(4 ; 7) : AB = (4 − 1 ; 7 − 2) = (3 ; 5). Attention : A moins B donne le vecteur BA.',
    traduction: null, // pas de traduction validée : on affiche le français (règle d'équipe)
    origine: 'prof', source: 'Programme de mathématiques de seconde, chapitre Vecteurs (banque validée)',
    glossaire: [{ fr: 'vecteur', af: '' }, { fr: 'coordonnées', af: '' }, { fr: 'repère', af: '' }]
  },
  VE5: {
    titre: 'Deux vecteurs colinéaires',
    fr: 'Deux vecteurs sont colinéaires quand l\'un est un multiple de l\'autre (v = k × u) : ils ont la même direction. Avec les coordonnées u(x ; y) et v(x′ ; y′), ils sont colinéaires exactement quand x·y′ − y·x′ = 0.',
    simple: 'Colinéaires = même direction. Test : x·y′ − y·x′ = 0.',
    exemple: 'u(2 ; 3) et v(4 ; 6) : 2 × 6 − 3 × 4 = 0, donc colinéaires (v = 2u).',
    traduction: null,
    origine: 'prof', source: 'Programme de mathématiques de seconde, chapitre Vecteurs (banque validée)',
    glossaire: [{ fr: 'colinéaires', af: '' }, { fr: 'coordonnées', af: '' }]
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
  return { nom: 'Seconde C1', serie: 'C', matiere: 'Mathématiques', effectif: eleves.length, eleves: eleves };
})();
SIM.niveau = (p) => (p < 50 ? 'revoir' : p < 75 ? 'encours' : 'maitrise');
SIM.niveauMot = { revoir: 'À revoir', encours: 'En cours', maitrise: 'Maîtrisé' };

/* ---------- Recommandations à traiter (T4) ---------- */
SIM.recommandations = [
  { id: 'r1', eleve: 'Élève simulé 03', comp: 'VE4', statut: 'en_attente', urgence: 'élevée', confiance: 3, version: 2,
    proposition: 'Donner 5 exercices sur les coordonnées d\'un vecteur.',
    pourquoi: ['4 erreurs sur 5 questions de coordonnées', 'Erreur typique : calcule A − B au lieu de B − A (AB = (−3 ; −5) au lieu de (3 ; 5))', 'Bloque « Colinéarité » et « Alignement », qui en dépendent'],
    exercices: [{ titre: 'A(2 ; 1), B(5 ; 3) : coordonnées de AB', origine: 'banque' }, { titre: 'A(3 ; 6), B(1 ; 2) : coordonnées de AB', origine: 'banque' }, { titre: 'A(1 ; 1) et AB(2 ; −3) : trouve B', origine: 'ia', modele: 'qwen2.5:3b' }] },
  { id: 'r2', eleve: 'Élève simulé 11', comp: 'VE2', statut: 'en_attente', urgence: 'moyenne', confiance: 2, version: 1, delaiDepasse: true,
    proposition: 'Donner 4 exercices sur la relation de Chasles.',
    pourquoi: ['3 erreurs sur 4 en somme de vecteurs', 'Notion de vecteur maîtrisée : la lacune est bien Chasles'],
    exercices: [{ titre: 'Simplifie MN + NP + PQ', origine: 'banque' }, { titre: 'Simplifie AB + BA', origine: 'banque' }] },
  { id: 'r3', eleve: 'Élève simulé 07', comp: 'VE3', statut: 'contestation', urgence: 'moyenne', confiance: 1, version: 1,
    motifContestation: 'Ordinateur partagé',
    proposition: 'Revoir le produit d\'un vecteur par un réel.',
    pourquoi: ['2 erreurs sur 3', 'Peu de réponses : confiance faible'],
    exercices: [{ titre: 'u(4 ; 6) : coordonnées de (1/2)u', origine: 'banque' }] },
  { id: 'r4', eleve: 'Élève simulé 18', comp: 'VE5', statut: 'en_attente', urgence: 'faible', confiance: 3, version: 1,
    proposition: 'Donner 3 exercices de colinéarité.',
    pourquoi: ['Prérequis maîtrisés (produit par un réel, coordonnées)', '3 erreurs sur 4 en colinéarité'],
    exercices: [{ titre: 'u(2 ; −4) et v(−1 ; 2) sont-ils colinéaires ?', origine: 'banque' }] }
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
  { eleve: 'Élève simulé 09', risque: 'faible', confiance: 1, signaux: ['Baisse de maîtrise en colinéarité'], action: 'Exercice court de reprise' }
];
SIM.alerteEquite = { ecart: 18, profilA: 'élèves qui choisissent la langue africaine', profilB: 'élèves qui choisissent le français', indicateur: 'recommandations validées' };

/* ---------- Contenus à vérifier (T8) ---------- */
/* Le 1er exemple est construit sur le modèle de l'erreur réelle de llama3.2:3b
   relevée lors de notre test (docs/Choix_modele_IA_local.md) : une IA qui affirme
   une règle fausse avec assurance. Un cas idéal pour le scénario 5. */
SIM.contenusAVerifier = [
  { id: 'c1', type: 'explication', comp: 'VE4', priorite: 'sans source', modele: 'llama3.2:3b',
    affirmations: [
      { texte: 'Tu as essayé de calculer les coordonnées du vecteur, mais il y a une petite erreur.', source: null, neutre: true },
      { texte: 'Pour trouver le vecteur AB, il faut faire A moins B.', source: null, erreur: true },
      { texte: 'On fait arrivée moins départ : AB = (xB − xA ; yB − yA).', source: 'Banque validée VE4, explication §1 : « les coordonnées du vecteur AB s\'obtiennent en faisant arrivée moins départ ».' }
    ] },
  { id: 'c2', type: 'exercice', comp: 'VE4', priorite: 'nouveau', modele: 'qwen2.5:3b',
    affirmations: [
      { texte: 'A(2 ; 5) et B(6 ; 8) : coordonnées de AB ? Réponse attendue : (4 ; 3).', source: 'Banque validée VE4, question 1 (même structure).' }
    ] },
  { id: 'c3', type: 'traduction', comp: 'VE5', priorite: 'signalé', modele: 'qwen2.5:3b',
    affirmations: [
      { texte: 'Traduction du mot « colinéaires » proposée par l\'IA.', source: null, terme: true }
    ] }
];

/* ---------- Banque de contenu validé (T9) ---------- */
SIM.banque = [
  { titre: 'Explication : coordonnées d\'un vecteur', matiere: 'Mathématiques', comp: 'VE4', langue: 'fr', origine: 'Rédigé par un enseignant', statut: 'validé', par: 'Enseignant (simulé)', date: '15/12/2026' },
  { titre: 'A(1 ; 2), B(4 ; 7) : coordonnées de AB', matiere: 'Mathématiques', comp: 'VE4', langue: 'fr', origine: 'Importé d\'un manuel', statut: 'validé', par: 'Enseignant (simulé)', date: '15/12/2026' },
  { titre: 'A(2 ; 5), B(6 ; 8) : coordonnées de AB', matiere: 'Mathématiques', comp: 'VE4', langue: 'fr', origine: 'Généré puis validé', statut: 'brouillon', par: '—', date: '—' },
  { titre: 'Simplifie MN + NP + PQ', matiere: 'Mathématiques', comp: 'VE2', langue: 'fr', origine: 'Rédigé par un enseignant', statut: 'validé', par: 'Enseignant (simulé)', date: '16/12/2026' },
  { titre: 'Glossaire : colinéaires', matiere: 'Mathématiques', comp: 'VE5', langue: 'af', origine: 'Rédigé par un enseignant', statut: 'brouillon', par: '—', date: '—' }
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
  langue: { A: { label: 'Langue africaine', n: 22, progression: 15, validees: 58, refus: 14, pasCompris: 19 }, B: { label: 'Français', n: 58, progression: 21, validees: 76, refus: 7, pasCompris: 9 } },
  lecture: { A: { label: 'Niveau de lecture 1', n: 18, progression: 17, validees: 69, refus: 10, pasCompris: 16 }, B: { label: 'Niveau de lecture 3', n: 25, progression: 20, validees: 72, refus: 8, pasCompris: 8 } },
  equipement: { A: { label: 'Ordinateur partagé', n: 50, progression: 18, validees: 70, refus: 9, pasCompris: 11 }, B: { label: 'Téléphone personnel', n: 30, progression: 20, validees: 73, refus: 8, pasCompris: 10 } },
  faussesAlertes: 22
};
