# Ligne AMF

Application React Native (Expo) de révision, en neuf sections :

À l’ouverture, un écran de chargement s’affiche 2 secondes, puis l’accueil présente quatre catégories dans un carrousel 3D : on fait glisser les cartes, et celles des côtés pivotent vers le centre. Chaque catégorie ouvre son propre carrousel de sections : **Finance** (AMF), **Culture générale** (Ve République), **Grammaire** (Français) et **Langues** (anglais, espagnol, lingala, swahili, pulaar, japonais). Dans les carrousels, les cartes de langue (et celle du français) prennent les couleurs du drapeau du pays. Il n’y a pas d’onglets : en haut de chaque section, un bouton ramène à sa catégorie (« ‹ Langues »), puis « ‹ Accueil » ramène aux catégories.

L’app est toujours en thème clair, pour un texte foncé sur fond clair qui fatigue moins les yeux : fond crème, cartes blanches, texte presque noir, en-têtes de section en pastel, turquoise en couleur principale, rose en accent. Les couleurs de section sont assez soutenues pour se lire sur fond clair et porter du texte blanc. Chaque section a sa couleur : AMF turquoise, Ve République rose, Français violet, Anglais ambre, Lingala bleu, Espagnol rouge piment, Japonais indigo, Pulaar terre du Fuuta, Swahili vert olive. Toutes les couleurs sont définies dans `src/lib/theme.ts`. L’icône est générée par `scripts/make_icons.py`.

- **Certification AMF** : les 12 thèmes classés par priorité, le cours complet, un QCM corrigé par thème, un examen blanc, la révision des erreurs et la fiche des chiffres clés.
- **Français** : 11 leçons d'orthographe et de grammaire, détaillées avec tests expliqués et exemples commentés, 13 séries d'exercices à trous, un test mélangé, la révision des erreurs et 3 dictées où l'on repère les fautes.
- **Ve République** : révisions d’histoire politique de 1958 à nos jours, en 6 chapitres. Chacun a un cours, des cartes mémoire avec répétition espacée, un quiz, une frise à remettre dans l’ordre et un jeu d’associations. S’y ajoutent une révision du jour, un duel des dates, des points (XP), une série de jours et le déblocage progressif des chapitres.
- **Anglais en 12 semaines** : de A2 à B1, en 3 phases. Chaque semaine a sa leçon (grammaire, vocabulaire, phrases utiles, écoute, mission orale avec modèle à écouter), des exercices à remplir avec correction automatique, des cartes mémoire et un suivi des séances avec carnet d’erreurs. S’y ajoutent les 141 verbes irréguliers (tableau, familles, quiz) et une révision globale des cartes à revoir.
- **Lingala en 12 semaines** : du débutant à la conversation, avec le même déroulé que l’anglais (leçons, exercices corrigés, cartes mémoire, suivi) et une fiche de conjugaison de 64 verbes (passé récent et futur). Les téléphones n’ayant pas de voix lingala, ce cours n’a pas de lecture à voix haute.
- **Espagnol en 12 semaines** : de débutant à A2-B1, même déroulé, avec 89 verbes irréguliers à trois formes (présent, indefinido, participe) en 8 familles. Un accent oublié est toléré dans les exercices mais signalé, et compte comme une erreur au quiz de verbes.
- **Japonais en 12 semaines** : du grand débutant au niveau JLPT N5, même déroulé, avec un écran Kana (les 208 hiragana et katakana en tableaux, à écouter, et un quiz de lecture) et 64 verbes (forme du dictionnaire, en -masu, en -te) en 6 familles. Les réponses aux exercices et au quiz de verbes se tapent au choix en rōmaji ou en kana ; les traits sur les voyelles longues sont facultatifs.
- **Pulaar en 12 semaines** : le pulaar du Sénégal (Fuuta Tooro), du débutant à la conversation, même déroulé que le lingala, avec une fiche de conjugaison de 56 verbes (accompli et inaccompli avec « mi ») en 6 familles. Des boutons ɓ ɗ ƴ ñ ŋ au-dessus des exercices insèrent les lettres propres au pulaar ; sans eux, b, d, y et n sont acceptés. Au quiz de verbes, on peut écrire « yahii » ou « mi yahii ». Pas de lecture à voix haute (pas de voix pulaar sur les téléphones).
- **Swahili en 12 semaines** : le swahili de l’est du Congo (Goma, Bukavu, Lubumbashi), du débutant à la conversation, tiré du document « Swahili en 12 semaines (est du Congo) ». Leçons du document, cartes mémoire tirées de ses tableaux et phrases, exercices corrigés et test final, fiche de conjugaison de 50 verbes (présent, passé, futur à la 1re personne) en 6 familles. Les leçons et cartes sont produites par `scripts/swahili/build_weeks.py` à partir de `scripts/swahili/source-doc.xml`. Pas de lecture à voix haute.
- **Laari en 12 semaines** : le laari (kikongo) de Brazzaville, du débutant à la conversation, repris de l’artefact « Laari en 12 semaines » : même déroulé que le lingala, avec une fiche de conjugaison de 71 verbes (présent et futur avec « ngieti » / « ngiena ») en 6 familles. Musique : « African Village Life » de Purple Planet. Personnage 3D : un sapeur de Bacongo en costume rose, chapeau et canne. Pas de lecture à voix haute.
- **Créole en 12 semaines** : le créole de Guadeloupe (formes martiniquaises signalées « Mart. »), du débutant à la conversation, repris de l’artefact « Créole en 12 semaines » : fiche de conjugaison de 67 verbes (présent avec « ka », futur avec « ké ») en 6 familles. Les accents sont facultatifs dans les exercices et au quiz, et « an ka / an ké » (Martinique) est accepté. Personnage 3D : une danseuse en robe et coiffe madras. Pas de lecture à voix haute.
- **Coréen en 12 semaines** : du hangeul à la conversation, repris de l’artefact « Coréen en 12 semaines » : fiche de conjugaison de 77 verbes (présent et passé polis) en 6 familles. On répond en hangeul ou en romanisation. Lecture à voix haute en coréen (voix ko-KR du téléphone), sur le hangeul seulement. Personnage 3D : une jeune femme en hanbok qui salue puis fait un cœur avec les doigts.

