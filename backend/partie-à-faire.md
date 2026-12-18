# Backend : qui fait quoi

Répartition du travail backend entre **Emmanuelcodeur**, **Raphaël**, **Sarah** et **JD**,
d'après le cahier des charges officiel (sections 03 à 09) et
`docs/Modele_donnees_et_sequences_NAWEIL_v3(1).txt` (26 tables, règles, séquences).

Soutenance : **samedi 19 décembre 2026**. Chaque partie a donc un niveau
**P1 (indispensable pour la démo)** et un niveau **P2 (si le temps le permet)**.
Une fonction non terminée est signalée comme telle à la soutenance : on ne
simule jamais une fonction qui ne marche pas (cahier, section 11).

---

## 0. Ce qui est déjà prêt (à ne pas refaire)

- Projet Django + DRF + PostgreSQL dans `backend/`, lancement par `demarrer.ps1`
  (voir `README.md`). **Pas de Docker** : personne dans l'équipe ne peut l'utiliser.
- **Tous les modèles** (les 26 tables + `Message` et `MessageRefuse`) et leurs
  migrations initiales `0001`, appliquées et testées sur PostgreSQL 17.
- `config/urls.py` inclut déjà le `urls.py` de chaque application sous `/api/` :
  **personne n'a besoin de modifier `config/`** pour ajouter une route.
- Outils communs (`apps/communs/`) :
  - `versions.enregistrer_si_version()` : écriture seulement si la version est
    la bonne, sinon erreur **409** avec les deux versions (règle 2, séquence 4) ;
  - `permissions.EstEleve / EstEnseignant / EstAdmin` ;
  - `systeme/journal.journaliser(acteur, action, objet, details)` : journal d'audit.
- `GET /api/sante/` et 5 tests (`pytest`) qui passent.
- Interface d'IA (`apps/ia/fournisseurs/base.py`) et moteur « aucun » (mode sans IA).

---

## 1. Règles pour ne pas se gêner

1. **Chacun ne modifie que ses dossiers** (tableau ci-dessous). Besoin d'un
   changement chez quelqu'un d'autre ? On lui demande, il le fait.
2. **Une branche par personne**, créée depuis `raphael-design` :
   `back-emmanuel`, `back-raphael`, `back-sarah`, `back-jd`.
   On fusionne dans `raphael-design` par Pull Request, après `pytest` vert.
   ```
   git checkout raphael-design && git pull
   git checkout -b back-<prenom>
   ... travail, commits ...
   git push -u origin back-<prenom>
   ```
3. **Migrations** : chacun ne crée des migrations que pour SES applications
   (`python manage.py makemigrations <app>`). Ne jamais modifier ni supprimer
   une migration déjà poussée : en ajouter une nouvelle.
4. **Modèles partagés** : on peut LIRE les modèles des autres (clés étrangères,
   requêtes), mais pas les modifier.
5. **Secrets** : rien dans le code. Tout va dans `backend/.env` (jamais poussé).
6. **Données** : uniquement simulées. Aucune donnée réelle d'élève.
7. **IA** : aucun nom ni identifiant d'élève envoyé à une IA ; tout contenu
   généré par l'IA est relu par l'enseignant (règle 3).
8. **Rôles** (règle 4) : un enseignant ne voit que ses classes (`Affectation`
   en cours) ; un élève ne voit que ses données et les packs de sa série.
   Chaque vue doit le vérifier, et un test doit le prouver (403).

| Dossier | Responsable |
|---|---|
| `config/`, `apps/communs/`, `apps/comptes/`, `apps/systeme/`, `templates/`, `static/`, `demarrer.ps1` | **Emmanuelcodeur** |
| `apps/contenus/`, `apps/moteur/`, `packs/` | **Raphaël** |
| `apps/suivi/`, `apps/sync/` | **Sarah** |
| `apps/ia/`, `apps/messagerie/`, `apps/recherche/` | **JD** |
| `design/` (frontend) | ne pas modifier depuis le travail backend |

---

## 2. Emmanuelcodeur : socle, comptes, administration, intégration

**Cahier :** section 06 (architecture), 07 (portabilité, sauvegardes),
scénario 1 (établissement isolé, ordinateurs partagés).

