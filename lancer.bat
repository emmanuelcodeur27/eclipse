@echo off
rem ============================================================
rem  SARAH : double-cliquer sur ce fichier pour tout lancer.
rem  1) l'IA locale (Ollama)  2) le serveur  3) le navigateur
rem  Pour arreter : fermer les fenetres "SARAH - ..." (ou Ctrl+C).
rem ============================================================
chcp 65001 >nul
title SARAH - lancement
cd /d "%~dp0"

echo.
echo  === SARAH : lancement du projet ===
echo.

rem ---------- 1) IA locale (Ollama)
tasklist /FI "IMAGENAME eq ollama.exe" | find /I "ollama.exe" >nul
if %errorlevel%==0 (
    echo  [1/3] IA locale : deja lancee.
) else (
    if exist "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" (
        echo  [1/3] IA locale : lancement d'Ollama...
        start "SARAH - IA (Ollama)" /min "%LOCALAPPDATA%\Programs\Ollama\ollama.exe" serve
    ) else (
        echo  [1/3] ATTENTION : Ollama introuvable. L'application marchera en mode sans IA.
    )
)

rem ---------- 2) Serveur Django (port 8001)
netstat -ano | find ":8001" | find "LISTENING" >nul
if %errorlevel%==0 (
    echo  [2/3] Serveur : deja lance sur le port 8001.
) else (
    if not exist ".venv\Scripts\python.exe" (
        echo  [2/3] ERREUR : environnement Python introuvable ^(.venv^). Voir docs\INSTALLATION.md
        pause
        exit /b 1
    )
    echo  [2/3] Serveur : lancement...
    start "SARAH - serveur" cmd /k "cd /d "%~dp0backend" && ..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8001"
    rem on attend que le serveur reponde (30 secondes au plus)
    for /L %%i in (1,1,30) do (
        timeout /t 1 /nobreak >nul
        netstat -ano | find ":8001" | find "LISTENING" >nul && goto pret
    )
    echo  ATTENTION : le serveur met du temps a demarrer. Regardez la fenetre "SARAH - serveur".
)
:pret

rem ---------- 3) Navigateur
echo  [3/3] Ouverture de http://127.0.0.1:8001/
start "" "http://127.0.0.1:8001/"

echo.
echo  C'est lance. Comptes de demo : admin / admin1234 , prof@dave.demo / prof123 , 26C0001 / eleve123
echo  Pour arreter : fermer les fenetres "SARAH - serveur" et "SARAH - IA (Ollama)".
echo.
timeout /t 10 >nul