L’app utilise la 3D partout : chaque écran entre en pivotant comme une page qu’on tourne (`Screen3D`, branché sur les navigateurs), les questions des quiz se retournent comme des cartes, les encadrés, tableaux et formules des leçons basculent en place avec du relief, les boutons et cartes basculent vers le doigt quand on appuie, les éléments entrent en se redressant, des prismes tournent (écran de chargement, page de choix, accueils Français, Ve République et langues), des cartes se balancent (séance du jour, prochaine station AMF, score de la Ve) et les cartes mémoire se retournent. Tout est coupé si « Réduire les animations » est activé. Les composants sont dans `src/components/anim.tsx`.

Chaque section a aussi son personnage humain en 3D, animé en boucle, sur sa carte du carrousel et en haut de sa page : une conseillère financière qui pointe (AMF), un personnage en béret et marinière qui écrit avec un grand crayon (Français), un élu en costume et écharpe tricolore qui salue (Ve République), un étudiant en sweat et casquette qui sautille (Anglais), une danseuse de flamenco qui tourne (Espagnol), un danseur en chemise wax qui danse le ndombolo (Lingala), une personne en yukata indigo, éventail à la main, qui fait le salut japonais puis s'évente (Japonais) et un berger peul en grand boubou brodé, chapeau conique et bâton, qui pose la main sur le cœur puis salue (Pulaar) et une marchande de Goma en pagne et foulard, un panier de bananes sur la tête, qui marche et salue (Swahili). Ils sont dessinés avec three.js dans une vue OpenGL d'expo-gl (construction et gestes dans `src/components/characterRig.ts`, partagés par `Character3D.tsx` pour le mobile et `Character3D.web.tsx` pour le navigateur), avec un petit shader d'éclairage maison calculé par sommet : avec expo-gl, les matériaux éclairés de three.js figent l'animation après la première image. Ils ne s'animent plus quand l'écran est caché, et restent immobiles si « Réduire les animations » est activé.

La progression de chaque matière est enregistrée sur l'appareil.

## Lancer l'app

```bash
npm install
npx expo start
```

Puis scanner le QR code avec l'app **Expo Go** (iOS ou Android), ou appuyer sur `i` (simulateur iOS) ou `a` (émulateur Android).

## Version web (mobile first)

La même application existe en version web React, sans Xcode, à partir du même code (react-native-web). Elle est pensée pour le téléphone : sur ordinateur ou tablette, elle s'affiche dans une colonne de la largeur d'un grand téléphone, centrée (`src/lib/screen.ts`).

```bash
npm run build:web      # produit le site dans dist/
```

Le site est publié sur GitHub Pages : https://stansmithleystan.github.io/revisionapp/. À chaque envoi sur la branche `main`, le workflow `.github/workflows/pages.yml` le reconstruit et le remet en ligne. Il est servi sous `/revisionapp` (réglage `experiments.baseUrl` dans `app.json`, chemins de `public/index.html` et `public/manifest.json`) : pour changer de dépôt, changer ces trois endroits. Sur iPhone, « Partager → Sur l'écran d'accueil » l'installe avec son icône, en plein écran.

La progression est enregistrée dans le navigateur, propre à chaque appareil.

## Organisation

