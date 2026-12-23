#!/bin/bash
# Verschlüsselt die Karte mit deinem Passwort und stellt sie auf GitHub Pages.
set -e
cd "$(dirname "$0")"
read -rsp "Neues Passwort (mind. 12 Zeichen): " PASSWORT; echo
read -rsp "Noch einmal: " NOCHMAL; echo
[ "$PASSWORT" = "$NOCHMAL" ] || { echo "Stimmt nicht überein."; exit 1; }
PASSWORT="$PASSWORT" node build.mjs
git add -A && git -c user.name="Julius Wildner" -c user.email="juliuswildner@MacBook-Air-von-Julius-10.local" commit -qm "Karte verschlüsselt gebaut" || true
if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create lds-websites --public --source=. --push
  gh api -X POST "repos/{owner}/{repo}/pages" -f "source[branch]=main" -f "source[path]=/docs" >/dev/null
else
  git push -q
fi
echo "Fertig. In ein paar Minuten online: https://wildner-visuals.github.io/lds-websites/"
