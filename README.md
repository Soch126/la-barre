# La Barre

Carnet d'entraînement pour noter ses WOD, ses HYROX et ses autres séances.

- Tableau de bord, records de charge, progression par exercice
- 276 exercices avec illustration animée (dessinées en SVG par `js/figures.js`)
- Une saisie en cours est gardée, même en changeant de section ou en fermant l'onglet
- Fonctionne hors ligne et s'installe sur le téléphone

Site statique sans dépendance ni étape de compilation. Les séances restent dans le navigateur de l'utilisateur (localStorage), rien n'est envoyé sur un serveur.

Pour le lancer en local : servir le dossier avec n'importe quel serveur web, par exemple `npx serve`.

Quand un fichier change, augmenter le numéro de `CACHE` dans `sw.js` et les `?v=` dans `index.html`, `js/app.js` et `js/store.js`.
