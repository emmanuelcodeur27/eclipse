# Scénario de la soutenance : SARAH (équipe Eclipse)

Samedi 19/12/2026. Le cahier prévoit 20 minutes :

| Partie | Durée | Qui parle | Support |
|---|---|---|---|
| A. Problème et architecture | 4 min | orateur 1 | diapos 1 à 9 |
| B. Démonstration en direct | 7 min | orateur 2 aux commandes, orateur 1 commente | diapo 10, puis l'application |
| C. Scénario critique : l'IA tombe | 4 min | orateur 2 | diapo 11, puis l'application |
| D. Questions du jury | 5 min | toute l'équipe | diapos 12 à 15 en réserve |

Les parties A et B forment la présentation, environ 11 minutes. Avec C, le passage complet dure 15 minutes, et les 5 dernières sont pour les questions.

**Règle d'or :** ne jamais dire qu'une chose marche si elle n'est pas faite. Le cahier
(section 10) disqualifie une simulation présentée comme réelle. Pour une chose qui n'est pas finie, dire « c'est prévu ».

---

## 0. Préparation, 30 minutes avant

1. **Lancer l'IA locale** dans un terminal : `ollama serve`. Le modèle `qwen2.5:3b` est déjà installé.
2. **Lancer le serveur** dans un second terminal, depuis `backend/` : `..\.venv\Scripts\python.exe manage.py runserver 127.0.0.1:8001`
3. **Vérifier l'IA** : se connecter en admin (`admin` / `admin1234`), ouvrir la page IA, cliquer sur **Tester**. On doit voir « ✓ répond ».
4. **Choisir le mode d'affichage.** Pendant la répétition, l'équipe a choisi **une seule fenêtre** : on se déconnecte puis on se reconnecte à chaque changement de rôle. Il faut alors compter environ 20 secondes par changement. Le jour J, on peut aussi utiliser deux navigateurs séparés.
   **Pour deux navigateurs séparés**, côte à côte : par exemple Chrome pour l'élève et Edge (ou une fenêtre privée) pour le prof.
   - Navigateur ÉLÈVE : `http://127.0.0.1:8001/eleves/connexion.html`, sans être encore connecté.
   - Navigateur PROF : connecté avec `prof@dave.demo` / `prof123`, sur la page **Recommandations**.
5. **Le prof, sa classe et l'élève sont créés en direct** (partie B, étape 1). Préparer des noms jamais utilisés (e-mail, nom de classe, matricule), plus un jeu de réserve. Comptes de secours déjà prêts : `prof@dave.demo` / `prof123` et `26C0001` / `eleve123`.
6. **Page T8 (Contenus à vérifier)** : elle doit contenir seulement les 2 contenus de l'IA prévus pour la démo :
   - un exercice VE4 « A(2 ; 5) et B(6 ; 1) » ;
   - une explication VE4 contenant « tu adds ».

   Les brouillons laissés par les essais du 18/12 doivent être supprimés avant de commencer.
7. Écran en 125 %, notifications coupées, téléphone en silencieux.
8. **Plan de secours** : si une page ne répond pas, montrer la capture d'écran prévue et dire « voici ce que fait la page ». Ne jamais inventer de résultat.

---

## A. Problème et architecture (4 minutes, diapos 1 à 9)

**Diapo 1, titre (20 s)**
> « Bonjour. Nous sommes l'équipe Eclipse. Notre projet s'appelle SARAH : trouver la
> lacune précise de chaque élève, l'aider à la combler, et laisser l'enseignant décider.
> Nous allons présenter le problème et l'architecture, faire une démonstration, puis un scénario critique. »

**Diapo 2, le problème (30 s)**
> « Une classe de 80 élèves, 10 ordinateurs pour l'école, 2 heures d'Internet par jour.
> Aucun enseignant ne peut voir la lacune de chacun. Et un échec en mathématiques cache
> souvent un trou plus ancien : l'élève rate la leçon du jour parce qu'une base lui manque. »

