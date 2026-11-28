import {
  getState,
  subscribe,
  setTheme,
  updatePreference,
  setActiveTask,
  getTaskById,
  getActiveTask,
  addTask,
  updateTask,
  toggleTaskCompleted,
  deleteTask,
  restoreTask,
  addSubtask,
  toggleSubtask,
  deleteSubtask,
  recordCompletedPomodoro,
  exportBackupJson,
  importBackupData,
  importTasksFromLines,
  formatTaskForClipboard,
  buildDailyMarkdownReport,
  generateId,
  getTodayKey
} from './store.js';

import {
  createWakeLockController,
  fullscreenApi,
  soundApi,
  speechApi,
  vibrationApi,
  clipboardApi,
  shareApi,
  fileApi
} from './apis.js';

import { createPomodoroEngine } from './pomodoro.js';
import { createUI } from './ui.js';

const ui = createUI();
let activeFilter = 'Todas';
let searchQuery = '';

const wakeLock = createWakeLockController((isActive) => {
  ui.setWakeLockActive(isActive);
});

const pomodoro = createPomodoroEngine({
  onTick(snapshot) {
    ui.renderTimer(snapshot);
  },
  onStateChange(snapshot) {
    ui.renderTimer(snapshot);
    const { preferences } = getState();
    if (snapshot.isRunning) {
      wakeLock.request(preferences.wakeLock);
    } else {
      wakeLock.release();
    }
  },
  onComplete(snapshot) {
    const { preferences } = getState();
    wakeLock.release();
    soundApi.playCycleEnd(preferences.sound);
    vibrationApi.pulseCycleEnd(preferences.vibration);
    speechApi.announceCycleEnd(snapshot.mode, preferences.voice);

    if (snapshot.isFocus) {
      recordCompletedPomodoro(snapshot.totalSeconds);
      ui.showSnackbar('Ciclo de foco concluído! +1 🍅', {
        actionLabel: 'Iniciar pausa',
        onAction: () => {
          pomodoro.setMode('short');
          pomodoro.start();
        },
        duration: 6000
      });
    } else {
      ui.showSnackbar('Pausa concluída! Pronto para voltar?', {
        actionLabel: 'Focar agora',
        onAction: () => {
          pomodoro.setMode('focus');
          pomodoro.start();
          soundApi.playFocusStart(getState().preferences.sound);
        },
        duration: 6000
      });
    }
  }
});

wakeLock.bindVisibilityReacquire(
  () => pomodoro.getSnapshot().isRunning && getState().preferences.wakeLock
);

function renderApp(state = getState()) {
  ui.applyTheme(state.theme);
  ui.renderFocusedTask(getActiveTask());
  ui.renderTasks(state, { filter: activeFilter, searchQuery });
  if (ui.isSummarySheetOpen()) {
    ui.updateSummarySheet(state, buildDailyMarkdownReport());
  }
}

subscribe(renderApp);

ui.els.btnToggleTheme.addEventListener('click', () => {
  const next = getState().theme === 'dark' ? 'light' : 'dark';
  setTheme(next);
});

ui.els.btnSpeakTasks.addEventListener('click', () => {
  if (!speechApi.isSupported()) {
    ui.showSnackbar('Leitura por voz não suportada neste navegador.');
    return;
  }
  if (speechApi.isSpeaking()) {
    speechApi.cancel();
    ui.setSpeakingState(false);
    return;
  }
  const started = speechApi.speakPendingTasks(getState().tasks, {
    onStart: () => ui.setSpeakingState(true),
    onEnd: () => ui.setSpeakingState(false)
  });
  if (!started) {
    ui.showSnackbar('Não foi possível iniciar a leitura por voz.');
  }
});

ui.els.btnOpenSummary.addEventListener('click', () => {
  ui.openSummarySheet(getState(), buildDailyMarkdownReport());
});

ui.els.modePills.forEach((pill) => {
  pill.addEventListener('click', () => {
    pomodoro.setMode(pill.dataset.mode);
  });
});

