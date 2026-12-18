"""Réglages Django du backend NAWEIL / SARAH.

Responsable : Emmanuelcodeur. Les autres membres ne modifient pas ce fichier
directement : ils demandent l'ajout d'un réglage (voir partie-à-faire.md).

Toutes les valeurs sensibles viennent des variables d'environnement
(fichier backend/.env, jamais versionné ; modèle : .env.example).
"""
from pathlib import Path

import environ

BASE_DIR = Path(__file__).resolve().parent.parent  # dossier backend/
PROJET_DIR = BASE_DIR.parent  # racine du dépôt

env = environ.Env(
    DJANGO_DEBUG=(bool, False),
    DJANGO_ALLOWED_HOSTS=(list, ["127.0.0.1", "localhost"]),
    IA_FOURNISSEUR_PAR_DEFAUT=(str, "aucun"),
    IA_DELAI_SECONDES=(int, 20),
    IA_DELAI_MODERATION=(int, 60),
    OLLAMA_URL=(str, "http://127.0.0.1:11434"),
    OLLAMA_MODELE=(str, ""),
    IA_EXTERNE_URL=(str, ""),
    IA_EXTERNE_CLE=(str, ""),
)
environ.Env.read_env(BASE_DIR / ".env")

SECRET_KEY = env("DJANGO_SECRET_KEY")
DEBUG = env("DJANGO_DEBUG")
ALLOWED_HOSTS = env("DJANGO_ALLOWED_HOSTS")

# ---------------------------------------------------------------------------
# Applications : une application = un responsable (partie-à-faire.md)
# ---------------------------------------------------------------------------
INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "django_apscheduler",
    # --- applications du projet ---
    "apps.communs",     # Emmanuelcodeur
    "apps.comptes",     # Emmanuelcodeur
    "apps.systeme",     # Emmanuelcodeur
    "apps.contenus",    # Raphaël
    "apps.moteur",      # Raphaël
    "apps.suivi",       # Sarah
    "apps.sync",        # Sarah
    "apps.ia",          # JD
    "apps.messagerie",  # JD
    "apps.recherche",   # JD
]

AUTH_USER_MODEL = "comptes.Utilisateur"

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.locale.LocaleMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"

# ---------------------------------------------------------------------------
# Base de données : PostgreSQL partout, y compris en développement
# (pas de SQLite : voir docs/Modele_donnees_et_sequences, section 2).
# ---------------------------------------------------------------------------
DATABASES = {"default": env.db("DATABASE_URL")}
DATABASES["default"]["ATOMIC_REQUESTS"] = True

# ---------------------------------------------------------------------------
# Mots de passe : hachage Argon2 côté serveur
# ---------------------------------------------------------------------------
PASSWORD_HASHERS = [
    "django.contrib.auth.hashers.Argon2PasswordHasher",
    "django.contrib.auth.hashers.PBKDF2PasswordHasher",
]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 6}},
]

# ---------------------------------------------------------------------------
# Langues et heure : dates en UTC dans la base, affichées à l'heure d'Abidjan
# Langues africaines : traductions provisoires, à faire valider.
# ---------------------------------------------------------------------------
LANGUAGE_CODE = "fr"
LANGUAGES = [
    ("fr", "Français"),
    ("dyu", "Dioula"),
    ("sw", "Kiswahili"),
    ("wo", "Wolof"),
]
LOCALE_PATHS = [BASE_DIR / "locale"]
USE_I18N = True
USE_TZ = True
TIME_ZONE = "Africa/Abidjan"

# ---------------------------------------------------------------------------
# Fichiers statiques (servis par WhiteNoise, sans CDN : hors ligne)
# ---------------------------------------------------------------------------
STATIC_URL = "static/"
STATICFILES_DIRS = [BASE_DIR / "static"]
STATIC_ROOT = BASE_DIR / "staticfiles"

# Les pages du design (design/pages) sont servies telles quelles à la racine :
# http://127.0.0.1:8000/ ouvre index.html. Pages et API ont la même adresse,
# donc le cookie de session et le jeton CSRF marchent sans réglage CORS.
WHITENOISE_ROOT = BASE_DIR.parent / "design" / "pages"
WHITENOISE_INDEX_FILE = True

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# ---------------------------------------------------------------------------
# API (Django REST Framework)
# ---------------------------------------------------------------------------
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "EXCEPTION_HANDLER": "apps.communs.exceptions.gestionnaire_exceptions",
}

# ---------------------------------------------------------------------------
# Intelligence artificielle (apps.ia) : trois moteurs interchangeables
# Aucune clé dans le code : tout vient de .env
# ---------------------------------------------------------------------------
IA = {
    "FOURNISSEUR_PAR_DEFAUT": env("IA_FOURNISSEUR_PAR_DEFAUT"),  # externe | local | aucun
    "DELAI_SECONDES": env("IA_DELAI_SECONDES"),
    # Messagerie : on n'attend pas 3 minutes pour envoyer un message ; au-delà, règles seules + « à relire ».
    "DELAI_MODERATION": env("IA_DELAI_MODERATION"),
    "OLLAMA_URL": env("OLLAMA_URL"),
    "OLLAMA_MODELE": env("OLLAMA_MODELE"),
    "EXTERNE_URL": env("IA_EXTERNE_URL"),
    "EXTERNE_CLE": env("IA_EXTERNE_CLE"),
}

# Dossier des packs de contenu (commande importer_packs)
PACKS_DIR = BASE_DIR / "packs"

# Sauvegardes JSON créées depuis la page A1 (dossier du serveur, jamais versionné)
SAUVEGARDES_DIR = BASE_DIR / "sauvegardes"
