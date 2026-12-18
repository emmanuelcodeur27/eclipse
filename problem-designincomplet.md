# Problèmes de design identifiés : traduction incomplète

Identifiés le 18/12/2026, lors de la vérification du choix de langue dans le
navigateur (accueil → choix de la langue → choix du statut → pages du statut).

**Règle attendue :** la langue choisie sur la page d'accueil (PC1) doit
s'appliquer à **toutes** les pages du statut choisi (élève, professeur,
administrateur), et rester active jusqu'à ce que l'utilisateur la change.

**La traduction dépend de deux choix : la langue ET le statut.**
- Une traduction par couple (langue, statut) : Dioula-Élève, Dioula-Professeur,
  Dioula-Admin, Kiswahili-Élève, Kiswahili-Professeur, etc.
- Le texte est adapté à la personne : on **tutoie l'élève**, on **vouvoie le
  professeur et l'administrateur**. Un même élément peut donc avoir une phrase
  différente selon le statut (ex. « Écrire à mon professeur » pour l'élève,
  « Écrire à l'élève » pour le professeur), dans chaque langue.
- **Chaque utilisateur a sa propre langue** : un professeur en kiswahili peut
  avoir des élèves en dioula ou en français ; le choix de l'un ne change pas
  les pages des autres (langue enregistrée sur le compte : `langue_ui`).

Exemples attendus :

| Choix | Résultat attendu |
|---|---|
| Dioula + Élève | toutes les pages élève en dioula, au tutoiement (connexion, accueil, diagnostic, exercice, messages, profil…) |
| Dioula + Professeur | toutes les pages professeur en dioula, au vouvoiement, avec le vocabulaire du professeur |
| Kiswahili + Professeur | toutes les pages professeur en kiswahili (ex. « Espace Enseignant » → « Eneo la Mwalimu », « Se connecter » → « Ingia »), au vouvoiement |

**Nature du travail :** design (frontend). Chaque texte doit porter `data-i18n`
(ou `data-i18n-attr` pour les placeholders) et avoir sa traduction dans
`design/pages/assets/js/i18n.js`. Les textes écrits par le JavaScript doivent
passer par `tr(cle, texte_francais)`.

---

## Ce qui a été fait le 18/12/2026 (soir)

- **Toutes les pages élève, professeur et d'entrée sont prêtes à être traduites**,
  sans les modifier une par une : `i18n.js` traduit aussi chaque texte par sa
  **phrase française exacte** (y compris les textes écrits par le JavaScript :
  `auth.js`, fenêtres, notifications), avec une traduction possible par espace
  (élève au tutoiement, professeur au vouvoiement).
- **827 phrases** extraites dans `design/traductions/phrases-a-traduire.csv`
  (commun 127, élève 255, professeur 445), à remplir par un locuteur ;
  mode d'emploi : `design/traductions/LISEZMOI.md`.
- **Aucune traduction inventée** : case vide = le français reste affiché, avec le
  bandeau « traduction provisoire ».
- Protégés (jamais traduits automatiquement) : messages élève-professeur, énoncés,
  explications du cours.
- Vérifié dans le navigateur avec un dictionnaire de test (non enregistré).

**Il reste donc une seule chose, qui n'est pas du code : un locuteur du dioula doit
remplir et relire le tableau.**

## Problèmes

### 1. Le nom de la langue affiché est « Julakan » au lieu de « Dioula »
- Où : sélecteur de langue (page d'accueil, bouton globe, profil).
- Attendu : afficher **Dioula**.
- Fichier : `design/pages/assets/js/i18n.js` (liste `LANGUES`).
- [x] Corrigé : le sélecteur affiche « Dioula ».

### 2. Les pages élève ne sont que partiellement traduites
- Constat : seuls la barre de navigation, les titres et une partie des boutons
  changent de langue ; le reste du contenu des pages reste en français.
- Pages concernées : `design/pages/eleves/*.html` (accueil, matières, test de
  départ, diagnostic, parcours, explication, exercices, exercice, fin de séance,
  sujets, messages, profil) et les textes produits par `assets/js/eleve.js`.
- La vérification page par page en dioula a été interrompue : la liste exacte des
  textes non traduits est à établir avant correction.
- [x] Pages prêtes : liste exacte établie (255 phrases élève dans le tableau).
- [ ] Traductions à écrire et relire par un locuteur.

### 3. Pages d'entrée non traduites
- `administrateur/connexion.html` : entièrement en français.
- `commun/activation.html` (activation par code) : entièrement en français.
- `eleves/inscription.html` et `professeurs/inscription.html` : entièrement en français.
- Constaté dans le navigateur (kiswahili) pour la connexion admin et l'activation ;
  aucun `data-i18n` dans le code des deux pages d'inscription.
- [x] Pages prêtes (connexion admin exceptée : espace admin en français).
- [ ] Traductions à écrire et relire par un locuteur.

### 4. Messages écrits par `auth.js` restés en français
- « Une session est ouverte : … Continuer • Ce n'est pas moi » (connexion
  élève et prof, constaté dans le navigateur).
- Messages d'erreur de connexion, d'inscription et d'activation.
- [x] Prêts : les textes écrits par le JavaScript sont traduits par leur phrase.
- [ ] Traductions à écrire et relire par un locuteur.

### 5. Espace administrateur non traduit
- Aucune page admin ne passe par `i18n.js` pour ses textes, et l'en-tête admin
  n'a pas de bouton de langue (l'espace admin est agrandi, via `staff.css`).
- [x] Décision d'équipe (18/12/2026) : **l'espace administrateur reste en français**.

### 6. Pages professeur : traduction à vérifier
- Navigation, en-tête et pages modifiées récemment (élèves, messages, profil,
  suivi) utilisent `tr()` / `data-i18n`, mais les autres pages (classe,
  recommandations, à suivre, groupes, modifier une activité, contenus à
  vérifier, banque, sujets) n'ont pas été vérifiées.
- [x] Pages prêtes (445 phrases professeur dans le tableau).
- [ ] Traductions à écrire et relire par un locuteur.

---

## Points qui ne relèvent pas du design (pour mémoire)

- **Validation des traductions** : les textes en dioula, kiswahili et wolof sont
  des **brouillons non validés**. Une personne qui parle la langue doit les
  relire avant de les présenter comme fiables au jury.
- **Choix de la langue africaine** : décision d'équipe encore ouverte
  (une seule langue bien traitée est recommandée, par exemple le dioula).
- **Backend** : enregistrer la langue choisie sur le compte (`langue_ui`,
  partie Emmanuelcodeur) ; fournir les explications et le glossaire des cours
  dans la langue africaine (packs, partie Raphaël).
