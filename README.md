# Le connecteur universel — vos fichiers, branchés dans Claude

Un connecteur (un « serveur MCP ») qui permet à Claude de répondre **à partir de vos propres fichiers** : une
liste de fournisseurs, une procédure, une FAQ, un tableau de stocks. Claude cherche dedans, lit, filtre, calcule,
et cite le fichier et la ligne d'où vient chaque information.

Pas de base de données, pas de clé, rien à installer : vos informations sont de simples fichiers posés dans le
dossier `donnees`. Vous les remplacez par les vôtres, Netlify met le connecteur en ligne, et Claude l'interroge.

Dans Claude, les réponses du connecteur s'affichent aussi dans un **widget** : un encadré mis en forme dans la
conversation (les fichiers en cartes, les extraits trouvés, les tableaux et leurs totaux, les documents), à vos
couleurs et avec votre logo. Le modèle est livré **aux couleurs de l'ABCAL** pour la masterclass Claude du
7 décembre 2026 : voir « Personnaliser le widget ».

Les fichiers fournis sont un **exemple fictif** (Exemplia SA, une société inventée) : remplacez-les.

## Ce qu'il vous faut

- un compte **GitHub** (gratuit) ;
- un compte **Netlify** (gratuit), créé avec votre compte GitHub (« Sign up with GitHub ») ;
- **Claude** (Pro ou plus) ;
- un navigateur. Aucun logiciel à installer, aucun terminal.

## Les formats acceptés

| Format | Pour quoi | Ce que Claude en fait |
| --- | --- | --- |
| `.md` (Markdown) | procédures, fiches, FAQ, notes | cherche, lit une section précise (les titres `#`, `##` découpent le document) |
| `.txt` | un texte simple | cherche, lit |
| `.csv` | un tableau (séparateur `;` ou `,`) | cherche, filtre, trie, compte, additionne, fait des moyennes |
| `.xlsx` (Excel) | un classeur | chaque feuille devient un tableau, comme un CSV |
| `.json` | des données structurées | une liste d'objets devient un tableau ; sinon, lu comme un document |

