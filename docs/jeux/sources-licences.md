# Sources pédagogiques et licences — jeux de réflexion

**Sources consultées le :** 2026-12-22.

## Programmes et ressources scolaires

| Source | Document / pages utilisées | URL | Résultat et niveau de preuve |
|---|---|---|---|
| Tuniclass — programme officiel du 1er degré | Scan PDF, 14 pages; p. 8 (contenus), p. 13 (attendus de fin des 1re et 2e années). | [Fiche ressource](https://tuniclass.com/resource/%d8%a7%d9%84%d8%a8%d8%b1%d9%86%d8%a7%d9%85%d8%ac-%d8%a7%d9%84%d8%b1%d9%8a%d8%a7%d8%b6%d9%8a%d8%a7%d8%aa-%d8%a7%d9%84%d8%af%d8%b1%d8%ac%d8%a9/) · [PDF](https://tuniclass.com/wp-content/uploads/2026/10/tuniclass-programme-maths-degre-1.pdf) | La couverture indique « programme de mathématiques »; le folio indique « programmes officiels du premier degré de l’enseignement de base ». Copie scannée hébergée par un tiers; pas de recoupement direct avec une copie ministérielle. |
| Tuniclass — programme officiel du 2e degré | Scan PDF, 18 pages; p. 8–11 (contenus des années 3–4), p. 17 (attendus de fin des années 3 et 4), p. 18 (critères). | [Fiche ressource](https://tuniclass.com/resource/%d8%a7%d9%84%d8%a8%d8%b1%d9%86%d8%a7%d9%85%d8%ac-%d8%a7%d9%84%d8%b1%d9%8a%d8%a7%d8%b6%d9%8a%d8%a7%d8%aa-%d8%a7%d9%84%d8%af%d8%b1%d8%ac%d8%a9-2/) · [PDF](https://tuniclass.com/wp-content/uploads/2026/10/tuniclass-programme-maths-degre-2.pdf) | Le folio indique « programmes officiels du deuxième degré de l’enseignement de base ». C’est la source la plus directement pertinente au pilote de 3e année; elle confirme les limites indiquées dans `competences.md`, sous réserve de provenance/version actuelle. |
| Tuniclass — programme officiel du 3e degré | Scan PDF, 19 pages; p. imprimée 99 (contenus des années 5–6), p. imprimées 108–109 (attendus et critères). | [Fiche ressource](https://tuniclass.com/resource/%d8%a7%d9%84%d8%a8%d8%b1%d9%86%d8%a7%d9%85%d8%ac-%d8%a7%d9%84%d8%b1%d9%8a%d8%a7%d8%b6%d9%8a%d8%a7%d8%aa-%d8%a7%d9%84%d8%af%d8%b1%d8%ac%d8%a9-3/) · [PDF](https://tuniclass.com/wp-content/uploads/2026/10/tuniclass-programme-maths-degre-3.pdf) | Le folio indique « programmes officiels du troisième degré de l’enseignement de base ». La page 99 mentionne les millions et milliards; les pages de fin d’année consultées n’établissent pas une borne maximale pour les années 5–6. |

Les fichiers PDF examinés sont des images sans couche texte exploitable. Leurs métadonnées indiquent une création en septembre 2014; le répertoire de mise en ligne Tuniclass porte `2026/10`. Cette date de métadonnées n’est pas, à elle seule, la date de publication officielle du programme.

| Copie locale examinée | Taille | SHA-256 |
|---|---:|---|
| `tuniclass-programme-maths-degre-1.pdf` | 2 744 380 octets | `475f01afa0cc2758bc701c53a43d3e0ddc8cc2e23047a29c2322f9a86d562d02` |
| `tuniclass-programme-maths-degre-2.pdf` | 3 816 987 octets | `156660d06010d0dd37d090b0a62d914890869720c2edc94c224d6ccf1c3b2116` |
| `tuniclass-programme-maths-degre-3.pdf` | 3 995 729 octets | `a935d6d85475deff1e7683cc43e41b4532a43434d46cd598eb03031100533683` |

### Sources officielles accessibles, mais insuffisantes pour établir les compétences

- **CNP, catalogue officiel des livres scolaires** : les pages [2e année](http://cnp.com.tn/arabic/annee-actuelle/listeOff/2BE.htm), [3e année](http://cnp.com.tn/arabic/annee-actuelle/listeOff/3BE.htm), [4e année](http://cnp.com.tn/arabic/annee-actuelle/listeOff/4BE.htm), [5e année](http://cnp.com.tn/arabic/annee-actuelle/listeOff/5BE.htm) et [6e année](http://cnp.com.tn/arabic/annee-actuelle/listeOff/6BE.htm) sont accessibles. Elles confirment surtout les **titres et codes** des manuels (ex. mathématiques 3e année : `102306`); elles ne donnent pas les compétences ni les bornes numériques nécessaires au pilote. L’ancien chemin `/e-content/2-prim.htm` renvoie 404; le chemin catalogue `listeOff/2BE.htm` fonctionne.
- **ecole.edunet.tn / portail CNP** : accessible, mais les pages d’accueil/niveaux consultées présentent le portail et des ressources générales, pas le programme de mathématiques recherché.
- **education.gov.tn** : `https://education.gov.tn/?p=500&lang=fr` est accessible, sans programme de mathématiques correspondant. Le lien Edunet essayé vers `http://www.edunet.tn/ressources/pedagogie/programmes/sciences/mathematique/math_degre1_1.pdf` échoue : redirection vers un hôte mal formé (`education.gov.tnressources/...`) puis résolution DNS impossible. Les sources Tuniclass restent donc des copies de travail, pas une authentification directe de la version ministérielle actuelle.

## Dépôts Sudoku examinés

| Dépôt | Éléments vérifiés | Conclusion d’utilisation |
|---|---|---|
| [`robatron/sudoku.js`](https://github.com/robatron/sudoku.js) | Le dépôt contient un `LICENSE` MIT; [texte brut](https://raw.githubusercontent.com/robatron/sudoku.js/master/LICENSE). Copyright Rob McGuire-Dale, 2014. | Licence identifiée. Si du code est repris, conserver obligatoirement le crédit/avis de copyright et le texte MIT avec les copies ou parties substantielles. Aucun code n’a été repris dans le pilote. |
| [`mcronberg/soduku`](https://github.com/mcronberg/soduku) | Branche par défaut `master`; l’API GitHub renvoie `license: null` et 404 pour l’endpoint de licence; aucun fichier `LICENSE` à la racine. Le `package.json` racine déclare toutefois `"license": "ISC"`; le README ne fournit pas de texte de licence. | ISC annoncé dans le `package.json`, sans fichier `LICENSE`. **Ne reprendre aucun code** de ce dépôt. |

## Statut des preuves

- **Vérifié dans les copies consultées :** pagination, tableaux de compétences et bornes explicitement transcrites dans [competences.md](./competences.md); titres/codes affichés par les pages CNP; contenu de licence MIT de `robatron/sudoku.js`; déclaration ISC et absence de fichier de licence racine chez `mcronberg/soduku`.
- **Non vérifié :** version courante des programmes directement auprès du Ministère; maximum numérique de fin d’année pour les années 5–6; rattachement officiel du jeu « intrus » en 3e année; conditions textuelles complètes de `mcronberg/soduku`.
- Aucun extrait de code Sudoku, aucune dépendance externe et aucun contenu de programme copié dans l’application.
