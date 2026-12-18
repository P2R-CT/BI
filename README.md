# Analyse financière – Autres dossiers (PWA)

Application web progressive (PWA) d'analyse financière à partir des FEC : mapping des comptes, compte de résultat analytique comparé (structure de restitution paramétrable), bilan synthétique, ratios libres, graphiques, PDF du compte de résultat et restitution PDF en diaporama (composition réordonnable).

L'application fonctionne entièrement dans le navigateur. Une fois chargée, elle reste utilisable hors ligne et peut être installée comme une application (bouton « Installer » du navigateur).

## Trois types de données

| Type | Contenu | Où elles se trouvent |
|---|---|---|
| **Données clients** | FEC chargés (balance agrégée), onglets 1 à 4 (société, import FEC, mapping, commentaires), couleurs « Bilan comparé », paramétrage du plan du dossier (dont la structure de restitution), tuiles « Ratios libres », composition du diaporama | Navigateur de l'utilisateur uniquement (`localStorage`) et fichiers d'export de dossier (`BI_AutresDossiers_….json`). **Jamais sur GitHub.** |
| **Données cabinet** | Dénomination, logo, palette de l'onglet Style (et table des ratios sectoriels éventuellement reprise de l'outil agences) | Navigateur de l'utilisateur uniquement et fichier `BI_Param_Style_(dénomination).json`. **Jamais sur GitHub.** |
| **Données publiques** | Le code de l'application, sans aucune identification de cabinet (palette neutre, ni logo ni dénomination) | Ce dépôt |

Aucune donnée n'est transmise à un serveur : le site ne fait que servir les fichiers de l'application. Le `.gitignore` exclut par précaution les fichiers `.json`, les FEC et les PDF.

## Contenu du dépôt

```
index.html              page de l'application
css/app.css             styles
js/app.js               code de l'application
sw.js                   service worker (fonctionnement hors ligne, mises à jour)
manifest.webmanifest    manifeste PWA
icons/                  icônes génériques
.nojekyll               publication telle quelle sur GitHub Pages
```

## Fonctions principales

- **Imputation automatique des comptes** : chaque compte est imputé selon la règle dont le préfixe est le plus long (ex. 6135 l'emporte sur 613 et 61) ; une imputation forcée dans l'onglet Mapping reste prioritaire ; les comptes hors classes 1 à 7 sont exclus.
- **Rubriques et structure du compte de résultat** (⚙ Paramétrage, tableau unique) : rubriques (libellé, catégorie, création, suppression), cumuls signés (sous-total ou résultat), titres, espaces et ligne « charges d'exploitation fixes », réordonnables par glisser-déposer. Sans personnalisation, la présentation par défaut est inchangée ; un contrôle signale un résultat qui ne vaut plus produits − charges.
- **Catégorie « Achats »** (marchandises, matières, variation de stocks) : sans rubrique ni règle par défaut ; ses rubriques entrent dans le résultat d'exploitation, la ligne « Achats » des soldes intermédiaires (affichée si non nulle) et peuvent être cochées « Ch. var. » pour le point mort. Modèles de ratios « Marge commerciale » et « Taux de marge commerciale ».
- **Ratios libres** : tuiles composées d'un titre, d'opérations enchaînées (rubriques, cumuls, sommes, comptes du FEC recherchés par numéro ou libellé avec légende paramétrable, indicateurs, constantes) avec un ordre de priorité numéroté par opération (1 effectuée en premier, puis 2… ; de gauche à droite à priorité égale), d'un graphique automatique et d'un commentaire ; conservées avec le dossier.
- **Restitution / PDF** : sous-onglets Composition (sélection et ordre des diapositives, tuiles comprises, retour à la présentation par défaut) et Prévisualisation (commentaires éditables).

## Publication sur GitHub Pages

1. Créer un dépôt et y déposer le contenu de ce dossier (à la racine).
2. *Settings → Pages* : source « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. L'application est servie en HTTPS à l'adresse indiquée par GitHub (condition nécessaire au service worker).

## Première utilisation sur un poste

1. Ouvrir l'application, onglet **🎨 Style** → **Importer un paramétrage cabinet** → choisir le fichier `BI_Param_Style_….json` du cabinet.
2. Reprendre les dossiers existants : dans l'ancienne version HTML, **Exporter le dossier** pour chacun, puis dans la PWA **+ Ajouter** un dossier et **Importer un dossier**. Les anciens fichiers d'export sont reconnus.

Les données du navigateur sont propres à chaque adresse : celles de l'ancien fichier HTML ouvert en local ne sont pas visibles depuis la PWA, d'où l'export / import ci-dessus.

## Mise à jour de l'application

Il suffit de déposer les fichiers modifiés sur GitHub, sans numéro de version à gérer : en ligne, l'application charge toujours la dernière version publiée (le service worker fonctionne en « réseau d'abord ») ; hors ligne, elle utilise la dernière copie chargée. Les données locales sont conservées.

## Sécurité

- Politique de sécurité du contenu (CSP) : scripts limités aux fichiers du site, aucune connexion externe.
- Logo du cabinet : PNG, JPEG ou WebP de 2,0 Mo au plus ; signature et dimensions contrôlées, image décodée puis ré-encodée en PNG (800 × 600 px au plus). Les SVG sont refusés.
- Import du paramétrage cabinet : contrôle complet (format, couleurs `#rrvvbb`, dénomination de 120 caractères au plus, logo, structure de la table des ratios) avant tout changement ; en cas d'anomalie, rien n'est modifié.

## Sauvegarde

Les données étant stockées dans le navigateur, l'effacement des données de navigation du site les supprime. Exportez régulièrement les dossiers et conservez le fichier de paramétrage cabinet.