**Diapo 3, notre réponse (30 s)**
> « SARAH ne se contente pas de discuter : elle diagnostique. Test de départ, diagnostic de la
> lacune, exercices adaptés, décision de l'enseignant, progrès mesurés.
> Le diagnostic vient d'un calcul, pas de l'IA. L'IA aide à reformuler, et on peut s'en passer. »

**Diapo 4, la vraie lacune (30 s)**
> « Pour les vecteurs, la leçon du jour, les coordonnées, dépend de la somme et du produit,
> qui dépendent de la notion de vecteur. Après chaque réponse, le serveur recalcule la maîtrise
> de chaque compétence, puis remonte les prérequis jusqu'à la base qui manque. »

**Diapo 5, l'enseignant décide (20 s)**
> « Le système propose, l'enseignant décide : valider, modifier ou refuser. L'élève peut
> contester son diagnostic, mais seul l'enseignant tranche. »

**Diapo 6, architecture (40 s)**
> « Trois couches. Le navigateur affiche des pages légères, sans rien à installer. Le serveur
> Django contient le moteur de calcul, qui marche sans IA, et c'est lui qui corrige les réponses.
> PostgreSQL garde les données. En dessous, l'IA est interchangeable : aujourd'hui un modèle
> local, qwen2.5 avec Ollama, sur l'ordinateur de l'école, donc sans Internet. Un mode sans IA
> prend le relais si elle tombe. Le mode hors ligne complet est prévu. »

**Diapo 7, choix techniques (20 s)**
> « Django parce que l'équipe maîtrise Python. Une application web pour marcher sur tout
> téléphone. PostgreSQL pour la fiabilité. Ollama pour garder l'IA dans l'école. »

**Diapo 8, packs (15 s)**
> « Chaque matière d'une série est un pack séparé. Pour ce prototype : série C, mathématiques,
> les vecteurs, 6 compétences et 24 exercices, tous relus par une personne. »

**Diapo 9, fiabilité (25 s)**
> « Chaque réponse porte un identifiant unique et c'est le serveur qui corrige : l'appareil ne
> connaît pas la bonne réponse. Une réponse envoyée deux fois n'est comptée qu'une fois, et si
> deux enseignants décident en même temps, le second reçoit un conflit. Tout cela est vérifié
> par 216 tests automatiques. »

---

## B. Démonstration (7 minutes, diapo 10, puis l'application)

> « Voici un parcours complet : un élève, puis son enseignant. Tous les comptes sont fictifs. »
>
> Facultatif, mais fort devant le jury : **couper le Wi-Fi de l'ordinateur** avant de commencer, et le dire : « Pas d'Internet : tout tourne dans l'école, même l'IA. » Tout le scénario marche ainsi. Le travail hors ligne sur le téléphone de l'élève, loin du serveur, est prévu, pas fait.

### Étape 1, création des comptes et première connexion (2 min)
**On part de zéro devant le jury : un nouvel enseignant, sa nouvelle classe, puis un nouvel élève.**

1. Connexion **admin** (`admin` / `admin1234`), puis **Comptes**, puis **+ Professeur**.
   - Saisir le nom (par exemple « Mme Traoré »), un e-mail **neuf** (par exemple `traore@lycee.ci`) et, dans **Nouvelle classe à lui confier**, un nom **neuf** (par exemple « Seconde C4 »).
   - Cliquer sur **Créer**. La classe est créée en série C, avec le pack de mathématiques, et le **code d'activation** du prof s'affiche. Le noter.
   > « Pas de mot de passe envoyé : un code personnel, à usage unique. »
2. Cliquer sur **+ Élève**. Saisir le nom (par exemple « Awa Koné »), un matricule **neuf** (par exemple `26C0102`) et la classe **Seconde C4**, puis cliquer sur **Créer**. Noter son code.
   > « L'élève n'a pas d'e-mail : l'administration lui remet ce code. »
3. Se déconnecter. Sur la page élève, cliquer sur **J'ai un code d'activation (première fois)**, saisir le code de l'élève, puis choisir son mot de passe.
4. Se connecter avec le matricule et ce mot de passe. L'accueil s'ouvre : niveau 1, 0 XP.
   > « Aucun bouton pour gagner des points : seul le serveur en donne, quand une réponse est juste. »