| Dossier | Contenu |
| --- | --- |
| `src/app/index.tsx` | Accueil : carrousel 3D des quatre catégories, affiché après l’écran de chargement de 2 secondes |
| `src/app/categorie/[id].tsx` | Une catégorie (`finance`, `culture`, `grammaire`, `langues`) : carrousel de ses sections. Les catégories et la liste des sections sont dans `src/lib/sections.ts`, le carrousel dans `src/components/Carousel.tsx` |
| `src/app/amf.tsx`, `francais.tsx`, `politique.tsx`, `anglais.tsx`, `espagnol.tsx`, `lingala.tsx`, `swahili.tsx`, `pulaar.tsx`, `japonais.tsx` | Les pages d’accueil des neuf sections, ouvertes depuis le carrousel de leur catégorie |
| `src/app/` | Écrans AMF : ligne de métro (`parcours`), `theme/[n]`, `qcm/[n]`, `examen`, `erreurs`, `fiche` |
| `src/app/francais/` | Écrans Français : `lecon/[id]`, `exo/[id]` (série, `melange` ou `erreurs`), `dictee/[id]` |
| `src/app/anglais/`, `src/app/lingala/`, `src/app/espagnol/`, `src/app/japonais/`, `src/app/pulaar/`, `src/app/swahili/`, `src/app/laari/`, `src/app/coreen/`, `src/app/creole/` | Cours de langue : `semaine/[n]` (leçon, cartes, suivi), `verbes` et `revision` (et `kana` pour le japonais). Ces routes ne font que choisir le cours ; les écrans communs sont dans `src/components/lang/` |
| `src/app/ve/` | Ve République : `chapitre/[i]` (cours, cartes, quiz, frise, associer) et `jeu/[g]` (`revision`, `duel`, `frise`, `mix`) |
| `src/components/` | Rendu des cours (`Blocks`), QCM AMF (`Quiz`), exercices à trous (`FrQuiz`), boutons et barres, écran de chargement (`Splash`), bouton de retour vers la catégorie ou l’accueil (`HomeLink`) |
| `src/lib/` | AMF : `content.ts`, `progress.tsx` ; Français : `francais.ts`, `frProgress.tsx` ; Ve République : `ve.ts`, `veProgress.tsx` (jeux dans `src/components/VeGames.tsx`) ; langues : `course.ts` (description de chaque cours : programme, textes, voix, couleurs), `anglais.ts` (types et correction communs), `enProgress.tsx` (progression, une par cours) ; palette du thème clair (`theme.ts`, reprise par `colors.ts`) |
| `src/data/` | `content.json` (AMF), `francais.json`, `ve.json`, `anglais.json`, `lingala.json`, `espagnol.json`, `japonais.json`, `kana.json`, `pulaar.json`, `swahili.json`, `laari.json`, `coreen.json` et `creole.json`, au format natif (générés) |
| `assets/music/`, `src/lib/music.tsx` | Bande son : un morceau par catégorie et par langue (`accueil`, `finance`, `culture`, `grammaire`, `en`, `es`, `ln`, `lr`, `sw`, `pl`, `ja`, `ko`, `cr`), joué en boucle par `Music` (monté dans `_layout.tsx`). Plus bas dans les leçons et exercices, coupé pendant la lecture à voix haute, bouton ♪ en haut à droite (choix mémorisé). Sur le web, la musique démarre au premier geste |
| `scripts/` | `source-amf.json`, `source-francais.json` (contenus d'origine, en HTML), `francais-detail/` (leçons de français détaillées, qui remplacent celles du même numéro), `source-ve-republique.json` (chapitres et cours de l’artefact), `anglais/`, `lingala/`, `espagnol/`, `japonais/`, `pulaar/`, `swahili/`, `laari/`, `coreen/` et `creole/` (semaines, verbes, exercices et kana des artefacts de langue ; chaque dossier `plus/` (par exemple `lingala/plus/`) ajoute à chaque semaine du cours un approfondissement de grammaire, du vocabulaire, des dialogues, une lecture, une note de culture, des cartes et des exercices, fusionnés par `convert.py`) et `convert.py` qui produit les JSON de `src/data/` ; `make_icons.py` qui dessine les icônes (nécessite Pillow) |

## Modifier le contenu

La bande son est faite d'enregistrements de Geoff Harvey (Purple Planet Music), pris sur la Free Music Archive, sous licence Creative Commons Attribution 4.0 (CC BY 4.0). Les crédits sont affichés sur l'accueil. `scripts/music/real.py` donne la liste des morceaux et leurs pages, ajoute les fondus et encode en AAC (`afconvert` de macOS) : `python3 scripts/music/real.py <dossier des mp3>` réécrit `assets/music/*.m4a`. Les anciennes boucles synthétisées se refont avec `scripts/music/compose.py`.


Éditer `scripts/source-amf.json` (cours en HTML, questions `q`, options `o`, index de la bonne réponse `a`, explication `e`) ou `scripts/source-francais.json` (leçons en HTML, phrases à trou `t` avec `___`, dictées), puis :

```bash
npm run convert-content
```
