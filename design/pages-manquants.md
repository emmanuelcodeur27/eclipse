# Pages manquantes : ce qui a été ajouté au design et comment ça marche

Ce fichier compare le code reçu de l'équipe front (`design/codeexple/`) avec la
spécification `docs/Specification_pages_scenarios_NAWEIL_v4.txt` (26 écrans).

Le code de `codeexple` a été **découpé par acteur** dans `design/pages/` :
- `codeexple/interface élève/` (4 pages + `app.js` + `style.css`) → `pages/eleves/` ;
- `codeexple/sarah.html` (page unique : connexion + espace professeur + espace élève provisoire) → `pages/index.html`, `pages/eleves/`, `pages/professeurs/`.

Tout ce qui manquait par rapport à la spec a été **ajouté** dans le même style.
Chaque page ajoutée porte en haut le commentaire `PAGE AJOUTÉE`.

---

## 1. Organisation des dossiers

```
design/pages/
├── index.html                 PC1  Choix du statut (repris de sarah.html) + langue
├── commun/
│   ├── activation.html        PC3  Activer mon compte avec un code   (AJOUT)
│   └── etats.html             §10  Vitrine des états transversaux     (AJOUT)
├── eleves/
│   ├── connexion.html         PC2  repris de sarah.html (student-login)
│   ├── inscription.html            repris de sarah.html (student-signup)
│   ├── acceuil.html                repris de e1-accueil-eleve.html
│   ├── matieres.html          E1   Choisir une matière                (AJOUT)
│   ├── test-depart.html       E2   Test de départ                     (AJOUT)
│   ├── diagnostic.html        E3   repris de e2-mon-diagnostic.html + compléments
│   ├── parcours.html          E4   Mon parcours                       (AJOUT)
│   ├── explication.html       E5   Explication bilingue               (AJOUT)
│   ├── exercices.html              repris de e3-mes-exercices.html (liste des sujets)
│   ├── exercice.html          E6   Faire un exercice                  (AJOUT, reprend #quizPlayer)
│   ├── fin-seance.html        E7   Fin de séance                      (AJOUT)
│   ├── profil.html                 repris de e4-mon-profil-eleve.html
│   └── sujets.html                 repris de sarah.html (#studentRoot : sujets reçus)
│   (E8 Accessibilité = fenêtre ouverte par le bouton « Aa » sur toutes les pages élève)
├── professeurs/
│   ├── connexion.html         PC2  repris de sarah.html (teacher-login)
│   ├── inscription.html            repris de sarah.html (teacher-signup)
│   ├── acceuil.html           T1   repris de sarah.html (#view-accueil) + compléments
│   ├── eleves.html            T3   repris de sarah.html (#view-eleves) = fiche élève
│   ├── sujets.html                 repris de sarah.html (#view-sujets)
│   ├── profil.html                 repris de sarah.html (#view-profil) = suivi des envois
│   ├── classe.html            T2   Tableau de bord de la classe       (AJOUT)
│   ├── recommandations.html   T4   Recommandations à traiter          (AJOUT)
│   ├── a-suivre.html          T5   Élèves à suivre                    (AJOUT)
│   ├── groupes.html           T6   Groupes et activités               (AJOUT)
│   ├── modifier-activite.html T7   Modifier une activité              (AJOUT)
│   ├── contenus-a-verifier.html T8 Contenus à vérifier                (AJOUT)
│   └── banque.html            T9   Banque de contenu validé           (AJOUT)
│   (T10 Graphe des compétences = fenêtre ouverte depuis T2 et T4)
├── administrateur/                                                    (DOSSIER AJOUTÉ)
│   ├── connexion.html         PC2  Connexion administrateur
│   ├── acceuil.html           A1   Synchro, modèle d'IA, sauvegardes, paramètres
│   ├── comptes.html           A2   Comptes et codes d'activation
│   ├── packs.html             A3   Packs de matière
│   ├── resultats.html         R1   Résultats et coûts
│   └── equite.html            R2   Analyse d'équité (lecture seule pour les profs : ?lecture=1)
└── assets/
    ├── css/commun.css   bandeaux, étiquettes, jauges, fenêtres, impression (tous les acteurs)
    ├── css/eleve.css    style élève (copie de codeexple/style.css + ajouts)
    ├── css/staff.css    style prof/admin (bloc <style> de sarah.html + ajouts)
    ├── css/tailwind.css GÉNÉRÉ (ne pas modifier à la main) : voir « Régénérer le CSS » plus bas
    ├── js/commun.js     stockage, session, fenêtres, bandeaux réseau / IA, conflits
    ├── js/auth.js       connexion, inscription, activation (handleAuth de sarah.html)
    ├── js/demo-data.js  données SIMULÉES (packs, graphe, classe, recommandations...)
    ├── js/eleve.js      espace élève (app.js découpé + pages ajoutées)
    ├── js/prof.js       espace professeur (logique de sarah.html découpée)
    ├── js/prof-outils.js pages professeur ajoutées (T2, T4 à T10)
    └── js/admin.js      espace administrateur
```

