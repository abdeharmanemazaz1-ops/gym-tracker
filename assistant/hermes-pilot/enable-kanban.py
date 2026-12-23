"""Enable the bundled Kanban plugin in this pilot's pinned web build."""

from pathlib import Path
import sys

assets = Path(sys.argv[1]) / "assets"
marker = b"live in-flight count in the status bar.`,defaultEnabled:!1,register("
enabled = marker.replace(b"defaultEnabled:!1", b"defaultEnabled:!0")
matches = [
    path for path in assets.glob("main-*.js")
    if marker in path.read_bytes()
]
if len(matches) != 1:
    raise SystemExit("Kanban bundle changed. Check the pinned Hermes web build.")
bundle = matches[0]
source = bundle.read_bytes()
if source.count(marker) != 1:
    raise SystemExit("Kanban setting is ambiguous.")
bundle.write_bytes(source.replace(marker, enabled, 1))
