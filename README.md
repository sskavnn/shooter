# Shooter TPS

Maquette jouable d'un jeu de tir à la troisième personne : couverture, shootdodge, parkour, ralenti par ligne de vue. Une balle en tête suffit. Solo (parcours, stand de tir, couloir de couverts, arène avec bots) et multijoueur de 1 contre 1 à 5 contre 5.

## Jouer

Il faut un ordinateur avec clavier et souris, et une version récente de Chrome, Edge ou Firefox.

Pour une partie en ligne : **Multijoueur → Créer un groupe → Copier le lien**, puis envoie le lien à tes amis. Tout le monde se retrouve dans le hub. Le chef du groupe choisit le mode, la carte, le format et le ralenti ; chacun se dit prêt avec **G** et le match part quand tout le groupe est prêt.

Si la connexion coupe ou si la page est rechargée en plein match, la place est gardée : équipe, score et rôle de chef. Après un rechargement, le jeu retourne tout seul dans le groupe, puis **Reprendre ma place** fait rentrer dans le match. S'il n'y a plus d'adversaire, le match se met en pause et l'attend 45 secondes. **Quitter le groupe** libère la place tout de suite.

En équipe, **clic molette** signale l'adversaire ou l'endroit visé : un repère s'affiche quelques secondes chez tes coéquipiers. Il reste où l'adversaire a été vu, sans le suivre.

Mode **Mallette** : une mallette attend au centre de la carte. Il suffit de passer dessus pour la prendre ; l'équipe qui la porte marque 1 point par seconde, et la première à 100 gagne. Le porteur n'a que son pistolet, tout le monde voit où il est, et il ne marque plus s'il reste 5 secondes au même endroit. **G** la lance, et elle tombe avec lui.

Au hub, le **ring 1 contre 1** occupe l'attente entre deux matchs : **T** fait entrer dans la file, les deux premiers s'affrontent, premier à 5. Le gagnant reste et le perdant repasse au bout de la file. Avant chaque duel, les deux duellistes ont 12 secondes pour voter leurs armes, avec les chiffres **1** à **7** ; s'ils ne sont pas d'accord, le sort choisit entre leurs deux votes. Le duel se joue dans une bulle au-dessus du hub, sur un terrain tiré au sort à chaque fois et taillé pour ces armes (`js/bulle.js`) : le même des deux côtés, et le même chez tout le monde, car seule une graine est envoyée. Les autres suivent d'en dessous, à travers le plancher de verre (de l'intérieur, la bulle est opaque : les duellistes ne voient pas le dehors), ou par les caméras du ring : **N** les allume, le clic change de vue, bouger ramène au hub. Personne d'autre ne peut les toucher, ni entrer pendant le duel. Si le groupe est prêt, le match part sans attendre la fin du duel.

Dans l’arène, **T** lance les **vagues de bots**, seul ou à quatre au plus ; on y entre aussi depuis le menu. Elles ont leurs trois cartes : *Le Fort* (une plateforme attaquée des quatre coins), *Les Trois Lignes* (on recule de ligne en ligne) et *La Boucle* (un anneau de toits). La carte change à chaque partie, ou se choisit dans les réglages. Les bots entrent par les portes rouges, dont certaines n’ouvrent qu’à partir d’une vague donnée ; ceux du groupe qui ne jouent pas restent au camp. Cinq vagues, de plus en plus nombreuses et difficiles, avec 15 s de pause entre deux. Un joueur à terre regarde les autres et revient à la vague suivante ; si tout le monde tombe, c’est perdu. Les règles et les réglages sont dans `js/vagues.js` (`VAG`), les cartes dans `js/maps-vagues.js`. Après un changement de carte, `node outils/figures.mjs` réapprend leurs figures aux bots (quelques minutes).

Mode **Armes imposées** : tout le monde a les mêmes armes, tirées au sort à chaque manche, premier à 5 manches. Si la manche traîne, une zone s'ouvre : la tenir seul 5 secondes donne la manche.

Mode **La Proie** (à partir de 3) : un joueur contre tous les autres, avec une adrénaline pleine qui revient vite. Il est montré par moments, et tout le temps s'il se cache. Qui l'élimine prend sa place ; premier à 12 éliminations.

En duel : pris dans le ralenti d'un adversaire, **F** dans les 0,6 s dépense 25 d'adrénaline et te libère. Avec une arme longue vide, **G** la lance : elle ralentit celui qu'elle touche. Elle se ramasse par terre, ou revient à la vie suivante.

Au **parcours**, les meilleurs temps du groupe s'affichent au-dessus de la porte. Devant le portique, **T** choisit le fantôme contre qui courir : ton record ou celui d'un ami présent.

