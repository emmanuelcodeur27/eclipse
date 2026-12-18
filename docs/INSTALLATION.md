# Installation de l'environnement de développement (Windows)

Ce guide décrit exactement ce qui a été installé sur le poste de développement
le 17 décembre 2026, dans l'ordre, puis les problèmes rencontrés et les
solutions retenues. Il sert aussi de « guide d'installation » demandé par le
cahier des charges (section 11).

## Récapitulatif

| Outil | Version | Rôle | État |
|---|---|---|---|
| Python | 3.13 | Langage du backend | Installé |
| Git | 2.54 | Gestion de version | Installé |
| PostgreSQL | 17 | Base de données du serveur | Installé, service actif |
| Ollama | 0.40 | IA locale, marche sans Internet | Installé |
| Modèles Ollama | `qwen2.5:3b`, `llama3.2:3b` | Modèles à comparer | Sur le disque D: |
| Paquets Python | voir `requirements.txt` | Django, API, moteur, simulation | Installés dans `.venv` |
| Docker Desktop | — | Plan B de la démo | **Abandonné sur ce poste** (voir problèmes) |
| Node.js | 24.13 (npm 11.6) | Outil de développement front uniquement : génère le CSS Tailwind | Installé, dans le PATH |

Frontend : HTML, CSS et un peu de JavaScript natif (service worker, manifest,
IndexedDB). IndexedDB est intégrée au navigateur : rien à installer.
Node.js ne sert **pas** à faire tourner l'application : seulement à générer
`design/pages/assets/css/tailwind.css` (étape 6).

---

## Étapes, dans l'ordre

### 1. Python

- Télécharger sur https://www.python.org/downloads/ (3.12 ou plus récent ;
  3.13 convient à Django 5.2).
- Cocher **« Add python.exe to PATH »** pendant l'installation.
- Vérifier :
  ```
  python --version
  ```

### 2. Git

- Télécharger sur https://git-scm.com/download/win.
- Vérifier (dans Git Bash) :
  ```
  git --version
  ```

### 3. PostgreSQL 17

Pourquoi la 17 : compatible avec Django 5.2 et psycopg 3, stable, suivie
plusieurs années. La toute dernière version est plus risquée pour un
hackathon de trois jours.

1. https://www.postgresql.org/download/windows/ → « Download the installer »
   → ligne **17.x**, **Windows x86-64**.
2. Pendant l'installation :
   - **Data Directory : ne rien changer**, garder
     `C:\Program Files\PostgreSQL\17\data` (voir problème 1).
   - Mot de passe de l'utilisateur `postgres` : le noter (il ira dans le
     fichier `.env`, jamais dans Git).
   - Port : **5432**.
   - Locale : « Default locale ».
   - Stack Builder à la fin : inutile, on peut décocher.