ui.els.btnTimerToggle.addEventListener('click', () => {
  const running = pomodoro.toggle();
  if (running && pomodoro.getSnapshot().isFocus) {
    soundApi.playFocusStart(getState().preferences.sound);
  }
});

ui.els.btnTimerReset.addEventListener('click', () => {
  pomodoro.reset();
});

ui.els.btnZenMode.addEventListener('click', async () => {
  const result = await fullscreenApi.toggle(ui.els.heroTimer);
  if (!result.ok && result.reason) {
    ui.showSnackbar(result.reason);
  }
});

fullscreenApi.onChange((active) => {
  ui.setZenMode(active);
});

ui.els.focusedTaskPill.addEventListener('click', () => {
  const activeTask = getActiveTask();
  if (activeTask) {
    ui.openEditTaskSheet(activeTask);
  } else {
    ui.els.taskList.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

ui.els.zenSubtaskList.addEventListener('click', (event) => {
  const item = event.target.closest('[data-action="zen-toggle-subtask"]');
  if (!item) return;
  const sub = toggleSubtask(item.dataset.taskId, item.dataset.subtaskId);
  if (sub && sub.completed) {
    const { preferences } = getState();
    soundApi.playTaskComplete(preferences.sound);
    vibrationApi.pulseTask(preferences.vibration);
  }
});

ui.els.btnToggleSearch.addEventListener('click', () => {
  const willOpen = ui.els.searchBar.hidden;
  ui.setSearchOpen(willOpen);
  if (!willOpen && searchQuery) {
    searchQuery = '';
    ui.els.searchInput.value = '';
    renderApp();
  }
});

ui.els.searchInput.addEventListener('input', (event) => {
  searchQuery = event.target.value;
  renderApp();
});

ui.els.btnClearSearch.addEventListener('click', () => {
  searchQuery = '';
  ui.els.searchInput.value = '';
  ui.els.searchInput.focus();
  renderApp();
});

ui.els.filterChips.addEventListener('click', (event) => {
  const chip = event.target.closest('.filter-chip');
  if (!chip) return;
  activeFilter = chip.dataset.filter;
  ui.updateFilterChips(activeFilter);
  renderApp();
});

ui.els.taskList.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  if (!actionEl) return;
  const card = actionEl.closest('.task-card');
  if (!card) return;
  const taskId = card.dataset.taskId;
  const action = actionEl.dataset.action;

  if (action === 'toggle-task') {
    const updated = toggleTaskCompleted(taskId);
    if (updated?.completed) {
      const { preferences } = getState();
      soundApi.playTaskComplete(preferences.sound);
      vibrationApi.pulseTask(preferences.vibration);
    }
    return;
  }

  if (action === 'open-task') {
    const task = getTaskById(taskId);
    if (task) ui.openEditTaskSheet(task);
    return;
  }

  if (action === 'focus-task') {
    const task = getTaskById(taskId);
    if (!task) return;
    setActiveTask(task.id);
    const wasRunning = pomodoro.getSnapshot().isRunning;
    pomodoro.startFocusSession();
    if (!wasRunning) {
      soundApi.playFocusStart(getState().preferences.sound);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    ui.showSnackbar(`Focando em ${task.emoji} ${task.title}`);
  }
});

ui.els.fabNewTask.addEventListener('click', () => {
  ui.openNewTaskSheet();
});

ui.els.sheetBackdrop.addEventListener('click', () => {
  ui.closeAllSheets();
});

document.querySelectorAll('[data-close-sheet]').forEach((btn) => {
  btn.addEventListener('click', () => ui.closeAllSheets());
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    ui.closeAllSheets();
  }
});

ui.els.emojiPresets.addEventListener('click', (event) => {
  const chip = event.target.closest('.emoji-chip');
  if (!chip) return;
  ui.els.taskEmojiInput.value = chip.dataset.emoji;
});

ui.els.tagSelector.addEventListener('click', (event) => {
  const pill = event.target.closest('.choice-pill');
  if (!pill) return;
  ui.taskSheetState.tag = pill.dataset.tag;
  ui.syncTaskSheetControls();
});

ui.els.prioritySelector.addEventListener('click', (event) => {
  const pill = event.target.closest('.choice-pill');
  if (!pill) return;
  ui.taskSheetState.priority = pill.dataset.priority;
  ui.syncTaskSheetControls();
});

ui.els.btnPomoDec.addEventListener('click', () => {
  ui.taskSheetState.pomodorosGoal = Math.max(1, ui.taskSheetState.pomodorosGoal - 1);
  ui.syncTaskSheetControls();
});

ui.els.btnPomoInc.addEventListener('click', () => {
  ui.taskSheetState.pomodorosGoal = Math.min(8, ui.taskSheetState.pomodorosGoal + 1);
  ui.syncTaskSheetControls();
});

function handleAddSubtaskInSheet() {
  const text = ui.els.subtaskNewInput.value.trim();
  if (!text) return;
  ui.els.subtaskNewInput.value = '';

  if (ui.taskSheetState.mode === 'edit' && ui.taskSheetState.taskId) {
    const created = addSubtask(ui.taskSheetState.taskId, text);
    if (created) {
      ui.taskSheetState.draftSubtasks.push({ ...created });
      ui.renderSheetSubtasks(ui.taskSheetState.draftSubtasks);
    }
  } else {
    ui.taskSheetState.draftSubtasks.push({
      id: generateId('sub'),
      title: text,
      completed: false
    });
    ui.renderSheetSubtasks(ui.taskSheetState.draftSubtasks);
  }
  ui.els.subtaskNewInput.focus();
}

ui.els.btnAddSubtask.addEventListener('click', handleAddSubtaskInSheet);

ui.els.subtaskNewInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    handleAddSubtaskInSheet();
  }
});

