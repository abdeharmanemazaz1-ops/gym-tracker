#!/bin/zsh
set -eu
echo "Connexion de Rajol à ChatGPT. Saisis le code uniquement sur le site officiel indiqué. Ne partage pas ce code."
ssh -t -o BatchMode=yes -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o ForwardAgent=no -i ~/.ssh/orbe_contabo root@169.58.79.155 'cd /opt/orbe && docker compose exec codex codex login --device-auth'