Les noms de fichiers existants ont été gardés tels quels (`acceuil.html` avec
deux « c ») pour ne pas casser les liens de l'équipe front.

**Régénérer le CSS Tailwind** (après avoir ajouté une classe Tailwind dans une
page ou un fichier JS des espaces prof / admin) :

```
cd design
npm install        (une seule fois : installe tailwindcss v3 dans design/node_modules)
npm run css        (régénère pages/assets/css/tailwind.css)
npm run css:watch  (régénère automatiquement pendant qu'on modifie les pages)
```

Une classe absente du fichier généré n'a simplement aucun effet : en cas
d'affichage cassé, relancer `npm run css`.

**Pour tester :** ouvrir `design/pages/index.html` dans un navigateur.
Créer un compte professeur, ajouter une classe (avec sa série) et un élève :
un code d'activation s'affiche. Ensuite, dans un autre onglet, aller sur
« Activer mon compte » avec ce code. Les deux espaces partagent les mêmes
données (localStorage, clés `sarah_db_v1` et `sarah_session_v1`, comme dans `sarah.html`).

---

## 2. Ce qui a changé dans le code repris

| Où | Avant (codeexple) | Après (pages) | Pourquoi |
|---|---|---|---|
| sarah.html | 1 page, onglets cachés en JS | 1 fichier HTML par vue | demande de l'équipe ; une page = un template Django |
| sarah.html | `setActiveTab('sujets', pre)` | `sujets.html?classe=&dest=&type=&comp=` | le pré-remplissage passe par l'adresse |
| sarah.html | classe = un nom | classe = nom + **série** (A ou C) | spec T1 : les matières dépendent de la série |
| sarah.html | élève ajouté sans mot de passe | élève ajouté avec un **code d'activation** | spec PC3 |
| sarah.html | « Français / Wolof / Dioula » | « Français / langue africaine » | spec : UNE langue africaine, encore à choisir |
| sarah.html | interrupteur « Mode hors-ligne » | « Simuler une coupure réseau (démo) » | l'hors-ligne n'est pas une option : il est toujours actif |
| sarah.html | Google Fonts (Inter, Playfair) | polices système | spec : polices système, rien à télécharger hors ligne |
| e1-accueil | formulaire « Connexion (nom facultatif) » | supprimé : le nom vient du compte | évite deux connexions différentes |
| app.js | progression dans `sarah_eleve_zero_v3` (une seule pour tout l'appareil) | une progression **par élève** (`sarah_eleve_v4:<id>`) | ordinateur partagé par plusieurs élèves |
| e3-mes-exercices | lecteur de questions intégré (#quizPlayer) | page E6 `exercice.html` avec indice, audio, passer | spec E6 |
| style.css | barre du bas à 4 entrées | 5 entrées (ajout « Sujets ») | les sujets envoyés par le prof étaient invisibles |
| tout | bandeau d'état absent | bandeau réseau + bandeau « sans IA » sur toutes les pages | spec section 10 |

---

## 3. Pages et éléments ajoutés : comment ils fonctionnent

Pour chaque page : ce qu'elle fait dans la maquette, puis ce qu'elle appellera
dans l'application Django (voir aussi `docs/Modele_donnees_et_sequences_NAWEIL_v3(1).txt`, section 9).

### Communs

**PC1 – `index.html` (repris + complété).** Choix Élève / Professeur / **Administrateur**
(ajouté), puis la page `connexion.html` du dossier de l'acteur. Sélecteur de
langue mémorisé sur l'appareil. Lien « Activer mon compte ».

**PC3 – `commun/activation.html` (ajout).** L'élève (ou le prof créé par
l'administrateur) entre le code reçu, choisit son mot de passe et sa langue.
Le code ne sert qu'une fois. → `POST /api/auth/activer`.

**`commun/etats.html` (ajout).** Montre tous les états de la section 10 de la spec,
à utiliser pendant la soutenance : bandeau en ligne / hors ligne / synchro en
cours / terminée / interrompue (jamais rouge), mode sans IA, fenêtre de conflit,
étiquettes, jauge de maîtrise (couleur + symbole + mot), confiance (mot + jauge),
squelette de chargement.

### Élève

**E1 – `matieres.html`.** Tuiles des matières de la **série de l'élève** (série
de sa classe). Un pack « squelette » s'affiche « En préparation » et n'est pas
cliquable. Première visite → test de départ ; sinon → parcours.
→ `GET /api/packs?serie=`.

**E2 – `test-depart.html`.** Questions une par une, « Je ne sais pas » possible,
lecture audio, **pas de note ni de correction**. Chaque réponse est gardée
sur l'appareil, donc on reprend où on s'était arrêté après une coupure. À la fin :
calcul de la maîtrise par compétence, puis `trouver_lacune()` (remonte les prérequis).
→ réponses dans la file `POST /api/sync`.

**E3 – `diagnostic.html` (repris + complété).** On garde l'anneau, la courbe et
les compétences du design. Ajouts : « Voici où tu en es », « ce que tu maîtrises » /
« ce que tu dois revoir » (jauge à 3 niveaux), **confiance** (mot + jauge),
message « ton professeur vérifie ton parcours », bouton « Commencer la révision »,
bouton discret « Ce résultat ne me semble pas juste » (fenêtre avec 3 motifs).
La contestation part chez le prof (T4). → `POST /api/contestation`.

**E4 – `parcours.html`.** Étapes dans l'ordre du graphe : maîtrisée ✓, en cours
(en orange), à faire, verrouillée 🔒 si un prérequis n'est pas acquis. Mention
« choisi par ton professeur » ou « en attente de validation ». Contestation possible par étape.

**E5 – `explication.html`.** Explication courte, version simplifiée, exemple,
**origine** (Généré par IA / Banque validée / Rédigé par un enseignant) et
**source**, glossaire FR ↔ langue africaine, audio. Bascule FR / LA en haut.
La traduction n'est pas écrite (`traduction: null`) : elle doit être rédigée
puis relue par un locuteur. « Je n'ai pas compris » → version simplifiée + signal au prof (T5).

**E6 – `exercice.html`.** Reprend le lecteur de questions de `e3-mes-exercices.html`.
Ajouts : indice, audio, « Passer », explication de l'erreur (pas seulement
« faux »). **3 erreurs de suite** → retour à l'explication du prérequis + signal
« difficulté persistante » (T5). La maîtrise est recalculée sur l'appareil
(copie JS de `maj_maitrise()`), puis synchronisée.

