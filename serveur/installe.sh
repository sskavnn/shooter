#!/bin/bash
# Installe ou met à jour le serveur de jeu sur un VPS (AlmaLinux 10, Ubuntu 24.04 ou Debian 12), en root :
#   bash installe.sh [nom de domaine]
# Le VPS sert aussi les mises à jour de l'application : il suit la branche main (serveur/maj.sh).
# Sans nom de domaine, prend celui du VPS (chez Hostinger : srv….hstgr.cloud). Relancer la même commande met à jour.
set -euo pipefail
BRANCHE=${BRANCHE:-main}
SOURCE=https://raw.githubusercontent.com/sskavnn/shooter/$BRANCHE/serveur
arret() { echo "ARRÊT : $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || arret "lance ce script en root."
command -v apt-get >/dev/null || command -v dnf >/dev/null || arret "il faut AlmaLinux 10, Ubuntu 24.04 ou Debian 12."
DOMAINE=${1:-$(hostname -f 2>/dev/null || hostnamectl --static)}
[[ $DOMAINE =~ ^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$ ]] || arret "« $DOMAINE » n'est pas un nom de domaine. Donne-le : bash installe.sh jeu.exemple.fr"
getent ahostsv4 "$DOMAINE" >/dev/null || arret "$DOMAINE ne mène à aucune machine. Vérifie le nom dans hPanel."
# un autre site sur ce VPS : on n'y touche pas
if command -v ss >/dev/null && ss -ltnpH '( sport = :80 or sport = :443 )' | grep -qv caddy; then
  arret "un autre programme sert déjà le web ici (ports 80 et 443). Rien n'a été changé."
fi
modifie() { if command -v dpkg >/dev/null; then dpkg --verify caddy; else rpm -V caddy; fi 2>/dev/null | grep -q 'Caddyfile$'; }
if [ -s /etc/caddy/Caddyfile ] && ! grep -q 'serveur de jeu' /etc/caddy/Caddyfile && modifie; then
  arret "Caddy est déjà réglé pour autre chose sur ce VPS. Rien n'a été changé."
fi

mkdir -p /opt/shooter
if command -v apt-get >/dev/null; then
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -yq --no-install-recommends ca-certificates curl tar nodejs node-ws caddy
else
  dnf install -yq epel-release # Caddy vient de là
  dnf install -yq curl tar nodejs npm caddy
  npm install --prefix /opt/shooter --no-audit --no-fund --ignore-scripts ws@8.23.4
fi
NODE=$(command -v node)
[ "$("$NODE" -p 'process.versions.node.split(".")[0]')" -ge 18 ] || arret "Node est trop ancien : il faut AlmaLinux 10, Ubuntu 24.04 ou Debian 12."

curl -fsSL "$SOURCE/maj.sh" -o /opt/shooter/maj.neuf
bash -n /opt/shooter/maj.neuf
mv /opt/shooter/maj.neuf /opt/shooter/maj.sh
curl -fsSL "$SOURCE/serveur.mjs" -o /opt/shooter/neuf.mjs
"$NODE" --check /opt/shooter/neuf.mjs
mv /opt/shooter/neuf.mjs /opt/shooter/serveur.mjs

cat > /etc/systemd/system/shooter.service <<S
[Unit]
Description=Serveur de jeu du shooter
After=network.target

[Service]
ExecStart=$NODE /opt/shooter/serveur.mjs
Environment=PORT=8090 HOTE=127.0.0.1
DynamicUser=yes
Restart=always
RestartSec=2
MemoryMax=512M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
S
cat > /etc/systemd/system/shooter-maj.service <<S
[Unit]
Description=Mises à jour du shooter
After=network-online.target shooter.service
Wants=network-online.target

[Service]
Type=oneshot
ExecStart=/bin/bash /opt/shooter/maj.sh
Environment=PATH=$(dirname "$NODE"):/usr/sbin:/usr/bin:/sbin:/bin
ProtectSystem=strict
ReadWritePaths=/opt/shooter
ProtectHome=yes
PrivateTmp=yes
NoNewPrivileges=yes
S
cat > /etc/systemd/system/shooter-maj.timer <<S
[Unit]
Description=Cherche une nouvelle version du shooter

[Timer]
OnBootSec=30
OnUnitActiveSec=2min

[Install]
WantedBy=timers.target
S
cat > /etc/caddy/Caddyfile <<C
# serveur de jeu (écrit par installe.sh) : Caddy obtient et renouvelle seul le certificat
{
	servers {
		protocols h1 h2
	}
}
$DOMAINE {
	handle /jeu/* {
		root * /opt/shooter/publie
		encode gzip
		header Cache-Control no-cache
		file_server
	}
	handle {
		reverse_proxy 127.0.0.1:8090
	}
}
C
# seulement si un pare-feu est déjà actif sur la machine
if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then ufw allow 80/tcp; ufw allow 443/tcp; fi
if command -v firewall-cmd >/dev/null && firewall-cmd --state >/dev/null 2>&1; then
  firewall-cmd -q --permanent --add-service=http --add-service=https
  firewall-cmd -q --reload
fi
# SELinux : laisse Caddy joindre le serveur de jeu sur cette machine
if command -v getenforce >/dev/null && [ "$(getenforce)" != Disabled ]; then setsebool -P httpd_can_network_connect on; fi

systemctl daemon-reload
systemctl enable -q shooter caddy shooter-maj.timer
systemctl restart shooter caddy
systemctl start shooter-maj.service || arret "les mises à jour ne marchent pas : journalctl -u shooter-maj"
systemctl restart shooter-maj.timer

for _ in $(seq 30); do
  if curl -fsS --max-time 5 "https://$DOMAINE/" 2>/dev/null; then
    echo
    curl -fsS --max-time 5 "https://$DOMAINE/jeu/version.json" || arret "les mises à jour ne sont pas servies."
    echo
    echo "C'est prêt. Adresse du serveur : wss://$DOMAINE"
    exit 0
  fi
  sleep 2
done
systemctl is-active shooter caddy || true
arret "le serveur ne répond pas sur https://$DOMAINE. Si un pare-feu est réglé dans hPanel, ouvre les ports 80 et 443, puis relance."