### P1
- [x] **Authentification** (`apps/comptes/`), pages PC2 et PC3 :
  - `POST /api/auth/eleve/` (matricule + mot de passe) ;
  - `POST /api/auth/staff/` (e-mail + mot de passe, enseignant ou admin) ;
  - `POST /api/auth/activer/` (code d'activation de classe → compte élève) ;
  - `POST /api/auth/deconnexion/`, `GET /api/moi/` (rôle, `langue_ui`, niveau de lecture).
- [x] `GET /api/classes/` : classes de l'enseignant connecté (via `Affectation` en cours).
- [x] `GET/POST /api/admin/comptes/` (A2) : créer un prof, importer des élèves,
      générer les codes d'activation.
- [x] Commande `python manage.py charger_demo` : prof, classe Seconde C1,
      3 élèves, admin (mêmes comptes que la maquette, données simulées).
- [x] **Intégration du frontend** : copier `design/pages/` en `templates/`
      (un gabarit de base par acteur) et `design/pages/assets/` en `static/`,
      puis remplacer `localStorage` par les appels à l'API, page par page,
      avec chaque responsable.

### P2
- [x] `GET/PUT /api/admin/parametres/` (A1) avec vérification du type
      (`ParametreSysteme.clean()` est déjà écrit).
- [x] `POST /api/admin/sauvegarde/` (export PostgreSQL + export JSON). La restauration est reportée après le MVP (décision du 18/12).
- [ ] Langues : fichiers `.po` (fr, dyu, sw, wo) à partir de `design/pages/assets/js/i18n.js`.
      Dioula, kiswahili et wolof restent marqués « non validés ».
- [x] Tests : connexion par rôle, refus 403 entre rôles.

---

## 3. Raphaël : contenus et moteur pédagogique (sans IA)

**Cahier :** section 03 (niveau initial, lacunes, prérequis, graphe,
incertitude), section 04 (corpus validé), scénario 3 (langue africaine).
C'est le cœur scientifique : critère « Adaptation pédagogique » (15 points).

### P1
- [x] **Un pack réel** : `packs/serie_C/mathematiques/` avec `meta.json`,
      `competences.json` (graphe des prérequis), `questions.json`,
      `explications.json` (français + langue africaine), `glossaire.json`.
- [x] Commande `python manage.py importer_packs` (`contenus/management/commands/`) :
      validation `jsonschema`, refus d'un graphe avec cycle, import dans PostgreSQL.
- [x] `apps/moteur/maitrise.py` : `maj_maitrise()` (Bayesian Knowledge Tracing,
      avec `p_slip` et `p_guess` ; ceux d'un `CorrectifEquite` actif sont prioritaires).
- [x] `apps/moteur/lacune.py` : `trouver_lacune()` (compétence non maîtrisée la
      plus en amont, avec `confiance` et `facteurs` : données utilisées,
      incertitude), et `verifier_graphe()` avec `networkx`.
- [x] Tests du moteur avec des entrées et sorties fixées. Ce sont les MÊMES
      cas que la copie JavaScript de la PWA (section 9.5 du modèle de données).
- [x] `GET /api/packs/?serie=` (E1) : seulement la série de l'élève.

### P2
- [x] `GET /api/explication/<competence>/?langue=` (E5) : contenu **validé** seulement.
- [x] `GET /api/contenus/?statut=` et `POST /api/contenus/<id>/decision/` (T8, T9) :
      validation ou rejet par l'enseignant, avec version (409).
- [x] `GET /api/admin/packs/` (A3) : complétude, « En préparation » si squelette.

**Fait le 18/12** (branche `back-raphael`) : pack Mathématiques série C, chapitre
**Vecteurs** (6 compétences VE1 à VE6, 24 QCM, explications en français ; pas de
traduction inventée : le français est affiché tant qu'un locuteur n'a pas validé).
Cas partagés avec la copie JavaScript : `apps/moteur/tests/cas_moteur.json`.
Relecture par l'enseignant (T8, T9) : `GET /api/contenus/?statut=a_verifier|valide|rejete`
et `POST /api/contenus/<id>/decision/` (version lue obligatoire, 409 sinon ; décision notée
dans le journal d'audit). Un prof ne relit que les packs qu'il enseigne. En attendant la
génération par l'IA (JD), `charger_demo` crée 2 contenus « IA » de démonstration marqués
`simule` : un exercice juste et une explication fausse (« A moins B »).
**Toute la partie de Raphaël est faite.**

**Dépendances :** Sarah appelle `maj_maitrise()` et `trouver_lacune()`.
Fixer leur signature en premier (elle est déjà écrite dans les fichiers) et
prévenir Sarah si elle change.

---

## 4. Sarah : suivi, décisions de l'enseignant, synchronisation hors ligne

**Cahier :** section 03 (parcours), 04 (l'enseignant valide, modifie ou
refuse), 06 (hors ligne, synchronisation, conflits), 07 (explicabilité,
contestation), scénarios 2, 5 et 6.

### P1
- [ ] `POST /api/sync/` (`apps/sync/`) : lot d'écritures de la PWA.
  - un `id_ecriture` déjà connu = **doublon** ignoré (règle 1) ;
  - nouvelle `Reponse` → `maj_maitrise()` → `trouver_lacune()` → `Diagnostic`
    + `Recommandation` en attente (séquence 1) ;
  - objet versionné avec une mauvaise version → **409** (`enregistrer_si_version`) ;
  - statut écrit dans `JournalSynchro` dans la même transaction ;
  - réponse : maîtrise et parcours à jour.
- [ ] `GET /api/recommandations/` et `POST /api/recommandations/<id>/decision/` (T4) :
      valider, modifier ou refuser (motif, blocage 7 jours, règle 6), avec version.
- [ ] `GET /api/eleve/diagnostic/` et `GET /api/eleve/parcours/` (E3, E4).
- [ ] `GET /api/eleve/<id>/` (T3, statistiques de l'élève) : **403** si l'élève
      n'est pas dans une classe du prof (mêmes indicateurs que `statsEleve()`
      dans `design/pages/assets/js/prof.js`).
- [ ] Tests : lot coupé et renvoyé (12 doublons + 8 nouveaux, séquence 4), 409, 403.

### P2
- [ ] `POST /api/contestation/` + décision de l'enseignant (accepter → réponses
      exclues, recalcul, nouveau diagnostic ; maintenir → motif). Jamais de
      clôture automatique (règle 5).
- [ ] Tâche horaire (`django-apscheduler`) : recommandation sans décision après
      24 h → parcours standard, statut `delai_depasse` (règle 7).
- [ ] `GET /api/classe/<id>/maitrises/` (T2), `GET /api/signaux/` (T5),
      groupes et activités `GET/PUT /api/activites/<id>/` avec 409 (T6, T7).
- [ ] `GET /api/admin/sync/` (A1) : état des synchronisations.

**Dépendances :** utilise le moteur de Raphaël. En attendant, écrire les tests
avec une fausse fonction (mock) de même signature.

---

## 5. JD : IA, messagerie modérée, recherche et équité

**Cahier :** section 04 (IA contextualisée, vérification des sources),
05 (biais, mesures correctives), 07 (remplacer un fournisseur d'IA),
08 (simulation 1 000 / 100 000 / 1 000 000, coûts), scénarios 4, 5 et 7.

### P1
- [x] `apps/ia/fournisseurs/local_ollama.py` : `reformuler()`, `classer_message()`,
      `tester()` avec délai (`IA_DELAI_SECONDES`). Erreur ou délai dépassé →
      `IAIndisponible`. Modèle : voir `docs/Choix_modele_IA_local.md`.
- [x] Choix du fournisseur actif (`FournisseurIA`, `PUT /api/admin/ia/`) et
      bascule automatique en mode sans IA en cas de panne : état `hors_service`
      + `journaliser()` (séquence 2, scénario 4).
- [x] **Messagerie** (`apps/messagerie/`) :
  - `POST /api/messages/` : contrôle d'accès (le prof enseigne dans la classe de
    l'élève), puis règles de `design/pages/assets/js/moderation.js` portées en
    Python, puis classification par Ollama (JSON : catégorie, confiance) ;
  - refus = **422** `{categorie, message}`, une ligne dans `MessageRefuse`, rien
    dans `Message` ; IA indisponible → règles seules, drapeau `a_relire` ;
  - une demande d'aide de l'élève n'est jamais bloquée (drapeau `aide`) ;
  - `GET /api/messages/?eleve=` avec le même contrôle d'accès.
- [x] Tests : mêmes résultats que `moderation.js` sur les mêmes messages (menace, insulte, coordonnées, argent, hors sujet, demande d'aide…).

**Fait le 18/12 par Emmanuelcodeur pour JD** (branche `back-jd`) :
- `local_ollama.py` : `tester()`, `reformuler()`, `classer_message()` et
  `generer_exercice()` (ajouté à l'interface) ; délai `IA_DELAI_SECONDES=180`
  (qwen2.5:3b met 1 à 2 min sur le processeur, mesuré) ; toute erreur → `IAIndisponible`.
- `apps/ia/service.py` : fournisseur actif, bascule « hors service » journalisée,
  retour « ok » journalisé (scénario 4) ; `GET/PUT /api/admin/ia/`, `POST /api/admin/ia/tester/`, A1 branché.
- `POST /api/contenus/generer/` (T8, bouton « Demander un exercice à l'IA ») :
  exercice en brouillon, **vérifié par calcul** (`apps/ia/verification.py`, VE4) ;
  les 2 premiers essais réels de qwen2.5 étaient FAUX et sont détectés (scénario 5).
- `POST /api/explication/<code>/reformuler/` (E5, « Je n'ai pas compris », règle 3b).
- Messagerie modérée (`apps/messagerie/`) : règles de `moderation.js` portées en Python
  (parité vérifiée en exécutant le vrai fichier JS avec Node), puis classement par l'IA
  (délai `IA_DELAI_MODERATION=60`) ; refus 422 + `MessageRefuse` ; IA en panne → « à relire » ;
  pages élève et prof branchées. Cas réel corrigé : qwen2.5 classait « les coordonnées
  du vecteur AB » en « coordonnees » ; l'IA seule ne bloque plus un message scolaire pour
  coordonnees / horssujet / rendezvous. Trou corrigé dans `moderation.js` : « Tu es très belle. »
  (le point final faisait passer le message).
- Reste : `externe.py` réel, test de santé horaire, recherche (scénario 7) et équité.

### P2
- [ ] `apps/ia/fournisseurs/externe.py` (clé dans `.env`) et
      `POST /api/explication/<competence>/reformuler/` avec `verifier_sources()` :
      statut `genere_ia`, montré seulement à l'élève qui l'a demandé (règle 3b).
- [ ] Test de santé horaire de l'IA (`django-apscheduler`).
- [ ] `apps/recherche/` : simulation de cohorte reproductible (graine
      enregistrée, `numpy`, `pandas`) → `SimulationRun` (toujours « Simulé ») ;
      coûts à 1 000, 100 000 et 1 000 000 d'utilisateurs, puis budget réduit de
      80 % (scénario 7) ; `GET /api/resultats/cohorte/` (R1).
- [ ] Équité (R2) : comparer des profils équivalents, alerte au-delà de
      15 points d'écart (groupes d'au moins 10 élèves), `CorrectifEquite`
      appliqué et désactivable (règle 12), `GET /api/resultats/equite/`.

---

## 6. Ordre conseillé (aujourd'hui → soutenance)

1. **Tous** : installer selon `README.md`, lancer `pytest` (5 tests verts).
2. **Emmanuelcodeur** : connexion + `charger_demo` en premier : tout le monde en a besoin pour tester.
3. **Raphaël** : pack de maths série C + `maj_maitrise()` + `trouver_lacune()`.
4. **Sarah** : `POST /api/sync/` + décision de l'enseignant (avec le moteur de Raphaël).
5. **JD** : Ollama + bascule sans IA + messagerie.
6. **Emmanuelcodeur** avec chacun : brancher les pages sur l'API.
7. **Tous** : répétition de la démo **sans Internet** sur le PC de soutenance
   (plan B sans Docker : `demarrer.ps1`), puis les scénarios critiques 4, 5 et 6.

## 7. Points encore ouverts (à trancher en équipe)

- Langue africaine retenue pour les contenus du pack (le champ `langue_ui` accepte fr, dyu, sw, wo).
- Nom du modèle Ollama et du service d'IA externe (après le test de `outils/comparer_modeles.py`).
- Hébergeur PostgreSQL pour une version en ligne (facultatif pour la démo).
- Le document de modèle de données (section 7) prévoyait un plan B avec Docker :
  il est remplacé par une installation directe sur un PC, faute de Docker dans l'équipe.
