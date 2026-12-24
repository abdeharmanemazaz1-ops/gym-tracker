"""Install Rajol's simple Kanban on the pinned Hermes WebUI checkout."""
from pathlib import Path
import sys

static = Path(sys.argv[1]) / "static"
patches = {
    "index.html": [
        ('        <select id="kanbanAssigneeFilter"', '''        <div id="rajolProjectProgress" aria-live="polite"></div>
        <details class="rajol-kanban-options"><summary>Options avancées</summary>
        <label><input id="rajolDetailedBoard" type="checkbox" onchange="_kanbanRenderBoard()"> Vue détaillée</label>
        <select id="kanbanAssigneeFilter"'''),
        ('        <div class="kanban-new-task-row">', '        </details>\n        <div class="kanban-new-task-row">'),
    ],
    "panels.js": [
        ('function _kanbanRenderBoard(){', '''function _rajolSimpleBoard(columns){
  const lanes = [
    {label:'À faire', statuses:['triage','todo','planned','scheduled','ready','backlog']},
    {label:'En cours', statuses:['running','claimed','in_progress']},
    {label:'À valider', statuses:['blocked','review','changes_requested','needs_review']},
    {label:'Terminé', statuses:['done','archived','completed']},
  ];
  const cards = lanes.map(() => []);
  for (const column of columns) {
    const owner = lanes.findIndex(lane => lane.statuses.includes(column.name));
    for (const task of column.tasks || []) cards[owner === -1 ? 2 : owner].push([task, column.name]);
  }
  return lanes.map((lane, index) => `<section class="kanban-column">
    <div class="kanban-column-head"><span>${lane.label}</span><span class="kanban-count">${cards[index].length}</span></div>
    <div class="kanban-column-body">${cards[index].map(([task, status]) => {
      const excerpt = String(task.summary || '').trim().slice(0, 180);
      return `<button type="button" class="kanban-card rajol-task" onclick="loadKanbanTask(${esc(jsArg(task.id))})">
        <strong>${esc(_kanbanTaskTitle(task))}</strong>
        <span>${esc(task.assignee || 'À attribuer')} · ${esc(_kanbanColumnLabel(status))}</span>
        ${excerpt ? `<small>${esc(excerpt)}</small>` : ''}
      </button>`;
    }).join('') || '<div class="kanban-empty">Aucune tâche</div>'}</div>
  </section>`).join('');
}

function _kanbanRenderBoard(){'''),
        ('  if (total === 0) {\n    const unfilteredTotal', '''  const simple = !$('rajolDetailedBoard')?.checked;
  board.classList.toggle('rajol-simple-board', simple);
  const all = (_kanbanBoard.columns || []).filter(column => column.name !== 'archived');
  const tasks = all.reduce((sum, column) => sum + (column.tasks || []).length, 0);
  const done = all.find(column => column.name === 'done')?.tasks?.length || 0;
  if ($('rajolProjectProgress')) $('rajolProjectProgress').textContent =
    tasks ? `${Math.round(100 * done / tasks)} % · ${done}/${tasks} terminées` : 'Aucune tâche dans ce projet';
  if (simple) {
    board.innerHTML = _rajolSimpleBoard(columns);
    return;
  }
  if (total === 0) {
    const unfilteredTotal'''),
    ],
    "style.css": [],
    "ui.js": [],
}

updates = {}
for name, replacements in patches.items():
    path = static / name
    content = path.read_text()
    for before, after in replacements:
        if after in content:
            continue
        if content.count(before) != 1:
            raise SystemExit(f"Unexpected Hermes markup: {name}")
        content = content.replace(before, after, 1)
    if name == "style.css" and "/* Rajol simple Kanban */" not in content:
        content += """
/* Rajol simple Kanban */
#kanbanBoard.rajol-simple-board { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; align-items:start; }
#kanbanBoard.rajol-simple-board .kanban-column { min-width:0; width:auto; }
.rajol-task { display:grid; gap:5px; width:100%; text-align:left; color:inherit; overflow-wrap:anywhere; cursor:pointer; }
.rajol-task span, .rajol-task small { color:var(--muted); }
.rajol-kanban-options summary { cursor:pointer; }
.rajol-kanban-options[open] { display:grid; gap:6px; }
@media (max-width:760px) { #kanbanBoard.rajol-simple-board { grid-template-columns:repeat(2,minmax(0,1fr)); } }
"""
    if name == "ui.js" and "/* Rajol chat task links */" not in content:
        content += r"""
/* Rajol chat task links */
(() => {
  let scheduled = false;
  const decorate = () => {
    scheduled = false;
    for (const body of document.querySelectorAll('.assistant-turn .msg-body, .msg-row[data-role="assistant"] .msg-body')) {
      const ids = new Set(body.textContent.match(/\\bt_[a-f0-9]{8}\\b/g) || []);
      for (const id of ids) {
        if (body.querySelector('[data-rajol-task="' + id + '"]')) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn secondary';
        button.dataset.rajolTask = id;
        button.textContent = 'Voir la tâche';
        button.addEventListener('click', async () => {
          await switchPanel('kanban', {fromRailClick:true});
          await loadKanbanTask(id);
        });
        body.append(button);
      }
    }
  };
  new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(decorate);
  }).observe(document.body, {subtree:true, childList:true, characterData:true});
  decorate();
})();
"""
    updates[path] = content

for path, content in updates.items():
    path.write_text(content)
