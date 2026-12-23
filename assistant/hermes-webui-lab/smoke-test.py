"""Exercise the isolated WebUI state using a fixed public research topic."""
import http.cookiejar
import json
from pathlib import Path
import subprocess
from urllib.request import HTTPCookieProcessor, Request, build_opener

base = "http://127.0.0.1:8916"
board = "hec-demo"
topic = "compare"
opener = build_opener(HTTPCookieProcessor(http.cookiejar.CookieJar()))


def api(path, payload=None, *, content_type="application/json"):
    if isinstance(payload, dict):
        payload = json.dumps(payload).encode()
    request = Request(base + path, data=payload, headers={"Content-Type": content_type})
    with opener.open(request, timeout=15) as response:
        return json.load(response)


assert api("/api/auth/login", {"password": Path("login").read_text().strip()})["ok"]
session = api("/api/session/new", {"worktree": False})["session"]["session_id"]
boundary = "rajol-fixture-appendix"
body = (
    f'--{boundary}\r\nContent-Disposition: form-data; name="session_id"\r\n\r\n{session}\r\n'
    f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="dossier-fictif.txt"\r\n'
    'Content-Type: text/plain\r\n\r\nPIÈCE FICTIVE — reste dans la copie WebUI.\r\n'
    f'--{boundary}--\r\n'
).encode()
upload = api("/api/upload", body, content_type=f"multipart/form-data; boundary={boundary}")
assert upload
print("Session et pièce jointe fictive acceptées par Hermes WebUI.", flush=True)

api("/api/kanban/boards", {"slug": board, "name": "HEC · Démonstration", "switch": True})
query = f"?board={board}"
task = api("/api/kanban/tasks" + query, {
    "title": "Comparer deux masters en entrepreneuriat",
    "body": "Demande du catalogue public. Le fichier joint est exclu de l’envoi.",
    "assignee": "chercheur",
    "status": "blocked",
})["task"]
assert task["status"] == "blocked"
path = f"/api/kanban/tasks/{task['id']}"
print("Carte du Chercheur visible et bloquée en attente de validation.", flush=True)

# The user authorized this fixed public smoke test. No session text or file
# travels through this command. The service enforces its own budget.
research = subprocess.run(
    ["docker", "compose", "exec", "-T", "web", "node", "-e",
     """
     fetch('http://deepseek:8000/research/' + process.argv[1], {method:'POST'})
       .then(async r=>{if(!r.ok)throw Error('HTTP '+r.status); return r.json()})
       .then(r=>console.log(JSON.stringify(r)))
       .catch(e=>{console.error(e.message);process.exitCode=1})
     """, topic],
    cwd="/opt/orbe", capture_output=True, check=True, text=True, timeout=28,
)
answer = json.loads(research.stdout)["answer"]
assert len(answer) > 40
api(path + "/comments" + query, {"body": answer, "author": "DeepSeek Flash"})
completed = api(path + "/patch" + query, {"status": "done", "summary": answer})["task"]
assert completed["status"] == "done"
assert api(path + query)["task"]["status"] == "done"
print("Résultat DeepSeek enregistré dans la carte, puis carte terminée.", flush=True)
