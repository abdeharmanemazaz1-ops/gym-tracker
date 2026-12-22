#!/bin/zsh
set -eu
ssh -N -o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o ForwardAgent=no -o ExitOnForwardFailure=yes -o ServerAliveInterval=30 -i ~/.ssh/orbe_contabo -L 127.0.0.1:8788:127.0.0.1:8787 root@169.58.79.155 &
tunnel=$!
trap 'kill "$tunnel" 2>/dev/null || true' EXIT
for attempt in {1..15}; do
  kill -0 "$tunnel"
  if curl -fsS --max-time 2 http://127.0.0.1:8788/ >/dev/null 2>&1; then
    open http://127.0.0.1:8788/
    echo "Rajol est connecté. Garde cette fenêtre ouverte."
    wait "$tunnel"
    exit
  fi
  sleep 1
done
echo "Connexion impossible."
exit 1
