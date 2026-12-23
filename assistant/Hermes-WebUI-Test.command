#!/bin/zsh
set -eu

host=root@169.58.79.155
opt=(-o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o ForwardAgent=no -o ConnectTimeout=8 -i "$HOME/.ssh/orbe_contabo")
url=http://127.0.0.1:8916/
ssh -N "${opt[@]}" -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -L 127.0.0.1:8916:127.0.0.1:8916 "$host" &
tunnel=$!
trap 'kill "$tunnel" 2>/dev/null || true' EXIT

for attempt in {1..15}; do
  kill -0 "$tunnel"
  if curl -fsS --max-time 2 "${url}health" >/dev/null 2>&1; then
    echo "Mot de passe de la copie de test :"
    ssh "${opt[@]}" "$host" 'cat /opt/orbe/agents/webui-lab/login'
    echo "Garde cette fenêtre privée et ouverte pendant ton essai."
    open "$url"
    wait "$tunnel"
    exit
  fi
  sleep 1
done
echo "La copie Hermes WebUI est inaccessible."
exit 1