### Essais

Dix prototypes, à garder ou à retirer un par un dans `js/essais.js` (mettre `0`). Tout le groupe doit avoir la même version.

- **Grappin** (**W**) : un crochet se plante dans le mur visé, à 24 m au plus, et te tire vers lui. Sauter lâche le câble en gardant l'élan. Quatre secondes de repos ; une balle reçue le coupe. Interdit avec la mallette et pendant le parcours chronométré.
- **Balle à rebond** : une balle de pistolet qui frôle un mur (moins de 50°) ricoche une fois, avec un quart de dégâts en moins et sans tête mortelle. Au ralenti, en visant, sa trajectoire s'affiche.
- **Une balle**, un mode de match : tous contre tous, une seule balle, toute touche élimine et chaque élimination en rend une.
- **Dernière chance** : touché à mort avec au moins 40 d'adrénaline, le temps ralentit et tu as 2,4 secondes pour éliminer celui qui t'a eu. Réussi, tu survis avec 25 de santé et plus d'adrénaline ; raté, tu tombes.
- **Retour arrière** (**H**) : tu reviens où tu étais trois secondes plus tôt, contre 30 d'adrénaline. La santé ne revient pas. Interdit avec la mallette, dans le ring et pendant le parcours chronométré.
- **Sacrifier son arme** (**G** avec une arme longue encore chargée) : grand saut au fusil à pompe, ruée vers l'endroit visé avec les autres. L'arme reste par terre, vide, et ne se ramasse qu'après 5 secondes.
- **Contagion**, un mode : un contaminé rapide, à la lame, change chaque victime en allié. Le dernier survivant est montré par moments. Contaminer vaut 2 points, abattre un contaminé 1, tenir les 75 secondes 3. Premier à 20.
- **Manches en chaîne**, un mode : la fin d'une manche décide de la suivante. Victoire simple : le meilleur gagnant devient la cible, et s'il tombe son équipe perd la manche. Dernière balle en tête, ou cible qui a tenu : les gagnants passent au pistolet. Manche nulle : une zone à tenir s'ouvre d'entrée.
- **Armes au sol**, un mode : les mains vides au départ, un seul chargeur par arme, et **G** pour la lancer. Une arme prise revient après 14 secondes.
- **Éjection**, un mode sur sa propre carte, Les Plateaux : les tirs poussent au lieu de blesser. Une chute donne le point au dernier qui a poussé.

Touches, viseur, tenue et direction du shootdodge se règlent dans **Options**.

## Lancer sur son ordinateur

Le jeu doit passer par un petit serveur local (ouvrir `index.html` directement ne marche pas) :

```
python3 -m http.server 8000
```

Puis ouvre http://localhost:8000.

## Application Windows et Linux

Le dossier `app/` emballe le même jeu dans une application (Electron), qui démarre en plein écran, sans les raccourcis du navigateur (Ctrl+W ne ferme rien). **F11** sort du plein écran, **Options → Image → Quitter le jeu** la ferme. On joue avec les amis restés dans le navigateur : même code de groupe, même lien d'invitation. Les skins du navigateur se récupèrent en collant son lien de profil dans Équipement → Profil.

Au lancement, l'application demande au [serveur de jeu](serveur/LISEZMOI.md) la version publiée, télécharge ce qui a changé et la joue : pas besoin de réinstaller après une mise en ligne. Si le serveur ne répond pas, elle joue la page en ligne quand celle-ci est plus récente.

```
cd app
npm install
npm start          # essayer sans rien construire
npm run linux      # dist/FPS-linux.AppImage
npm run win        # dist/FPS-installer.exe (se construit aussi depuis Linux)
```

Les fichiers ne sont pas signés : Windows affiche « Windows a protégé votre ordinateur » (Informations complémentaires → Exécuter quand même). Sous Linux, rendre le fichier exécutable (`chmod +x`) avant de l'ouvrir.

## Tester

