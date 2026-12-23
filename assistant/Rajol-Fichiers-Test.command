#!/bin/zsh
set -eu

host=root@169.58.79.155
opt=(-o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o ForwardAgent=no -o ConnectTimeout=8 -i "$HOME/.ssh/orbe_contabo")
url=http://127.0.0.1:8917/
ssh -N "${opt[@]}" -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -L 127.0.0.1:8917:127.0.0.1:8917 "$host" &
tunnel=$!
trap 'kill "$tunnel" 2>/dev/null || true' EXIT

for attempt in {1..15}; do
  kill -0 "$tunnel"
  if curl -fsS --max-time 2 "$url" >/dev/null 2>&1; then
    echo "Identifiant : admin"
    printf 'Mot de passe : '
    ssh "${opt[@]}" "$host" 'cut -d= -f2- /opt/orbe/agents/webui-lab/finder/.finder-login.env'
    echo "Garde cette fenêtre privée et ouverte pendant ton essai."
    open "$url"
    wait "$tunnel"
    exit
  fi
  sleep 1
done
echo "Le Finder de test est inaccessible."
exit 1
