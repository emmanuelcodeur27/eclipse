# Traduire l'interface de SARAH (Dioula, Kiswahili)

Toutes les phrases françaises de l'interface sont dans **`phrases-a-traduire.csv`**
(une ligne par phrase ; s'ouvre dans Excel ou LibreOffice, séparateur `;`, UTF-8).

## Ce que fait le traducteur

1. Ouvrir `phrases-a-traduire.csv`.
2. Remplir la colonne **`dyu`** (Dioula) et/ou **`sw`** (Kiswahili).
3. Écrire son nom dans **`relu_par`** pour chaque ligne qu'il a relue.
4. Laisser vide ce qu'il ne sait pas traduire : **le français restera affiché**.
   On n'invente jamais une traduction.

Colonnes :

| Colonne | Sens |
|---|---|
| `espace` | `eleve` : on **tutoie** ; `prof` : on **vouvoie** ; `commun` : pages d'entrée et textes partagés (vaut partout) |
| `phrase_fr` | la phrase française exacte affichée aujourd'hui (ne pas la modifier) |
| `dyu`, `sw` | la traduction |
| `relu_par` | qui a relu |
| `vu_dans` | où la phrase apparaît (pour comprendre le contexte) |

Une même phrase peut apparaître dans deux espaces (ligne `eleve` et ligne `prof`) :
on peut alors la traduire différemment pour l'élève et pour le professeur.

L'espace **administrateur reste en français** (décision d'équipe du 18/12/2026).

## Ce que fait ensuite le développeur

```
python design/traductions/outil_traduction.py generer
```

Cela écrit `design/pages/assets/js/i18n-phrases.js`, lu par toutes les pages.
Les phrases apparaissent aussitôt, sans autre modification du code.

Après un changement des pages (nouvelles phrases) :

```
python design/traductions/outil_traduction.py extraire
```

Le tableau est mis à jour **sans perdre** les traductions déjà saisies ; une
traduction dont la phrase a disparu des pages est gardée en fin de tableau,
marquée « PLUS UTILISÉE DANS LES PAGES ».

## Limites (à connaître)

- Une phrase construite avec un nombre ou un nom au milieu (« Exercice reçu en
  110 s. ») n'est pas traduite par ce tableau : il faut la passer par
  `tr(cle, texte)` dans le JavaScript.
- Les traductions déjà présentes dans `assets/js/i18n.js` (navigation, titres,
  boutons : clés `data-i18n`) restent prioritaires. Ce sont aussi des
  **brouillons** à faire relire.
- Ne sont jamais traduits automatiquement : les messages entre élève et
  professeur, les énoncés d'exercices et les explications du cours (ils ont leur
  propre circuit de validation par l'enseignant).