Avec [Node.js](https://nodejs.org) 20 ou plus :

```
npm install
npm test
```

En quelques minutes, le test vérifie que le jeu démarre sans erreur, puis ouvre deux navigateurs qui rejoignent le même groupe et jouent une manche, puis une partie de Mallette, et à trois un duel dans le ring, puis les vagues de bots, la parade, et les autres mécaniques (contre du ralenti, arme lancée, Armes imposées, La Proie à trois, fantôme d'un ami). `npm run test:serveur` rejoue les parties en ligne par le serveur de jeu. Il marche sans les relais publics ni jsDelivr. Si tu changes la version de Three.js ou de Jolt dans `index.html`, change-la aussi dans `package.json`.

## Mettre en ligne

Dans **Settings → Pages**, choisis **Deploy from a branch**, branche `main`, dossier `/ (root)`. Chaque envoi sur `main` met le site à jour. Avant d'envoyer, lance `./version.sh` : il numérote les scripts pour que les navigateurs ne gardent pas une ancienne version.

## Fichiers

| Fichier | Rôle |
|---|---|
| `js/menu.js`, `js/scene-menu.js` | le menu, et sa scène 3D : ton personnage, tes amis, le décor (`img/`) |
| `js/config.js` | tous les réglages : vitesses, armes, dégâts, ralenti |
| `js/game.js` | joueur, tirs, bots, caméra, affichage |
| `js/man.js` | personnages et animations |
| `js/level.js` | map d'entraînement et collisions |
| `js/maps.js` | les sept cartes de match (dont trois à étages) et leurs versions cloisonnées |
| `js/guns.js` | modèles et finitions des armes |
| `js/nouveautes.js`, `js/nouveautes-2.js`, `js/nouveautes-3.js` | finitions de décembre 2026 : premier lot, exclusives de chaque modèle, puis une légendaire par modèle qui n'en avait pas |
| `js/styles-lot.js`, `js/styles-lot2.js` | gestes, effets et éliminations de ces légendaires |
| `js/stash.js` | pièces, caisses et inventaire |
| `js/body.js` | forme du personnage et zones touchées, calées dessus |
| `js/main-forme.js` | forme des mains de la figurine |
| `js/audio.js` | moteur sonore : son 3D, distance, murs, écho |
| `js/sons.js`, `son/` | banque de sons enregistrés et ses sources, toutes en CC0 |
| `js/prefs.js` | options du joueur : touches, viseur, tenue |
| `js/world.js` | décor et lumière |
| `js/physics.js` | corps désarticulés et caisses (Jolt) |
| `js/net.js` | règles du multijoueur : groupe, prêt, manches, scores |
| `js/mallette.js`, `js/porte.js` | mode Mallette : ses règles, et l'objet affiché |
| `js/armes.js`, `js/zone.js` | mode Armes imposées : tirages, règles de la zone, et son affichage |
| `js/proie.js` | mode La Proie : ses règles |
| `js/lancer.js` | l'arme vide lancée : vol, choc, ramassage |
| `js/temps.js` | temps du groupe au parcours et fantômes échangés |
| `js/essais.js` | les prototypes à essayer, à couper d'un chiffre : `grappin.js`, `rebond.js`, `balle.js`, `derniere-chance.js`, `retour.js`, `sacrifice.js`, `contagion.js`, `suite.js`, `armes-sol.js`, `ejection.js` |
| `js/lab.js`, `img/lab/` | rubrique Lab du menu : interrupteurs, fiches et vidéos des nouveautés. `node outils/filme-lab.mjs <nom>` refilme une vidéo dans le jeu (scènes dans `outils/scenes-lab.mjs`, ffmpeg nécessaire) |
| `js/p2p.js` | liaison directe entre les navigateurs |
| `js/srv.js`, `serveur/` | liaison par un serveur de jeu, le serveur et son installation : voir [serveur/LISEZMOI.md](serveur/LISEZMOI.md) |
| `js/lobby.js` | menu du groupe et tableau des scores |

## Limites connues

- Les joueurs sont reliés directement : chacun peut voir l'adresse IP des autres. Certains réseaux (école, entreprise) bloquent ce type de liaison ; il faut alors ajouter un serveur TURN dans `js/p2p.js`, ou passer par le [serveur de jeu](serveur/LISEZMOI.md), qui cache aussi les adresses.
- Pas d'anti-triche : c'est l'ordinateur du tireur qui décide si la balle touche.
- Three.js et Jolt sont chargés depuis jsDelivr.

## Crédits

- Mains : d'après [free low poly Hands models](https://sketchfab.com/3d-models/free-low-poly-hands-models-5e02664ad4f241c8aed4bebc88a09319) de GR.blend (johnmodels), licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modèle modifié.

## Équipement

Un pistolet à la cuisse et deux armes longues au choix, visibles sur le personnage. Au pistolet, la dernière arme longue reste dans la main gauche.

## Pièces et caisses

Chaque élimination rapporte des pièces, plus en ligne, dans la tête, en pleine figure ou en série. 150 pièces ouvrent une caisse : une finition d'arme, purement visuelle. Certaines n'existent que sur un seul modèle d'arme : son nom est écrit en jaune sur leur carte. Rien ne s'achète avec de l'argent, et tout est gardé dans le navigateur.