**Pour Excel, un fichier « fait pour une machine »** : une seule ligne d'en-têtes en haut, **une ligne = un
enregistrement** (un fournisseur, un article, une commande), pas de titre au-dessus, pas de cellules fusionnées,
pas de lignes de total ou de sous-total, un seul tableau par feuille. Un fichier mis en page pour l'œil fonctionne
quand même, mais le connecteur prévient Claude qu'il risque d'être mal compris (et vous le voyez sur la page
d'accueil).

Les nombres à la belge (`1 234,50`), les pourcentages et les dates `15/03/2026` sont compris. Un CSV enregistré par
Excel en « CSV (séparateur : point-virgule) » est relu correctement, accents compris. Maximum 5 Mo par fichier.

## Avant de commencer : coupez la traduction de Chrome

Chrome propose souvent de traduire GitHub et Netlify. **Refusez**, pour ces deux sites. La traduction change aussi
les noms de vos dépôts et de vos dossiers (« vendor » devient « fournisseur ») et les boutons ne portent plus les
noms de ce guide. Si la page est déjà traduite : cliquez sur l'icône de traduction dans la barre d'adresse, puis
**Afficher l'original**.

## Mettre votre connecteur en ligne, en 6 étapes

### 1. Faire votre copie du modèle

Sur la page GitHub du modèle, cliquez sur le bouton vert **Use this template**, puis **Create a new repository**.
Donnez-lui un nom (par exemple `connecteur-achats`). **Attention : la visibilité est sur Public par défaut.**
Dans la liste déroulante, choisissez **Private** : vos fichiers ne seront visibles que par vous sur GitHub.
Cliquez sur **Create repository**.

### 2. Remplacer les fichiers d'exemple par les vôtres

La méthode la plus simple est de le demander à Claude Code (voir « Modifier votre connecteur ensuite »). Sinon,
à la main, dans votre nouveau dépôt, ouvrez le dossier `donnees`.

- **Ajouter vos fichiers** : bouton **Add file** › **Upload files**, glissez-déposez vos fichiers, puis
  **Commit changes**.
- **Supprimer un fichier d'exemple** : cliquez dessus, menu **…** en haut à droite › **Delete file**, puis
  **Commit changes**.
- **Modifier un fichier** : cliquez dessus, puis sur le crayon, modifiez, **Commit changes**.

Ouvrez ensuite `connecteur.md` (à la racine) et modifiez le **nom**, la **description** et, si vous le voulez, les
règles de réponse. Les règles par défaut sont déjà bonnes : citer la source, ne rien inventer, dire quand
l'information manque, calculer avec l'outil plutôt que de tête.

### 3. Le mettre en ligne avec Netlify

Sur [app.netlify.com](https://app.netlify.com) :

1. Cliquez sur **Add new project**. Une page « Let's create your new project » s'ouvre. Ignorez la zone d'agent IA
   en haut et **descendez** jusqu'à **Import a Git repository** › **GitHub**.
2. La première fois, Netlify demande l'accès à GitHub. Choisissez **Only select repositories** et cochez
   **uniquement** votre copie du modèle.
3. Choisissez votre dépôt.
4. Dans le champ **Project name**, tapez le nom voulu : il fera l'adresse de votre site.
5. Cliquez sur le bouton **Deploy <votre nom>**. Tous les réglages sont déjà dans le fichier `netlify.toml` : il
   n'y a rien d'autre à remplir.

Après une minute environ, Netlify affiche l'adresse de votre site, du type `https://<votre-nom>.netlify.app`.

### 4. Copier l'adresse du connecteur

Ouvrez votre site : la page d'accueil affiche l'adresse du connecteur, `https://<votre-nom>.netlify.app/mcp`,
avec un bouton **Copier**, et la liste des fichiers que le connecteur a bien lus.

### 5. L'ajouter dans Claude

Dans Claude : **Paramètres** (ou **Personnaliser**, selon la version) › **Connecteurs** › **Ajouter un connecteur
personnalisé**. Donnez un nom, collez l'adresse (avec `/mcp` à la fin), validez : il n'y a pas de connexion à
fournir.

Pour l'utiliser, ouvrez une conversation, puis **+** en bas à gauche › **Plug-ins** › **Connecteurs** : vérifiez
que le vôtre est activé.

### 6. L'essayer avec trois questions

1. « Que contient mon connecteur ? Fais-moi un résumé de chaque fichier. »
2. Un calcul sur un tableau : « Quel est le total des achats 2025 par catégorie de fournisseurs ? »
3. Une règle dans un document : « À partir de quel montant faut-il trois devis, et qui valide ? Cite ta source. »

**Si vous avez plusieurs connecteurs actifs, nommez le vôtre dans la question** (« Dans mon connecteur
Achats, que contient… ») : sinon Claude peut hésiter entre eux.

Posez aussi une question dont la réponse n'est **pas** dans vos fichiers : Claude doit vous dire qu'il ne la
trouve pas, au lieu d'inventer.

**Mettre à jour plus tard** : voir la section suivante. Rien à refaire dans Claude.

## Modifier votre connecteur ensuite : demandez à Claude Code

**Claude Code dans le navigateur** (claude.ai/code, inclus dans Claude Pro) est la voie la plus simple : vous
décrivez en français ce que vous voulez, il modifie votre dépôt.

1. Allez sur **claude.ai/code**. La première fois, connectez GitHub : autorisez l'app Claude **sur votre seule
   copie** (pas sur tous vos dépôts).
2. Choisissez votre dépôt et l'environnement **Default**.
3. Écrivez votre demande en français. Pour donner un fichier à Claude, cliquez sur **+** › **Ajouter des
   fichiers**.
4. Quand c'est prêt, demandez **« Créer une PR »** (une proposition de modification).
5. Sur GitHub, ouvrez cette proposition, cliquez sur **Merge pull request** puis confirmez.
6. Netlify republie en 30 secondes environ. Vérifiez avec une question dans Claude.

Exemples de demandes :

- « Ajoute le fichier joint dans le dossier `donnees`. »
- « Transforme ce fichier Excel en CSV propre et ajoute-le dans `donnees`. »
- « Dans `connecteur.md`, change le nom en "Achats Exemplia" et ajoute une règle : répondre en une phrase puis
  détailler. »
- « Supprime les fichiers d'exemple, je garde seulement les miens. »
- « Crée un fichier `donnees/contrats.csv` avec la liste des contrats et leurs dates de fin. »

**Plan B, sans Claude Code** : sur GitHub, ouvrez le dossier `donnees`, **Add file** › **Upload files**,
glissez vos fichiers, puis **Commit changes**. Netlify republie en une minute environ.

> **Raccourci (facultatif)** : le bouton ci-dessous fait les étapes 1 et 3 d'un coup (il crée votre copie sur
> GitHub et la met en ligne sur Netlify). Il faut ensuite remplacer les fichiers comme à l'étape 2.
>
> [![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/dlegrain/connecteur-universel)

## Personnaliser le widget (couleurs, logo)

Tout se règle dans le dossier `theme`, rien d'autre à toucher :

- `theme/theme.json` : les couleurs et les textes du widget ;
- `theme/logo.png` : le logo affiché en haut à gauche (png, jpg, svg ou webp, 500 Ko au plus).

Les réglages de `theme.json` :

| Réglage | Ce que c'est | Valeur livrée (ABCAL) |
| --- | --- | --- |
| `couleur_principale` | en-têtes de tableaux, boutons, chiffres clés | `#223F93` (bleu ABCAL) |
| `couleur_secondaire` | le surtitre, le filet sous l'en-tête, les tableaux dans le sommaire | `#F19108` (orange ABCAL) |
| `couleur_titres` | le nom du connecteur et les titres | `#003366` |
| `couleur_texte` | le texte courant | `#333333` |
| `police` | la police, puis des polices de secours | `'Open Sans', 'Segoe UI', …` |
| `logo` | le nom du fichier logo dans le dossier `theme` | `logo.png` |
| `texte_logo` | le texte de remplacement du logo ; sans logo, il s'affiche dans une pastille | `ABCAL` |
| `surtitre` | la petite ligne au-dessus du nom | `ABCAL · Masterclass Claude` |
| `nom_affiche` | le nom affiché ; vide = le nom de `connecteur.md` | (vide) |
| `pied` et `lien_pied` | la mention en bas à droite et son lien | `Modèle conçu par Diederick Legrain · AI Shift` |

Les couleurs s'écrivent `#RRGGBB`. Si une couleur claire rend un texte peu lisible (un jaune, par exemple), le widget
l'assombrit tout seul là où elle sert de texte, et écrit en noir sur un fond clair. Une valeur mal écrite n'arrête
rien : le widget prend la valeur par défaut et le journal de déploiement de Netlify le signale (ligne `! theme`).

**Le plus simple : demandez à Claude Code** (voir « Modifier votre connecteur ensuite »), en joignant votre logo :

```
Mets le widget aux couleurs de mon entreprise : couleur principale #0B5FA5, couleur secondaire #F4A300,
surtitre "Mon entreprise · Achats". Remplace le logo par le fichier joint (dans le dossier theme).
```

**À la main, sur GitHub** : ouvrez `theme/theme.json`, crayon, changez les valeurs entre guillemets, **Commit
changes**. Pour le logo : dans le dossier `theme`, **Add file** › **Upload files**, déposez votre fichier en le
nommant `logo.png` (il remplace l'ancien), ou écrivez son nom dans `"logo"`.

Netlify republie en une minute environ. Le widget change d'adresse à chaque nouvelle charte, pour que Claude ne
réaffiche pas l'ancienne : si les anciennes couleurs restent visibles, ouvrez une **nouvelle conversation**. Le texte
que lit Claude ne change pas : le widget s'ajoute à la réponse, il ne la remplace pas. Il ne charge rien d'Internet
et n'a besoin d'aucune clé ; c'est pourquoi la police n'est pas téléchargée : choisissez une police courante (ou
gardez une police de secours en fin de liste).

Le logo de l'ABCAL fourni dans `theme/logo.png` est le logo officiel publié sur abcal.org (repris tel quel, sans
retouche, du connecteur ABCAL d'AI Shift). Il sert à la masterclass : remplacez-le par le vôtre.

## Attention : le connecteur est public pour qui connaît son adresse

Il n'est pas indexé par Google (c'est réglé), et votre dépôt GitHub peut être privé, mais **toute personne qui
connaît l'adresse `/mcp` peut interroger le connecteur**. N'y mettez donc pas d'informations confidentielles :
données personnelles, prix négociés, contrats, salaires. Il n'existe pas aujourd'hui de protection « sans code »
compatible avec Claude (un mot de passe Netlify bloquerait aussi Claude) : protéger l'accès est l'étape suivante,
avec une connexion par compte.

## Faire préparer ses fichiers par Claude

Vos fichiers n'ont pas besoin d'être parfaits, mais un fichier propre donne de bien meilleures réponses. Claude
peut faire le ménage pour vous. Joignez le fichier à une conversation et utilisez par exemple :

**Un Excel en CSV propre**

```
Voici un fichier Excel. Transforme-le en un CSV prêt à être lu par une machine :
- une seule ligne d'en-têtes, en minuscules, sans accents ni espaces (par exemple delai_jours) ;
- une ligne par [fournisseur / article / commande], sans ligne de titre, de total ni de sous-total ;
- séparateur point-virgule, nombres avec une virgule décimale, dates au format JJ/MM/AAAA ;
- pas de cellule fusionnée : répète la valeur sur chaque ligne concernée.
Dis-moi ce que tu as retiré ou corrigé, puis donne-moi le fichier à télécharger.
```

**Une procédure (Word ou PDF) en Markdown**

```
Voici notre procédure. Réécris-la en Markdown, sans rien inventer ni résumer :
- en tête du fichier, ces trois lignes : --- puis description: [une phrase qui dit ce que contient le document] puis --- ;
- un titre # pour le document, des titres ## pour chaque partie, ### pour les sous-parties ;
- garde les chiffres, les seuils, les noms de fonctions et les délais exactement comme dans l'original ;
- les tableaux en tableaux Markdown.
Donne-moi le fichier .md à télécharger.
```

Puis déposez le fichier obtenu dans `donnees` (étape 2).

## Si quelque chose ne marche pas

- **La page d'accueil dit que le connecteur ne répond pas** : sur Netlify, onglet **Deploys**, ouvrez le dernier
  déploiement et lisez le journal. Un déploiement en cours prend une à deux minutes.
- **Un fichier n'apparaît pas** : vérifiez qu'il est bien dans le dossier `donnees` et que son extension fait partie
  des formats acceptés. La page d'accueil liste aussi les fichiers « non lus » et la raison.
- **Claude n'utilise pas le connecteur** : vérifiez qu'il est activé dans la conversation (bouton **+** ›
  **Connecteurs**), ou demandez-le explicitement : « Utilise mon connecteur pour… ».
- **Les chiffres semblent faux** : regardez sur la page d'accueil si le tableau porte un avertissement (sous-totaux,
  en-têtes en double…), et nettoyez le fichier (voir la section précédente).

## Relier une base Supabase (données en direct)

Le connecteur peut aussi interroger **directement une base Supabase** : Claude lit les tables au moment de la
question, sans redéploiement. Deux outils s'ajoutent alors : `supabase_sommaire` (les tables, leurs colonnes et
leur nombre de lignes) et `supabase_tableau` (filtres, tri, comptes, sommes, moyennes, groupes, comme pour un CSV).
Les fichiers du dossier `donnees` restent disponibles en parallèle.

