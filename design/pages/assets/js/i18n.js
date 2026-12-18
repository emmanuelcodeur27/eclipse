/* =====================================================================
   SARAH - Langue de l'interface (i18n), commune aux trois espaces
   Chargé juste après commun.js sur toutes les pages.

   Principe :
   - le texte FRANÇAIS reste écrit dans le HTML ou le JS (c'est la
     référence et la valeur de repli) ;
   - les autres langues sont dans SarahI18n.DICT, une clé par texte ;
   - HTML  : <span data-i18n="nav.accueil">Accueil</span>
             data-i18n-attr="placeholder:cle;aria-label:cle"
   - JS    : tr('nav.accueil', 'Accueil')
   - une clé absente d'une langue affiche le français (jamais de vide).
   - TOUS LES AUTRES TEXTES (sans data-i18n, ou écrits par le JS) sont
     traduits par leur PHRASE FRANÇAISE exacte : SarahI18n.PHRASES[langue]
     { 'eleve|Vérifier ma réponse': '…', 'Vérifier ma réponse': '…' }.
     La clé « espace|phrase » (eleve, prof, admin, commun) passe avant la
     phrase seule : même phrase, traduction adaptée au statut (tu / vous).
     Ce dictionnaire est rempli par assets/js/i18n-phrases.js, GÉNÉRÉ depuis
     design/traductions/phrases-a-traduire.csv (voir design/traductions/LISEZMOI.md).
     Aucune phrase n'est inventée : case vide = le français reste affiché.
   - Jamais traduit : ce qui est dans [translate="no"], [data-no-i18n], les
     champs de saisie, et les contenus listés dans NE_PAS_TRADUIRE (messages,
     énoncés, explications du cours : ils ont leur propre circuit de validation).
   - la langue choisie est gardée sur l'appareil (clé sarah_langue_ui),
     la même pour l'élève, le professeur et l'administrateur.

   IMPORTANT : les traductions Dioula, Kiswahili et Wolof ci-dessous sont
   des BROUILLONS. Elles n'ont été relues par aucun locuteur. Elles sont
   affichées avec la mention « traduction provisoire » et doivent être
   validées (puis le statut passé à 'valide') avant toute mise en service.
   Dans l'application Django, ce dictionnaire deviendra des fichiers de
   traduction (gettext .po) relus par les locuteurs.
   ===================================================================== */

