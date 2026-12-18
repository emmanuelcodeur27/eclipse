# Backend NAWEIL / SARAH

Django 5.2 + Django REST Framework + PostgreSQL 17. **Pas de Docker** : chacun
installe Python et PostgreSQL directement sur son PC.

La répartition du travail est dans [partie-à-faire.md](partie-à-faire.md).

## Installation (une seule fois)

1. Installer **Python 3.12 ou plus récent** et **PostgreSQL 17** (installateur
   Windows officiel). Retenir le mot de passe de l'utilisateur `postgres`.
2. Récupérer le projet :
   ```
   git clone https://github.com/emmanuelcodeur27/eclipse.git
   cd eclipse
   git checkout raphael-design
   ```
3. Créer la base (dans « SQL Shell (psql) » ou un terminal, connecté en `postgres`) :
   ```sql
   CREATE ROLE naweil LOGIN PASSWORD 'naweil' CREATEDB;
   CREATE DATABASE naweil OWNER naweil;
   ```
   `CREATEDB` est nécessaire pour que `pytest` crée sa base de test.
4. Dans le dossier `backend/`, copier `.env.example` en `.env` et mettre une
   valeur longue et aléatoire dans `DJANGO_SECRET_KEY`.

## Lancer le serveur

```
cd backend
.\demarrer.ps1
```

Le script crée `.venv` si besoin, installe `requirements.txt`, applique les
migrations et lance http://127.0.0.1:8000. Vérification : http://127.0.0.1:8000/api/sante/
doit répondre `{"serveur": "ok", "base": "ok"}`.

À la main, c'est l'équivalent de :
```
python -m venv ..\.venv
..\.venv\Scripts\activate
pip install -r ..\requirements.txt
python manage.py migrate
python manage.py runserver
```

Compte administrateur Django (pour /admin/) :
`python manage.py createsuperuser` (identifiant + nom affiché + mot de passe).

## Tests

```
cd backend
pytest
```

## Organisation

```
backend/
  config/           réglages, routes principales (Emmanuelcodeur)
  apps/
    communs/        outils partagés : version + 409, permissions, /api/sante/
    comptes/        utilisateurs, classes, inscriptions, affectations
    systeme/        paramètres, journal d'audit, sauvegardes
    contenus/       packs, compétences, exercices, textes, importer_packs
    moteur/         maj_maitrise (BKT), trouver_lacune, sans IA
    suivi/          séances, réponses, maîtrise, diagnostics, recommandations,
                    contestations, groupes, activités
    sync/           POST /api/sync, doublons, conflits
    ia/             les 3 moteurs d'IA (externe, Ollama, aucun)
    messagerie/     messages prof <-> élève modérés
    recherche/      simulations, coûts, équité, correctifs
  packs/serie_C/        packs JSON (une matière = un dossier)
  templates/ static/  pages et fichiers du frontend (intégration plus tard)
  tests/            tests du socle
```

Les modèles reprennent les 26 tables de
`docs/Modele_donnees_et_sequences_NAWEIL_v3(1).txt`, plus `Message` et
`MessageRefuse` (messagerie). Ce document fait foi pour la base de données.

## Plan B de la soutenance (sans Internet, sans Docker)

Django et PostgreSQL tournent directement sur un PC de l'équipe, installé et
testé **avant samedi 19 décembre** : `demarrer.ps1`, puis répétition complète
de la démo avec le Wi-Fi coupé.
