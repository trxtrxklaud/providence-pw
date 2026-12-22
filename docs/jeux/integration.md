# Phase 0 — intégration des jeux de réflexion

**État :** phases 0–1 validées par le propriétaire avec réserves inscrites dans `competences.md`; pilote en cours de réalisation.
**Base :** `feat/student-report-cards` (`716ebcd859f323cf515c0eeeb12da7c7ca87067b`). Branche de travail : `feat/jeux-reflexion`.
**Opérations git/déploiement :** aucun commit, push, PR ou déploiement.

## Modèle existant

Conserver le modèle du module `kids`, sans créer de schéma parallèle :

- `src/modules/kids/types.ts` : `KidsGame` et `KidsGameQuestion`; une question a `id`, `prompt`, `options`, `correctIndex` et `explanation`.
- `correctIndex` est un index JavaScript à base zéro dans `options`.
- `src/modules/kids/components/KidsQuiz.tsx` consomme ce modèle; `src/modules/kids/kidsApi.ts` normalise `correctIndex` et `correct_index`, mais pas `reponse_index`.
- Attention au chemin hors ligne : `KidsGamesPage.tsx` charge actuellement le niveau et les jeux par API. Ce n’est pas un lanceur hors ligne. `KidsQuiz` peut afficher un jeu local quand on lui passe des questions sans `contentId` ni `studentId`; dans ce cas, il n’envoie pas de soumission au serveur. Un futur point d’entrée hors ligne devra lire les données locales de `GAMES_BY_LEVEL` et ne pas appeler `useChildLevel`, `listChildContents`, `getChildContent` ou `submitChildAnswers`.

À l’import d’une source utilisant `reponse_index`, prévoir un adaptateur à la frontière d’import vers `correctIndex`. Déterminer et documenter si la source compte à partir de zéro ou de un; ne pas deviner. Valider un entier dans `[0, options.length)`. Une valeur absente, ambiguë ou hors limites doit faire échouer la validation, pas choisir une réponse de remplacement. Couvrir la conversion et ses bornes par des tests.

## Doublons et identifiants

Inventaire de `src/modules/kids/content/level1.ts` à `level6.ts` : 18 jeux (3 par niveau), 6 histoires, et aucun identifiant de jeu/question dupliqué.

En 3e année, les jeux présents sont `g-l3-1` (formation de mots), `g-l3-2` (contraires) et `g-l3-3` (suites logiques). Le dernier utilise déjà des motifs de tailles, formes, jours et saisons; ce n’est pas un jeu de suites numériques. Le pilote ne doit ni réutiliser ces IDs ni reproduire ces questions. Le jeu `g-l4-3` (« train des nombres ») contient déjà des suites numériques, mais relève de la 4e année. Contrôler l’unicité globale des IDs de contenu et de question dans `scripts/validate-kids-content.mjs` lorsqu’une phase de code sera autorisée.

## Pilote 3e année — périmètre validé

Périmètre : **15 jeux de pilote générés**, cinq de chacun des types suite numérique, calcul mental et classement/ordre; cinq questions par jeu. Les 3 jeux et l’histoire préexistants de la 3e année, ainsi que le reste du catalogue (18 jeux et 6 histoires), sont conservés sans régression; ils ne comptent pas parmi ces 15 jeux générés. Utiliser de nouveaux identifiants uniques et distinguer ce lot du contenu historique.

Plage numérique autorisée pour le pilote : entiers de 0 à 9 999 inclus, conformément au programme de 3e année, 2e degré, p. 8 et p. 17 de la copie scannée Tuniclass. Pour le calcul mental, limiter aussi chaque exercice aux faits/opérations indiqués p. 11. Ne pas choisir de pas de suite comme s’il était individuellement prescrit : le programme confirme des pas réguliers, sans donner une liste exhaustive. Toute extension hors de ces items doit bloquer la génération et être signalée.

« Intrus » n’est pas dans le périmètre : en l’absence de référence pour la 3e année, il reste une hypothèse, pas une compétence officielle. Le type 3 est classement/ordre numérique, qui est explicitement documenté.

Les données du pilote portent les champs pédagogiques et de validation `id`, `niveau`, `type`, `difficulte`, `consigne_ar`, `consigne_fr`, `donnees`, `options`, `reponse_index`, `explication_ar`, `explication_fr`, `competence` et `source`. Un adaptateur validé convertit la réponse à base zéro vers `KidsGameQuestion.correctIndex` et mappe les consignes/explications vers les champs du modèle `kids`; ne créer aucun schéma de stockage parallèle. Le solveur indépendant et le validateur doivent lire ces données sans se fier à `reponse_index` pour trouver la solution.

## PWA, précache et audio

État examiné dans `vite.config.ts` et `dist/sw.js` :

- Le précache Workbox est construit à partir des motifs JS/CSS, `index.html`, polices et quelques images; les MP3 des questions ne sont pas dans le précache.
- Les URL `/audio/holiday-book/questions/*.mp3` utilisent un cache runtime `CacheFirst`, nommé exactement `holiday-book-audio-cache-v2`, limité à 100 entrées et 30 jours; seules les vraies réponses `audio/*` sont admissibles.
- `dist/` contenait 332 fichiers (14 800 695 octets) lors de l’inspection; `dist/` n’est pas suivi par git. Ce nombre est un relevé de l’état local, pas un engagement à modifier ou versionner les artefacts générés.
- Les 60 MP3 existants de `public/audio/holiday-book/questions/` et leurs copies `dist/audio/holiday-book/questions/` ont les mêmes noms et les mêmes SHA-256, sans fichier manquant ou modifié. Les ajouter à un éventuel lot de jeux n’est pas prévu; si un futur changement touche ces ressources, refaire cette comparaison.
- Empreinte du manifeste trié des 60 MP3 dans `dist` (chemin relatif au dépôt + NUL + SHA-256 du fichier + LF, le tout haché en SHA-256) : `92905b3bbed214be90c80a3b7b4dc4077e22c531c4438bc880357ae234e2c09c`.

Les MP3 ne sont pas disponibles hors ligne par le seul précache; le cache runtime ne peut les servir qu’après une première requête ayant pu les mettre en cache. Les jeux hors ligne doivent être des données embarquées dans le bundle local précaché. L’installation/le premier téléchargement de la PWA nécessite toujours une connexion; ne promettre le jeu hors ligne qu’après disponibilité locale du bundle.

Ne pas modifier ni renommer le cache `holiday-book-audio-cache-v2` pour ce pilote. Les jeux de réflexion ne doivent pas ajouter de CDN, API ou dépendance de contenu distante. Si de nouveaux médias deviennent nécessaires, les embarquer localement et justifier séparément leur stratégie de précache/runtime avant toute modification.

## Hors périmètre

Aucun changement ERP/backend, aucune modification de serveur ou de service distant, aucun déploiement, aucun changement sur `main` ou `origin/main`, aucun push sans accord, et aucun CDN/API externe. L’ERP `C:\laragon\www\providence` est interdit en écriture et en commandes Git; son dossier vide `docs/jeux` reste intact. Écritures autorisées seulement sous `C:\laragon\www\providence-pwa-live` ou `C:\Users\User\voice_work`. Avant chaque série d’écritures, exécuter `Get-Location`, afficher le résultat et s’arrêter si le dossier courant n’est pas sous l’une de ces deux racines. Utiliser des chemins absolus dans les opérations d’écriture.