3. Ajouter au `Path` (variables d'environnement Windows) :
   `C:\Program Files\PostgreSQL\17\bin`
4. Vérifier :
   ```
   psql --version
   psql -U postgres -c "SELECT version();"
   ```
   Dans PowerShell, le service doit être `Running` :
   ```powershell
   Get-Service postgresql-x64-17
   ```

### 4. Ollama (IA locale)

1. Télécharger sur https://ollama.com/download et lancer `OllamaSetup.exe`.
2. Vérifier :
   ```
   ollama --version
   ```
3. **Mettre les modèles sur un disque qui a de la place** (ici D:, voir
   problème 4) :
   - Ouvrir l'application Ollama → **Settings** → **Model location** →
     `D:\ollama\models`.
   - Vérifier dans le journal `%LOCALAPPDATA%\Ollama\server.log` que la ligne
     de démarrage contient `OLLAMA_MODELS:D:\\ollama\\models`.
4. Télécharger les deux modèles à comparer (environ 2 Go chacun) :
   ```
   ollama pull qwen2.5:3b
   ollama pull llama3.2:3b
   ollama list
   ```
5. Tester en français :
   ```
   ollama run qwen2.5:3b "Explique simplement l'addition de fractions de même dénominateur à un élève de seconde."
   ```
6. Le backend appellera Ollama sur `http://localhost:11434`.

Le choix final du modèle (temps de réponse, qualité en français, licence) sera
noté dans le dossier, avec l'étiquette « Mesuré en démo ».

### 5. Environnement Python et paquets du backend

Depuis le dossier du projet :

```
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m pip check
```

Résultat obtenu : installation sans erreur, `pip check` → « No broken
requirements found ». Versions principales : Django 5.2.20, Django REST
Framework 3.18.3, psycopg 3.3.10, numpy 2.5.5, pandas 3.1.2.
`gunicorn` n'est pas installé sous Windows (il sert seulement sous Linux).

Activer l'environnement dans chaque nouveau terminal :

- PowerShell : `.venv\Scripts\Activate.ps1`
- Git Bash : `source .venv/Scripts/activate`
- VS Code : Ctrl+Shift+P → « Python: Select Interpreter » → `.venv`

Le fichier `.gitignore` exclut `.venv/`, `__pycache__/`, `*.pyc` et `.env`
(les mots de passe et clés d'API ne vont jamais dans Git).

### 6. Node.js et CSS Tailwind (frontend)

1. Installer Node.js (version LTS) depuis le site officiel, en cochant l'ajout au PATH.
2. Vérifier dans un nouveau terminal : `node --version` et `npm --version`.
3. Dans le dossier `design` :
   ```
   npm install     (une seule fois, installe tailwindcss v3 dans design/node_modules)
   npm run css     (génère design/pages/assets/css/tailwind.css)
   ```
4. Relancer `npm run css` après chaque ajout de classes Tailwind dans les pages
   professeur ou administrateur (ou `npm run css:watch` pendant le travail).

`node_modules/` est exclu de Git par le `.gitignore`. Le fichier généré
`tailwind.css` est, lui, versionné : les pages marchent sans Node ni Internet.

---

## Problèmes rencontrés et solutions retenues

### Problème 1 : « L'initialisation du cluster de bases de données a échoué » (PostgreSQL)

**Symptôme** : à la fin de l'installation de PostgreSQL, message indiquant que
l'installation du cluster a peut-être échoué. Aucun service
`postgresql-x64-17` créé.

**Cause** (lue dans `%TEMP%\install-postgresql.log`) : le **Data Directory**
avait été mis sur `C:\Program Files\PostgreSql`, le dossier parent de
l'installation, au lieu de `C:\Program Files\PostgreSQL\17\data`.
L'installateur change alors les droits de tout ce dossier, puis `initdb` ne
peut plus lire ses propres fichiers :

```
initdb: error: could not access file ".../17/share/information_schema.sql": Permission denied
```

Un ancien service `PostgreSQL-18`, laissé par une installation précédente et
pointant vers des dossiers supprimés, a aussi été trouvé.

**Solution** :

1. Désinstaller : `C:\Program Files\PostgreSQL\17\uninstall-postgresql.exe`
   → « Entire application ».
2. Dans PowerShell **en administrateur** :
   ```powershell
   Get-Service *postgres*
   sc.exe delete PostgreSQL-18
   Remove-Item "C:\Program Files\PostgreSQL" -Recurse -Force
   ```
   (Ne supprimer un service que s'il pointe vers un dossier qui n'existe plus.)
3. Réinstaller en **gardant le Data Directory par défaut**.

**Résultat** : service `postgresql-x64-17` en marche, port 5432 qui répond.

### Problème 2 : `psql` et `docker` introuvables dans le terminal

**Cause** : les dossiers des programmes ne sont pas ajoutés au `Path`
automatiquement. Docker Desktop s'était installé pour l'utilisateur seul,
dans `%LOCALAPPDATA%\Programs\DockerDesktop`, et non dans `C:\Program Files`.

**Solution** : ajouter les dossiers `bin` au `Path` (« Modifier les variables
d'environnement système »), puis **fermer et rouvrir** les terminaux.

### Problème 3 : Docker Desktop ne démarre pas (« Docker Desktop is unable to start »)

**Cause** : Windows 11 dans sa toute première version (build **22000.160**,
septembre 2021), sans mise à jour depuis. WSL y est encore la version
intégrée à Windows (`wsl --version` n'existe pas, noyau 5.10.16) et
`wsl --update` répond « Aucune mise à jour n'est disponible ». Docker Desktop
exige un WSL récent.

La seule vraie solution était de faire toutes les mises à jour Windows
(plusieurs Go, plusieurs redémarrages), impossible faute de place sur C:
(problème 4).

**Décision : abandonner Docker et WSL sur ce poste.**

- Le plan B de la démo (fonctionner sans Internet) est assuré **sans Docker** :
  PostgreSQL 17 installé directement, Django dans `.venv`, Ollama en local.
- Le fichier `docker-compose.yml` reste à écrire, comme prévu dans le README,
  et sera testé sur le poste d'un coéquipier dont Windows est à jour.
- Docker Desktop est à désinstaller (Paramètres → Applications), ce qui
  libère 3,3 Go sur C:.
- La distribution WSL « Arch » existante (1,5 Go) n'a pas été supprimée :
  la supprimer effacerait tout son contenu.

### Problème 4 : disque C: presque plein (1,5 Go libres)

**Symptôme** : le second modèle Ollama ne pouvait pas être téléchargé.

**Solution** :

1. Désinstaller Docker Desktop (3,3 Go libérés).
2. Déplacer les modèles Ollama vers D: (135 Go libres) :
   - Quitter Ollama (icône près de l'horloge → Quit).
   - Dans PowerShell :
     ```powershell
     setx OLLAMA_MODELS "D:\ollama\models"
     New-Item -ItemType Directory -Force D:\ollama
     Move-Item "$env:USERPROFILE\.ollama\models" "D:\ollama\models"
     ```

**Résultat** : environ 6,5 Go libres sur C:, marge nécessaire pour Windows et
pour PostgreSQL pendant la démo.

### Problème 5 : `ollama list` vide après le déplacement des modèles

**Cause** : les versions récentes de l'application Ollama ont leur propre
réglage **« Model location »**, qui passe **avant** la variable
`OLLAMA_MODELS`. Le serveur continuait à chercher les modèles dans
`C:\Users\<utilisateur>\.ollama\models` (visible dans
`%LOCALAPPDATA%\Ollama\server.log`). Les fichiers sur D: étaient intacts.

**Solution** : Ollama → **Settings** → **Model location** →
`D:\ollama\models`. Ollama redémarre et retrouve `qwen2.5:3b`.

**Règle** : ne jamais lancer `ollama pull` avant que `ollama list` montre les
modèles déjà présents, sinon le modèle est retéléchargé sur C:.

### Remarque : commande `git` dans PowerShell

Dans PowerShell, `git` pointe vers un fichier sans extension
`C:\Windows\System32\git` et n'affiche rien. Git fonctionne normalement dans
Git Bash et dans VS Code. À vérifier si l'on veut utiliser Git dans PowerShell.

---

## Reste à faire

- [ ] Désinstaller Docker Desktop (encore présent, 3,3 Go sur C:).
- [x] Télécharger `llama3.2:3b` et comparer les deux modèles : `qwen2.5:3b`
      retenu (voir `docs/Choix_modele_IA_local.md`).
- [ ] Créer le projet Django (structure du README) et le relier à PostgreSQL
      via un fichier `.env`.
- [ ] Écrire `docker-compose.yml` et le tester sur un autre poste.
- [ ] Mettre Windows à jour plus tard, quand de la place sera libérée sur C:.
