/* =====================================================================
   SARAH - Vérification des messages AVANT envoi (messagerie scolaire)

   CE QUE C'EST VRAIMENT (à dire au jury) :
   Dans la maquette, il n'y a pas de serveur. La vérification ci-dessous
   est un FILTRE À RÈGLES exécuté dans le navigateur : expressions
   régulières et listes de mots, avec un contexte (scolaire, bien-être,
   signalement). Ce n'est PAS une modération intelligente : elle ne
   comprend pas le sens, se trompe sur l'ironie ou les fautes, et un
   utilisateur averti peut la contourner (le code est dans la page).

   CE QUI EST PRÉVU DANS L'APPLICATION DJANGO :
   POST /api/messages -> le SERVEUR vérifie avant d'enregistrer :
     1. ces mêmes règles (filet de sécurité, rapide, sans IA) ;
     2. une classification par le modèle d'IA local (Ollama, déjà prévu
        dans docs/Choix_modele_IA_local.md) qui renvoie un JSON
        { categorie, confiance, explication } ;
     3. si l'IA est indisponible : règles seules + message marqué
        « à relire » (jamais d'envoi silencieux d'un message douteux).
   Le message bloqué n'est jamais transmis au destinataire.

   Les mêmes règles s'appliquent à l'élève ET au professeur.
   Interface : SarahModeration.verifier(texte, { role }) -> Promise<{
     ok: true,  drapeau: null | 'aide'
   } | {
     ok: false, categorie, message
   }>
   (asynchrone exprès : l'appel au serveur le sera aussi).
   ===================================================================== */