**E7 – `fin-seance.html`.** Résumé encourageant, maîtrise avant → après,
message « tes progrès sont gardés » si hors ligne, synchro automatique si en
ligne, bouton « Terminer et me déconnecter » (ordinateur partagé).

**E8 – Accessibilité (fenêtre « Aa »).** Taille du texte (3 tailles), contraste
élevé, audio, texte simplifié, langue. Appliqué immédiatement et gardé par élève.

### Professeur

**T1 – `acceuil.html` (repris + complété).** On garde tout `#view-accueil`.
Ajouts sur chaque classe : série, nombre de recommandations à traiter, nombre
d'élèves à suivre, lien vers le tableau de classe. Barre du bas : Accueil,
Élèves, **Recos**, Sujets, **Plus** (menu vers toutes les autres pages).

**T2 – `classe.html`.** Carte de chaleur élèves × compétences : cellules
✗ À revoir / ◐ En cours / ✓ Maîtrisé, en-têtes fixes (lisible avec 80 élèves),
tri en cliquant sur une colonne, filtre « seulement à revoir », compteurs par
compétence, impression. → `GET /api/classe/<id>/maitrises`.

**T3 – `eleves.html` (repris).** Fiche élève de `sarah.html` + lien vers la
recommandation en cours, option « mettre en pause » sur la note pédagogique,
code d'activation visible tant que l'élève n'a pas activé son compte.

