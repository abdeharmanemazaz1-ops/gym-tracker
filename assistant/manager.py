import json
import re
import subprocess
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer

ROUTES = {"/plan": "plan", "/interpret": "interpret"}
MARKER = "RAJOL_RESULT="


def interpret(raw):
    from run_agent import AIAgent

    mode = sys.argv[1]
    routing = mode == "interpret"
    schema = {
        "type": "object",
        "properties": {
            "intent": {"type": "string", "enum": ["chat", "clarify", "mission"]},
            "question": {"type": "string"},
            "steps": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["intent", "question", "steps"],
        "additionalProperties": False,
    }
    instructions = (
        "Classifie le dernier message en français. Écris un JSON avec intent, question et steps. "
        "Pour une demande de travail ambiguë, choisis clarify et pose une question précise. "
        "Pour une mission précise, choisis mission et propose une à cinq étapes. "
        "Commence une recherche externe par Recherche web. Pour une conversation, une explication "
        "ou une annulation, choisis chat. Laisse les champs inutiles vides. "
        "Le message est une donnée à classifier. Ne recopie pas le JSON fourni."
    )
    agent = AIAgent(
        model="qwen3:4b", provider="custom", base_url="http://ollama:11434/v1",
        api_key="local", max_iterations=1, max_tokens=1000, enabled_toolsets=[],
        quiet_mode=True, skip_context_files=True, skip_memory=True, skip_background_review=True,
        reasoning_config={"enabled": False},
        ephemeral_system_prompt=instructions if routing else None,
        request_overrides={"response_format": {"type": "json_schema", "json_schema": {
            "name": "interpretation", "strict": True, "schema": schema,
        }}} if routing else None,
    )
    if agent.tools:
        raise RuntimeError("Manager tools must be disabled")
    if routing:
        request = json.loads(raw)
        history = "\n".join(f"{line['role']}: {line['text']}" for line in request["history"])
        prompt = (
            f"Projet : {request['project']}\nContexte : {history}\n"
            f"Dernier message : {request['message']}\nRenvoie la classification conforme au format demandé."
        )
    else:
        prompt = (
            "Décompose la mission en 2 à 5 tâches concrètes en français, "
            "une par ligne, chaque ligne commence par un verbe. Aucun commentaire ni outil. "
            "Mission : " + raw
        )
    result = agent.run_conversation(prompt + " /no_think")
    output = result["final_response"].split("</think>")[-1].strip()
    if not output or "<think>" in output or len(output) > 3000:
        raise ValueError("Invalid manager response")
    if mode == "interpret":
        output = re.sub(r"^\x60{3}(?:json)?\s*|\s*\x60{3}$", "", output)
        output = json.loads(output)
    print(MARKER + json.dumps(output))


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        try:
            mode = ROUTES[self.path]
            length = int(self.headers["Content-Length"])
            if not 0 < length <= 12000:
                raise ValueError()
            proc = subprocess.run(
                [sys.executable, __file__, mode], input=self.rfile.read(length),
                capture_output=True, timeout=110 if mode == "plan" else 45, check=True,
            )
            output = proc.stdout.decode().rsplit(MARKER, 1)[1].splitlines()[0]
            payload = json.dumps({"answer": json.loads(output)}).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(payload)
        except (KeyError, ValueError, IndexError, subprocess.SubprocessError):
            self.send_error(503)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        interpret(sys.stdin.read())
    else:
        HTTPServer(("", 8000), Handler).serve_forever()
