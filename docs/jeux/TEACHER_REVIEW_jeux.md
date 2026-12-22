# Revue enseignante — pilote de jeux de réflexion, 3e année

- **État :** pilote local prêt pour retour pédagogique; pas de publication ni de déploiement.
- **Accès local :** `/jeux-reflexion` est absent du build standard. Pour une revue locale, PowerShell peut lancer `$env:VITE_ENABLE_KIDS_REFLECTION_PILOT='true'; npm run dev`. Sans ce drapeau, une URL directe redirige vers `/login`.
- **Langues :** arabe avec tashkīl et chiffres latins; français.
- **Public visé :** enseignante ou enseignant tunisien de 3e année.

## Périmètre à relire

Le pilote ajoute **15 jeux générés**, chacun avec cinq questions :

- 5 jeux de suites numériques à pas réguliers;
- 5 jeux de calcul mental;
- 5 jeux de classement et d’ordre numérique.

Ce lot est séparé du catalogue historique. La validation confirme que les **18 jeux et 6 histoires** préexistants restent présents. Aucun jeu « intrus » n’est inclus.

Les questions sont générées par code à partir d’une graine reproductible; elles ne remplacent ni ne modifient les activités historiques. Chaque question présente quatre choix, et l’adaptateur conserve le modèle `KidsGame` existant en convertissant l’index source à base zéro vers `correctIndex`.

## Points de revue demandés

1. **Exactitude pédagogique :** adéquation des pas 2, 5 et 10, des sommes de deux nombres inférieurs à 20, des doubles de nombres ronds et des différences entre deux chiffres et un chiffre.
2. **Résolution :** confirmer que les données visibles conduisent bien à une seule réponse et que les distracteurs ne créent pas de seconde interprétation raisonnable.
3. **Arabe :** lisibilité du tashkīl, naturel des consignes et explications, accords des montants et compréhension par des élèves de 3e année.
4. **Français :** clarté et niveau de langue adaptés aux élèves.
5. **Contexte tunisien :** pertinence des mentions dinar/millime lorsqu’elles apparaissent; vérifier que les exercices restent clairs sans supposer une connaissance monétaire non enseignée.
6. **Difficulté et accessibilité :** ordre des questions, taille des cartes et boutons sur téléphone, compréhension du tri des étiquettes A–E.

Merci de signaler chaque question à modifier avec son identifiant `reflection-l3-…-q…`, la langue concernée, le problème observé et une proposition de correction.

## Pas réguliers : signification et validation demandée

Dans chaque suite, **le pas** est la différence constante entre deux termes consécutifs. **Le début** est le premier nombre affiché. **Le résultat demandé** est le terme qui suit le dernier nombre affiché : dernier terme + pas.

Le générateur est limité à **2, 5 et 10**; les pas 3, 4, 7, 8, 9, 14, 15, 19, 31, 69, 70, 87, 90, 91, 92, 98, 101, 227, 241 et 906 ont été retirés. Les pas encore utilisés sont des choix simples de ce pilote, **pas une liste de valeurs explicitement prescrite par le programme**. La copie consultée confirme le comptage par pas réguliers (p. 11), mais ne fixe ni liste de pas ni borne particulière pour chacun. Merci de confirmer si les pas 2, 5 et 10 conviennent à la 3e année et jusqu’à quelles bornes ils sont attendus.

- **Pas 2 :** `reflection-l3-sequence-1-q5`, `reflection-l3-sequence-2-q2`, `reflection-l3-sequence-2-q4`, `reflection-l3-sequence-3-q1`, `reflection-l3-sequence-3-q2`, `reflection-l3-sequence-3-q3`, `reflection-l3-sequence-3-q4`, `reflection-l3-sequence-4-q2`, `reflection-l3-sequence-4-q3`, `reflection-l3-sequence-5-q1`, `reflection-l3-sequence-5-q2`.
- **Pas 5 :** `reflection-l3-sequence-1-q3`, `reflection-l3-sequence-4-q5`.
- **Pas 10 :** `reflection-l3-sequence-1-q1`, `reflection-l3-sequence-1-q2`, `reflection-l3-sequence-1-q4`, `reflection-l3-sequence-2-q1`, `reflection-l3-sequence-2-q3`, `reflection-l3-sequence-2-q5`, `reflection-l3-sequence-3-q5`, `reflection-l3-sequence-4-q1`, `reflection-l3-sequence-4-q4`, `reflection-l3-sequence-5-q3`, `reflection-l3-sequence-5-q4`, `reflection-l3-sequence-5-q5`.

## Classements croissants et décroissants

