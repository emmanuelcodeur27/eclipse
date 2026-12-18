# Démarrage du backend sans Docker (Windows, PowerShell).
# A lancer depuis le dossier backend :   .\demarrer.ps1
# Prérequis : Python 3.12+ et PostgreSQL 17 installés, base créée (voir README.md).

$ErrorActionPreference = "Stop"
$racine = Split-Path -Parent $PSScriptRoot
$venv = Join-Path $racine ".venv"
$python = Join-Path $venv "Scripts\python.exe"

if (-not (Test-Path $python)) {
    Write-Host "Création de l'environnement Python (.venv)..."
    python -m venv $venv
}

Write-Host "Installation des dépendances..."
& $python -m pip install --quiet -r (Join-Path $racine "requirements.txt")

if (-not (Test-Path (Join-Path $PSScriptRoot ".env"))) {
    Copy-Item (Join-Path $PSScriptRoot ".env.example") (Join-Path $PSScriptRoot ".env")
    Write-Host "Fichier .env créé depuis .env.example : vérifiez DATABASE_URL et DJANGO_SECRET_KEY, puis relancez."
    exit 1
}

Set-Location $PSScriptRoot
& $python manage.py migrate
& $python manage.py runserver 127.0.0.1:8000
