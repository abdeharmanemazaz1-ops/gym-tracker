"""Make the Rajol Kanban task chat survive board refreshes and send immediately."""
from pathlib import Path
import shutil
import sys

root = Path(sys.argv[1])
panels = root / "static/panels.js"
source = panels.read_text()
index = root / "static/index.html"
index_source = index.read_text()

draw_anchor = """  function draw() {
    const board = $('kanbanBoard');
    if (!board || $('rajolDetailedBoard')?.checked) return;
"""
draw_replacement = """  function draw() {
    const board = $('kanbanBoard');
    if (!board || $('rajolDetailedBoard')?.checked) return;
    const previousInput = board.querySelector('[data-rajol-chat-input]');
    const draft = previousInput ? {
      value: previousInput.value,
      focused: document.activeElement === previousInput,
      start: previousInput.selectionStart,
      end: previousInput.selectionEnd,
    } : null;
"""
capture_block = draw_replacement[len(draw_anchor):]
first_capture = source.find(capture_block)
if first_capture >= 0:
    tail = source[first_capture + len(capture_block):].replace(capture_block, "")
    source = source[:first_capture + len(capture_block)] + tail
if draw_anchor in source and capture_block not in source:
    source = source.replace(draw_anchor, draw_replacement, 1)

form_anchor = """    board.innerHTML += '<section class="rajol-agent-chat" aria-label="Chat avec l’agent"><header><h3>Chat avec l’agent</h3><select data-rajol-chat-task aria-label="Tâche concernée"></select></header><div class="rajol-agent-chat-note" data-rajol-chat-note role="status"></div><div class="rajol-agent-chat-thread" data-rajol-chat-thread aria-live="polite"></div><div data-rajol-chat-approval></div><form data-rajol-chat-form><textarea data-rajol-chat-input rows="2" placeholder="Écris à l’agent…" aria-label="Message à l’agent"></textarea><button type="submit" class="btn primary" data-rajol-chat-send>Envoyer</button></form></section>';
    const chatForm = board.querySelector('[data-rajol-chat-form]');
    chatForm.onsubmit = event => {
      event.preventDefault();
      event.stopPropagation();
      if (typeof chatForm.__chatReadyHandler === 'function') chatForm.__chatReadyHandler(event);
      else board.querySelector('[data-rajol-chat-note]').textContent = 'Le chat se prépare, réessaie dans un instant.';
    };
"""
form_replacement = """    board.innerHTML += '<section class="rajol-agent-chat" aria-label="Chat avec l’agent"><header><h3>Chat avec l’agent</h3><select data-rajol-chat-task aria-label="Tâche concernée"></select></header><div class="rajol-agent-chat-note" data-rajol-chat-note role="status"></div><div class="rajol-agent-chat-thread" data-rajol-chat-thread aria-live="polite"></div><div data-rajol-chat-approval></div><form data-rajol-chat-form><textarea data-rajol-chat-input rows="2" placeholder="Écris à l’agent…" aria-label="Message à l’agent"></textarea><button type="submit" class="btn primary" data-rajol-chat-send>Envoyer</button></form></section>';
    const chatForm = board.querySelector('[data-rajol-chat-form]');
    const chatInput = board.querySelector('[data-rajol-chat-input]');
    if (draft && chatInput) {
      chatInput.value = draft.value;
      if (draft.focused) {
        chatInput.focus({preventScroll:true});
        chatInput.setSelectionRange(draft.start, draft.end);
      }
    }
    chatForm.onsubmit = event => {
      event.preventDefault();
      event.stopPropagation();
      void sendAgentChatMessage(chatForm);
    };
"""
if form_anchor in source:
    source = source.replace(form_anchor, form_replacement, 1)

no_task_start = """      if (!task) {
        const form = panel.querySelector('[data-rajol-chat-form]');
"""
no_task_end = """      const detail = await api('/api/kanban/tasks/' + encodeURIComponent(task.id) + chatBoardQuery(task), {timeoutToast:false});
"""
start = source.find(no_task_start)
end = source.find(no_task_end, start)
if start >= 0 and end >= 0:
    source = source[:start] + "      if (!task) return;\n" + source[end:]