(function () {
  const LANGUE_KEY = 'sarah_langue_ui';

  const LANGUES = {
    fr:  { nom: 'Français', natif: 'Français', statut: 'valide' },
    dyu: { nom: 'Dioula', natif: 'Dioula', statut: 'brouillon' },
    sw:  { nom: 'Swahili', natif: 'Kiswahili', statut: 'brouillon' },
    wo:  { nom: 'Wolof', natif: 'Wolof', statut: 'brouillon' }
  };

  /* Dictionnaire : seules les langues autres que le français. */
  const DICT = {
    sw: {
      'net.horsligne': 'Nje ya mtandao',
      'auth.espaceEleve': 'Eneo la Mwanafunzi', 'auth.espaceProf': 'Eneo la Mwalimu', 'auth.motdepasse': 'Nenosiri', 'auth.connexion': 'Ingia', 'auth.ou': 'au', 'auth.inscrire': 'Jisajili', 'auth.creer': 'Fungua akaunti', 'auth.code': 'Nina msimbo wa kuwezesha (mara ya kwanza)',
      'commun.enregistrer': 'Hifadhi', 'commun.annuler': 'Ghairi', 'commun.fermer': 'Funga', 'commun.ok': 'Sawa',
      'commun.envoyer': 'Tuma', 'commun.retour': 'Rudi', 'commun.deconnexion': 'Toka', 'commun.modifier': 'Badilisha',
      'commun.continuer': 'Endelea', 'commun.ouvrir': 'Fungua', 'commun.voir': 'Tazama',
      'net.ajour': 'Imesasishwa', 'net.horsligne.eleve': 'Nje ya mtandao. Maendeleo yako yamehifadhiwa kwenye kifaa hiki.',
      'net.horsligne.staff': 'Nje ya mtandao. Mabadiliko yako yamehifadhiwa kwenye kifaa hiki.', 'net.envoi': 'Inatuma maendeleo...',
      'net.termine': 'Usawazishaji umekamilika.', 'net.interrompu': 'Utumaji umekatizwa. Hakuna kilichopotea, tutajaribu tena.', 'net.reessayer': 'Jaribu tena',
      'lang.titre': 'Lugha ya kiolesura', 'lang.choisir': 'Chagua lugha', 'lang.brouillon': 'Tafsiri ya muda: inasubiri kuthibitishwa na mzungumzaji.',
      'index.bienvenue': 'Karibu kwenye', 'index.slogan': 'Jifunze • Elewa • Fanikiwa', 'index.statut': 'Wewe ni nani?',
      'role.eleve': 'Mwanafunzi', 'role.eleve.desc': 'Mimi ni mwanafunzi', 'role.prof': 'Mwalimu', 'role.prof.desc': 'Mimi ni mwalimu',
      'role.admin': 'Msimamizi', 'role.admin.desc': 'Ninasimamia shule', 'index.activer': 'Mara ya kwanza? Washa akaunti yangu kwa msimbo',
      'nav.accueil': 'Mwanzo', 'nav.eleves': 'Wanafunzi', 'nav.recos': 'Mapendekezo', 'nav.sujets': 'Mada', 'nav.plus': 'Zaidi',
      'nav.exercices': 'Mazoezi', 'nav.diagnostic': 'Tathmini', 'nav.profil': 'Wasifu', 'nav.messages': 'Ujumbe',
      'menu.titre': 'Kurasa zote', 'menu.classe': 'Dashibodi ya darasa', 'menu.asuivre': 'Wanafunzi wa kufuatilia',
      'menu.groupes': 'Vikundi na shughuli', 'menu.contenus': 'Maudhui ya kukagua', 'menu.banque': 'Benki ya maudhui yaliyothibitishwa',
      'menu.profil': 'Wasifu wangu', 'menu.suivi': 'Ufuatiliaji wa kazi zilizotumwa', 'menu.messages': 'Ujumbe',
      'prof.envoyerSujet': 'Tuma mada',
      'head.accueil': 'Mwanzo wa Mwalimu', 'head.eleves': 'Wanafunzi na takwimu', 'head.eleves.sub': 'Chagua darasa, kisha mwanafunzi',
      'head.sujets': 'Kutuma mada na mazoezi', 'head.profil': 'Wasifu wangu', 'head.profil.sub': 'Taarifa, madarasa na takwimu',
      'head.suivi': 'Ufuatiliaji wa kazi zilizotumwa', 'head.suivi.sub': 'Hali ya kazi na ushiriki wa madarasa',
      'head.messages': 'Ujumbe', 'head.messages.sub': 'Mawasiliano ya kielimu na wanafunzi wako',
      'stats.etape1': '1. Chagua darasa', 'stats.etape2': '2. Chagua mwanafunzi', 'stats.etape3': '3. Takwimu za mwanafunzi',
      'stats.maitrise': 'Umahiri wa sasa', 'stats.moyenne': 'Wastani wa kazi', 'stats.participation': 'Ushiriki', 'stats.evolution': 'Maendeleo tangu mwanzo',
      'stats.courbe': 'Mabadiliko ya umahiri', 'stats.competences': 'Umahiri kwa kila ujuzi', 'stats.resultats': 'Matokeo kwa kila mada',
      'stats.difficultes': 'Changamoto zilizobainika', 'stats.activite': 'Shughuli na ushiriki', 'stats.ecrire': 'Mwandikie mwanafunzi',
      'stats.refus': 'Ufikiaji umekataliwa: mwanafunzi huyu hayumo katika madarasa yako.',
      'msg.titre': 'Ujumbe', 'msg.placeholder': 'Andika ujumbe wako kuhusu masomo...', 'msg.envoyer': 'Tuma',
      'msg.vide': 'Bado hakuna ujumbe. Uliza swali kuhusu masomo yako.', 'msg.cadre': 'Ujumbe huu ni kwa ajili ya mawasiliano ya kielimu tu.',
      'msg.bloque.titre': 'Ujumbe haukutumwa', 'msg.verif': 'Inakagua...', 'msg.conversations': 'Mazungumzo', 'msg.choisir': 'Chagua mwanafunzi ili kufungua mazungumzo.',
      'msg.aide': 'Ombi la msaada', 'msg.demo': 'Ukaguzi wa onyesho (kanuni za ndani)',
      'profil.infos': 'Taarifa binafsi', 'profil.scolarite': 'Masomo yangu', 'profil.classes': 'Madarasa yangu', 'profil.stats': 'Takwimu',
      'profil.resultats': 'Matokeo yangu', 'profil.referent': 'Mwalimu mlezi', 'profil.ecrire': 'Mwandikie mwalimu',
      'profil.classe': 'Darasa', 'profil.serie': 'Mkondo', 'profil.matricule': 'Namba ya usajili', 'profil.etablissement': 'Shule', 'profil.matiere': 'Somo',
      'profil.email': 'Barua pepe', 'profil.nom': 'Jina', 'profil.langue': 'Lugha', 'profil.reglages': 'Mipangilio yangu',
      'eleve.bonjour': 'Habari,', 'eleve.messages': 'Ujumbe kwa mwalimu'
    },
    dyu: {
      'net.horsligne': 'Ɛntɛrinɛti tɛ',
      'auth.espaceEleve': 'Kalandenw ka yɔrɔ', 'auth.espaceProf': 'Karamɔgɔw ka yɔrɔ', 'auth.motdepasse': 'Gundo kumasen', 'auth.connexion': 'Don', 'auth.ou': 'walima', 'auth.inscrire': 'I tɔgɔ sɛbɛn', 'auth.creer': 'Jatebɔ dabɔ', 'auth.code': 'Kode bɛ n bolo (siɲɛ fɔlɔ)',
      'commun.enregistrer': 'A mara', 'commun.annuler': 'A dabila', 'commun.fermer': 'A datugu', 'commun.ok': 'Awɔ',
      'commun.envoyer': 'A ci', 'commun.retour': 'Segin', 'commun.deconnexion': 'Bɔ', 'commun.modifier': 'A yɛlɛma',
      'commun.continuer': 'Taa a fɛ', 'commun.ouvrir': 'A da wuli', 'commun.voir': 'A filɛ',
      'net.ajour': 'A bɛ sisan', 'net.horsligne.eleve': 'Ɛntɛrinɛti tɛ. I ka taa ɲɛ marala nin minɛn kɔnɔ.',
      'net.horsligne.staff': 'Ɛntɛrinɛti tɛ. Aw ka yɛlɛmaw marala nin minɛn kɔnɔ.', 'net.envoi': 'A bɛ cira...',
      'net.termine': 'A cira ka ban.', 'net.interrompu': 'Cili jɔra. Foyi ma tunun, an bɛna a lajɛ tugun.', 'net.reessayer': 'A lajɛ tugun',
      'lang.titre': 'Baarakɛminɛn kan', 'lang.choisir': 'Kan sugandi', 'lang.brouillon': 'Bayɛlɛmani ma dafa: kan fɔbaga ka kan k\'a lajɛ.',
      'index.bienvenue': 'I danse', 'index.slogan': 'Kalan • Faamu • Se', 'index.statut': 'I ye jɔn ye?',
      'role.eleve': 'Kalanden', 'role.eleve.desc': 'Ne ye kalanden ye', 'role.prof': 'Karamɔgɔ', 'role.prof.desc': 'Ne ye karamɔgɔ ye',
      'role.admin': 'Ɲɛmɔgɔ', 'role.admin.desc': 'Ne bɛ lakɔli ɲɛminɛ', 'index.activer': 'Siɲɛ fɔlɔ? N ka jatebɔ daminɛ ni kode ye',
      'nav.accueil': 'Daminɛ', 'nav.eleves': 'Kalandenw', 'nav.recos': 'Laadilikanw', 'nav.sujets': 'Kalanbaaraw', 'nav.plus': 'Fɛn wɛrɛw',
      'nav.exercices': 'Degeliw', 'nav.diagnostic': 'Sɛgɛsɛgɛli', 'nav.profil': 'N ka kunnafoni', 'nav.messages': 'Cikanw',
      'menu.titre': 'Ɲɛw bɛɛ', 'menu.classe': 'Kalanso ka ɲɛfɔli', 'menu.asuivre': 'Kalanden minnu ka kan ka kɔlɔsi',
      'menu.groupes': 'Jɛkuluw ni baaraw', 'menu.contenus': 'Kunnafoniw minnu ka kan ka lajɛ', 'menu.banque': 'Kunnafoni latigɛlenw',
      'menu.profil': 'N ka kunnafoni', 'menu.suivi': 'Ciliw kɔlɔsili', 'menu.messages': 'Cikanw',
      'prof.envoyerSujet': 'Kalanbaara ci',
      'head.accueil': 'Karamɔgɔ ka daminɛ', 'head.eleves': 'Kalandenw ni jateminɛw', 'head.eleves.sub': 'Kalanso sugandi, o kɔ kalanden',
      'head.sujets': 'Kalanbaaraw ni degeliw cili', 'head.profil': 'N ka kunnafoni', 'head.profil.sub': 'Kunnafoniw, kalansow ni jateminɛw',
      'head.suivi': 'Ciliw kɔlɔsili', 'head.suivi.sub': 'Baaraw cogoya ni kalansow ka sendonni',
      'head.messages': 'Cikanw', 'head.messages.sub': 'Kalan ko cikanw ni i ka kalandenw ye',
      'stats.etape1': '1. Kalanso sugandi', 'stats.etape2': '2. Kalanden sugandi', 'stats.etape3': '3. Kalanden ka jateminɛw',
      'stats.maitrise': 'Sisan dɔnni', 'stats.moyenne': 'Baaraw cɛmancɛ', 'stats.participation': 'Sendonni', 'stats.evolution': 'Taa ɲɛ kabini daminɛ',
      'stats.courbe': 'Dɔnni taa ɲɛ', 'stats.competences': 'Dɔnni kalanko kelen kelen', 'stats.resultats': 'Jaabiw kalanbaara kelen kelen',
      'stats.difficultes': 'Gɛlɛyaw minnu yeli kɛra', 'stats.activite': 'Baaraw ni sendonni', 'stats.ecrire': 'Cikan ci kalanden ma',
      'stats.refus': 'Daɲɛ tɛ: nin kalanden tɛ i ka kalansow kɔnɔ.',
      'msg.titre': 'Cikanw', 'msg.placeholder': 'I ka cikan sɛbɛn kalan ko kan...', 'msg.envoyer': 'A ci',
      'msg.vide': 'Cikan foyi tɛ yen fɔlɔ. Ɲininkali kɛ i ka kalan ko kan.', 'msg.cadre': 'Nin cikan yɔrɔ ye kalan ko dɔrɔn de ye.',
      'msg.bloque.titre': 'Cikan ma ci', 'msg.verif': 'A bɛ lajɛ...', 'msg.conversations': 'Baro', 'msg.choisir': 'Kalanden sugandi ka baro da wuli.',
      'msg.aide': 'Dɛmɛ ɲininni', 'msg.demo': 'Lajɛli misali (sariya dɔnniw)',
      'profil.infos': 'N yɛrɛ ka kunnafoniw', 'profil.scolarite': 'N ka kalan', 'profil.classes': 'N ka kalansow', 'profil.stats': 'Jateminɛw',
      'profil.resultats': 'N ka jaabiw', 'profil.referent': 'Karamɔgɔ ɲɛmɔgɔ', 'profil.ecrire': 'Cikan ci karamɔgɔ ma',
      'profil.classe': 'Kalanso', 'profil.serie': 'Seri', 'profil.matricule': 'Matirikili', 'profil.etablissement': 'Lakɔli', 'profil.matiere': 'Kalanko',
      'profil.email': 'E-mail', 'profil.nom': 'Tɔgɔ', 'profil.langue': 'Kan', 'profil.reglages': 'N ka labɛnw',
      'eleve.bonjour': 'I ni ce,', 'eleve.messages': 'Cikanw karamɔgɔ ma'
    },
    wo: {
      'net.horsligne': 'Amul internet',
      'auth.espaceEleve': 'Barabu ndongo yi', 'auth.espaceProf': 'Barabu jàngalekat yi', 'auth.motdepasse': 'Baatu jàll', 'auth.connexion': 'Dugg', 'auth.ou': 'walla', 'auth.inscrire': 'Bind sa tur', 'auth.creer': 'Sos kont', 'auth.code': 'Am naa kood (sa yoon bu jëkk)',
      'commun.enregistrer': 'Denc', 'commun.annuler': 'Neenal', 'commun.fermer': 'Tëj', 'commun.ok': 'Waaw',
      'commun.envoyer': 'Yónnee', 'commun.retour': 'Dellu', 'commun.deconnexion': 'Génn', 'commun.modifier': 'Soppi',
      'commun.continuer': 'Kontine', 'commun.ouvrir': 'Ubbi', 'commun.voir': 'Xool',
      'net.ajour': 'Yeesal na', 'net.horsligne.eleve': 'Amul internet. Sa yokkute yi denc nañu ci jumtukaay bii.',
      'net.horsligne.staff': 'Amul internet. Seen coppite yi denc nañu ci jumtukaay bii.', 'net.envoi': 'Mungi yónnee...',
      'net.termine': 'Yónnee bi jeex na.', 'net.interrompu': 'Yónnee bi taxaw na. Dara réerul, dinañu ko jéemaat.', 'net.reessayer': 'Jéemaat',
      'lang.titre': 'Làkku jumtukaay bi', 'lang.choisir': 'Tànnal làkk', 'lang.brouillon': 'Tekki bu matul: ku làkk wi soxla na ko saytu.',
      'index.bienvenue': 'Dalal ak jàmm ci', 'index.slogan': 'Jàng • Xam • Tàggat', 'index.statut': 'Yow kan nga?',
      'role.eleve': 'Ndongo', 'role.eleve.desc': 'Man ndongo laa', 'role.prof': 'Jàngalekat', 'role.prof.desc': 'Man jàngalekat laa',
      'role.admin': 'Njiit', 'role.admin.desc': 'Maay toppatoo lekool bi', 'index.activer': 'Sa yoon bu jëkk? Tàmbali sama kont ak kood',
      'nav.accueil': 'Dalal', 'nav.eleves': 'Ndongo yi', 'nav.recos': 'Digle yi', 'nav.sujets': 'Sujet yi', 'nav.plus': 'Yeneen',
      'nav.exercices': 'Liggéey yi', 'nav.diagnostic': 'Saytu', 'nav.profil': 'Sama xët', 'nav.messages': 'Bataaxal yi',
      'menu.titre': 'Xët yépp', 'menu.classe': 'Tablo kalaas bi', 'menu.asuivre': 'Ndongo yi ñu war a topp',
      'menu.groupes': 'Mbooloo ak liggéey', 'menu.contenus': 'Li ñu war a saytu', 'menu.banque': 'Bànku li ñu dëggal',
      'menu.profil': 'Sama xët', 'menu.suivi': 'Toppatoo yónnee yi', 'menu.messages': 'Bataaxal yi',
      'prof.envoyerSujet': 'Yónnee sujet',
      'head.accueil': 'Dalalu jàngalekat', 'head.eleves': 'Ndongo yi ak seen lim', 'head.eleves.sub': 'Tànnal kalaas, ginnaaw ga ndongo',
      'head.sujets': 'Yónnee sujet ak liggéey', 'head.profil': 'Sama xët', 'head.profil.sub': 'Xibaar, kalaas ak lim',
      'head.suivi': 'Toppatoo yónnee yi', 'head.suivi.sub': 'Liggéey yi ak bokk gu kalaas yi',
      'head.messages': 'Bataaxal yi', 'head.messages.sub': 'Waxtaanu jàng ak say ndongo',
      'stats.etape1': '1. Tànnal kalaas', 'stats.etape2': '2. Tànnal ndongo', 'stats.etape3': '3. Limu ndongo bi',
      'stats.maitrise': 'Xam-xam leegi', 'stats.moyenne': 'Diggu liggéey yi', 'stats.participation': 'Bokk', 'stats.evolution': 'Yokkute ba ci njëlbéen',
      'stats.courbe': 'Yokkuteg xam-xam', 'stats.competences': 'Xam-xam ci mbir mu nekk', 'stats.resultats': 'Njureef ci sujet bu nekk',
      'stats.difficultes': 'Jafe-jafe yi ñu gis', 'stats.activite': 'Liggéey ak bokk', 'stats.ecrire': 'Bindal ndongo bi',
      'stats.refus': 'Duggub tere nañu ko: ndongo bii nekkul ci say kalaas.',
      'msg.titre': 'Bataaxal yi', 'msg.placeholder': 'Bindal sa bataaxal ci mbirum jàng...', 'msg.envoyer': 'Yónnee',
      'msg.vide': 'Amagul bataaxal. Laajal ci sa jàng.', 'msg.cadre': 'Bataaxal yii ñoo ngi jëm ci jàng rekk.',
      'msg.bloque.titre': 'Bataaxal bi yónneewul', 'msg.verif': 'Mungi saytu...', 'msg.conversations': 'Waxtaan yi', 'msg.choisir': 'Tànnal ndongo ngir ubbi waxtaan.',
      'msg.aide': 'Laaj ndimbal', 'msg.demo': 'Saytu bu misaal (sàrt yu ndaw)',
      'profil.infos': 'Sama xibaar', 'profil.scolarite': 'Sama jàng', 'profil.classes': 'Samay kalaas', 'profil.stats': 'Lim yi',
      'profil.resultats': 'Samay njureef', 'profil.referent': 'Sama jàngalekat', 'profil.ecrire': 'Bindal jàngalekat bi',
      'profil.classe': 'Kalaas', 'profil.serie': 'Seri', 'profil.matricule': 'Matrikul', 'profil.etablissement': 'Lekool', 'profil.matiere': 'Ñàkk',
      'profil.email': 'Imeel', 'profil.nom': 'Tur', 'profil.langue': 'Làkk', 'profil.reglages': 'Samay tànneef',
      'eleve.bonjour': 'Na nga def,', 'eleve.messages': 'Bataaxal ci jàngalekat bi'
    }
  };

  function langue() {
    const l = localStorage.getItem(LANGUE_KEY);
    return LANGUES[l] ? l : 'fr';   // ancienne valeur « af » => français
  }
  function t(cle, fr) {
    const l = langue();
    if (l === 'fr') return fr;
    const d = DICT[l] || {};
    return d[cle] != null ? d[cle] : fr;
  }

  /* ---- Traduction par phrase française (pages et textes écrits par le JS) ---- */
  const PHRASES = window.SARAH_PHRASES || {};
  const ESPACE = /\/eleves\//.test(location.pathname) ? 'eleve' : /\/professeurs\//.test(location.pathname) ? 'prof'
    : /\/administrateur\//.test(location.pathname) ? 'admin' : 'commun';
  const NE_PAS_TRADUIRE = 'script,style,textarea,input,select option,code,pre,[translate="no"],[data-no-i18n],[data-i18n],' +
    '.msg-thread,#expTitre,#expTexte,#expExemple,#expIA,.explain-text,#cavDetail,#cavListe';
  const ATTRS = ['placeholder', 'aria-label', 'title'];
  function phrase(fr) {
    const l = langue();
    if (l === 'fr') return null;
    const d = PHRASES[l]; if (!d) return null;
    const k = fr.replace(/\s+/g, ' ').trim();
    if (!k) return null;
    const v = d[ESPACE + '|' + k] != null ? d[ESPACE + '|' + k] : d[k];
    return v ? v : null;   // case vide = on garde le français
  }
  function exclu(el) { return !el || (el.closest && el.closest(NE_PAS_TRADUIRE)); }
  function traduirePhrases(root) {
    if (langue() === 'fr' || !PHRASES[langue()]) return;
    const base = root && root.nodeType === 1 ? root : document.body;
    if (!base || exclu(base)) return;
    const w = document.createTreeWalker(base, NodeFilter.SHOW_TEXT);
    const noeuds = []; let n;
    while ((n = w.nextNode())) noeuds.push(n);
    noeuds.forEach((t) => {
      if (exclu(t.parentElement)) return;
      const v = phrase(t.nodeValue);
      if (v) { const m = t.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/); t.nodeValue = m[1] + v + m[2]; }
    });
    [base].concat([...base.querySelectorAll('[placeholder],[aria-label],[title]')]).forEach((el) => {
      if (el.nodeType !== 1 || (el.closest && el.closest('[translate="no"],[data-no-i18n]'))) return;
      ATTRS.forEach((a) => { const x = el.getAttribute(a); const v = x && phrase(x); if (v) el.setAttribute(a, v); });
    });
  }
  /* Textes ajoutés plus tard par le JS (toasts, fenêtres, listes, auth.js…). */
  function observer() {
    if (langue() === 'fr' || !PHRASES[langue()] || !document.body) return;
    let attente = false;
    new MutationObserver(() => {
      if (attente) return; attente = true;
      requestAnimationFrame(() => { attente = false; traduirePhrases(document.body); });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  /* Traduit les éléments marqués data-i18n / data-i18n-attr sous root. */
  function traduireDOM(root) {
    const r = root || document;
    r.querySelectorAll('[data-i18n]').forEach((el) => {
      if (el.dataset.i18nFr == null) el.dataset.i18nFr = el.textContent;
      el.textContent = t(el.dataset.i18n, el.dataset.i18nFr);
    });
    r.querySelectorAll('[data-i18n-attr]').forEach((el) => {
      el.dataset.i18nAttr.split(';').forEach((paire) => {
        const p = paire.split(':'); if (p.length !== 2) return;
        const attr = p[0].trim(), cle = p[1].trim(), mem = 'i18nFr_' + attr.replace(/-/g, '_');
        if (el.dataset[mem] == null) el.dataset[mem] = el.getAttribute(attr) || '';
        el.setAttribute(attr, t(cle, el.dataset[mem]));
      });
    });
    /* Barre de navigation élève (HTML statique, identique sur chaque page) */
    const NAV_ELEVE = { 'acceuil.html': ['nav.accueil', 'Accueil'], 'exercices.html': ['nav.exercices', 'Exercices'], 'sujets.html': ['nav.sujets', 'Sujets'], 'diagnostic.html': ['nav.diagnostic', 'Diagnostic'], 'profil.html': ['nav.profil', 'Profil'] };
    r.querySelectorAll('.bottom-nav a.nav-link').forEach((a) => {
      const k = NAV_ELEVE[a.getAttribute('href')]; const lab = a.querySelector('span:last-child');
      if (k && lab) lab.textContent = t(k[0], k[1]);
    });
  }

  function definir(code) {
    if (!LANGUES[code]) return;
    localStorage.setItem(LANGUE_KEY, code);
    /* Les textes construits par le JS sont recalculés au rechargement : plus simple et sans oubli. */
    location.reload();
  }

  /* Fenêtre de choix de la langue (utilisée dans les trois espaces). */
  function ouvrirChoix() {
    const actuelle = langue();
    openModal({
      title: t('lang.titre', 'Langue de l\'interface'),
      body: Object.keys(LANGUES).map((c) => {
        const L = LANGUES[c];
        return '<label class="radio-row"><input type="radio" name="langueUi" value="' + c + '"' + (c === actuelle ? ' checked' : '') + '> <strong>' + esc(L.natif) + '</strong>' +
          (L.natif !== L.nom ? ' <span class="muted">(' + esc(L.nom) + ')</span>' : '') +
          (L.statut === 'brouillon' ? ' <span class="tag tag-simule">Brouillon</span>' : '') + '</label>';
      }).join('') +
        '<p class="muted" style="font-size:.78rem">Dioula, Kiswahili et Wolof : traductions provisoires, pas encore relues par des locuteurs. ' +
        'Les textes non traduits restent en français. Les explications de cours gardent leur propre réglage de langue.</p>',
      confirmLabel: t('commun.enregistrer', 'Enregistrer'),
      onConfirm: (b) => { const v = $('input[name="langueUi"]:checked', b).value; if (v !== actuelle) definir(v); }
    });
  }

  function appliquer() {
    const l = langue();
    document.documentElement.lang = l === 'dyu' ? 'dyu' : l;
    traduireDOM(document);
    traduirePhrases(document.body);
    observer();
    document.querySelectorAll('[data-langue-ui-nom]').forEach((el) => { el.textContent = LANGUES[l].natif + (LANGUES[l].statut === 'brouillon' ? ' (brouillon)' : ''); });
    /* Rappel discret, une fois par page, si la langue est un brouillon */
    if (LANGUES[l].statut === 'brouillon' && !document.getElementById('i18nBrouillon')) {
      const n = document.createElement('div');
      n.id = 'i18nBrouillon'; n.className = 'i18n-brouillon no-print';
      n.textContent = t('lang.brouillon', 'Traduction provisoire : à faire valider par un locuteur.');
      document.body.appendChild(n);
    }
  }

  window.SarahI18n = { LANGUES: LANGUES, DICT: DICT, PHRASES: PHRASES, ESPACE: ESPACE, langue: langue, t: t, traduireDOM: traduireDOM, traduirePhrases: traduirePhrases, definir: definir, ouvrirChoix: ouvrirChoix, appliquer: appliquer };
  document.addEventListener('DOMContentLoaded', appliquer);
  /* Tout bouton data-langue-ui (même ajouté plus tard par le JS) ouvre le choix. */
  document.addEventListener('click', (e) => { if (e.target.closest('[data-langue-ui]')) { e.preventDefault(); ouvrirChoix(); } });
  window.addEventListener('storage', (e) => { if (e.key === LANGUE_KEY) location.reload(); });
})();
