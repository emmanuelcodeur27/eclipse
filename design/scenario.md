# SARAH : scénario de navigation, page par page

Ce document décrit **ce qu'on voit** sur chaque page et **où mène chaque clic**,
depuis le lancement de l'application. Il sert de base à la réunion avec
l'équipe design.

- Pages : `design/pages/` (ouvrir `index.html`).
- Pour lancer en local : serveur sur `http://127.0.0.1:8000/index.html`.
- Le code de chaque écran (PC1, E3, T4…) est celui de la spécification v4.
- ⭐ = écran du parcours de démo devant le jury (voir la fin du document).

> **Mode simulation (actif en ce moment).** Les contrôles sont en pause : un clic
> sur un statut ouvre directement la connexion, « Se connecter » entre sans
> vérifier, et « Suivant » avance même sans réponse. Un badge orange
> « Simulation : contrôles en pause » le rappelle en haut à gauche.
> Pour réactiver les contrôles : `SARAH_SIMULATION = false` dans `assets/js/commun.js`.

---

## 0. Vue d'ensemble

```
                         index.html (PC1)
              ┌──────────────┼───────────────┐
           Élève         Professeur     Administrateur
              │              │               │
   eleves/connexion   professeurs/connexion   administrateur/connexion
              │              │               │
   eleves/acceuil     professeurs/acceuil     administrateur/acceuil
   (barre du bas :    (barre du bas :         (barre du bas :
    Accueil, Exercices, Accueil, Élèves, Recos, Accueil, Comptes, Packs,
    Sujets, Diagnostic, Sujets, Plus)          Résultats, Équité)
    Profil)
```

Les trois espaces partagent les mêmes données dans le navigateur : ce que fait
l'élève (contestation, « je n'ai pas compris »…) apparaît chez le professeur.

---

## 1. Au lancement : page d'accueil `index.html` (PC1) ⭐

**On voit :**
- en haut à droite, le choix de la langue : **Français** / **Langue africaine** ;
- « Bienvenue sur Sarah ! », puis « Apprends • Comprends • Réussis » ;
- la question « Quel est votre statut ? » avec 3 boutons : **Élève**,
  **Professeur**, **Administrateur** ;
- le bouton **Continuer** ;
- le lien « Première fois ? Activer mon compte avec un code » ;
- en bas, deux liens de démo : « voir les états » et « créer les comptes de test ».

**Clics :**

