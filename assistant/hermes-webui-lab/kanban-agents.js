/* Rajol agent overview */
(() => {
  const nativeRender = _kanbanRenderBoard;
  const roles = ['manager', 'chercheur', 'bosseur', 'superviseur'];
  const labels = [['À faire', ['triage','todo','scheduled','ready','planned']],
    ['En cours', ['running','claimed','in_progress','dispatched']],
    ['À valider', ['blocked','review','changes_requested']],
    ['Terminé', ['done','completed']]];
  let selected = null;
  let records = [];
  let profileModels = new Map();
  let knownProfiles = new Set(['default']);
  let loading = false;
  let failed = false;

  function columnFor(status) {
    const index = labels.findIndex(([, states]) => states.includes(status));
    return index < 0 ? 2 : index;
  }

  function draw() {
    const board = $('kanbanBoard');
    if (!board || $('rajolDetailedBoard')?.checked) return;
    board.classList.add('rajol-agent-mode');
    board.classList.remove('rajol-simple-board');
    const allRoles = [...new Set([...roles, ...records.map(row => row.agent)])];
    const roleName = role => role === 'sans responsable' ? 'Sans responsable' : role[0].toUpperCase() + role.slice(1);
    const warning = failed ? '<p>Certains projets sont indisponibles.</p>' : '';
    if (!selected) {
      board.innerHTML = '<h2>Qui travaille ?</h2>' + warning + '<div class="rajol-agent-grid">' + allRoles.map(role => {
        const active = records.filter(row => row.agent === role && columnFor(row.status) === 1);
        const queued = records.filter(row => row.agent === role && columnFor(row.status) === 0);
        const projects = new Set(active.map(row => row.project.slug)).size;
        const activity = loading && !records.length ? 'Chargement…' : failed && !active.length ? 'État indisponible'
          : active.length ? `En cours · ${active.length} tâche${active.length === 1 ? '' : 's'} · ${projects} projet${projects === 1 ? '' : 's'}`
          : queued.length ? `En attente · ${queued.length} tâche${queued.length === 1 ? '' : 's'}` : 'Aucune tâche en cours';
        const profile = role === 'manager' ? 'default' : role;
        return `<div><button type="button" class="rajol-agent-tile" data-rajol-agent="${esc(role)}">
          <strong>${esc(roleName(role))}</strong>
          <span>${esc(profileModels.get(role === 'manager' ? 'default' : role) ||
            (role === 'manager' ? 'Modèle indisponible' : 'Pas de profil dédié'))}</span>
          <span><i class="rajol-activity ${active.length ? 'is-working' : queued.length ? 'is-queued' : ''}"></i>${activity}</span>
        </button><button type="button" class="btn secondary" data-rajol-model="${esc(role)}" ${knownProfiles.has(profile) ? '' : 'disabled title="Profil Hermes indisponible"'}>Changer le modèle</button></div>`;
      }).join('') + '</div>';
      for (const tile of board.querySelectorAll('[data-rajol-agent]')) tile.onclick = () => {
        selected = tile.dataset.rajolAgent;
        draw();
      };
      for (const modelButton of board.querySelectorAll('[data-rajol-model]')) {
        modelButton.onclick = () => pickAgentModel(modelButton.dataset.rajolModel);
      }
      return;
    }
    const tasks = records.filter(row => row.agent === selected);
    const selectedProfile = selected === 'manager' ? 'default' : selected;
    board.innerHTML = `<button type="button" class="btn secondary" data-rajol-back>← Tous les agents</button>
      <button type="button" class="btn secondary" data-rajol-model="${esc(selected)}" ${knownProfiles.has(selectedProfile) ? '' : 'disabled title="Profil Hermes indisponible"'}>Changer le modèle</button>
      <h2>${esc(roleName(selected))}</h2>${warning}<div class="rajol-agent-grid">` + labels.map(([label], index) => {
        const entries = tasks.filter(task => columnFor(task.status) === index);
        return `<section class="rajol-agent-column"><h3>${label} · ${entries.length}</h3>
          ${entries.map((task) => `<button type="button" class="rajol-agent-tile" data-rajol-task-index="${tasks.indexOf(task)}">
            <strong>${esc(_kanbanTaskTitle(task))}</strong></button>`).join('') || '<p>Aucune tâche</p>'}
        </section>`;
      }).join('') + '</div>';
    board.querySelector('[data-rajol-back]').onclick = () => { selected = null; draw(); };
    board.querySelector('[data-rajol-model]')?.addEventListener('click', () => pickAgentModel(selected));
    for (const button of board.querySelectorAll('[data-rajol-task-index]')) button.onclick = async () => {
      const task = tasks[Number(button.dataset.rajolTaskIndex)];
      if ((_kanbanCurrentBoard || 'default') !== task.project.slug) await switchKanbanBoard(task.project.slug);
      await loadKanbanTask(task.id);
    };
  }

  async function pickAgentModel(role) {
    if (document.getElementById('rajolModelPicker')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'rajolModelPicker';
    dialog.setAttribute('aria-labelledby', 'rajolModelPickerTitle');
    const roleLabel = role === 'manager' ? 'Manager' : role[0].toUpperCase() + role.slice(1);
    dialog.innerHTML = `<form method="dialog"><h3 id="rajolModelPickerTitle">Modèle du ${esc(roleLabel)}</h3><label>Modèle<select required disabled></select></label><p role="status">Chargement…</p><footer><button value="cancel">Fermer</button><button type="button" data-save disabled>Enregistrer</button></footer></form>`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    dialog.showModal();
    const select = dialog.querySelector('select');
    const note = dialog.querySelector('[role=status]');
    const save = dialog.querySelector('[data-save]');
    try {
      const catalog = await api(role === 'manager' ? '/api/models' : '/api/models?rajol_role=' + encodeURIComponent(role));
      select.add(new Option('Choisir un modèle', ''));
      for (const group of catalog.groups || []) {
        for (const model of group.models || []) {
          if (!group.provider_id || !model.id) continue;
          const option = new Option(group.provider + ' · ' + (model.label || model.id),
            JSON.stringify({provider:group.provider_id, model:model.id}));
          select.add(option);
          if (model.id === profileModels.get(role === 'manager' ? 'default' : role)) option.selected = true;
        }
      }
      const current = select.value;
      const available = select.options.length > 1;
      note.textContent = !available ? 'Aucun modèle configuré pour cet agent.'
        : select.options.length === 2 ? 'Un seul modèle est disponible. Connecte un autre fournisseur pour avoir plus de choix.'
        : 'Ce choix s’applique aux prochaines tâches de cet agent.';
      select.disabled = !available;
      select.onchange = () => { save.disabled = !select.value || select.value === current; };
      save.onclick = async () => {
        save.disabled = true;
        try {
          const choice = JSON.parse(select.value);
          await api('/api/model/set', {method:'POST', body:JSON.stringify({
            scope:role === 'manager' ? 'main' : 'rajol_' + role, ...choice,
          })});
          dialog.close();
          await refresh();
        } catch (error) {
          note.textContent = error.message || 'Impossible d’enregistrer le modèle.';
          save.disabled = false;
        }
      };
    } catch (error) {
      note.textContent = error.message || 'Catalogue indisponible.';
    }
  }

  async function refresh() {
    if (loading || document.hidden || ! $('kanbanBoard')?.getClientRects().length || $('rajolDetailedBoard')?.checked) return;
    loading = true;
    try {
      const [response, profileData] = await Promise.all([
        api('/api/kanban/boards'),
        api('/api/profiles').catch(() => null),
      ]);
      if (profileData) profileModels = new Map((profileData.profiles || [])
        .filter(profile => typeof profile.model === 'string')
        .map(profile => [profile.name, profile.model]));
      if (profileData) knownProfiles = new Set((profileData.profiles || [])
        .map(profile => profile.name).filter(name => typeof name === 'string'));
      const projects = response.boards || [];
      const results = await Promise.allSettled(projects.map(async project => {
        const data = await api('/api/kanban/board?board=' + encodeURIComponent(project.slug));
        return (data.columns || []).filter(column => column.name !== 'archived').flatMap(column =>
          (column.tasks || []).map(task => ({...task, project, status: task.status || column.name,
            agent: String(task.assignee || 'sans responsable').trim().toLowerCase()})));
      }));
      failed = results.some(result => result.status === 'rejected');
      records = results.flatMap(result => result.status === 'fulfilled' ? result.value : []);
    } catch {
      failed = true;
    } finally {
      loading = false;
      draw();
    }
  }

  _kanbanRenderBoard = function () {
    const board = $('kanbanBoard');
    const simple = !$('rajolDetailedBoard')?.checked;
    $('panelKanban')?.classList.toggle('rajol-agent-sidebar', simple);
    if (!simple) {
      board?.classList.remove('rajol-agent-mode');
      return nativeRender();
    }
    draw();
    refresh();
  };
  setInterval(refresh, 12000);
})();