Rien à modifier dans le code : tout se règle dans **Netlify**, menu **Project configuration › Environment
variables › Add a variable** :

| Variable | Valeur |
| --- | --- |
| `SUPABASE_URL` | l'adresse du projet, par exemple `https://abcdefgh.supabase.co` (Supabase › Project Settings › Data API) |
| `SUPABASE_KEY` | la clé **publishable** (`sb_publishable_…`, Supabase › Project Settings › API Keys) |
| `SUPABASE_TABLES` | facultatif : les tables à exposer, séparées par des virgules, par exemple `questions,quiz_results` |

Puis **Deploys › Trigger deploy › Deploy project**. La page d'accueil affiche une ligne « Supabase » quand la
liaison est active.

**Sécurité, à lire avant de relier une base :**

- Le connecteur est public pour qui connaît son adresse : tout ce que la clé peut lire, n'importe qui peut le
  demander au connecteur.
- N'utilisez **jamais la clé secrète** (`service_role` ou `sb_secret_…`) : elle ouvre toute la base. Le connecteur
  la détecte et refuse de fonctionner.
- Avec la clé publishable, ce sont les **règles RLS** de Supabase qui décident de ce qui est lisible. Une table
  sans règle de lecture pour le rôle `anon` apparaît vide : c'est voulu.
