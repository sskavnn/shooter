# Serveur de jeu

`serveur.mjs` relie les joueurs d'un groupe à la place de la liaison directe entre navigateurs. Il transmet les états ; les règles restent chez le chef du groupe, donc tous les modes marchent. Il ne garde rien sur le disque.

## Ce qu'il faut

Un **VPS**, par exemple chez Hostinger, avec AlmaLinux 10, Ubuntu 24.04 ou Debian 12. Les offres web et cloud de Hostinger [ne conviennent pas](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/) : elles refusent les WebSockets entrants.

## Installer

Dans hPanel : **VPS**, **Manage**, **Web Console** ([aide](https://www.hostinger.com/support/how-to-use-the-web-console-in-hostinger/)). Puis :

```
curl -fsSLO https://raw.githubusercontent.com/sskavnn/shooter/main/serveur/installe.sh && bash installe.sh
```

Le script installe Node et Caddy (certificat HTTPS automatique), démarre le serveur et le relance seul après une panne. Il s'arrête sans rien changer si le VPS sert déjà un autre site. À la fin il affiche l'adresse, `wss://…`. La même commande met à jour ; les joueurs reviennent tout seuls après la coupure de quelques secondes. Pour prendre les fichiers d'une autre branche : `BRANCHE=test bash installe.sh`.

## L'utiliser

- Pour essayer : ajoute `?serveur=wss://srv….hstgr.cloud` à l'adresse du jeu. Le lien d'invitation le garde.
- Pour tout le monde : mets l'adresse dans `ADRESSE`, en haut de `js/srv.js`.

Si le serveur est éteint au démarrage du jeu, la liaison directe prend le relais. Tout le groupe doit alors être dans le même cas : un joueur sur le serveur et un joueur en direct ne se voient pas.

## Regarder

`https://adresse-du-serveur/` affiche le nombre de groupes et de joueurs. Sur le VPS : `systemctl status shooter`, `journalctl -u shooter`.

## Sur son ordinateur

```
npm install
node serveur/serveur.mjs
```

Puis ouvre le jeu avec `?serveur=ws://localhost:8090`. Les essais : `node --test tests/serveur.test.js`, et `npm run test:serveur` pour des parties entières.
