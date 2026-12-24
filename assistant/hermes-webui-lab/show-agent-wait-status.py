"""Show why a Rajol task cannot answer yet."""
import re
import sys
from pathlib import Path

static = Path(sys.argv[1]) / "static"
path = static / "panels.js"
source = path.read_text()
anchor = "      const nextThread = document.createElement('div');"
if "Le répartiteur attend la fin des tâches préalables" not in source:
    if source.count(anchor) != 1:
        raise SystemExit("Install stabilize-agent-thread.py first")
    source = source.replace(anchor, """      const status = detail.task?.status || task.status;
      const dispatchEvent = [...(detail.events || [])].reverse().find(event =>
        ['claim_rejected', 'owner_admitted', 'blocked', 'status'].includes(event.kind));
      const waitingForParents = dispatchEvent?.kind === 'claim_rejected' &&
        JSON.stringify(dispatchEvent.payload || '').includes('parents_not_done');
      const statusMessage = {
        todo: waitingForParents
          ? 'Message enregistré. Le répartiteur attend la fin des tâches préalables avant de démarrer cet agent.'
          : 'La carte est à faire. Le message reste enregistré sur la carte.',
        ready: 'Carte prête. En attente de démarrage par le répartiteur.',
        running: 'L’agent travaille sur cette carte.',
        blocked: 'Carte bloquée. Consulte la carte pour voir le motif et les actions disponibles.',
      }[status];
      if (statusMessage) note.textContent = statusMessage;
""" + anchor, 1)
    path.write_text(source)
index = static / "index.html"
index.write_text(re.sub(r"rajol=chatfix\d+", "rajol=chatfix7", index.read_text()))
