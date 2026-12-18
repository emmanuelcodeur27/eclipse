# NAWEIL Hackathon : apprentissage adaptatif hors ligne

Application web installable (PWA) qui trouve la lacune précise d'un élève de seconde (séries A, C et D), lui propose une remédiation en français et dans une langue africaine, et laisse l'enseignant décider. Elle fonctionne sans Internet et sans dépendre d'un seul fournisseur d'IA.

Projet réalisé pour le NAWEIL HACKATHON (Nawoki Tech x Eliel Poster), décembre 2026.

## Ce que fait l'application

- **Élève** : test de départ, diagnostic de la lacune, explications et exercices adaptés, fonctionnement hors ligne.
- **Enseignant** : tableau de bord de la classe, validation, modification ou refus de chaque recommandation, groupes et activités différenciées, vérification des contenus.
- **Administrateur** : comptes, packs de contenu, état de l'IA, sauvegardes, résultats de simulation et analyse d'équité.

L'enseignant décide toujours. L'IA est secondaire : le diagnostic vient d'un graphe de compétences et d'un calcul de maîtrise, qui marchent sans IA.

## Technologies

| Partie | Choix |
|---|---|
| Backend | Python, Django |
| Base de données (serveur) | PostgreSQL |
| Base de données (appareil) | IndexedDB |
| Frontend | HTML, CSS, un peu de JavaScript (PWA : service worker, IndexedDB) |
| IA | Trois moteurs interchangeables : service externe par API, petit modèle local (Ollama), mode sans IA |
| Plan B de la démo | Django + PostgreSQL installés directement sur un PC, sans Internet (pas de Docker) |

Les noms exacts du service d'IA externe et du modèle local seront fixés après un test (temps de réponse, qualité en français, licence).

## Structure du projet

```
design/pages/            maquette du frontend (HTML, CSS, JS)
backend/                 Django + DRF + PostgreSQL (voir backend/README.md)
  demarrer.ps1           installe et lance le serveur (Windows)
  manage.py
  config/                réglages Django
  apps/
    comptes/             utilisateurs, classes, inscriptions
    contenus/            packs, compétences, exercices, explications
    suivi/               séances, réponses, maîtrise, diagnostics, recommandations
    moteur/              calcul de maîtrise, recherche de lacune (Python pur, sans IA)
    ia/                  interface FournisseurIA et ses trois moteurs
    sync/                synchronisation, conflits (409), journaux
    recherche/           simulations, équité, coûts
    messagerie/          messages prof <-> élève modérés
    systeme/             paramètres, journal d'audit, sauvegardes
    communs/             outils partagés (version + 409, permissions)
  packs/
    serie_A/             une matière = un dossier
    serie_C/
    serie_D/
  static/                CSS, JavaScript (service worker, IndexedDB)
  templates/             pages HTML
  docs/                  documents de conception
```

## Les packs de contenu

Chaque série a ses propres cours. Chaque matière d'une série est un pack indépendant, par exemple `packs/serie_C/mathematiques/`, avec :

- `meta.json` : matière, série, niveau, version, langues, état de complétude
- `competences.json` : compétences et prérequis (le graphe)
- `questions.json` : test de départ et exercices
- `explications.json` : explications en français et dans la langue africaine
- `glossaire.json` : termes de la matière dans les deux langues

Une question n'est montrée aux élèves que si une personne l'a relue et validée. Un pack incomplet s'affiche « En préparation ».

## Installation et lancement

Tout est expliqué dans `backend/README.md` (Python 3.12+ et PostgreSQL 17, sans Docker) :

```
cd backend
.\demarrer.ps1
```

La répartition du travail backend est dans `backend/partie-à-faire.md`.

## Documentation

Les documents de conception sont dans le dossier `docs/` :

- `Specification_pages_scenarios_NAWEIL_v4.txt` : pages, fonctionnalités, scénarios
- `Modele_donnees_et_sequences_NAWEIL_v3.txt` : 26 tables, règles, 4 diagrammes de séquence
- `Presentation_equipe_design_NAWEIL.txt` : explication des choix pour l'équipe

## Règles du projet

- **Données** : toutes les données de la démo sont simulées. Aucune donnée réelle de mineur sans autorisation.
- **Étiquettes** : « Simulé » pour les simulations, « Mesuré en démo » pour les mesures techniques de la démo, jamais « Réel ».
- **Secrets** : aucune clé d'API dans le code ni dans le dépôt. Les clés vont dans des variables d'environnement.
- **IA** : aucun nom ni identifiant d'élève n'est envoyé à une IA externe. Toute explication générée par l'IA est relue par l'enseignant.
- **Déclaration** : les outils d'IA utilisés pour écrire le code et les documents sont déclarés dans le dossier.

## Équipe

À compléter : noms, rôles (design, front, back, contenu).