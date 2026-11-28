const PRIORITY_LABELS = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
const TAG_SHAPES = {
  Estudos: 'shape-clover',
  Trabalho: 'shape-gem',
  Pessoal: 'shape-pebble',
  Urgente: 'shape-burst'
};

function createIcon(name, filled = false) {
  const span = document.createElement('span');
  span.className = filled ? 'material-symbols-rounded is-filled' : 'material-symbols-rounded';
  span.setAttribute('aria-hidden', 'true');
  span.textContent = name;
  return span;
}

export function createUI() {
  const els = {
    metaTheme: document.getElementById('meta-theme-color'),
    btnSpeakTasks: document.getElementById('btn-speak-tasks'),
    btnOpenSummary: document.getElementById('btn-open-summary'),
    btnToggleTheme: document.getElementById('btn-toggle-theme'),
    themeIcon: document.getElementById('theme-icon'),

    heroTimer: document.getElementById('hero-timer'),
    modePills: document.querySelectorAll('.mode-pill'),
    timerPhaseLabel: document.getElementById('timer-phase-label'),
    timerDisplay: document.getElementById('timer-display'),
    timerProgressTrack: document.getElementById('timer-progress-track'),
    timerProgressFill: document.getElementById('timer-progress-fill'),
    focusedTaskPill: document.getElementById('focused-task-pill'),
    focusedTaskText: document.getElementById('focused-task-text'),
    wakelockBadge: document.getElementById('wakelock-badge'),
    btnTimerReset: document.getElementById('btn-timer-reset'),
    btnTimerToggle: document.getElementById('btn-timer-toggle'),
    timerToggleIcon: document.getElementById('timer-toggle-icon'),
    btnZenMode: document.getElementById('btn-zen-mode'),
    zenModeIcon: document.getElementById('zen-mode-icon'),
    zenChecklist: document.getElementById('zen-checklist'),
    zenTaskTitle: document.getElementById('zen-task-title'),
    zenSubtaskProgress: document.getElementById('zen-subtask-progress'),
    zenSubtaskList: document.getElementById('zen-subtask-list'),

    pendingCounter: document.getElementById('pending-counter'),
    btnToggleSearch: document.getElementById('btn-toggle-search'),
    searchBar: document.getElementById('search-bar'),
    searchInput: document.getElementById('search-input'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    filterChips: document.getElementById('filter-chips'),
    taskList: document.getElementById('task-list'),
    emptyState: document.getElementById('empty-state'),
    emptyStateTitle: document.getElementById('empty-state-title'),
    emptyStateSub: document.getElementById('empty-state-sub'),
    fabNewTask: document.getElementById('fab-new-task'),

    sheetBackdrop: document.getElementById('sheet-backdrop'),
    sheetTask: document.getElementById('sheet-task'),
    sheetTaskHeading: document.getElementById('sheet-task-heading'),
    taskForm: document.getElementById('task-form'),
    taskEmojiInput: document.getElementById('task-emoji-input'),
    taskTitleInput: document.getElementById('task-title-input'),
    emojiPresets: document.getElementById('emoji-presets'),
    tagSelector: document.getElementById('tag-selector'),
    prioritySelector: document.getElementById('priority-selector'),
    btnPomoDec: document.getElementById('btn-pomo-dec'),
    btnPomoInc: document.getElementById('btn-pomo-inc'),
    pomoGoalValue: document.getElementById('pomo-goal-value'),
    taskNotesInput: document.getElementById('task-notes-input'),
    sheetSubtaskList: document.getElementById('sheet-subtask-list'),
    subtaskNewInput: document.getElementById('subtask-new-input'),
    btnAddSubtask: document.getElementById('btn-add-subtask'),
    sheetEditExtras: document.getElementById('sheet-edit-extras'),
    btnCopyTask: document.getElementById('btn-copy-task'),
    btnDeleteTask: document.getElementById('btn-delete-task'),
    btnSaveTask: document.getElementById('btn-save-task'),

    sheetSummary: document.getElementById('sheet-summary'),
    metricTasks: document.getElementById('metric-tasks'),
    metricPomodoros: document.getElementById('metric-pomodoros'),
    metricMinutes: document.getElementById('metric-minutes'),
    markdownPreview: document.getElementById('markdown-preview'),
    btnShareSummary: document.getElementById('btn-share-summary'),
    btnCopySummary: document.getElementById('btn-copy-summary'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportFile: document.getElementById('btn-import-file'),
    fileImportInput: document.getElementById('file-import-input'),
    prefSound: document.getElementById('pref-sound'),
    prefVoice: document.getElementById('pref-voice'),
    prefVibration: document.getElementById('pref-vibration'),
    prefWakeLock: document.getElementById('pref-wakelock'),

    snackbar: document.getElementById('snackbar'),
    snackbarMessage: document.getElementById('snackbar-message'),
    snackbarAction: document.getElementById('snackbar-action')
  };

  let snackbarTimer = null;
  let snackbarActionHandler = null;
  let openSheetEl = null;

  const taskSheetState = {
    mode: 'create',
    taskId: null,
    tag: 'Estudos',
    priority: 'media',
    pomodorosGoal: 2,
    draftSubtasks: []
  };

  els.snackbarAction.addEventListener('click', () => {
    const handler = snackbarActionHandler;
    hideSnackbar();
    if (typeof handler === 'function') {
      handler();
    }
  });

  function hideSnackbar() {
    clearTimeout(snackbarTimer);
    snackbarTimer = null;
    snackbarActionHandler = null;
    els.snackbar.hidden = true;
  }

  function showSnackbar(message, { actionLabel = '', onAction = null, duration = 4200 } = {}) {
    clearTimeout(snackbarTimer);
    els.snackbarMessage.textContent = message;
    if (actionLabel && typeof onAction === 'function') {
      els.snackbarAction.textContent = actionLabel;
      els.snackbarAction.hidden = false;
      snackbarActionHandler = onAction;
    } else {
      els.snackbarAction.hidden = true;
      snackbarActionHandler = null;
    }
    els.snackbar.hidden = false;
    snackbarTimer = setTimeout(hideSnackbar, duration);
  }

  function applyTheme(theme) {
    const isLight = theme === 'light';
    document.documentElement.dataset.theme = isLight ? 'light' : 'dark';
    els.metaTheme.content = isLight ? '#EFE1FF' : '#13071D';
    els.themeIcon.textContent = isLight ? 'dark_mode' : 'light_mode';
    els.btnToggleTheme.setAttribute(
      'aria-label',
      isLight ? 'Ativar tema roxo escuro' : 'Ativar tema claro lavanda'
    );
  }

  function renderTimer(snapshot) {
    els.timerDisplay.textContent = snapshot.formatted;
    els.timerPhaseLabel.textContent = snapshot.label;
    els.heroTimer.classList.toggle('is-running', snapshot.isRunning);
    els.heroTimer.classList.toggle('is-break', !snapshot.isFocus);

    const pct = Math.min(100, Math.max(0, snapshot.progress * 100));
    els.timerProgressFill.style.width = `${pct.toFixed(2)}%`;
    els.timerProgressTrack.setAttribute('aria-valuenow', String(Math.round(pct)));

    els.timerToggleIcon.textContent = snapshot.isRunning ? 'pause' : 'play_arrow';
    els.btnTimerToggle.setAttribute(
      'aria-label',
      snapshot.isRunning ? 'Pausar temporizador' : 'Iniciar temporizador'
    );
    els.btnTimerToggle.title = snapshot.isRunning ? 'Pausar' : 'Iniciar';

    els.modePills.forEach((pill) => {
      const active = pill.dataset.mode === snapshot.mode;
      pill.classList.toggle('is-active', active);
      pill.setAttribute('aria-selected', String(active));
    });

    document.title = snapshot.isRunning
      ? `${snapshot.formatted} • ${snapshot.label} — ZenTask`
      : 'ZenTask — Pomodoro & Tarefas';
  }

  function renderFocusedTask(task) {
    if (task) {
      els.focusedTaskText.textContent = `${task.emoji} ${task.title}`;
      els.focusedTaskPill.dataset.taskId = task.id;
    } else {
      els.focusedTaskText.textContent = '🎯 Selecione uma tarefa';
      delete els.focusedTaskPill.dataset.taskId;
    }
    renderZenChecklist(task);
  }

  function renderZenChecklist(task) {
    els.zenSubtaskList.replaceChildren();
    if (!task) {
      els.zenTaskTitle.textContent = 'Nenhuma tarefa vinculada';
      els.zenSubtaskProgress.textContent = '0/0';
      const empty = document.createElement('li');
      empty.className = 'zen-subtask-empty';
      empty.textContent = 'Vincule uma tarefa para acompanhar o checklist no Modo Zen.';
      els.zenSubtaskList.appendChild(empty);
      return;
    }

    els.zenTaskTitle.textContent = `${task.emoji} ${task.title}`;
    const doneCount = task.subtasks.filter((s) => s.completed).length;
    els.zenSubtaskProgress.textContent = `${doneCount}/${task.subtasks.length}`;

    if (task.subtasks.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'zen-subtask-empty';
      empty.textContent = 'Esta tarefa não possui subtarefas cadastradas.';
      els.zenSubtaskList.appendChild(empty);
      return;
    }

    task.subtasks.forEach((sub) => {
      const li = document.createElement('li');
      li.className = sub.completed ? 'zen-subtask-item is-done' : 'zen-subtask-item';
      li.dataset.action = 'zen-toggle-subtask';
      li.dataset.taskId = task.id;
      li.dataset.subtaskId = sub.id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = sub.completed ? 'task-check is-checked' : 'task-check';
      btn.setAttribute('aria-label', sub.completed ? 'Desmarcar subtarefa' : 'Concluir subtarefa');
      btn.appendChild(createIcon('check'));

      const text = document.createElement('span');
      text.textContent = sub.title;

      li.append(btn, text);
      els.zenSubtaskList.appendChild(li);
    });
  }

  function setWakeLockActive(active) {
    els.wakelockBadge.hidden = !active;
  }

  function setZenMode(active) {
    els.heroTimer.classList.toggle('is-zen', active);
    els.zenModeIcon.textContent = active ? 'fullscreen_exit' : 'fullscreen';
    els.btnZenMode.setAttribute('aria-label', active ? 'Sair do Modo Zen' : 'Modo Zen em tela cheia');
    els.zenChecklist.hidden = !active;
  }

  function setSpeakingState(speaking) {
    els.btnSpeakTasks.classList.toggle('is-speaking', speaking);
    const icon = els.btnSpeakTasks.querySelector('.material-symbols-rounded');
    if (icon) {
      icon.textContent = speaking ? 'stop_circle' : 'volume_up';
    }
    els.btnSpeakTasks.setAttribute(
      'aria-label',
      speaking ? 'Parar leitura das tarefas' : 'Ouvir tarefas pendentes'
    );
  }

  function setSearchOpen(open) {
    els.searchBar.hidden = !open;
    els.btnToggleSearch.setAttribute('aria-expanded', String(open));
    if (open) {
      els.searchInput.focus();
    }
  }

  function updateFilterChips(activeFilter) {
    els.filterChips.querySelectorAll('.filter-chip').forEach((chip) => {
      const selected = chip.dataset.filter === activeFilter;
      chip.classList.toggle('is-selected', selected);
      chip.setAttribute('aria-selected', String(selected));
    });
  }

  function renderTasks(state, { filter = 'Todas', searchQuery = '' } = {}) {
    const pendingCount = state.tasks.filter((t) => !t.completed).length;
    els.pendingCounter.textContent =
      pendingCount === 1 ? '1 pendente' : `${pendingCount} pendentes`;

    const query = searchQuery.trim().toLowerCase();
    els.btnClearSearch.hidden = query.length === 0;

    const filtered = state.tasks.filter((task) => {
      if (filter === 'Pendentes' && task.completed) return false;
      if (filter === 'Concluídas' && !task.completed) return false;
      if (['Estudos', 'Trabalho', 'Pessoal', 'Urgente'].includes(filter) && task.tag !== filter) {
        return false;
      }
      if (query) {
        const hay = [
          task.title,
          task.tag,
          task.notes,
          ...task.subtasks.map((s) => s.title)
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    const ordered = [...filtered].sort((a, b) => Number(a.completed) - Number(b.completed));

    els.taskList.replaceChildren();

    if (ordered.length === 0) {
      els.emptyState.hidden = false;
      if (query) {
        els.emptyStateTitle.textContent = 'Nenhum resultado encontrado';
        els.emptyStateSub.textContent = `Nenhuma tarefa corresponde a "${searchQuery.trim()}".`;
      } else if (filter !== 'Todas') {
        els.emptyStateTitle.textContent = `Sem tarefas em ${filter}`;
        els.emptyStateSub.textContent = 'Altere o filtro ou crie uma nova tarefa no botão +.';
      } else {
        els.emptyStateTitle.textContent = 'Lista vazia por enquanto';
        els.emptyStateSub.textContent = 'Toque no botão + para planejar seu próximo bloco de foco.';
      }
      return;
    }

    els.emptyState.hidden = true;
    const fragment = document.createDocumentFragment();

    ordered.forEach((task) => {
      const isFocused = state.activeTaskId === task.id;
      const li = document.createElement('li');
      li.className = 'task-card';
      if (task.completed) li.classList.add('is-completed');
      if (isFocused) li.classList.add('is-focused');
      li.dataset.taskId = task.id;

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = task.completed ? 'task-check is-checked' : 'task-check';
      checkBtn.dataset.action = 'toggle-task';
      checkBtn.setAttribute('aria-label', task.completed ? 'Reabrir tarefa' : 'Concluir tarefa');
      checkBtn.appendChild(createIcon('check'));

      const bodyBtn = document.createElement('button');
      bodyBtn.type = 'button';
      bodyBtn.className = 'task-body';
      bodyBtn.dataset.action = 'open-task';

      const shapeClass = TAG_SHAPES[task.tag] ?? 'shape-pebble';
      const shapeBadge = document.createElement('span');
      shapeBadge.className = `task-shape-badge ${shapeClass}`;
      shapeBadge.dataset.tag = task.tag;
      shapeBadge.setAttribute('aria-hidden', 'true');
      shapeBadge.textContent = task.emoji;

      const copy = document.createElement('div');
      copy.className = 'task-copy';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'task-title';
      titleSpan.textContent = task.title;

      const metaRow = document.createElement('div');
      metaRow.className = 'task-meta-row';

      const tagPill = document.createElement('span');
      tagPill.className = 'tag-pill';
      tagPill.dataset.tag = task.tag;
      tagPill.textContent = task.tag;
      metaRow.appendChild(tagPill);

      const priorityDot = document.createElement('span');
      priorityDot.className = 'priority-dot';
      priorityDot.dataset.priority = task.priority;
      priorityDot.title = `Prioridade ${PRIORITY_LABELS[task.priority] ?? 'Média'}`;
      metaRow.appendChild(priorityDot);

      if (task.subtasks.length > 0) {
        const doneSubs = task.subtasks.filter((s) => s.completed).length;
        const subChip = document.createElement('span');
        subChip.className = 'meta-chip';
        subChip.append(createIcon('checklist'), document.createTextNode(`${doneSubs}/${task.subtasks.length}`));
        metaRow.appendChild(subChip);
      }

      const pomoChip = document.createElement('span');
      pomoChip.className = 'meta-chip';
      pomoChip.textContent = `${task.pomodorosDone}/${task.pomodorosGoal} 🍅`;
      metaRow.appendChild(pomoChip);

      copy.append(titleSpan, metaRow);
      bodyBtn.append(shapeBadge, copy);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'task-play-btn';
      playBtn.dataset.action = 'focus-task';
      playBtn.setAttribute('aria-label', `Focar em ${task.title}`);
      playBtn.title = 'Focar nesta tarefa';
      playBtn.appendChild(createIcon('play_arrow', true));

      li.append(checkBtn, bodyBtn, playBtn);
      fragment.appendChild(li);
    });

    els.taskList.appendChild(fragment);
  }

  function openSheet(sheetEl) {
    if (openSheetEl && openSheetEl !== sheetEl) {
      openSheetEl.classList.remove('is-open');
      openSheetEl.hidden = true;
    }
    openSheetEl = sheetEl;
    els.sheetBackdrop.hidden = false;
    sheetEl.hidden = false;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      els.sheetBackdrop.classList.add('is-open');
      sheetEl.classList.add('is-open');
    });
  }

  function closeAllSheets() {
    if (!openSheetEl) return;
    const closing = openSheetEl;
    openSheetEl = null;
    els.sheetBackdrop.classList.remove('is-open');
    closing.classList.remove('is-open');
    document.body.style.overflow = '';

    setTimeout(() => {
      if (!openSheetEl) {
        els.sheetBackdrop.hidden = true;
      }
      if (openSheetEl !== closing) {
        closing.hidden = true;
      }
    }, 320);
  }

  function isSummarySheetOpen() {
    return openSheetEl === els.sheetSummary;
  }

  function syncTaskSheetControls() {
    els.tagSelector.querySelectorAll('.choice-pill').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.tag === taskSheetState.tag);
    });
    els.prioritySelector.querySelectorAll('.choice-pill').forEach((btn) => {
      btn.classList.toggle('is-selected', btn.dataset.priority === taskSheetState.priority);
    });
    els.pomoGoalValue.textContent = `${taskSheetState.pomodorosGoal} 🍅`;
    els.btnPomoDec.disabled = taskSheetState.pomodorosGoal <= 1;
    els.btnPomoInc.disabled = taskSheetState.pomodorosGoal >= 8;
  }

  function renderSheetSubtasks(subtasks) {
    els.sheetSubtaskList.replaceChildren();
    subtasks.forEach((sub) => {
      const li = document.createElement('li');
      li.className = sub.completed ? 'sheet-subtask-item is-done' : 'sheet-subtask-item';
      li.dataset.subtaskId = sub.id;

      const checkBtn = document.createElement('button');
      checkBtn.type = 'button';
      checkBtn.className = sub.completed ? 'task-check is-checked' : 'task-check';
      checkBtn.dataset.action = 'sheet-toggle-subtask';
      checkBtn.setAttribute('aria-label', sub.completed ? 'Desmarcar subtarefa' : 'Marcar subtarefa');
      checkBtn.appendChild(createIcon('check'));

      const text = document.createElement('span');
      text.className = 'sheet-subtask-text';
      text.textContent = sub.title;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-btn-sm';
      delBtn.dataset.action = 'sheet-delete-subtask';
      delBtn.setAttribute('aria-label', 'Excluir subtarefa');
      delBtn.appendChild(createIcon('close'));

      li.append(checkBtn, text, delBtn);
      els.sheetSubtaskList.appendChild(li);
    });
  }

  function openNewTaskSheet() {
    taskSheetState.mode = 'create';
    taskSheetState.taskId = null;
    taskSheetState.tag = 'Estudos';
    taskSheetState.priority = 'media';
    taskSheetState.pomodorosGoal = 2;
    taskSheetState.draftSubtasks = [];

    els.sheetTaskHeading.textContent = 'Nova tarefa';
    els.taskEmojiInput.value = '🎯';
    els.taskTitleInput.value = '';
    els.taskNotesInput.value = '';
    els.subtaskNewInput.value = '';
    els.sheetEditExtras.hidden = true;
    els.btnSaveTask.textContent = 'Criar tarefa';

    syncTaskSheetControls();
    renderSheetSubtasks(taskSheetState.draftSubtasks);
    openSheet(els.sheetTask);
    setTimeout(() => els.taskTitleInput.focus(), 140);
  }

  function openEditTaskSheet(task) {
    if (!task) return;
    taskSheetState.mode = 'edit';
    taskSheetState.taskId = task.id;
    taskSheetState.tag = task.tag;
    taskSheetState.priority = task.priority;
    taskSheetState.pomodorosGoal = task.pomodorosGoal;
    taskSheetState.draftSubtasks = task.subtasks.map((s) => ({ ...s }));

    els.sheetTaskHeading.textContent = 'Detalhes da tarefa';
    els.taskEmojiInput.value = task.emoji;
    els.taskTitleInput.value = task.title;
    els.taskNotesInput.value = task.notes;
    els.subtaskNewInput.value = '';
    els.sheetEditExtras.hidden = false;
    els.btnSaveTask.textContent = 'Salvar alterações';

    syncTaskSheetControls();
    renderSheetSubtasks(taskSheetState.draftSubtasks);
    openSheet(els.sheetTask);
  }

  function readTaskSheetPayload() {
    return {
      mode: taskSheetState.mode,
      taskId: taskSheetState.taskId,
      emoji: els.taskEmojiInput.value.trim() || '🎯',
      title: els.taskTitleInput.value.trim(),
      tag: taskSheetState.tag,
      priority: taskSheetState.priority,
      pomodorosGoal: taskSheetState.pomodorosGoal,
      notes: els.taskNotesInput.value,
      subtasks: taskSheetState.draftSubtasks
    };
  }

  function updateSummarySheet(state, markdownReport) {
    els.metricTasks.textContent = String(state.stats.completedTasks);
    els.metricPomodoros.textContent = String(state.stats.completedPomodoros);
    els.metricMinutes.textContent = `${state.stats.focusedMinutes}m`;
    els.markdownPreview.textContent = markdownReport;

    els.prefSound.checked = state.preferences.sound;
    els.prefVoice.checked = state.preferences.voice;
    els.prefVibration.checked = state.preferences.vibration;
    els.prefWakeLock.checked = state.preferences.wakeLock;
  }

  function openSummarySheet(state, markdownReport) {
    updateSummarySheet(state, markdownReport);
    openSheet(els.sheetSummary);
  }

  return {
    els,
    taskSheetState,
    showSnackbar,
    hideSnackbar,
    applyTheme,
    renderTimer,
    renderFocusedTask,
    setWakeLockActive,
    setZenMode,
    setSpeakingState,
    setSearchOpen,
    updateFilterChips,
    renderTasks,
    openNewTaskSheet,
    openEditTaskSheet,
    syncTaskSheetControls,
    renderSheetSubtasks,
    readTaskSheetPayload,
    openSummarySheet,
    updateSummarySheet,
    isSummarySheetOpen,
    closeAllSheets
  };
}
