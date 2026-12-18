# Bilan backend d'Emmanuelcodeur

Projet SARAH / NAWEIL, soutenance le samedi 19 décembre 2026.
Bilan du 18 décembre 2026, branche `back-emmanuel`.

Périmètre d'Emmanuelcodeur (voir `backend/partie-à-faire.md`) :
`config/`, `apps/communs/`, `apps/comptes/`, `apps/systeme/`, `templates/`,
`static/`, `demarrer.ps1`, plus l'intégration du frontend.

---

## 1. En résumé

| | Nombre |
|---|---|
| Tâches faites | **7 sur 7** (P1 entier et presque tout le P2) |
| Tests automatiques | **94**, tous passent (`pytest`) |
| Tâches restantes **à faire maintenant** | **2** (section 4) |
| Tâches **en attente des autres** | **2** (section 5) |

---

## 2. Ce qui est fait

### Tâche 1 : connexion (pages PC2) ✅ commitée
- `POST /api/auth/eleve/` : matricule et mot de passe.
- `POST /api/auth/staff/` : e-mail du prof ou identifiant de l'admin, et mot de passe.
- `POST /api/auth/deconnexion/`, `GET /api/moi/` (profil, langue, classe de l'élève) et `GET /api/auth/csrf/`.
- Le mot de passe est vérifié par Django (Argon2). Tout échec donne le même message, ce qui ne révèle pas si le compte existe.

### Tâche 2 : comptes de démonstration ✅ commitée
- Commande `python manage.py charger_demo`, que l'on peut relancer sans créer de doublon.
- Elle crée la classe **Seconde C1** (série C) et les paramètres par défaut.

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Professeur | `prof@dave.demo` | `prof123` |
| Administrateur | `admin` | `admin1234` |
| Élève 1 | `26C0001` | `eleve123` |
| Élève 2 | `26C0002` | `eleve123` |
| Élève 3 (à activer) | `26C0003` | code **`DEMO03`**, valable 7 jours |

### Tâche 3 : classes du professeur ✅ commitée
- `GET /api/classes/`, réservée aux profs.
- Le prof ne voit **que ses classes**, c'est-à-dire celles où il a une affectation en cours.
- Pour chaque classe : effectif et matières.

### Tâche 4 : activation par code (page PC3) ✅ commitée
- Un **code personnel par compte**, à usage unique, valable 7 jours et **stocké haché**. Il est facile à recopier, par exemple `K7Q2-PX`, sans O, 0, I, 1 ni L.
- `POST /api/auth/activer/` : la personne choisit son mot de passe (6 caractères minimum) et sa langue (fr, dyu, sw ou wo). L'activation est notée dans le journal d'audit.
- Après l'activation, la personne **revient sur l'accueil** avec le message « Compte activé ✓ ». Elle choisit ensuite son statut et se connecte (PC2) avec le mot de passe qu'elle vient de choisir (voir les décisions).

### Tâche 5 : gestion des comptes par l'admin (page A2) ✅ commitée
- `GET` et `POST /api/admin/comptes/` : la liste des comptes, et la création d'un prof (e-mail) ou d'un élève (matricule et classe). Le code est renvoyé **une seule fois**, pour l'impression.
- `POST /api/admin/comptes/import/` : l'import d'une liste CSV « nom ; matricule », avec un **aperçu** puis une **confirmation**, 80 élèves au maximum.
- `POST /api/admin/comptes/<id>/code/` donne un nouveau code. `/desactiver/` et `/reactiver/` bloquent ou débloquent le compte, sans rien supprimer.
- `GET /api/admin/classes/` sert à choisir la classe.
- Aucune donnée pédagogique n'apparaît ici, et chaque action est notée dans le journal.

### Tâche 6 : paramètres, sauvegarde et export (page A1) ✅ commitée
- `GET` et `PUT /api/admin/parametres/` :
  - délai de validation, 24 h par défaut ;
  - durée sans reproposition après un refus, 7 jours par défaut ;
  - le type et les bornes sont vérifiés, et chaque modification est notée dans le journal.
- `POST` et `GET /api/admin/sauvegardes/` : une sauvegarde JSON, relue pour vérification, dans `backend/sauvegardes/` (ce dossier n'est jamais poussé).
- `GET /api/admin/export/?format=json|csv` : l'export, sans aucun mot de passe ni code.
- La **restauration** est reportée après le MVP (décision du 18/12).

### Tâche 7 : assemblage avec le design ✅ commitée
- Django sert les pages de `design/pages/` : **http://127.0.0.1:8001/** ouvre l'accueil. Pages et API sont à la même adresse.
- La connexion, l'activation et la déconnexion passent par l'API.
- `SARAH_SIMULATION = false` : les contrôles sont actifs.
- Les pages **Comptes (A2)** et **Accueil admin (A1)** sont branchées sur l'API.
- Il n'y a plus d'inscription libre : les pages d'inscription renvoient vers l'activation.
- **Pont temporaire** : après la connexion, le compte du serveur est relié à sa fiche dans le navigateur (`localStorage`). Ainsi, les pages des autres parties continuent de fonctionner en attendant leurs routes.

---

## 3. Décisions prises ensemble

- Le prof et l'admin se connectent par leur **identifiant**. On garde « identifiant » pour l'admin dans le MVP.
- Il y a un **code d'activation par compte**, comme le prévoit la spécification. Le champ `Classe.code_activation` est gardé, mais il ne sert plus.
- Le mot de passe fait **au moins 6 caractères pour tout le monde**, y compris les élèves.
- **Pas d'inscription libre** : c'est l'administrateur qui crée tous les comptes.
- **Après l'activation, pas de connexion automatique** : retour à l'accueil, puis connexion par la page PC2. C'est un écart volontaire avec la spécification PC3 : l'élève refait tout de suite le geste qu'il fera à chaque séance, et la démo est plus claire pour le jury.
- Les **packs** sont la partie de Raphaël : `charger_demo` n'en crée pas.
- Les **étiquettes « Simulé »** restent sur tout ce qui n'est pas réel, comme l'exige le cahier.
- **Pas de Docker** : l'application s'installe directement (`demarrer.ps1`).

---

## 4. Ce qu'il me reste à faire (3 tâches)

1. **Ouvrir la Pull Request** `back-emmanuel` vers `raphael-design` (la branche est poussée), pour que l'équipe s'appuie sur ce travail. Il faut vérifier que `pytest` passe avant la fusion.
2. **Langues (P2)** :
   - les fichiers `.po` fr, dyu, sw et wo ;
   - les corrections listées dans `problem-designincomplet.md` : on écrit « Dioula » et non « Julakan », toutes les pages doivent être traduites, l'élève est tutoyé, le prof et l'admin sont vouvoyés, et chaque utilisateur a sa langue.

---

## 5. Ce que j'attends, et de qui

| De qui | Ce que j'attends | Pourquoi | Ce que je ferai ensuite |
|---|---|---|---|
| ~~Raphaël~~ ✅ | ~~Un premier pack « Mathématiques, série C »~~ : fait le 18/12 (chapitre Vecteurs, branche `back-raphael`) | — | ✅ `charger_demo` importe le pack et affecte prof@dave.demo à Seconde C1 : `/api/classes/` montre la classe |
| **Raphaël** ✅ (routes faites le 18/12) | ~~Les routes des contenus et du moteur~~ : faites. Pages déjà branchées : A3 (packs), T8 (contenus à vérifier), T9 (banque) | Les pages élève (exercices, explication) lisent encore `demo-data.js` ; les réponses de l'élève passent par la synchronisation de Sarah | Brancher les pages élève quand `POST /api/sync/` (Sarah) sera prêt |
| **Sarah** | Les routes du suivi et de la synchronisation | Le bloc Synchronisation d'A1 et le suivi du prof sont encore simulés | Brancher A1 (synchro) et le suivi. Pour le délai de 24 h, elle peut lire `apps.systeme.parametres.valeur("delai_validation_h")` |
| **JD** | Les routes de l'IA, de la messagerie et de la recherche | Le bloc Modèle d'IA d'A1 et les messages sont encore simulés | Brancher A1 (IA) et la messagerie |
| **Toute l'équipe** | Que chacun travaille sur sa branche `back-<prénom>` et fusionne par PR après `pytest` | Pour ne pas se gêner | Relire et fusionner |
| **Un locuteur** (dioula, kiswahili, wolof) | La relecture des traductions | Elles sont aujourd'hui marquées « non validées » | Retirer la mention une fois la relecture faite |

---

## 6. Lancer et tester

```powershell
cd backend
..\.venv\Scripts\python.exe manage.py migrate
..\.venv\Scripts\python.exe manage.py charger_demo
..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8001
# ouvrir http://127.0.0.1:8001/
..\.venv\Scripts\python.exe -m pytest -q      # 94 tests
```

**Parcours de démo vérifié dans le navigateur le 18/12 :**
1. L'admin se connecte et crée un élève (Bob, `26C0301`) : un code s'affiche.
2. L'élève active son compte avec ce code et choisit son mot de passe : il revient sur l'accueil (« Compte activé ✓ »).
3. Il clique sur « Élève », arrive sur la page de connexion et se connecte avec son matricule et ce mot de passe.
4. Le prof se connecte.
5. Un mauvais mot de passe est refusé, un code réutilisé est refusé, et une session expirée renvoie vers la connexion.

**Commits sur `back-emmanuel` :**
- `f1107ed` : tâches 1 à 3 ;
- `1056cf5` : tâche 4 ;
- `c2fbf84` : tâches 5 et 6 ;
- tâche 7 : assemblage et retour à l'accueil après l'activation.
