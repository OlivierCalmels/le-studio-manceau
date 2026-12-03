# Le studio manceau

Livret du studio meublé : inventaire détaillé de ce qui est fourni et notices des équipements.
Publié avec GitHub Pages.

## Organisation

- `index.html` : page d'accueil avec les deux cartes (Inventaire détaillé, Notices).
- `inventaire.html` et `notices.html` : les deux pages, remplies à partir des fichiers de `data/`.
- `data/inventaire.json` : la liste des objets, classés par usage.
- `data/notices.json` : les équipements, leurs conseils et les liens vers les notices officielles.
- `photos/` : les photos de l'inventaire.

## Ajouter ou modifier un objet

Dans `data/inventaire.json`, chaque objet ressemble à ceci :

```json
{ "nom": "Assiettes plates", "qte": 4, "detail": "Blanches", "notice": "", "photos": ["assiettes-plates.jpg"] }
```

- `qte` : la quantité.
- `notice` : l'identifiant d'une notice de `data/notices.json` (par exemple `plaques`), ou rien.
- `photos` : les noms de fichiers placés dans `photos/`. La première sert de vignette.

Quand l'inventaire est complet, passer `"enCours": true` à `false` pour retirer le bandeau « en cours ».
