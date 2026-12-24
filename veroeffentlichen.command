#!/bin/bash
# Baut die Karte, lädt sie mit dem Pan-Konto hoch und stellt die Anmeldeseite auf GitHub Pages.
set -e
cd "$(dirname "$0")"
node build.mjs
read -rsp "Dein Pan-Passwort: " PASSWORT; echo
PASSWORT="$PASSWORT" node hochladen.mjs
git add -A && git -c user.name="Julius Wildner" -c user.email="juliuswildner@MacBook-Air-von-Julius-10.local" commit -qm "Anmeldeseite aktualisiert" || true
if ! git remote get-url origin >/dev/null 2>&1; then
  gh repo create lds-websites --public --source=. --push
  gh api -X POST "repos/{owner}/{repo}/pages" -f "source[branch]=main" -f "source[path]=/docs" >/dev/null
else
  git push -q
fi
echo "Fertig. In ein paar Minuten online: https://wildner-visuals.github.io/lds-websites/"