ui.els.sheetSubtaskList.addEventListener('click', (event) => {
  const actionBtn = event.target.closest('[data-action]');
  if (!actionBtn) return;
  const item = actionBtn.closest('.sheet-subtask-item');
  if (!item) return;
  const subId = item.dataset.subtaskId;
  const action = actionBtn.dataset.action;

  if (action === 'sheet-toggle-subtask') {
    const draft = ui.taskSheetState.draftSubtasks.find((s) => s.id === subId);
    if (!draft) return;
    draft.completed = !draft.completed;
    if (ui.taskSheetState.mode === 'edit' && ui.taskSheetState.taskId) {
      toggleSubtask(ui.taskSheetState.taskId, subId);
    }
    if (draft.completed) {
      const { preferences } = getState();
      soundApi.playTaskComplete(preferences.sound);
      vibrationApi.pulseTask(preferences.vibration);
    }
    ui.renderSheetSubtasks(ui.taskSheetState.draftSubtasks);
    return;
  }

  if (action === 'sheet-delete-subtask') {
    ui.taskSheetState.draftSubtasks = ui.taskSheetState.draftSubtasks.filter((s) => s.id !== subId);
    if (ui.taskSheetState.mode === 'edit' && ui.taskSheetState.taskId) {
      deleteSubtask(ui.taskSheetState.taskId, subId);
    }
    ui.renderSheetSubtasks(ui.taskSheetState.draftSubtasks);
  }
});

