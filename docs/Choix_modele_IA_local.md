# Choix du modèle d'IA local (Ollama)

Test fait le 17 décembre 2026 sur le poste de développement, processeur seul
(sans carte graphique), 11,8 Go de RAM. Étiquette : **Mesuré en démo**.
Script reproductible : `outils/comparer_modeles.py` (mêmes trois questions
pour les deux modèles, réponses complètes ci-dessous).

## Décision

**Modèle local retenu : `qwen2.5:3b`.** (Licence à confirmer et à noter dans
le dossier avant la soutenance.)

| Critère | qwen2.5:3b | llama3.2:3b |
|---|---|---|
| Justesse mathématique | Correcte sur les 3 questions | **2 erreurs graves** (voir plus bas) |
| Français | Simple, tutoie l'élève | Vouvoie, faute (« réformer »), sort du LaTeX |
| Respect de la longueur demandée | Oui | Non (liste en 4 étapes) |
| 1re réponse (avec chargement) | 42,2 s | 81,1 s |
| Temps moyen ensuite | 23,9 s | 32,2 s |
| Vitesse | environ 3,6 tokens/s | environ 3,6 tokens/s |

## Erreurs relevées chez llama3.2:3b

- Question 1 : propose de simplifier une fraction avec le « plus petit commun
  multiple » (il faut le PGCD, plus grand commun diviseur).
- Question 3 : dit à l'élève de « d'abord ajouter les dénominateurs », c'est
  exactement l'erreur qu'il fallait corriger (1/4 + 2/4 = 3/8).

Ces erreurs illustrent le scénario critique 5 du cahier (« génère une
explication erronée ») : elles justifient la règle du projet selon laquelle
tout contenu généré par l'IA est relu par l'enseignant (page T8) et n'est
jamais diffusé aux autres élèves avant validation.

## Conséquences pour le backend

1. **L'IA locale est lente sur ce type de machine** (15 à 80 s par réponse) :
   elle ne peut pas être sur le chemin direct de l'élève. On garde :
   - les explications validées du pack montrées **tout de suite** ;
   - la reformulation IA en option, avec un délai maximum, puis bascule sur le
     contenu validé (séquence 2) ;
   - des réponses courtes (limiter le nombre de tokens générés).
2. Les explications peuvent être **générées à l'avance** (hors séance), puis
   relues par l'enseignant : la lenteur n'a alors plus d'importance.
3. Cela confirme le choix d'architecture : le diagnostic et le parcours
   fonctionnent **sans IA**.

## Limites du test

- Trois questions seulement, en mathématiques, jugées par l'équipe : ce n'est
  pas une évaluation complète de la qualité.
- Un seul poste, sans carte graphique : un serveur d'école mieux équipé sera
  plus rapide.
- Langue africaine non testée (langue pas encore choisie).

## Réponses complètes

## qwen2.5:3b

### Question 1 (42.2 s, 3.7 tokens/s)
> Explique simplement l'addition de fractions de même dénominateur à un élève de seconde, en 5 phrases maximum.

Lorsque tu as des fractions avec le même dénominateur, tu peux simplement additionner les numérateurs ensembles, gardant le même dénominateur. Par exemple, si tu as 2/5 + 3/5, tu additionnes 2 + 3 pour obtenir 5, et le dénominateur reste 5, donnant une réponse de 5/5 ou 1.

### Question 2 (16.4 s, 3.5 tokens/s)
> Reformule plus simplement, pour un élève qui lit difficilement le français : « Un nombre premier est un entier naturel qui admet exactement deux diviseurs distincts : 1 et lui-même. »

Un nombre premier est un nombre entier qui peut seulement être divisé par 1 et lui-même.

### Question 3 (31.5 s, 3.6 tokens/s)
> Un élève a écrit 1/4 + 2/4 = 3/8. Explique-lui son erreur avec bienveillance, en 4 phrases maximum.

L'élève a fait une erreur en additionnant le numérateur des deux fractions, 1 et 2, sans conserver le même dénominateur de 4. Il devrait avoir obtenu 3/4, en ajoutant 1/4 + 2/4, ce qui équivaut à (1+2)/4 = 3/4.

## llama3.2:3b

### Question 1 (81.1 s, 3.3 tokens/s)
> Explique simplement l'addition de fractions de même dénominateur à un élève de seconde, en 5 phrases maximum.

Pour additionner des fractions de même dénominateur, vous devez suivre ces étapes :

1.  Commencez par identifier le dénominateur commun, qui est le même pour toutes les fractions.
2.  Ajoutez les numérateurs des fractions, en gardant le dénominateur le même.
3.  Si le résultat est un nombre entier, vous avez terminé. Sinon, vous devez simplifier le résultat en trouvant le plus petit commun multiple (PCM) du numérateur et du dénominateur.
4.  Une fois le PCM trouvé, divisez le numérateur par le PCM et conservez le dénominateur.

Exemple : \frac{1}{4} + \frac{2}{4} = \frac{1+2}{4} = \frac{3}{4}

### Question 2 (22.0 s, 3.8 tokens/s)
> Reformule plus simplement, pour un élève qui lit difficilement le français : « Un nombre premier est un entier naturel qui admet exactement deux diviseurs distincts : 1 et lui-même. »

D'accord, je vais réformer la définition pour qu'elle soit plus simple :

"Un nombre premier est un nombre qui n'a que 2 diviseurs : 1 et lui-même."

### Question 3 (42.4 s, 3.6 tokens/s)
> Un élève a écrit 1/4 + 2/4 = 3/8. Explique-lui son erreur avec bienveillance, en 4 phrases maximum.

Bonjour !

Je vois que tu as essayé de faire une addition simple, mais il y a une petite erreur. La bonne façon de procéder serait de d'abord ajouter les dénominateurs, qui sont les mêmes dans ce cas (4). Ensuite, tu devrais ajouter les numérateurs (1 + 2 = 3) et garder le dénominateur commun (4).

Ainsi, la réponse correcte serait 1/4 + 2/4 = 3/4, et pas 3/8.

## Résumé

| Modèle | 1re réponse (avec chargement) | Moyenne ensuite |
|---|---|---|
| qwen2.5:3b | 42.2 s | 23.9 s |
| llama3.2:3b | 81.1 s | 32.2 s |
