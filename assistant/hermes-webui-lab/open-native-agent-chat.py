"""Open the selected Kanban agent in the native Hermes chat."""
import re
import sys
from pathlib import Path

static = Path(sys.argv[1]) / "static"
path = static / "panels.js"
source = path.read_text()
anchor = "    const chatForm = board.querySelector('[data-rajol-chat-form]');"
if "data-rajol-native-chat" not in source:
    if source.count(anchor) != 1:
        raise SystemExit("Expected one Rajol agent chat form")
    source = source.replace(anchor, """    const nativeChat = document.createElement('button');
    nativeChat.type = 'button';
    nativeChat.className = 'btn primary';
    nativeChat.dataset.rajolNativeChat = '';
    nativeChat.textContent = 'Discuter avec ' + agentRoleName(selected) + ' dans Hermes';
    nativeChat.onclick = async () => {
      const profile = roleProfile(selected);
      nativeChat.disabled = true;
      try {
        if ((S.activeProfile || 'default') !== profile) {
          await switchToProfile(profile);
          if ((S.activeProfile || 'default') !== profile) throw new Error('Profil Hermes indisponible.');
        }
        await switchPanel('chat');
        await newSession(false, {project_id:null});
      } catch (error) {
        showToast(error.message || 'Impossible d’ouvrir le chat Hermes.');
      } finally {
        nativeChat.disabled = false;
      }
    };
    board.querySelector('.rajol-agent-chat header').append(nativeChat);
""" + anchor)
    path.write_text(source)
index = static / "index.html"
index.write_text(re.sub(r"rajol=chatfix\d+", "rajol=chatfix8", index.read_text()))