Le lot contient **25 questions** de classement : **15 décroissantes** et **10 croissantes**. Les questions `q1`, `q3` et `q5` de chacun des cinq jeux demandent l’ordre décroissant, du plus grand au plus petit (`>`). Les questions `q2` et `q4` demandent l’ordre croissant, du plus petit au plus grand (`<`). Chaque consigne et explication précise le sens demandé.

## Éléments vérifiés automatiquement

- Les tests couvrent le volume, les trois types, les pas limités à 2/5/10, au moins 10 classements décroissants, la résolution indépendante sans lecture de `reponse_index`, l’unicité des choix, l’index, les doublons, les fuites de réponse et la conversion vers `correctIndex`.
- Une validation sur **300 graines déterministes** a résolu indépendamment les **22 500 questions** produites; aucune divergence ni génération invalide observée.
- Une revue aveugle du lot livré a recalculé les **25 suites**, **25 calculs mentaux** et **25 classements** uniquement à partir des données affichées; `reponse_index` était retiré avant le passage du solveur indépendant. Les 75 solutions correspondaient chacune à une seule option; 15 classements étaient décroissants.
- Le contrôle linguistique et arithmétique s’appuie sur les fonctions d’audit existantes, sans exécuter leur routine d’écriture de rapports.
- Le validateur global du catalogue confirme 18 jeux, 6 histoires et 73 activités du Holiday Book, en plus des 15 jeux / 75 questions du pilote.
- Le build, le typecheck, la régression de changement de section et le contrôle du flux audio Holiday Book passent.
- Les 60 fichiers MP3 de questions dans `public` et `dist` ont des noms et des SHA-256 identiques; l’empreinte de manifeste `dist` reste `92905b3bbed214be90c80a3b7b4dc4077e22c531c4438bc880357ae234e2c09c`.
- Le navigateur a vérifié l’affichage à 390 × 844, RTL arabe, LTR français, les ordres croissant et décroissant, l’absence de débordement horizontal et l’ouverture du jeu après rechargement hors ligne avec le service worker actif. Aucun appel externe n’a été observé.

## Limites à garder visibles

- Les références pédagogiques proviennent de scans Tuniclass portant la mention « programmes officiels »; elles n’ont pas été authentifiées auprès du Ministère. Pour ce pilote, les bornes utilisées sont 0–9 999 (programme du 2e degré, p. 8 et p. 17) et les éléments de calcul mental cités en 3e année (p. 11).
- Le programme confirme le comptage par pas réguliers, sans fournir une liste de pas ni de borne par pas. Les valeurs 2, 5 et 10 sont des choix simples du pilote et restent à confirmer par l’enseignant·e; les grands pas atypiques ont été retirés.
- Le contrôle automatique du tashkīl, du calcul et des bornes ne remplace pas la validation humaine du contenu, des conventions grammaticales et du niveau scolaire.
- Le jeu hors ligne est vérifié **après disponibilité locale du bundle PWA**. L’installation initiale ou le premier téléchargement de l’application demande une connexion.
- Le pilote est local et n’envoie pas les réponses à l’API; il ne constitue pas encore une fonctionnalité de suivi enseignant.
- La route n’est activée que dans un build avec `VITE_ENABLE_KIDS_REFLECTION_PILOT=true`; le drapeau est désactivé par défaut. Le test de route ouvre directement `/jeux-reflexion` sans session et vérifie la redirection vers `/login` dans le build standard.

## Capture du rendu mobile

Captures générées par Playwright dans `C:\Users\User\voice_work`, hors du dépôt. Toutes font 390 × 844 px :

- Séquence, arabe RTL : `reflection-sequence-ar-rtl-390x844.png` — 25 022 octets — SHA-256 `3f20bf537356c96c8a6b58bf7f77c9f64610c3dcad956670db57415259a0f423`.
- Calcul mental, arabe RTL : `reflection-mental-ar-rtl-390x844.png` — 24 340 octets — SHA-256 `65bbc9bdf51a527cc803ccbc14732fc1d6f961f281b93db8625c649f9a9f3857`.
- Classement décroissant, arabe RTL : `reflection-ordering-ar-rtl-390x844.png` — 26 121 octets — SHA-256 `07d14ce4390063407bc9187763f628ddb03d990e3197ef81c0833758daa9cfe9`.
- Classement décroissant, français LTR : `reflection-ordering-fr-ltr-390x844.png` — 26 116 octets — SHA-256 `2d6edfa8aeee3f02525835a00f11e4d0859968dc67abdd074802623aad6493eb`.

## Résultat de la revue

- **Avis pédagogique :** à compléter par l’enseignant·e.
- **Questions / identifiants concernés :** à compléter.
- **Corrections demandées :** à compléter.
- **Date et classe :** à compléter.
