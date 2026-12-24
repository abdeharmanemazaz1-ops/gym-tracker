"""Install the Rajol model picker for Manager, Chercheur, Bosseur and Superviseur."""
from pathlib import Path
import shutil
import sys

root = Path(sys.argv[1])
routes = root / "api/routes.py"
panels = root / "static/panels.js"
styles = root / "static/style.css"
updated = routes.read_text()

model_catalog = '''    if parsed.path == "/api/models":
        rajol_role = parse_qs(parsed.query or "").get("rajol_role", [None])[0]
        if rajol_role in ("chercheur", "bosseur", "superviseur"):
            from api.auth import ensure_trusted_auth_session
            from api.profiles import profile_scope_for_detached_worker
            auth = ensure_trusted_auth_session(handler)
            if not auth or getattr(handler, "_trusted_auth_session_rejected", False):
                return bad(handler, "Authentication required", status=401)
            if auth.get("bound_profile") not in (None, "", "default", rajol_role):
                return bad(handler, "Profile access denied", status=403)
            with profile_scope_for_detached_worker(rajol_role, purpose="Rajol model picker"):
                return j(handler, get_available_models())
'''
anchor = '    if parsed.path == "/api/models":\n'
if model_catalog.strip() not in updated:
    if updated.count(anchor) != 1:
        raise SystemExit("Unsupported Hermes WebUI model route")
    updated = updated.replace(anchor, model_catalog, 1)

model_set = '''        if isinstance(scope, str) and scope.startswith("rajol_"):
            from api.auth import ensure_trusted_auth_session
            from api.profiles import profile_scope_for_detached_worker
            auth = ensure_trusted_auth_session(handler)
            if not auth or getattr(handler, "_trusted_auth_session_rejected", False):
                return bad(handler, "Authentication required", status=401)
            role = scope.removeprefix("rajol_")
            if role not in ("chercheur", "bosseur", "superviseur"):
                return bad(handler, "Unknown Rajol role", status=400)
            if auth.get("bound_profile") not in (None, "", "default", role):
                return bad(handler, "Profile access denied", status=403)
            try:
                with profile_scope_for_detached_worker(role, purpose="Rajol model picker"):
                    catalog = get_available_models()
                    if not any(group.get("provider_id") == provider and
                               any(option.get("id") == model for option in group.get("models", []))
                               for group in catalog.get("groups", [])):
                        return bad(handler, "Model unavailable for Rajol role", status=400)
                    return j(handler, set_hermes_default_model(model, provider=provider))
            except ValueError as exc:
                return bad(handler, str(exc), status=400)
'''
anchor = '        if scope == "auxiliary":\n'
if model_set.strip() not in updated:
    if updated.count(anchor) != 1:
        raise SystemExit("Unsupported Hermes WebUI model setter")
    updated = updated.replace(anchor, model_set + anchor, 1)
compile(updated, str(routes), "exec")

panel_source = panels.read_text()
marker = "/* Rajol agent overview */"
if panel_source.count(marker) != 1:
    raise SystemExit("Missing Rajol agent overview")
style_source = styles.read_text()
style_marker = "/* Rajol per-agent model picker */"
model_styles = (root.parent / "kanban-agents.css").read_text()
if model_styles.count(style_marker) != 1:
    raise SystemExit("Missing Rajol model picker styles")
model_styles = model_styles[model_styles.index(style_marker):]

for path in (routes, panels, styles):
    backup = root.parent / (path.name + ".before-rajol-model-picker")
    if not backup.exists():
        shutil.copy2(path, backup)
routes.write_text(updated)
panels.write_text(panel_source.split(marker)[0] + (root.parent / "kanban-agents.js").read_text())
if style_marker not in style_source:
    styles.write_text(style_source.rstrip() + "\n\n" + model_styles.lstrip())
