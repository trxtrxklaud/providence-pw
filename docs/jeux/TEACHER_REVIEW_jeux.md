# Revue enseignante — pilote de jeux de réflexion, 3e année

- **État :** pilote local prêt pour retour pédagogique; pas de publication ni de déploiement.
- **Accès local :** `/jeux-reflexion` (après ouverture initiale de l’application et mise en cache du bundle PWA).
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

1. **Exactitude pédagogique :** adéquation des pas réguliers, des sommes de deux nombres inférieurs à 20, des doubles de nombres ronds et des différences entre deux chiffres et un chiffre.
2. **Résolution :** confirmer que les données visibles conduisent bien à une seule réponse et que les distracteurs ne créent pas de seconde interprétation raisonnable.
3. **Arabe :** lisibilité du tashkīl, naturel des consignes et explications, accords des montants et compréhension par des élèves de 3e année.
4. **Français :** clarté et niveau de langue adaptés aux élèves.
5. **Contexte tunisien :** pertinence des mentions dinar/millime lorsqu’elles apparaissent; vérifier que les exercices restent clairs sans supposer une connaissance monétaire non enseignée.
6. **Difficulté et accessibilité :** ordre des questions, taille des cartes et boutons sur téléphone, compréhension du tri des étiquettes A–E.

Merci de signaler chaque question à modifier avec son identifiant `reflection-l3-…-q…`, la langue concernée, le problème observé et une proposition de correction.

## Question explicite sur les pas réguliers

**Quels pas de comptage régulier sont admis en 3e année (par exemple 2, 3, 4, 5, 10, 25, 50, 100…) et jusqu’à quelle borne numérique chacun est-il enseigné ?** Merci de distinguer les pas effectivement prescrits des pas simplement possibles dans la plage des nombres étudiés. La liste ci-dessous décrit les pas effectivement utilisés par le générateur pour le lot livré; elle ne prétend pas qu’ils sont tous prescrits par le programme.

- **2 :** `reflection-l3-sequence-4-q2`, `reflection-l3-sequence-4-q3`
- **3 :** `reflection-l3-sequence-1-q5`
- **4 :** `reflection-l3-sequence-1-q3`
- **5 :** `reflection-l3-sequence-4-q5`
- **7 :** `reflection-l3-sequence-1-q2`, `reflection-l3-sequence-1-q4`
- **8 :** `reflection-l3-sequence-1-q1`, `reflection-l3-sequence-4-q1`
- **9 :** `reflection-l3-sequence-4-q4`
- **14 :** `reflection-l3-sequence-5-q2`
- **15 :** `reflection-l3-sequence-2-q2`
- **19 :** `reflection-l3-sequence-2-q4`
- **31 :** `reflection-l3-sequence-5-q1`
- **69 :** `reflection-l3-sequence-5-q3`
- **70 :** `reflection-l3-sequence-5-q4`
- **87 :** `reflection-l3-sequence-3-q3`
- **90 :** `reflection-l3-sequence-2-q5`
- **91 :** `reflection-l3-sequence-2-q1`
- **92 :** `reflection-l3-sequence-5-q5`
- **98 :** `reflection-l3-sequence-2-q3`
- **101 :** `reflection-l3-sequence-3-q2`
- **227 :** `reflection-l3-sequence-3-q1`
- **241 :** `reflection-l3-sequence-3-q4`
- **906 :** `reflection-l3-sequence-3-q5`

## Éléments vérifiés automatiquement

- Les tests TDD couvrent le volume, les trois types, la résolution indépendante sans lecture de `reponse_index`, l’unicité des choix, l’index, les doublons, les fuites de réponse et la conversion vers `correctIndex`.
- Une validation sur **300 graines déterministes** a résolu indépendamment les **22 500 questions** produites; aucune divergence ni génération invalide observée.
- Une revue aveugle du lot livré a recalculé les **25 suites** et **25 calculs mentaux** uniquement à partir des données affichées, sans charger l’index de réponse; les 50 solutions correspondaient à une seule option chacune.
- Le contrôle linguistique et arithmétique s’appuie sur les fonctions d’audit existantes, sans exécuter leur routine d’écriture de rapports.
- Le validateur global du catalogue confirme 18 jeux, 6 histoires et 73 activités du Holiday Book, en plus des 15 jeux / 75 questions du pilote.
- Le build, le typecheck, la régression de changement de section et le contrôle du flux audio Holiday Book passent.
- Les 60 fichiers MP3 de questions dans `public` et `dist` ont des noms et des SHA-256 identiques; l’empreinte de manifeste `dist` reste `92905b3bbed214be90c80a3b7b4dc4077e22c531c4438bc880357ae234e2c09c`.
- Le navigateur a vérifié l’affichage à 390 × 844, RTL arabe, LTR français, l’ordre croissant des nombres, l’absence de débordement horizontal et l’ouverture du jeu après rechargement hors ligne. Aucun appel externe n’a été observé.

## Limites à garder visibles

- Les références pédagogiques proviennent de scans Tuniclass portant la mention « programmes officiels »; elles n’ont pas été authentifiées auprès du Ministère. Pour ce pilote, les bornes utilisées sont 0–9 999 (programme du 2e degré, p. 8 et p. 17) et les éléments de calcul mental cités en 3e année (p. 11).
- Le programme confirme le comptage par pas réguliers, sans fournir une liste exhaustive de pas. La génération utilise des pas variés dans la plage autorisée; cela ne signifie pas que chaque pas particulier est explicitement prescrit.
- Le contrôle automatique du tashkīl, du calcul et des bornes ne remplace pas la validation humaine du contenu, des conventions grammaticales et du niveau scolaire.
- Le jeu hors ligne est vérifié **après disponibilité locale du bundle PWA**. L’installation initiale ou le premier téléchargement de l’application demande une connexion.
- Le pilote est local et n’envoie pas les réponses à l’API; il ne constitue pas encore une fonctionnalité de suivi enseignant.

## Capture du rendu mobile

- Fichier : `docs/jeux/screenshots/reflection-pilot-390x844.png`
- Dimensions : 390 × 844 px
- SHA-256 : `0ffe9042c81dc3f99ba561142a1fcf4c88498ec7380a89a9ced7f4121c45ef6d`

Captures demandées séparément, toutes en 390 × 844 px :

- Séquence, arabe RTL : `docs/jeux/screenshots/reflection-sequence-ar-rtl-390x844.png` — 25 210 octets — SHA-256 `484a21e2d1c41f2782287f19bfee9bdeea636852029999e3f2497174c2292bd2`.
- Calcul mental, arabe RTL : `docs/jeux/screenshots/reflection-mental-ar-rtl-390x844.png` — 24 340 octets — SHA-256 `65bbc9bdf51a527cc803ccbc14732fc1d6f961f281b93db8625c649f9a9f3857`.
- Classement, arabe RTL : `docs/jeux/screenshots/reflection-ordering-ar-rtl-390x844.png` — 26 174 octets — SHA-256 `87158c035d598306265ca676b9d8c1bb5f2d1122d0c1dbe5a2c78f8f2b37c631`.
- Classement, français LTR : `docs/jeux/screenshots/reflection-ordering-fr-ltr-390x844.png` — 26 057 octets — SHA-256 `937a48ec3e13a4f13a1192fd3057a32ae015d9b9d26a00d81e5020d14f4da769`.

## Résultat de la revue

- **Avis pédagogique :** à compléter par l’enseignant·e.
- **Questions / identifiants concernés :** à compléter.
- **Corrections demandées :** à compléter.
- **Date et classe :** à compléter.