5. À l'étape 3, **le prof active lui aussi son compte** avec son code, sur la même page d'activation, avant de se connecter avec son e-mail.

**Attention, les noms déjà utilisés pendant la répétition du 19/12** : `traore@lycee-demo.ci`, la classe « Seconde C3 » et `26C0101`. Le serveur refuse un e-mail, un matricule ou un nom de classe déjà pris : choisissez-en d'autres le jour J.

### Étape 2, test de départ et diagnostic (2 min), navigateur ÉLÈVE
- Cliquer sur **Test de départ**, puis choisir **Mathématiques**.
- Répondre aux 12 questions **vite**. Faire juste sur les premières questions, faire faux ou cliquer sur « Je ne sais pas » sur celles de « Notion de vecteur » (VE1).
> « Pendant le test, aucune note : l'élève répond, chaque réponse part au serveur, qui corrige. »
- À la fin, la page **Diagnostic** s'ouvre seule. Montrer :
  - « Le point qui bloque » ;
  - la confiance du résultat ;
  - la ligne « Pourquoi », calculée à partir des 12 réponses.
> « Le résultat n'est pas une note : c'est la compétence précise qui bloque, avec la raison et
> le niveau de confiance. Cela vient du moteur de calcul, pas de l'IA. »

### Étape 3, l'enseignante valide (1 min 30), navigateur PROF
- Recharger la page **Recommandations** (T4), connecté avec le **nouveau prof**. Une recommandation apparaît pour le **nouvel élève**.
- Montrer : « Ce que SARAH propose », « Pourquoi », les compétences bloquées et les exercices de la banque validée.
> « L'enseignante voit la proposition et sa raison. C'est elle qui décide. »
- Cliquer sur **Valider**.
- Ouvrir la page **Classe** (T2). La ligne du **nouvel élève** montre la dernière activité « aujourd'hui ».
> « Le tableau de la classe montre, pour chaque élève et chaque compétence, ce qui est maîtrisé
> et ce qui est à revoir. Avec 80 élèves, c'est là qu'on voit qui bloque où. »

### Étape 4, langue et exercices (1 min 30), navigateur ÉLÈVE
- Ouvrir **Profil**, puis **Changer de langue**, puis **Dioula**. L'interface passe en dioula.
> « Pour la fracture linguistique, l'élève choisit sa langue : toute l'interface passe en dioula. »
- Ouvrir une explication et cliquer sur **Écouter**. La lecture se fait en français, avec un message en dioula.
> « Aucune voix de synthèse ne parle dioula : on lit en français et on le dit à l'élève. Les
> enregistrements en dioula sont prévus, avec des locuteurs. »
- Aller dans **Exercices** et faire **un exercice juste**. L'écran affiche « Juste ! +10 XP », puis « Maîtrise … % → … % ».
- Faire **un exercice faux**. L'explication de l'erreur s'affiche et la bonne réponse apparaît en vert.
> « Le niveau monte seulement quand le serveur dit que c'est juste. »
- Remettre l'interface en **français** (Profil, puis Changer, puis Français) avant la suite.

### Étape 5, contenu de l'IA vérifié (1 min 30), navigateur PROF
- Ouvrir **Contenus à vérifier** (T8), puis l'exercice VE4 « A(2 ; 5) et B(6 ; 1) ».
> « Cet exercice a vraiment été écrit par notre IA locale. L'IA propose (4 ; 2). Le calcul
> automatique refait AB = B − A et trouve (4 ; −4) : l'IA s'est trompée, c'est signalé. »
- Cliquer sur **Rejeter**, avec le motif **Erreur mathématique**.
- Ouvrir l'explication qui contient « tu adds » :
> « Ici l'IA a glissé un mot anglais dans un texte pour l'élève. Rien de ce que produit l'IA
> n'arrive à l'élève sans la validation d'un enseignant. »
- Cliquer sur **Rejeter**, avec le motif **Mal formulé**. Attention : c'est **l'enseignant** qui repère le mot anglais, pas le système.
> « Ce sont de vraies sorties de l'IA, enregistrées pour ne pas attendre 2 minutes de génération
> devant vous. Le bouton « Demander un exercice à l'IA » marche en direct si vous le souhaitez. »