old_handler_start = """      const form = panel.querySelector('[data-rajol-chat-form]');
      form.__chatReadyHandler = async event => {
"""
old_handler_end = """      };
    } catch (error) {
      const note = panel.querySelector('[data-rajol-chat-note]');
"""
start = source.find(old_handler_start)
end = source.find(old_handler_end, start)
if start >= 0 and end >= 0:
    source = source[:start] + "    } catch (error) {\n      const note = panel.querySelector('[data-rajol-chat-note]');\n" + source[end + len(old_handler_end):]

helper_anchor = """  async function refreshAgentChat() {
"""
helper = """  async function sendAgentChatMessage(form) {
    const panel = form.closest('.rajol-agent-chat');
    const input = panel?.querySelector('[data-rajol-chat-input]');
    const send = panel?.querySelector('[data-rajol-chat-send]');
    const note = panel?.querySelector('[data-rajol-chat-note]');
    const role = selected;
    if (!panel || !input || !send || !note || !role || chatBusy) return;
    const text = input.value.trim();
    if (!text) return;
    chatBusy = true;
    send.disabled = true;
    try {
      const selectedTask = records.find(row => row.id === chatTaskId && row.agent === role) || null;
      let current = selectedTask && !isFinishedTask(selectedTask.status) ? selectedTask : null;
      const board = selectedTask?.project?.slug || _kanbanCurrentBoard || 'default';
      if (!current) {
        const firstLine = text.split('\\n')[0].trim();
        const created = await api('/api/kanban/tasks', {method:'POST', body:JSON.stringify({
          board, title:firstLine.slice(0,100) || 'Nouvelle demande à ' + agentRoleName(role),
          body:text, assignee:role === 'manager' ? 'default' : role, status:'ready', created_by:'operator',
        })});
        current = {...created.task, project:{slug:board}, agent:role};
        records.push(current);
        chatTaskId = current.id;
      } else {
        await api('/api/kanban/tasks/' + encodeURIComponent(current.id) + '/comments' + chatBoardQuery(current), {
          method:'POST', body:JSON.stringify({author:'operator', body:text}),
        });
        if (['blocked','todo','triage'].includes(current.status)) {
          await api('/api/kanban/tasks/' + encodeURIComponent(current.id), {
            method:'PATCH', body:JSON.stringify({status:'ready', board:current.project.slug}),
          });
        }
      }
      input.value = '';
      note.textContent = 'Message envoyé à ' + agentRoleName(role) + '.';
      await refresh();
      refreshAgentChat();
    } catch (error) {
      note.textContent = error.message || 'Impossible d’envoyer le message.';
    } finally {
      chatBusy = false;
      const activePanel = $('kanbanBoard')?.querySelector('.rajol-agent-chat');
      if (activePanel) {
        const enabled = knownProfiles.has(roleProfile(selected));
        activePanel.querySelector('[data-rajol-chat-input]').disabled = !enabled;
        activePanel.querySelector('[data-rajol-chat-send]').disabled = !enabled;
        refreshAgentChat();
      }
    }
  }

  async function refreshAgentChat() {
"""
if helper_anchor in source and "async function sendAgentChatMessage(form)" not in source:
    source = source.replace(helper_anchor, helper, 1)

required = ["void sendAgentChatMessage(chatForm)", "async function sendAgentChatMessage(form)", "chatInput.value = draft.value"]
if not all(token in source for token in required):
    raise SystemExit("Kanban chat patch did not match the active WebUI code; no files written")
index_source = index_source.replace("&rajol=chatfix3", "&rajol=chatfix5")
index_source = index_source.replace("&rajol=chatfix4", "&rajol=chatfix5")
# The old WebUI shell can be retained by the browser's service worker even
# after the server bundle is updated. Give the worker URL its own revision so
# browsers fetch a new worker, which then claims clients and refreshes the shell.
index_source = index_source.replace(
    "serviceWorker.register('sw.js?v=__WEBUI_VERSION__')",
    "serviceWorker.register('sw.js?v=__WEBUI_VERSION__&rajol=chatfix5')",
)
backup = root / "static/panels.js.before-chat-send-fix"
if not backup.exists():
    shutil.copy2(panels, backup)
index_backup = root / "static/index.html.before-chat-send-fix"
if not index_backup.exists():
    shutil.copy2(index, index_backup)
panels.write_text(source)
index.write_text(index_source)
print(f"Patched {panels} and {index}")
print(f"Backups {backup} and {index_backup}")