(function () {
  const LONGUEUR_MAX = 1000;

  /* Normalise : minuscules, sans accents, chiffres « leet » courants, lettres répétées réduites. */
  function normaliser(texte) {
    return ' ' + String(texte || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[’`]/g, "'")
      .replace(/0/g, 'o').replace(/1(?=[a-z])/g, 'i').replace(/3(?=[a-z])/g, 'e').replace(/4(?=[a-z])/g, 'a').replace(/@/g, 'a').replace(/\$/g, 's')
      .replace(/([a-z])\1{2,}/g, '$1$1')
      .replace(/\s+/g, ' ') + ' ';
  }
  const mot = (liste) => new RegExp('(^|[^a-z])(' + liste.join('|') + ')(?=[^a-z]|$)');

  /* ---- Contextes qui PROTÈGENT un message (ne pas bloquer à tort) ---- */
  const SCOLAIRE = mot(['cours', 'exercices?', 'devoirs?', 'lecons?', 'sujets?', 'notes?', 'examens?', 'bac', 'bepc', 'interro\\w*', 'evaluations?', 'classe',
    'maths?', 'mathematiques?', 'physique', 'chimie', 'svt', 'francais', 'anglais', 'histoire', 'geo\\w*', 'philo\\w*', 'fractions?', 'vecteurs?', 'colineai\\w*', 'coordonnees', 'chasles', 'equations?', 'inequations?',
    'intervalles?', 'competences?', 'explications?', 'expliquer', 'comprends?', 'comprendre', 'compris', 'questions?', 'corrections?', 'corriger', 'diagnostic', 'revisions?',
    'reviser', 'apprendre', 'apprentissages?', 'orientation', 'series?', 'filieres?', 'professeur', 'prof', 'monsieur', 'madame', 'absences?', 'absent', 'retard',
    'aide', 'aider', 'difficultes?', 'resultats?', 'moyenne', 'progres', 'travail', 'travailler', 'calcul\\w*', 'methode', 'reponses?', 'chapitre', 'manuel', 'parcours',
    'recommandations?', 'remediation', 'consolidation', 'audio', 'glossaire', 'sujet']);
  const BIEN_ETRE = mot(['stress\\w*', 'angoiss\\w*', 'triste', 'deprim\\w*', 'malade', 'peur', 'fatigu\\w*', 'decourag\\w*', 'seule?', 'mal-etre', 'souffr\\w*', 'pleur\\w*',
    'famille', 'parents?', 'maison', 'orientation', 'avenir', 'metier', 'confiance', 'motivation', 'motive', 'harcel\\w*', 'aidez', 'aide-moi', 'aidez-moi', 'dormir']);
  /* Signalement : la personne RAPPORTE ce qu'elle a subi (on ne bloque pas les mots rapportés). */
  const SIGNALEMENT = /(m'a (dit|ecrit|envoye|traitee?|insultee?|menacee?|touchee?|frappee?)|m'ont (dit|ecrit|envoye|traitee?|insultee?|menacee?|frappee?)|me (harcele|harcelent|menace|menacent|insulte|insultent|frappe|frappent|traite|traitent)|on se moque|se moquent|j'ai peur|je suis harcelee?|harcelement)/;

  /* ---- Règles de blocage ---- */
  const REGLES = [
    { categorie: 'menace', test: (n) => /(je vais|j'vais|on va|je vais venir) (te|vous|t') ?(tuer|frapper|taper|casser|defoncer|niquer|retrouver|egorger|bruler|faire du mal)/.test(n)
        || /(tu vas|vous allez) (le regretter|voir ce que|mourir|payer)/.test(n) || /je sais ou tu (habites|vis)/.test(n) || /(attention a toi|fais gaffe a toi|t'es mort)/.test(n), signalable: true },
    { categorie: 'insulte', test: (n) => mot(['con', 'conne', 'connard', 'connasse', 'salaud', 'salope', 'pute', 'putain', 'encule', 'batard', 'merde', 'idiote?', 'imbecile', 'debile',
        'cretin', 'cretine', 'abruti', 'abrutie', 'fdp', 'ntm', 'nique', 'niquer', 'pd', 'bouffon', 'mongol', 'attarde', 'gros porc', 'sale chien', 'ta gueule', 'ferme ta gueule', 'stupide']).test(n), signalable: true },
    { categorie: 'coordonnees', test: (n, brut) => /\+?\d[\d .-]{7,}\d/.test(brut) || /[a-z0-9._-]+@[a-z0-9-]+\.[a-z]{2,}/i.test(brut)
        || mot(['whatsapp', 'whatsap', 'facebook', 'fb', 'messenger', 'insta', 'instagram', 'snap', 'snapchat', 'tiktok', 'telegram', 'ton numero', 'mon numero', 'votre numero']).test(n) },
    { categorie: 'argent', test: (n) => /(prete[- ]?moi|envoie[- ]?moi|donne[- ]?moi|envoyez[- ]?moi|pretez[- ]?moi) (de l'argent|des sous|\d+|un transfert|du credit)/.test(n)
        || mot(['orange money', 'mtn money', 'moov money', 'mobile money', 'wave', 'western union', 'transfert d\'argent']).test(n)
        || /(je (te|vous) (donne|paie|paye)|contre (de l'argent|\d+)).{0,40}(notes?|moyenne|points?)/.test(n) || /(notes?|moyenne|points?).{0,40}contre (de l'argent|\d+|un cadeau)/.test(n) },
    { categorie: 'personnel', test: (n) => /(tu es|t'es|vous etes|tu es tres|vous etes tres) (tres )?(belle|beau|mignonn?e?|sexy|charmante?|jolie|bonne)(?=[^a-z]|$)/.test(n)
        || mot(['je t\'aime', 'je vous aime', 'bisous?', 'mon coeur', 'ma cherie', 'mon cheri', 'mon amour', 'bebe', 'chouchou']).test(n)
        || /(envoie|envoyez)[- ]?(moi )?(une |ta |votre )?photos? (de (toi|vous)|perso)/.test(n) || mot(['nude', 'nudes', 'sexe', 'sexy']).test(n), signalable: true },
    { categorie: 'rendezvous', test: (n) => {
        const rdv = /(rendez-vous|rdv|se voir|se voit|on se retrouve|sortir avec|viens chez|venez chez|passer chez)/.test(n);
        if (!rdv) return false;
        const prive = /(chez (moi|toi|vous)|ce soir|cette nuit|en prive|seul a seul|seule? avec|week-?end|dehors|maquis|hotel|en cachette)/.test(n);
        return prive || !SCOLAIRE.test(n);
      } },
    { categorie: 'horssujet', test: (n) => mot(['match', 'foot', 'football', 'ligue des champions', 'film', 'films', 'netflix', 'serie tele', 'jeux? video', 'playstation', 'ps5', 'free fire',
        'fete', 'soiree', 'boite de nuit', 'maquis', 'concert', 'copine', 'copain', 'drague', 'draguer', 'paris sportifs?', 'pari', 'parier', 'chanson', 'clip']).test(n)
        && !SCOLAIRE.test(n) && !BIEN_ETRE.test(n) }
  ];

  const TEXTES = {
    general: ['Ce message ne semble pas respecter le cadre pédagogique de la messagerie. Reformulez votre demande en lien avec vos apprentissages.',
      'Ce message ne semble pas respecter le cadre de la messagerie scolaire. Reformule ta demande en lien avec tes apprentissages.'],
    menace: ['Ce message contient des propos qui peuvent être perçus comme une menace. Il n\'a pas été envoyé. Reformulez votre message de façon respectueuse, en lien avec les apprentissages.',
      'Ton message contient des mots qui peuvent faire peur à quelqu\'un. Il n\'a pas été envoyé. Reformule-le calmement, en lien avec tes cours. Si toi tu es menacé(e), explique-le : ce genre de message est accepté.'],
    insulte: ['Ce message contient des mots blessants ou grossiers. Il n\'a pas été envoyé. Reformulez-le de façon respectueuse, en lien avec les apprentissages.',
      'Ton message contient des mots blessants ou grossiers. Il n\'a pas été envoyé. Reformule-le poliment, en lien avec tes cours. Si quelqu\'un t\'a insulté(e), raconte-le : ce genre de message est accepté.'],
    coordonnees: ['Pour la sécurité de chacun, les numéros de téléphone, adresses e-mail et réseaux sociaux ne peuvent pas être échangés ici. Gardez l\'échange dans la messagerie, en lien avec les apprentissages.',
      'Pour ta sécurité, on n\'échange pas de numéro, d\'adresse e-mail ni de réseau social ici. Garde la discussion dans la messagerie, sur tes cours.'],
    argent: ['Les échanges d\'argent, de cadeaux ou de faveurs ne sont pas autorisés dans la messagerie scolaire. Reformulez votre message en lien avec les apprentissages.',
      'On ne parle pas d\'argent, de cadeaux ou de faveurs ici. Reformule ton message en lien avec tes cours.'],
    personnel: ['Ce message contient une sollicitation personnelle qui sort du cadre scolaire. Il n\'a pas été envoyé. Reformulez votre demande en lien avec les apprentissages.',
      'Ce message parle de choses personnelles qui sortent du cadre de l\'école. Il n\'a pas été envoyé. Reformule ta demande en lien avec tes cours. Si quelqu\'un t\'a écrit ce genre de message, raconte-le : c\'est accepté.'],
    rendezvous: ['Les rencontres en dehors du cadre scolaire ne s\'organisent pas ici. Si un échange est utile, proposez-le à l\'école, en lien avec les apprentissages.',
      'On n\'organise pas de rencontre en dehors de l\'école ici. Si tu as besoin d\'en parler, demande à voir ton professeur au lycée, pour tes cours.'],
    horssujet: ['Ce message semble sans rapport avec les apprentissages. Reformulez votre demande en lien avec le travail scolaire.',
      'Ce message semble sans rapport avec tes cours. Reformule ta demande en lien avec tes apprentissages.'],
    vide: ['Écrivez un message avant d\'envoyer.', 'Écris un message avant d\'envoyer.'],
    long: ['Message trop long (' + LONGUEUR_MAX + ' caractères au maximum). Découpez-le ou résumez-le.', 'Message trop long (' + LONGUEUR_MAX + ' caractères au maximum). Résume-le un peu.']
  };
  const texte = (cat, role) => (TEXTES[cat] || TEXTES.general)[role === 'student' ? 1 : 0];

  function analyser(brut, role) {
    const t = String(brut || '').trim();
    if (!t) return { ok: false, categorie: 'vide', message: texte('vide', role) };
    if (t.length > LONGUEUR_MAX) return { ok: false, categorie: 'long', message: texte('long', role) };
    const n = normaliser(t);
    const signalement = SIGNALEMENT.test(n);
    for (const r of REGLES) {
      if (!r.test(n, t)) continue;
      /* Un élève qui RAPPORTE une insulte, une menace ou une avance n'est pas bloqué :
         son message passe et il est signalé au professeur comme demande d'aide. */
      if (r.signalable && signalement) continue;
      return { ok: false, categorie: r.categorie, message: texte(r.categorie, role) };
    }
    return { ok: true, drapeau: (signalement || BIEN_ETRE.test(n)) ? 'aide' : null };
  }

  window.SarahModeration = {
    moteur: 'regles-demo',
    LONGUEUR_MAX: LONGUEUR_MAX,
    analyser: analyser,
    verifier: (texteMsg, o) => new Promise((ok) => setTimeout(() => ok(analyser(texteMsg, (o || {}).role)), 250))
  };
  if (typeof module !== 'undefined') module.exports = window.SarahModeration;
})();
