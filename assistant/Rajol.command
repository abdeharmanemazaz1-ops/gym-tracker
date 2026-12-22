#!/bin/zsh
set -eu
umask 077
host=root@169.58.79.155
opt=(-o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o ForwardAgent=no -o ConnectTimeout=8 -i "$HOME/.ssh/orbe_contabo")
url=http://127.0.0.1:8788/
tunnel=''
if ! curl -fsS --max-time 2 "${url}" 2>/dev/null | grep -q 'rajol-login'; then
  ssh -N "${opt[@]}" -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -L 127.0.0.1:8788:127.0.0.1:8787 "$host" &
  tunnel=$!
  trap 'kill "$tunnel" 2>/dev/null || true' EXIT
  for attempt in {1..15}; do
    kill -0 "$tunnel"
    if curl -fsS --max-time 2 "$url" >/dev/null 2>&1; then break; fi
    sleep 1
  done
fi
# Contrôler que la page locale correspond au serveur avant de remettre le lien.
localhash=$(curl -fsS "$url" | shasum -a 256)
remotehash=$(ssh "${opt[@]}" "$host" 'curl -fsS http://127.0.0.1:8787/ | sha256sum')
[[ "$localhash" = "$remotehash" ]] || { echo "Page locale inattendue."; exit 1; }
ticket=$(ssh "${opt[@]}" "$host" 'cd /opt/orbe && docker compose exec -T web node /app/issue-ticket.mjs')
[[ ${#ticket} = 64 ]] || exit 1
open "${url}#login=$ticket"
unset ticket
if [[ -n "$tunnel" ]]; then
 echo "Rajol est connecté. Garde cette fenêtre ouverte."
 wait "$tunnel"
fi