---

## C. Scénario critique : l'IA tombe (4 minutes, diapo 11, puis l'application)

> « Scénario 4 du cahier : le fournisseur d'IA tombe en panne. » La démo suit les 3 temps de la diapo 11.

1. **L'IA répond (1 min 30)**
   - Élève : ouvrir l'explication VE4 (`explication.html?comp=VE4`) et cliquer sur **Je n'ai pas compris**.
   - Après environ 30 secondes, l'IA propose une autre explication, avec les étiquettes « Généré par IA » et « Pas encore vérifié par ton professeur ».
   - Prof : dans **Contenus à vérifier** (T8), la reformulation attend sa relecture.
   > « L'IA reformule l'explication validée, l'élève est prévenu, et l'enseignant relit. »
2. **L'IA tombe (1 min)**
   - On arrête l'IA locale devant le jury : **Ctrl + C** dans le terminal d'Ollama.
   - Élève : cliquer à nouveau sur **Je n'ai pas compris**. Le message « L'IA n'est pas disponible pour le moment » s'affiche tout de suite, sans plantage.
   - Admin : le bloc **Modèle d'IA** affiche le modèle local **hors service**, et la bascule est inscrite dans le journal.
   > « La bascule est automatique. »
3. **Mode sans IA (1 min)**
   - Élève : ouvrir **Diagnostic** puis **Parcours**, qui sont intacts.
   - Faire un exercice : il est corrigé normalement, car le moteur n'a pas besoin de l'IA.
   > « Contenus validés, diagnostic et parcours : tout continue. Seule la reformulation attend. »
4. **L'IA revient (30 s)**
   - Relancer `ollama serve`, puis cliquer sur **Tester le modèle** dans l'accueil admin.
   - On voit « ✓ … répond » et l'état repasse à « ok ».
   > « Dès que l'IA répond, elle reprend sa place, et c'est inscrit dans le journal. »

*En réserve, si le jury le demande :* la messagerie est filtrée par des règles, puis par l'IA. « Donne-moi ton numéro WhatsApp » est bloqué tout de suite, même sans IA.

---

## D. Questions (5 minutes) : réponses courtes prêtes

| Question probable | Réponse |
|---|---|
| Pourquoi pas une application mobile ? | Une page web marche sur tout téléphone et sur les ordinateurs partagés, sans boutique ni installation. |
| Et sans Internet ? | Le serveur et l'IA tournent dans l'école : pas besoin d'Internet. Le travail hors ligne sur le téléphone de l'élève est prévu, pas encore fait. |
| Si l'IA se trompe ? | Un calcul vérifie les exercices, et rien n'arrive à l'élève sans la validation d'un enseignant. Vous l'avez vu en T8. |
| Envoyez-vous des données d'élèves à l'IA ? | Non. L'IA ne reçoit ni nom ni matricule, et c'est vérifié par un test. |
| Les traductions en dioula sont-elles validées ? | Elles sont faites par l'équipe. La relecture par des locuteurs et l'enregistrement des audios sont prévus. |
| L'élève peut-il tricher ? | Non. L'appareil ne connaît pas la bonne réponse, c'est le serveur qui corrige, et une réponse en double n'est comptée qu'une fois. |
| Un million d'utilisateurs ? | C'est une estimation avec des hypothèses écrites dans le dossier, pas une mesure. |
| Qui décide du parcours ? | L'enseignant. Le système propose avec sa raison, l'enseignant valide, modifie ou refuse. |
| Quelles IA avez-vous utilisées ? | Claude pour aider à écrire le code et les documents, et qwen2.5 avec Ollama dans l'application. |

## À ne pas faire pendant la démo

- Ne pas cliquer sur **Envoyer un sujet** chez le prof : cette fonction vient de l'ancienne maquette et n'est pas branchée.
- Ne pas lancer de génération d'IA en direct si le temps manque : elle prend 1 à 2 minutes.
- Ne pas utiliser le compte `26C0002`, qui a déjà répondu.