- Le connecteur ne fait que lire : il ne peut rien ajouter, modifier ni supprimer.
- Chaque table est lue jusqu'à 5 000 lignes ; au-delà, Claude est prévenu que les calculs ne portent que sur
  les premières.

## Aller plus loin

Pour des données sensibles (noms, e-mails, montants), l'étape suivante est de protéger l'accès au connecteur
lui-même, avec une connexion par compte.

## Pour les curieux : comment c'est fait

- `netlify/functions/mcp.mts` : l'adresse `/mcp` (protocole MCP « Streamable HTTP », sans session, lecture seule).
- `src/tools/` : les quatre outils. `sommaire` (la liste des fichiers), `chercher` (requete, fichier, nombre),
  `lire` (fichier, section, depuis_ligne, nombre_lignes), `filtrer_tableau` (fichier, filtres, colonnes, tri,
  limite, agregats, grouper_par).
- `src/lib/` : lecture des CSV, du Markdown, du JSON et des feuilles Excel, recherche, calculs.
- `src/widget/` : le widget (MCP Apps), une page HTML que Claude affiche dans le chat. `src/lib/vues.ts` décrit ce
  que chaque outil lui envoie (`structuredContent`), `src/tools/widget.ts` le déclare (`ui://connecteur/…`).
- `scripts/generer-widget.mjs` : lancé au déploiement après le script suivant. Il lit `theme/`, compile
  `src/widget/` en une page autonome (couleurs et logo dedans) et l'embarque dans le connecteur.
- `scripts/generer-contenu.mjs` : lancé par Netlify à chaque déploiement. Il relit `connecteur.md` et tout le
  dossier `donnees` (Excel compris) et les embarque dans le connecteur. Ajouter un fichier ne demande aucun code.
- Sur un ordinateur : `npm install`, `npm run dev` (http://localhost:4720), puis
  `node scripts/test-mcp.mjs http://localhost:4720/mcp` (tests réels avec le client MCP officiel).

---

Conçu par **Diederick Legrain** · [AI Shift](https://ai-shift.be) — conseil et formation en intelligence
artificielle pour les organisations.