| Je clique sur | Je vais vers |
|---|---|
| Élève | `eleves/connexion.html` |
| Professeur | `professeurs/connexion.html` |
| Administrateur | `administrateur/connexion.html` |
| Continuer | connexion du statut choisi (simulation : Élève si rien n'est choisi) |
| Français / Langue africaine | change la langue mémorisée (traduction à écrire) |
| Activer mon compte | `commun/activation.html` |
| Démo : voir les états | `commun/etats.html` |
| Démo : créer les comptes de test | fenêtre avec les identifiants de démo |

**Comptes de démo :** prof `prof@sarah.demo` / `prof123` ;
élèves `26C0001` et `26C0002` / `eleve123` ; élève à activer : code `DEMO03` ;
admin `admin` / `admin1234`. Classe : Seconde C1, série C.

---

## 2. Pages communes

### `commun/activation.html` (PC3) : activer mon compte
**On voit :** code d'activation, nouveau mot de passe, confirmation, langue préférée
(Français / langue africaine), bouton **Activer**.
**Où on obtient le code :** le prof le reçoit quand il ajoute un élève (page Élèves),
l'admin quand il crée un compte (page Comptes).

| Je clique sur | Je vais vers |
|---|---|
| Activer (code d'élève) | `eleves/acceuil.html` |
| Activer (code de professeur) | `professeurs/acceuil.html` |
| ‹ Retour | `index.html` |

### `commun/etats.html` : vitrine des états (pour la soutenance)
Boutons qui affichent chaque état sans rien casser :
- bandeau réseau : **En ligne**, **Hors ligne**, **Synchro en cours**,
  **Synchro terminée**, **Synchro interrompue** (avec « Réessayer ») ;
  jamais en rouge ;
- **Passer en mode sans IA** / Réactiver l'IA ;
- **Ouvrir la fenêtre de conflit** (deux versions côte à côte : garder la mienne,
  garder l'autre, fusionner) ;
- toutes les étiquettes : Simulé, Mesuré en démo, Généré par IA, Banque validée,
  Rédigé par un enseignant, Délai dépassé, Contestée ;
- jauge de maîtrise (✗ À revoir, ◐ En cours, ✓ Maîtrisé) et confiance (Faible,
  Moyenne, Élevée) ;
- squelette de chargement.

---

## 3. Espace ÉLÈVE

**Partout dans l'espace élève :**
- **barre du bas** : Accueil · Exercices · Sujets · Diagnostic · Profil ;
- **bouton « Aa »** en bas à droite, qui ouvre les réglages d'accessibilité (E8) ;
- **bandeau réseau** en haut : « À jour », ou « Hors ligne. Tes progrès sont
  gardés sur cet appareil ».

### 3.1 `eleves/connexion.html` (PC2)
**On voit :** logo SARAH, « Espace Élève », matricule, mot de passe (avec l'œil
pour l'afficher), **Se connecter**, **S'inscrire**, « J'ai un code d'activation ».
Si quelqu'un est déjà connecté sur ce poste : « Une session est ouverte : X.
Continuer • Ce n'est pas moi ».

| Je clique sur | Je vais vers |
|---|---|
| Se connecter | `eleves/acceuil.html` |
| S'inscrire | `eleves/inscription.html` |
| J'ai un code d'activation | `commun/activation.html` |
| Ce n'est pas moi | ferme l'ancienne session, reste sur la page |
| ‹ Retour | `index.html` |

### 3.2 `eleves/inscription.html`
Nom complet, matricule, mot de passe, confirmation.
**S'inscrire** mène à l'accueil élève, **Se connecter** à la connexion.
*(Pas prévu par la spec : les comptes devraient être créés par le prof. À décider.)*

### 3.3 `eleves/acceuil.html` : accueil élève
**On voit, de haut en bas :**
1. barre du haut : 📶 (simuler hors ligne), SARAH, 🔔 (sujets reçus) ;
2. carte profil : initiales, « Bonjour, prénom », classe et série, niveau,
   barre d'XP ;
3. carte **« Choisir une matière »** ;
4. carte « Prêt pour tes exercices ? » avec **+1 Exercice réussi** et
   **Mes exercices** ;
5. 4 tuiles : **Mon parcours**, **Exercices à faire**, **Exercices finis**,
   **Mon diagnostic** ;
6. progression globale (anneau) et **Remettre à 0 %**.

| Je clique sur | Je vais vers |
|---|---|
| 📶 | active / coupe la simulation hors ligne (le bandeau change) |
| 🔔 | `sujets.html` |
| Choisir une matière | `matieres.html` |
| +1 Exercice réussi | +10 XP (démo), reste sur la page |
| Mes exercices | `exercices.html` |
| ✕ sur la carte | cache la carte |
| Mon parcours | `parcours.html` |
| Exercices à faire | `exercices.html` |
| Exercices finis | `profil.html` |
| Mon diagnostic | `diagnostic.html` |
| Remettre à 0 % | efface la progression de démo |

### 3.4 `eleves/matieres.html` (E1) : choisir une matière
**On voit :** « Bonjour, que veux-tu travailler ? », la série de l'élève, puis une
tuile par matière **de sa série** (série A : Mathématiques, Français,
Histoire-Géo ; série C : Mathématiques, Physique-Chimie, SVT). Chaque tuile
indique son état : « Pas encore commencé », « En cours », « À revoir » ou
« En préparation ». Bascule **FR / LA** en haut.

| Je clique sur | Je vais vers |
|---|---|
| une matière jamais commencée | `test-depart.html?pack=…` |
| une matière dont le test est fait | `parcours.html` |
| une matière « En préparation » | rien (grisée, non cliquable) |

### 3.5 `eleves/test-depart.html` (E2) : test de départ ⭐
**On voit :** « Test de départ, Mathématiques », « Réponds sans stress… »,
la barre de progression et « Question 1 sur 8 », la question, 3 choix,
**Je ne sais pas**, **Suivant**, 🔊 en haut.
**Pas de note et pas de correction pendant le test.**

| Je clique sur | Résultat |
|---|---|
| un choix | il est sélectionné |
| Suivant | question suivante (en simulation : même sans réponse) |
| Je ne sais pas | question suivante |
| 🔊 | lit la question à voix haute |
| ‹ | retour à `matieres.html`, les réponses sont gardées |
| après la question 8 | « Calcul de ton résultat… », puis `diagnostic.html` |

### 3.6 `eleves/diagnostic.html` (E3) : mon diagnostic ⭐
**On voit :**
1. carte profil ;
2. **« Voici où tu en es »** : « Le point qui bloque : Fractions de même
   dénominateur, qui est nécessaire pour… » et la **confiance** (mot + jauge) ;
3. **Ce que tu maîtrises** / **Ce que tu dois revoir** (✗ ◐ ✓) ;
4. « Ton professeur vérifie ton parcours. En attendant, voici des exercices de révision » ;
5. **Commencer la révision**, **Voir mon parcours**, **Écouter ce résultat** ;
6. le design d'origine : « Point à renforcer », anneau de maîtrise, courbe
   S1 → S4, détail des compétences ;
7. **Faire mes exercices conseillés** ;
8. lien discret **« Ce résultat ne me semble pas juste »**.

| Je clique sur | Je vais vers |
|---|---|
| Commencer la révision | `explication.html?comp=…` |
| Voir mon parcours | `parcours.html` |
| Écouter ce résultat | lecture audio |
| Faire mes exercices conseillés | `exercices.html` |
| Ce résultat ne me semble pas juste | fenêtre avec 3 motifs (clic par erreur, énoncé mal compris, ordinateur partagé), puis **Envoyer**. La contestation apparaît chez le prof (Recos) |
| (pas encore de test) Choisir une matière | `matieres.html` |

### 3.7 `eleves/parcours.html` (E4) : mon parcours
**On voit :** des onglets par matière, puis la liste des étapes dans l'ordre des
prérequis :
- ✓ **Maîtrisée** ;
- **En cours** (en orange), avec « Choisi par ton professeur (en attente de validation) » ;
- **À faire** ;
- 🔒 **Verrouillée** (un prérequis manque).

Sous chaque étape : « Cette étape ne me semble pas juste ».

| Je clique sur | Je vais vers |
|---|---|
| l'étape en cours (explication pas encore lue) | `explication.html?comp=…` |
| une étape ouverte | `exercice.html?sujet=…` |
| une étape verrouillée | rien |
| Cette étape ne me semble pas juste | fenêtre de contestation |

### 3.8 `eleves/explication.html` (E5) : explication courte
**On voit :** le titre, un texte de 5 à 8 lignes, un **exemple**, l'**origine**
(« Rédigé par un enseignant », « Banque validée » ou « Généré par IA ») avec le
lien **Source**, le bouton **🔊 Écouter**, le **petit glossaire** FR ↔ langue
africaine (repliable), la bascule **FR / LA**, puis **Je n'ai pas compris** et
**J'ai compris →**. En mode sans IA : « Explication pré-enregistrée ».

| Je clique sur | Résultat |
|---|---|
| FR / LA | change la langue du texte (traduction pas encore écrite : message d'attente) |
| Source | affiche la source du contenu |
| 🔊 Écouter | lecture audio |
| J'ai compris | `exercice.html?sujet=…` |
| Je n'ai pas compris | « Ton professeur sera prévenu » et une version plus simple apparaît. Le signal arrive chez le prof (À suivre) |

> **À faire (cahier des charges, section 04) :** c'est ici que l'IA doit vraiment
> travailler. « Je n'ai pas compris » demandera une reformulation au modèle local
> (`qwen2.5:3b`), vérifiée sur la banque validée, avec l'étiquette « Généré par IA,
> en attente de relecture enseignant », puis envoyée en T8.

### 3.9 `eleves/exercices.html` : mes exercices et sujets (design d'origine)
**On voit :** les filtres **Tout / À faire / En cours / Terminés**, puis 3 cartes :
Sujet #14 Calculs & Fractions, Sujet #12 Inégalités, Sujet #13 Équations, chacune
avec sa barre de progression et son bouton.

| Je clique sur | Je vais vers |
|---|---|
| un filtre | n'affiche que les sujets de cet état |
| Commencer / Continuer / Ouvrir | `exercice.html?sujet=14` (ou 12, 13) |

### 3.10 `eleves/exercice.html` (E6) : faire un exercice ⭐
**On voit :** le titre du sujet, le niveau, « Exercice 1 sur 5 », la question,
les choix, **💡 Indice**, **🔊 Écouter**, **Passer**, **Valider**, et
« Terminer la séance » en bas.

| Je clique sur | Résultat |
|---|---|
| un choix puis Valider | juste : « Juste ! +10 XP » ; faux : **explication de l'erreur** (pas seulement « faux ») |
| Valider sans choix | simulation : compté juste ; sinon « Choisis une réponse » |
| 💡 Indice | affiche un indice |
| 🔊 Écouter | lit la question |
| Passer | compté comme une erreur, explication affichée |
| Suivant → | exercice suivant ; après le dernier : `fin-seance.html` |
| **3 erreurs de suite** | message « on revoit d'abord une notion plus simple », lien vers l'explication du prérequis, signal « difficulté persistante » chez le prof |
| Terminer la séance | `fin-seance.html` |

### 3.11 `eleves/fin-seance.html` (E7) : fin de séance
**On voit :** 🎉 « Séance terminée ! », « 5 exercices faits, 4 réussis », un
message encourageant, la compétence travaillée, la maîtrise **au départ → maintenant**,
et, si on est hors ligne, « tes progrès sont gardés sur cet appareil ».
La synchronisation se lance seule si on est en ligne.

| Je clique sur | Je vais vers |
|---|---|
| Continuer mon parcours | `parcours.html` |
| Terminer et me déconnecter | `index.html` (important sur un ordinateur partagé) |

### 3.12 `eleves/profil.html` : mon profil (design d'origine)
**On voit :** avatar, nom, matricule et classe, niveau, 3 statistiques, les
matières avec leur barre, les réglages **Audio bilingue**, **Simuler le mode
hors-ligne**, **Lecture vocale**, **Taille, contraste… Ouvrir**, puis le
professeur référent.

| Je clique sur | Résultat |
|---|---|
| Mes réglages / Ouvrir | réglages d'accessibilité (E8) |
| Se déconnecter | `index.html` |
| Simuler le mode hors-ligne | le bandeau passe à « Hors ligne » |
| Envoyer un message | message de confirmation (démo) |

### 3.13 `eleves/sujets.html` : sujets reçus
**On voit :** le matricule, « Rattaché à Prof X • Seconde C1 », puis la liste
des sujets envoyés par le professeur (titre, matière, compétence, nombre
d'exercices, échéance, consigne) avec l'état **À faire** ou **Rendu (x %)**.

### 3.14 Fenêtre « Aa » (E8) : accessibilité
Taille du texte (3 « A »), **Contraste élevé**, **Audio**, **Texte simplifié**,
langue **Français / Langue africaine**, « Remettre les réglages par défaut »,
**Fermer**. Chaque réglage s'applique tout de suite et reste gardé pour cet élève.

---

## 4. Espace PROFESSEUR

**Partout dans l'espace professeur :**
- **en-tête** : ‹ (retour à l'accueil), titre de la page, pastille **À jour /
  Hors ligne**, bouton **Envoyer un sujet**, 🔔 avec le nombre d'envois en cours,
  qui mène au suivi ;
- **barre du bas** : Accueil · Élèves · Recos · Sujets · **Plus** ;
- **Plus** ouvre un menu : Tableau de classe (T2), Élèves à suivre (T5), Groupes (T6),
  Contenus à vérifier (T8), Banque (T9), Profil & suivi, **Se déconnecter**.
  (L'analyse d'équité n'est pas dans ce menu : le prof y accède seulement
  depuis le bandeau d'alerte de « Élèves à suivre », comme le prévoit la spec.)

### 4.1 `professeurs/connexion.html` (PC2)
Email, mot de passe. **Se connecter** mène à `professeurs/acceuil.html`,
**Créer un compte** à `inscription.html`.

### 4.2 `professeurs/inscription.html`
Nom, email, mot de passe, confirmation. **S'inscrire** mène à l'accueil
professeur. *(La spec prévoit des comptes créés par l'admin : à décider.)*

### 4.3 `professeurs/acceuil.html` (T1) : accueil enseignant
**On voit :**
1. carte du prof : avatar, nom, matière et classes, établissement, bouton
   **Envoyer un sujet** ;
2. 4 chiffres : **Classes**, **Élèves**, **Sujets validés**, **Taux de réussite** ;
3. **Mes classes** : chaque classe avec sa **série**, son effectif, sa lacune
   principale, sa moyenne, et 3 pastilles (**recommandations à traiter**,
   **élèves à suivre**, **Tableau de classe**), plus le bouton **Nouvelle classe** ;
4. **Diagnostic élève • Aperçu** : un élève, sa lacune, le bouton **Remédier** ;
5. **Paramètres & langues** : explications bilingues, simuler une coupure
   réseau, IA (mode de secours) ;
6. **Suivi des envois** : sujets en cours, taux de participation, dernier envoi.

| Je clique sur | Je vais vers |
|---|---|
| Envoyer un sujet | `sujets.html` |
| Classes / Élèves | `eleves.html` |
| Sujets validés | `profil.html` |
| une classe | `eleves.html?classe=…` |
| « x recommandations à traiter » | `recommandations.html` |
| « x élèves à suivre » | `a-suivre.html` |
| Tableau de classe | `classe.html` |
| Nouvelle classe | fenêtre : nom + série (A ou C) |
| Remédier | `sujets.html` pré-rempli (classe, élève, remédiation, compétence) |
| Ouvrir fiche complète | `eleves.html?eleve=…` |
| interrupteurs | changent le réglage ; « coupure » change le bandeau |
| Détails suivi | `profil.html` |

### 4.4 `professeurs/eleves.html` (T3) : élèves et fiche élève
**On voit :** les filtres par classe, **+ Classe**, **+ Élève**, les cartes
élèves (score, « en attente (code XXXX) » si le compte n'est pas activé), puis la
**fiche** de l'élève choisi : lacune identifiée, progression globale, courbe
d'évolution, compétences détaillées, notes.

| Je clique sur | Résultat |
|---|---|
| un filtre de classe | liste filtrée |
| + Classe | fenêtre nom + série |
| + Élève | fenêtre nom, matricule, classe. **Le code d'activation s'affiche** |
| une carte élève | affiche sa fiche |
| Enregistrer une note | fenêtre texte + « mettre la recommandation en pause » |
| Ouvrir la recommandation en cours | `recommandations.html` |
| Envoyer un sujet adapté | `sujets.html` pré-rempli |

### 4.5 `professeurs/recommandations.html` (T4) : recommandations à traiter ⭐
**On voit :** à gauche la liste (élève, compétence, urgence, étiquettes
**Délai dépassé** / **Contestée** / Simulé), à droite le détail :
- ce que Sarah propose ;
- **pourquoi** (erreurs observées) ;
- la **confiance** ;
- les exercices proposés avec leur **origine** (Banque validée / Généré par IA + modèle) ;
- « Voir sur le graphe des compétences ».

| Je clique sur | Résultat |
|---|---|
| À traiter / Tout | filtre la liste |
| une recommandation | affiche son détail |
| **Valider** | statut « Validée » ; l'élève reçoit les exercices à la prochaine synchro |
| **Modifier** | `modifier-activite.html?reco=…` |
| **Refuser** | fenêtre de motifs (diagnostic faux, exercices inadaptés…) |
| **Reporter** | reportée à demain, l'élève continue en révision |
| contestation : **Maintenir** / **Corriger le diagnostic** | décision enregistrée, l'élève est prévenu |
| Voir sur le graphe | fenêtre T10 |
| lien « Démo : conflit 409 » | fenêtre des deux versions (mienne / autre / fusion) |
| Annuler | revient à « à traiter » |

En mode sans IA : bandeau en haut, et les exercices générés sont masqués.

### 4.6 `professeurs/sujets.html` : envoyer un sujet (design d'origine)
Matière, classe, destinataires (classe entière / groupe lacune / un élève),
type de sujet (**Remédiation**, **Évaluation**, **Consolidation**), titre,
compétence, nombre d'exercices, niveau, options (délai, hors ligne, bilingue),
consigne. **Envoyer le sujet aux élèves** mène à `profil.html` (suivi), et le sujet
apparaît chez l'élève dans « Sujets ».

### 4.7 `professeurs/profil.html` : profil et suivi des envois (design d'origine)
Profil (**Modifier le profil**, **Se déconnecter**), sujets en cours,
participation, filtres **Tout / En cours / Terminés / En retard**, puis pour chaque
envoi : **Saisir un rendu** (note sur 20), **Relancer**, **Supprimer**.

### 4.8 `professeurs/classe.html` (T2) : tableau de bord de la classe ⭐
**On voit :**
- la classe, sa série, sa matière et son effectif ;
- les boutons **Graphe des compétences**, **Former des groupes**, **Recommandations** ;
- un compteur « x à revoir » par compétence ;
- la **carte de chaleur** élèves × compétences (✗ ◐ ✓), en-têtes fixes,
  dernière activité ;
- le filtre « seulement les élèves à revoir » et **Imprimer**.

| Je clique sur | Résultat |
|---|---|
| un en-tête de colonne | trie (clic suivant : sens inverse) |
| un nom d'élève | fenêtre avec le détail de ses compétences |
| un compteur / Graphe | fenêtre T10 |
| Former des groupes | `groupes.html` |
| Recommandations | `recommandations.html` |
| Imprimer | impression du tableau |

### 4.9 Fenêtre « Graphe des compétences » (T10)
Boîtes = compétences colorées selon la maîtrise moyenne de la classe ; flèches =
prérequis. Un clic sur une boîte affiche ses prérequis, ce qu'elle débloque et le
nombre d'élèves à revoir, avec **Former un groupe →** (`groupes.html?comp=…`).

### 4.10 `professeurs/a-suivre.html` (T5) : élèves à suivre
**On voit :**
- en haut, l'**alerte d'équité** (« écart possible entre groupes… ce n'est pas
  une preuve ») avec un lien vers l'analyse ;
- puis une carte par élève : niveau de risque, confiance, signaux, action proposée.

| Je clique sur | Résultat |
|---|---|
| Voir l'analyse d'équité | `../administrateur/equite.html?lecture=1` |
| Planifier l'action / Fausse alerte / Déjà géré | la carte est marquée traitée |

### 4.11 `professeurs/groupes.html` (T6) : groupes et activités
**On voit :** un groupe par lacune, avec les élèves en étiquettes déplaçables.

| Je clique sur | Résultat |
|---|---|
| glisser un élève vers un autre groupe | il change de groupe |
| Recalculer | Sarah repropose les groupes |
| Générer les activités | exercices de la banque (+ IA si autorisée) sous chaque groupe |
| Modifier l'activité | `modifier-activite.html?groupe=…` |
| Imprimer les fiches | une fiche papier noir et blanc par groupe (classe sans ordinateurs) |

### 4.12 `professeurs/modifier-activite.html` (T7)
Consigne, liste des exercices (↑ pour monter, ✕ pour retirer), **ajouter depuis
la banque validée**, **Rédiger un exercice**, difficulté, **Annuler** / **Enregistrer**.
Enregistrer crée une nouvelle version, puis ramène à Recos ou à Groupes.

### 4.13 `professeurs/contenus-a-verifier.html` (T8) : contenus de l'IA à vérifier ⭐
**On voit :** à gauche les contenus produits par l'IA (type, compétence,
priorité « sans source », modèle) ; à droite le contenu découpé **affirmation par
affirmation**, chacune avec sa **source** dans la banque, ou ⚠ « Aucune source »
en rouge. Le premier exemple est la **vraie erreur** de llama3.2 (« ajouter les
dénominateurs »).

| Je clique sur | Résultat |
|---|---|
| Valider | ajouté à la banque (bloqué si une affirmation est fausse, sauf en simulation) |
| Corriger | fenêtre d'édition, puis validé |
| Rejeter | motif ; le contenu ne sera jamais montré aux élèves |

### 4.14 `professeurs/banque.html` (T9) : banque de contenu validé
Recherche, filtres (compétence, langue, statut), tableau (contenu, compétence,
langue, origine, statut, validé par), **+ Ajouter**. C'est ce que voient les
élèves en mode sans IA.

---

## 5. Espace ADMINISTRATEUR (ajouté : absent du design d'origine)

**Partout :** en-tête avec **Déconnexion** ; barre du bas : Accueil · Comptes ·
Packs · Résultats · Équité.

### 5.1 `administrateur/connexion.html`
Identifiant et mot de passe. Pas d'inscription libre. **Se connecter** mène à
`administrateur/acceuil.html`.

### 5.2 `administrateur/acceuil.html` (A1)
- Chiffres : professeurs, élèves, classes.
- **Synchronisation** : tableau des appareils (dernière synchro, écritures en
  attente), conflits avec **Résoudre**, et les boutons **Simuler une coupure**,
  **Synchroniser**, **Démo : synchro interrompue**.
- **Modèle d'IA** : Service externe (non configuré) / **Modèle local qwen2.5:3b** /
  **Sans IA**, puis **Tester le modèle**. Choisir « Sans IA » affiche le bandeau sur
  E5, T4, T6, T8 (scénario 4 du cahier).
- **Sauvegardes** : **Sauvegarder maintenant** (télécharge un fichier JSON),
  **Restaurer…**.
- **Paramètres** : délai avant « Délai dépassé », conservation locale, données
  simulées ou mesurées.

### 5.3 `administrateur/comptes.html` (A2)
Onglets **Élèves / Professeurs / Administrateurs**, plus **+ Professeur** (avec un code
d'activation), **Importer des élèves** (une ligne par élève, « Nom ; Matricule »),
**Imprimer les codes**. Par élève : **Nouveau code** (mot de passe oublié) et **Désactiver**.

### 5.4 `administrateur/packs.html` (A3)
Packs par série (**A**, **C**) : Complet / Réduit / Squelette, version, taille.
**Mettre à jour** et **Vérifier** (schéma, graphe sans cycle, nombre d'exercices,
traduction relue, sources), puis le graphe du pack Mathématiques.

### 5.5 `administrateur/resultats.html` (R1)
Tout est marqué **Simulé**. 4 blocs dépliables :
1. comparaison parcours adaptatif / classique (tableau + barres, export CSV) ;
2. coûts mensuels en FCFA avec curseurs (nombre d'apprenants, budget) ;
3. **garder / couper / remplacer** chaque fonction, ce qui recalcule le coût ;
4. méthode et limites.

> **À corriger (cahier, section 08 et scénario 7) :** ajouter les paliers
> **1 000 / 100 000 / 1 000 000** d'utilisateurs et un bouton **« budget −80 % »**.

### 5.6 `administrateur/equite.html` (R2)
Choix du critère : **Série**, **Langue choisie**, **Niveau de lecture**,
**Équipement**. Pour deux profils comparables, 4 indicateurs (progression,
recommandations validées, refusées, « pas compris »), avec ⚠ si l'écart dépasse
10 points, un avertissement pour les petits groupes, et le taux de fausses
alertes. Ouvert au prof en **lecture seule** depuis T5 (bouton **Retour**).

---

## 6. Parcours de démo devant le jury (7 minutes)

Rappel du cahier : 4 min problématique et architecture, **7 min de démonstration**,
4 min de scénario critique ou de test surprise, 5 min de questions.

| Temps | Où | Ce qu'on montre |
|---|---|---|
| 0:00 – 1:00 | Accueil → Élève → test de départ (E2) | 2 ou 3 questions, sans note |
| 1:00 – 2:00 | Diagnostic (E3) | le point qui bloque + la confiance + « contester » |
| 2:00 – 3:00 | Prof : Tableau de classe (T2) → Recos (T4) | le pourquoi, puis **Valider** : l'humain décide |
| 3:00 – 4:00 | Élève : exercice (E6) + coupure réseau | bandeau hors ligne, on continue, rien n'est perdu |
| 4:00 – 5:30 | Prof : Contenus à vérifier (T8) | la vraie erreur de l'IA est bloquée avant l'élève |
| 5:30 – 7:00 | Admin : Résultats (R1) | gain simulé + coût par apprenant + budget |

**Pour les 4 min de scénario critique, pages prêtes à ouvrir :**
- IA indisponible (scénario 4) : A1, « Sans IA », puis E5 / T4 avec le bandeau ;
- biais ou explication fausse (scénario 5) : T8 et R2 ;
- coupure pendant la synchro + modifications simultanées (scénario 6) :
  `commun/etats.html` (synchro interrompue, fenêtre de conflit) ;
- un million d'utilisateurs et budget −80 % (scénario 7) : R1 ;
- école rurale, peu d'ordinateurs (scénario 1) : T6, fiches imprimées ;
- classe de 80 élèves (scénario 2) : T2 et T6 ;
- langue africaine (scénario 3) : E5 (FR / LA, glossaire).

**Secours si la démo plante :** deuxième PC → vidéo du parcours → captures
d'écran dans les diapos.

---

## 7. Questions à trancher avec l'équipe design

1. Connexion élève : **matricule + mot de passe** (design) ou **classe + nom + code
   à 4 chiffres** (spec) ?
2. Garder ou retirer les pages d'**inscription libre** (élève et prof) ?
3. Quelle **langue africaine** ? (une seule, à choisir)
4. Séries : **A et C uniquement**. La spec, le README et la présentation au design
   disent encore A, C et D : à corriger.
5. Garder les **XP et niveaux** (motivation) à côté de la vraie jauge de maîtrise ?
6. Maquettes manquantes côté design : les pages ajoutées (E1, E2, E4 à E8,
   T2, T4 à T10, admin) reprennent le style existant ; le design doit-il les retravailler ?