ui.els.taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const payload = ui.readTaskSheetPayload();
  if (!payload.title) {
    ui.showSnackbar('Informe um título para a tarefa.');
    ui.els.taskTitleInput.focus();
    return;
  }

  if (payload.mode === 'edit' && payload.taskId) {
    updateTask(payload.taskId, {
      title: payload.title,
      emoji: payload.emoji,
      tag: payload.tag,
      priority: payload.priority,
      pomodorosGoal: payload.pomodorosGoal,
      notes: payload.notes,
      subtasks: payload.subtasks
    });
    ui.closeAllSheets();
    ui.showSnackbar('Tarefa atualizada.');
  } else {
    addTask({
      title: payload.title,
      emoji: payload.emoji,
      tag: payload.tag,
      priority: payload.priority,
      pomodorosGoal: payload.pomodorosGoal,
      notes: payload.notes,
      subtasks: payload.subtasks
    });
    ui.closeAllSheets();
    ui.showSnackbar('Nova tarefa adicionada!');
  }
});

ui.els.btnCopyTask.addEventListener('click', async () => {
  if (!ui.taskSheetState.taskId) return;
  const task = getTaskById(ui.taskSheetState.taskId);
  if (!task) return;
  const copied = await clipboardApi.copyText(formatTaskForClipboard(task));
  ui.showSnackbar(copied ? 'Tarefa copiada para a área de transferência.' : 'Não foi possível copiar.');
});

ui.els.btnDeleteTask.addEventListener('click', () => {
  if (!ui.taskSheetState.taskId) return;
  const snapshot = deleteTask(ui.taskSheetState.taskId);
  ui.closeAllSheets();
  if (!snapshot) return;
  ui.showSnackbar(`"${snapshot.task.title}" excluída.`, {
    actionLabel: 'Desfazer',
    onAction: () => {
      restoreTask(snapshot);
      ui.showSnackbar('Tarefa restaurada.');
    },
    duration: 5500
  });
});

ui.els.btnShareSummary.addEventListener('click', async () => {
  const report = buildDailyMarkdownReport();
  const result = await shareApi.shareMarkdown({
    title: 'ZenTask — Resumo do dia',
    text: report
  });
  if (result.status === 'shared') {
    ui.showSnackbar('Resumo compartilhado!');
  } else if (result.status === 'fallback-copied') {
    ui.showSnackbar('Resumo copiado (compartilhamento nativo indisponível).');
  } else if (result.status === 'failed') {
    ui.showSnackbar('Não foi possível compartilhar ou copiar o resumo.');
  }
});

ui.els.btnCopySummary.addEventListener('click', async () => {
  const copied = await clipboardApi.copyText(buildDailyMarkdownReport());
  ui.showSnackbar(copied ? 'Resumo copiado em Markdown.' : 'Não foi possível copiar o resumo.');
});

ui.els.btnExportJson.addEventListener('click', () => {
  const content = exportBackupJson();
  fileApi.downloadJsonFile(content, `zentask-backup-${getTodayKey()}.json`);
  ui.showSnackbar('Backup .json exportado.');
});

ui.els.btnImportFile.addEventListener('click', () => {
  ui.els.fileImportInput.value = '';
  ui.els.fileImportInput.click();
});

ui.els.fileImportInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  const result = await fileApi.readImportFile(file);
  if (!result.ok) {
    ui.showSnackbar(result.error);
    return;
  }
  if (result.type === 'json') {
    const count = importBackupData(result.data);
    ui.showSnackbar(`Backup restaurado (${count} tarefas).`);
  } else if (result.type === 'txt') {
    const count = importTasksFromLines(result.lines);
    ui.showSnackbar(`${count} tarefas importadas do arquivo .txt.`);
  }
});

ui.els.prefSound.addEventListener('change', (e) => updatePreference('sound', e.target.checked));
ui.els.prefVoice.addEventListener('change', (e) => updatePreference('voice', e.target.checked));
ui.els.prefVibration.addEventListener('change', (e) => updatePreference('vibration', e.target.checked));
ui.els.prefWakeLock.addEventListener('change', (e) => {
  const enabled = e.target.checked;
  updatePreference('wakeLock', enabled);
  if (pomodoro.getSnapshot().isRunning) {
    if (enabled) {
      wakeLock.request(true);
    } else {
      wakeLock.release();
    }
  }
});

renderApp();
ui.renderTimer(pomodoro.getSnapshot());
