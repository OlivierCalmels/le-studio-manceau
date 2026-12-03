# Le studio manceau

**Le livret en ligne : https://oliviercalmels.github.io/le-studio-manceau/**

<img src="assets/qr-code.png" alt="QR code vers le livret du studio" width="180">

Livret du studio meublé : inventaire détaillé de ce qui est fourni et notices des équipements.
Publié avec GitHub Pages depuis la branche `main`.

- QR code à imprimer ou à partager : https://oliviercalmels.github.io/le-studio-manceau/qr.html
- Image du QR code : [`assets/qr-code.png`](assets/qr-code.png) (ou [`assets/qr-code.svg`](assets/qr-code.svg) pour une impression nette à toute taille)

## Organisation

- `index.html` : page d'accueil avec les deux cartes (Inventaire détaillé, Notices).
- `inventaire.html` et `notices.html` : les deux pages, remplies à partir des fichiers de `data/`.
- `qr.html` : la fiche QR code à imprimer, télécharger ou partager.
- `data/inventaire.json` : la liste des objets, classés par usage.
- `data/notices.json` : les équipements, leurs conseils et les liens vers les notices officielles.
- `photos/` : les photos de l'inventaire (et `photos/mini/` pour les vignettes).
- `notices/` : les copies PDF des notices, téléchargées automatiquement.

## Notices archivées

Le workflow GitHub Actions « Archiver les notices PDF » télécharge dans `notices/` chaque PDF de `data/notices.json` qui a un champ `fichier`. Il se lance à chaque modification de `data/notices.json`, puis une fois par mois pour rattraper un lien en échec. On peut aussi le lancer à la main depuis l'onglet Actions. Le site propose la copie archivée dès qu'elle existe, et garde le lien vers l'original.

## Ajouter ou modifier un objet

Dans `data/inventaire.json`, chaque objet ressemble à ceci :

```json
{ "nom": "Assiettes plates", "qte": 4, "detail": "Blanches", "notice": "", "photos": ["assiettes-plates.jpg"] }
```

- `qte` : la quantité.
- `notice` : l'identifiant d'une notice de `data/notices.json` (par exemple `plaques`), ou rien.
- `photos` : les noms de fichiers placés dans `photos/`. La première sert de vignette.

Quand l'inventaire est complet, passer `"enCours": true` à `false` pour retirer le bandeau « en cours ».