**T4 – `recommandations.html`.** Liste + détail. Pour chaque recommandation :
ce que Sarah propose, **pourquoi** (erreurs observées), confiance, exercices
avec leur origine, lien vers le graphe. Actions : **Valider / Modifier / Refuser
(avec motif) / Reporter**. Étiquette **« Délai dépassé »** au-delà de 24 h
(l'élève continue en révision en attendant). **Contestations** des élèves :
Maintenir ou Corriger le diagnostic. Bouton de démo pour la **fenêtre de conflit**
(deux profs valident en même temps → réponse 409 → choisir ma version /
l'autre / fusionner). Mode sans IA : les exercices générés sont masqués.
→ `GET /api/recommandations`, `POST /api/recommandations/<id>/decision` (avec `version`).

**T5 – `a-suivre.html`.** Élèves avec des signaux (échecs répétés, absence,
« pas compris »), niveau de risque, confiance, action proposée. Boutons
« Planifier », « Fausse alerte », « Déjà géré ». **Alerte d'équité** en haut,
avec un lien vers R2 en lecture seule. Les signaux envoyés par les vrais
élèves de la maquette (E5, E6) apparaissent ici.

**T6 – `groupes.html`.** Groupes de besoin proposés (un par lacune), changement
de groupe par **glisser-déposer**, « Générer les activités » (banque validée
+ IA si autorisée), **impression de fiches papier** en noir et blanc.

**T7 – `modifier-activite.html`.** Ouvert depuis T4 ou T6 : consigne, ordre des
exercices, retirer, ajouter depuis la banque validée, rédiger un exercice,
difficulté. L'enregistrement crée une **nouvelle version**.

**T8 – `contenus-a-verifier.html`.** Tout contenu produit par l'IA passe ici
avant d'être montré à un élève. Le contenu est découpé en affirmations, et chacune
est reliée à sa **source** dans la banque. Une affirmation **sans source** est
signalée en rouge. Actions : Valider (bloqué si une affirmation est fausse), Corriger, Rejeter (motif).
L'exemple c1 est une **vraie erreur** du modèle `llama3.2:3b` relevée pendant
notre test (« ajouter les dénominateurs ») : parfait pour le scénario de démo.

**T9 – `banque.html`.** Tableau des contenus validés : recherche, filtres
(compétence, langue, statut), origine, qui a validé et quand, ajout manuel.
C'est ce que voient les élèves en mode sans IA.

**T10 – Graphe des compétences (fenêtre).** Boîtes = compétences colorées
par la maîtrise moyenne de la classe, flèches = prérequis. Un clic affiche
les prérequis, ce que la compétence débloque, et le nombre d'élèves à revoir.

### Administrateur (acteur absent de codeexple)

**Connexion.** Pas d'inscription libre. Dans la maquette, au premier lancement,
le premier identifiant saisi devient l'administrateur.

**A1 – `acceuil.html`.** État de synchronisation par appareil (écritures en
attente), **conflits à arbitrer**, choix du **modèle d'IA** (externe / local
`qwen2.5:3b` / sans IA ; le choix active le bandeau « Mode sans IA » partout),
test du modèle, **sauvegarde** (téléchargement JSON) et **restauration**,
paramètres (délai « Délai dépassé », conservation locale, données simulées / mesurées).

**A2 – `comptes.html`.** Listes élèves / professeurs / administrateurs, création
d'un compte professeur avec code d'activation, **import d'une liste d'élèves**
(`Nom ; Matricule`), nouveau code (mot de passe oublié), désactivation,
impression des codes.

**A3 – `packs.html`.** Packs par série (complet / réduit / squelette), version
installée, mise à jour disponible, vérification (schéma JSON, graphe sans cycle,
nombre d'exercices, relecture de la traduction, sources), graphe du pack.

**R1 – `resultats.html`.** Blocs dépliables : comparaison adaptatif / classique,
coûts mensuels en FCFA avec **curseurs** (nombre d'apprenants, budget),
décisions **garder / couper / remplacer** qui recalculent le coût, méthode.
**Toutes les valeurs sont des exemples** (étiquette « Simulé ») en attendant
`simuler_cohorte()`. Export CSV.

**R2 – `equite.html`.** Comparaison de deux profils (série, langue, niveau de
lecture, équipement) sur 4 indicateurs. Un écart d'au moins 10 points est signalé ⚠, et une
mise en garde s'affiche pour les petits groupes (moins de 30 élèves). Taux de fausses alertes.
Ouvert aux professeurs **en lecture seule** (`?lecture=1`).

---

## 4. Écarts avec la spec à trancher en équipe

1. **Connexion élève.** La spec PC2 prévoit classe + nom + code à 4 chiffres ; le
   design utilise matricule + mot de passe. La maquette garde le **matricule**
   (déjà dessiné) et ajoute l'**activation par code** (PC3). À valider.
2. **Inscription libre** (élève et professeur). La spec prévoit des comptes
   créés par le professeur (élèves) et par l'administrateur (professeurs). Les
   pages d'inscription du design sont gardées pour la démo ; on peut les retirer.
3. **Langue africaine.** Le design citait Wolof et Dioula ; la spec en demande
   **une seule**, encore à choisir. Partout : « langue africaine (à choisir) ».
4. **Calcul de la maîtrise.** `app.js` utilise des XP et des niveaux (jeu). Le
   moteur utilisera **BKT** (`maj_maitrise()`). Les XP peuvent rester comme
   motivation, mais la jauge de maîtrise doit venir du moteur.
5. **Tailwind par CDN : RÉGLÉ.** `sarah.html` chargeait Tailwind depuis internet
   (ne marche pas hors ligne). Les pages utilisent maintenant un fichier statique
   `assets/css/tailwind.css` (19 Ko), généré à partir de `design/tailwind.config.js`.
   Plus aucune page ne dépend d'internet.
6. **localStorage → IndexedDB + API.** La maquette garde tout dans localStorage.
   L'application gardera les réponses et la file de synchro dans **IndexedDB**,
   et les données partagées sur le serveur (API Django).
7. **Mots de passe.** Le hachage SHA-256 dans le navigateur est seulement pour la
   maquette ; le vrai hachage est fait par Django (Argon2).
8. **Spec section 12 : « Django + SQLite ».** Le modèle de données prévoit
   **PostgreSQL** (déjà installé). Corriger la spec.
9. **Valeurs R1 / R2.** Ce sont des exemples ; elles seront remplacées par les
   sorties du moteur (graine et paramètres enregistrés).

## 5. Priorités (rappel spec)

- **P1** (à finir pour la démo) : PC1, PC2, E1, E2, E3, E6, T1, T2, T4, bandeaux.
- **P2** : PC3, E5, T3, T5, T6, T8, T10, A1, A3, R1, R2.
- **P3** : E4, E7, E8, T7, T9, A2.

Toutes ces pages existent maintenant en maquette ; le travail restant est le
branchement sur l'API Django.

---

## Évolution du 18/12/2026 (messagerie, statistiques, profils, langues)

Voir `bilan-design.txt` à la racine du projet : nouvelles pages `eleves/messages.html`,
`professeurs/messages.html`, `professeurs/suivi.html` (ancien contenu de `profil.html`),
nouveaux scripts `i18n.js`, `moderation.js`, `messagerie.js`.
