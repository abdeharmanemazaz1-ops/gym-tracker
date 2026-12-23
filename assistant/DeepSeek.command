#!/bin/zsh
set -eu

if [[ ! -t 0 ]]; then
  print -u2 'Ouvre ce fichier dans Terminal pour saisir ta clé.'
  exit 1
fi

print 'Colle ta clé API DeepSeek, puis appuie sur Entrée. La saisie est masquée.'
read -rs rajol_deepseek_key
print
if [[ -z "$rajol_deepseek_key" ]]; then
  print -u2 'Aucune clé saisie.'
  exit 1
fi

rajol_test_code=$(cat <<'PY'
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

key = sys.stdin.readline().strip()
if not key.startswith("sk-") or not key.isascii() or not all(c.isalnum() or c in "-_" for c in key):
    sys.exit("Format de clé DeepSeek inattendu.")

payload = {
    "model": "deepseek-flash",
    "messages": [{"role": "user", "content": "Combien de jours compte une semaine ? Réponds uniquement par le chiffre."}],
    "thinking": {"type": "disabled"},
    "max_tokens": 32,
    "stream": False,
}
request = Request(
    "https://api.deepseek.com/chat/completions",
    data=json.dumps(payload).encode(),
    headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
)
started = time.monotonic()
try:
    with urlopen(request, timeout=20) as response:
        result = json.load(response)
except HTTPError as exc:
    sys.exit(f"DeepSeek a refusé le test (HTTP {exc.code}). Vérifie la clé et le solde.")
except (URLError, TimeoutError, ValueError):
    sys.exit("DeepSeek est inaccessible ou sa réponse est illisible. La clé n’a pas été modifiée.")
try:
    answer = result["choices"][0]["message"]["content"].strip().rstrip(".")
    usage = result.get("usage") or {}
except (KeyError, IndexError, AttributeError, TypeError):
    sys.exit("Réponse inattendue de DeepSeek. La clé n’a pas été modifiée.")
if answer != "7":
    sys.exit("Le test DeepSeek n’a pas donné le résultat attendu. La clé n’a pas été modifiée.")

os.umask(0o077)
secret_dir = Path("/opt/orbe/.deepseek")
secret_dir.mkdir(mode=0o700, exist_ok=True)
secret_dir.chmod(0o700)
with tempfile.NamedTemporaryFile(mode="w", dir=secret_dir, delete=False) as secret:
    secret.write(key + "\n")
os.replace(secret.name, secret_dir / "api-key")
print(f"DeepSeek Flash OK en {time.monotonic() - started:.1f} s, {usage.get('total_tokens', '?')} tokens. Clé enregistrée sur le VPS.", flush=True)

for label, args in [
    ("Qwen local", ["exec", "-T", "ollama", "show", "qwen3:4b"]),
    ("Codex connecté à ChatGPT", ["exec", "-T", "codex", "codex", "login", "status"]),
]:
    try:
        check = subprocess.run(
            ["docker", "compose", *args], cwd="/opt/orbe",
            capture_output=True, timeout=10,
        )
        ok = check.returncode == 0 and (label == "Qwen local" or b"chatgpt" in (check.stdout + check.stderr).lower())
    except (OSError, subprocess.TimeoutExpired):
        ok = False
    print(f"{label} · {'disponible' if ok else 'à vérifier'}")
PY
)

print -r -- "$rajol_deepseek_key" | ssh -o BatchMode=yes -o StrictHostKeyChecking=yes \
  -o IdentitiesOnly=yes -o ForwardAgent=no -i ~/.ssh/orbe_contabo root@169.58.79.155 \
  "python3 -c ${(qq)rajol_test_code}"
unset rajol_deepseek_key
