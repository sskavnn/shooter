#!/bin/bash
# Lancé toutes les deux minutes sur le VPS (shooter-maj.timer) : suit la branche publiée du dépôt et met ses fichiers à la
# disposition de l'application, un dossier par version. Une partie en cours garde donc les fichiers de sa version.
#   publie/jeu/version.json   la version à jouer
#   publie/jeu/<version>/     le jeu, et fichiers.txt : l'empreinte de chaque fichier
set -euo pipefail
umask 022
BASE=${BASE:-/opt/shooter}
PUBLIE=${PUBLIE:-main}
DEPOT=sskavnn/shooter
cd "$BASE"
mkdir -p publie/jeu

commit=$(curl -fsS --max-time 20 -H 'Accept: application/vnd.github.sha' "https://api.github.com/repos/$DEPOT/commits/$PUBLIE")
[[ $commit =~ ^[0-9a-f]{40}$ ]] || { echo "réponse inattendue de GitHub" >&2; exit 1; }

if [ "$commit" != "$(cat commit 2>/dev/null)" ]; then
  rm -rf neuf
  mkdir neuf
  curl -fsSL --max-time 300 "https://codeload.github.com/$DEPOT/tar.gz/$commit" -o neuf/archive.tgz
  mkdir neuf/depot
  tar -xzf neuf/archive.tgz -C neuf/depot --strip-components=1 --no-same-owner
  version=$(grep -oE 'src="js/game\.js\?v=[0-9]+"' neuf/depot/index.html | grep -oE '[0-9]+' | tail -1)
  [ -n "$version" ] || { echo "index.html sans numéro de version" >&2; exit 1; }
  mkdir neuf/jeu
  for f in index.html js img son; do mv "neuf/depot/$f" neuf/jeu/; done
  (cd neuf/jeu && find index.html js img son -type f -print0 | sort -z | xargs -0 sha256sum) > neuf/fichiers.txt
  mv neuf/fichiers.txt neuf/jeu/
  # même numéro, fichiers différents : ./version.sh a été oublié, l'application croirait être à jour
  if [ -d "publie/jeu/$version" ]; then
    cmp -s neuf/jeu/fichiers.txt "publie/jeu/$version/fichiers.txt" || echo "version $version déjà publiée avec d'autres fichiers : lance ./version.sh" >&2
  else
    mv neuf/jeu "publie/jeu/$version"
    touch "publie/jeu/$version"
    echo "{\"version\":$version}" > publie/jeu/version.neuf
    mv publie/jeu/version.neuf publie/jeu/version.json
    echo "version $version publiée"
    # les trois dernières suffisent
    ls -1t publie/jeu | grep -E '^[0-9]+$' | tail -n +4 | while read -r v; do rm -rf "publie/jeu/${v:?}"; done
  fi
  if [ -f neuf/depot/serveur/serveur.mjs ]; then mv neuf/depot/serveur/serveur.mjs attente.mjs; fi
  rm -rf neuf
  echo "$commit" > commit
fi

# le serveur de jeu aussi, mais seulement quand personne ne joue
if [ -f attente.mjs ]; then
  if cmp -s attente.mjs serveur.mjs; then
    rm attente.mjs
  elif ! node --check attente.mjs; then
    echo "serveur.mjs reçu illisible, ignoré" >&2
    rm attente.mjs
  elif ! curl -fsS --max-time 5 http://127.0.0.1:8090/ | grep -qv 'joueurs : 0\.'; then
    mv attente.mjs serveur.mjs
    systemctl restart shooter
    echo "serveur de jeu mis à jour"
  fi
fi
