# Phase 1 — compétences et plages vérifiées

**Consultation :** 2026-12-22. Les sources de référence et leurs limites sont détaillées dans [sources-licences.md](./sources-licences.md).

## Réserves validées avant le pilote

- Les programmes utilisés sont des scans Tuniclass portant la mention « programmes officiels ». Ils n’ont pas été recoupés avec une copie du Ministère; c’est une limite connue et les compétences ci-dessous sont confirmées dans les copies consultées, pas authentifiées comme version ministérielle courante.
- **Aucun jeu de 5e ou 6e année** ne sera créé tant que les bornes numériques de ces niveaux ne sont pas fixées avec une référence précise (document et page). « Millions » et « milliards » ne constituent pas une borne maximale.
- « Intrus » n’est pas confirmé comme compétence de 3e année. Sans référence pédagogique supplémentaire, il reste une **hypothèse** et est exclu du pilote.
- Les catégories de pilote documentées sont suite numérique à pas réguliers, calcul mental conforme aux items de 3e année ci-dessous, et classement/ordre de nombres dans la plage confirmée de 0 à 9 999.

## Principe de lecture

Les programmes de mathématiques obtenus sont des scans; leur texte n’est pas extractible automatiquement. Les pages ci-dessous ont été lues visuellement. Le tableau des programmes distingue les années 3 et 4 avec les signes `×` (enseignement/apprentissage), `+` (approfondissement) et `–` (notion non inscrite pour cette année). Les copies consultées portent le titre/folio de programmes officiels, mais leur hébergement est un relais Tuniclass, pas le domaine du Ministère. Les énoncés ci-dessous sont donc **confirmés dans la copie scannée**; leur version officielle courante n’a pas pu être recroisée sur le site ministériel.

## Bornes numériques visibles dans les programmes

| Année primaire | Borne lisible dans la copie | Source et page |
|---|---|---|
| 1re | nombres inférieurs à 100 (`0 ≤ n < 100`) | Programme officiel du 1er degré, p. 13, performance attendue en fin de 1re année. |
| 2e | nombres inférieurs à 1 000 (`0 ≤ n < 1 000`) | Programme officiel du 1er degré, p. 13, performance attendue en fin de 2e année. |
| **3e — pilote** | **nombres de 0 à 9 999** (`0 ≤ n < 10 000`) | Programme officiel du 2e degré, p. 8 (colonne année 3) et p. 17 (performance de fin de 3e année). |
| 4e | nombres inférieurs à 1 000 000 (`0 ≤ n < 1 000 000`) | Programme officiel du 2e degré, p. 17, performance de fin de 4e année; p. 8 donne aussi la colonne année 4. |
| 5e | les contenus « millions » et « milliards » apparaissent dans la colonne année 5 | Programme officiel du 3e degré, p. imprimée 99 (page 9 du PDF). La copie consultée ne donne pas ici une borne maximale de fin d’année. |
| 6e | les mêmes contenus sont indiqués en approfondissement dans la colonne année 6 | Programme officiel du 3e degré, p. imprimée 99. **Aucune borne maximale chiffrée de fin d’année n’est établie ici.** |

Ne pas transformer les mentions « millions/milliards » des 5e–6e années en une borne supérieure qui n’est pas écrite. Les bornes des années 1–4 proviennent des performances de fin d’année et du tableau de contenus des copies consultées, pas du curriculum local de l’application.

## 3e année : contenu utilisable pour le pilote

Le programme du 2e degré associe la colonne année 3 aux éléments suivants :

- **Nombres :** nombres naturels de 0 à 9 999; lecture, écriture, comparaison, ordre et valeur de position sont détaillés dans le tableau de contenus (p. 8).
- **Opérations :** la performance de fin de 3e année cite l’addition avec retenue, la soustraction « بالزيادة » (terme du document) et la multiplication dont un facteur est à un chiffre (p. 17). Les tables et propriétés de la multiplication sont aussi présentes dans la colonne année 3 (p. 9). Ne pas étendre le lot initial à des opérations non explicitement retenues ici.
- **Calcul mental :** compter en avant et en arrière par pas réguliers; déterminer la valeur de position et la forme canonique d’un nombre; compter les unités d’un nombre (ex. milliers); additionner deux nombres inférieurs à 20; doubler un nombre rond (dizaine, centaine, millier ou dizaine de milliers); calculer certaines différences entre un nombre à deux chiffres et un à un chiffre, ou lorsque le plus petit des deux nombres est une dizaine entière (p. 11, colonne année 3).
- **Résolution :** résoudre des situations-problèmes mobilisant les contenus numériques et opératoires de l’année (p. 8 et performance de fin d’année p. 17).

### Correspondance prudente avec les trois types envisagés

| Type du pilote | Appui confirmé pour la 3e année | Limite à respecter |
|---|---|---|
| Suite logique | Le comptage ascendant/descendant par pas réguliers est explicitement cité (p. 11). | Pour revendiquer un lien au programme, rester sur des suites de nombres dans le domaine documenté. Le document ne précise pas une liste de pas ni une formule générale de suite. |
| Calcul mental | Les faits et opérations listés ci-dessus sont explicites (p. 11), avec domaine numérique général inférieur à 10 000 (p. 8, 17). | Le fait explicitement borné à moins de 20 est la somme de deux nombres; ne pas étendre cette sous-borne à tous les exercices ni dépasser la portée décrite. |
| Classement / ordre | Lecture, comparaison et ordre des nombres figurent dans le tableau de contenus de 3e année (p. 8); la plage de fin d’année est 0–9 999 (p. 17). | Limiter les éléments et leur classement aux nombres de 0 à 9 999 et aux critères explicitement indiqués; ne pas substituer des tâches de classification sémantique ou « intrus ». |

## Ce qui reste non vérifié

- L’accès à une copie hébergée directement par le Ministère ou Edunet, permettant d’authentifier la version actuelle des trois degrés.
- Une borne maximale explicite de fin d’année pour les 5e et 6e années dans les pages consultées.
- Un rattachement officiel de la catégorie « intrus » à la 3e année; sans référence, elle demeure une hypothèse exclue du pilote.
- La portée exacte des pas de comptage à employer dans les jeux; le programme confirme le principe, pas toutes les valeurs de pas possibles.

Ces limites ne sont pas comblées par `src/modules/kids/math/mathCurriculum.ts` ou `mathGenerator.ts` : ce sont des ressources locales d’implémentation, pas des sources officielles. Aucune plage numérique supplémentaire ne peut être déduite de ces fichiers.
