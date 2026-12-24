"""Preserve the visible Rajol thread during background updates."""
import re
import sys
from pathlib import Path

root = Path(sys.argv[1]) / "static"
path = root / "panels.js"
source = path.read_text()
start = source.index("  async function refreshAgentChat()")
end = source.index("  setInterval(refreshAgentChat", start)
chat = source[start:end]
if "const nextThread" not in chat:
    old = """      thread.replaceChildren();
      approvalBox.replaceChildren();
      if (!task) return;"""
    assert old in chat
    chat = chat.replace(old, """      if (!task) {
        thread.replaceChildren();
        approvalBox.replaceChildren();
        return;
      }""", 1)
    anchor = "      const userAuthors"
    chat = chat.replace(anchor, """      if (!panel.isConnected || task.id !== chatTaskId) return;
      const nextThread = document.createElement('div');
""" + anchor, 1)
    chat = chat.replace("thread.append(", "nextThread.append(")
    chat = chat.replace("!thread.childElementCount", "!nextThread.childElementCount")
    chat = chat.replace("if (!nextThread.childElementCount && detail.task?.result)", "if (detail.task?.result)")
    chat = chat.replace("      thread.scrollTop = thread.scrollHeight;", """      if (thread.innerHTML !== nextThread.innerHTML) {
        const atEnd = thread.scrollHeight - thread.scrollTop - thread.clientHeight < 12;
        const previousScroll = thread.scrollTop;
        thread.replaceChildren(...nextThread.childNodes);
        thread.scrollTop = atEnd ? thread.scrollHeight : previousScroll;
      }""")
    chat = chat.replace("if (!sessionId) return;", "if (!sessionId) { approvalBox.replaceChildren(); return; }")
    chat = chat.replace("if (!pending?.pending) return;", "if (!pending?.pending) { approvalBox.replaceChildren(); return; }")
    chat = chat.replace("approvalBox.append(card);", "if (approvalBox.innerHTML !== card.outerHTML) approvalBox.replaceChildren(card);")
    path.write_text(source[:start] + chat + source[end:])
index = root / "index.html"
html = index.read_text()
index.write_text(re.sub(r"rajol=chatfix\d+", "rajol=chatfix6", html))
