/* Rajol: show verified Kanban outcomes beside the chat's task links. */
(() => {
  const outcomes = new Map();
  let checking = false;
  const terminal = new Set(['done', 'blocked', 'archived', 'failed', 'timed_out']);

  async function findTask(id) {
    const route = '/api/kanban/tasks/' + encodeURIComponent(id);
    try {
      return (await api(route + _kanbanBoardQuery())).task;
    } catch (error) {
      if (error.status && error.status !== 404) throw error;
      const response = await api('/api/kanban/boards');
      for (const board of response.boards || []) {
        if (!board.slug) continue;
        try {
          const task = (await api(route + '?board=' + encodeURIComponent(board.slug))).task;
          if (task?.id === id) return task;
        } catch (error) {
          if (error.status && error.status !== 404) throw error;
        }
      }
    }
  }

  async function refresh() {
    if (checking || document.hidden) return;
    const chat = document.getElementById('mainChat');
    if (!chat || !chat.getClientRects().length) return;
    const links = Array.from(chat.querySelectorAll('button[data-rajol-task]'));
    const latestLinks = new Map(links.map(link => [link.dataset.rajolTask, link]));
    checking = true;
    try {
      for (const [id, link] of Array.from(latestLinks).slice(-8)) {
        const previous = outcomes.get(id);
        const now = Date.now();
        let state = previous;
        if (!previous || now - previous.checked > (terminal.has(previous.task?.status) ? 60000 : 12000)) {
          try {
            state = {checked: now, task: await findTask(id)};
            outcomes.set(id, state);
          } catch {
            continue;
          }
        }
        const task = state?.task;
        if (task?.id !== id || !terminal.has(task.status) || !link.isConnected) continue;
        let result = link.parentElement.querySelector('[data-rajol-result="' + id + '"]');
        const text = task.status === 'done'
          ? 'Tâche terminée · ' + (task.summary || 'Ouvre la carte pour consulter le résultat.')
          : 'Tâche ' + _kanbanColumnLabel(task.status).toLowerCase() + ' · ' + (task.block_reason || task.summary || 'Ouvre la carte pour voir les détails.');
        if (!result) {
          result = document.createElement('p');
          result.dataset.rajolResult = id;
          result.setAttribute('role', 'status');
          link.after(result);
        }
        if (result.textContent !== text) result.textContent = text;
      }
    } finally {
      checking = false;
    }
  }
  setInterval(refresh, 12000);
  document.addEventListener('visibilitychange', refresh);
})();
