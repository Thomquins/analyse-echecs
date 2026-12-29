# Analyse de mes parties

Récupère les parties publiques d'un joueur Chess.com et les analyse avec Stockfish, directement dans le navigateur.

- Page : `index.html` et `app.js` ; moteur dans `engine/`, chargé à part et gardé en cache par `sw.js`
- À ouvrir depuis un serveur web (GitHub Pages, ou `python3 -m http.server`), pas par double-clic
- Reconstruire après une modification dans `src/` : `node src/build.js`

Écrans : liste des parties → bilan → revue guidée par le coach ; entraînement → séance. `src/explain.js` rédige les explications, `src/train.js` gère l'entraînement.

Les pièces sont dessinées pour ce projet (`node src/pieces.js`).

Licence GPLv3 (voir `LICENCE-GPL3.txt`). Contient [Stockfish.js 18](https://github.com/nmrugg/stockfish.js) (GPLv3), chess.js (BSD-2-Clause), les ouvertures de lichess-org/chess-openings (CC0) et des exercices de la base Lichess (CC0, choisis par `src/puzzles.js`).
