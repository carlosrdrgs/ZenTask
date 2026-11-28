const STORAGE_KEY = 'zentask_state_v1';

export const VALID_TAGS = ['Estudos', 'Trabalho', 'Pessoal', 'Urgente'];
export const VALID_PRIORITIES = ['baixa', 'media', 'alta'];

export function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function createInitialTasks() {
  const now = Date.now();
  return [
    {
      id: 'seed-1',
      title: 'Estudar APIs nativas do HTML5',
      emoji: '🎯',
      tag: 'Estudos',
      priority: 'alta',
      completed: false,
      pomodorosDone: 1,
      pomodorosGoal: 3,
      notes: 'Testar Screen Wake Lock, Web Audio, SpeechSynthesis e File API em dispositivos móveis.',
      subtasks: [
        { id: 'sub-1', title: 'Revisar Screen Wake Lock e visibilitychange', completed: true },
        { id: 'sub-2', title: 'Sintetizar tons suaves na Web Audio API', completed: true },
        { id: 'sub-3', title: 'Validar leitura de tarefas em pt-BR', completed: false },
        { id: 'sub-4', title: 'Testar compartilhamento Markdown', completed: false }
      ],
      createdAt: now - 3600000
    },
    {
      id: 'seed-2',
      title: 'Refinar interface Material 3 Expressive',
      emoji: '🎨',
      tag: 'Trabalho',
      priority: 'media',
      completed: false,
      pomodorosDone: 0,
      pomodorosGoal: 2,
      notes: 'Validar dobra inicial em 390x844 e contraste do tema claro lavanda.',
      subtasks: [
        { id: 'sub-5', title: 'Conferir contraste de cards e chips', completed: true },
        { id: 'sub-6', title: 'Testar Modo Zen em tela cheia', completed: false }
      ],
      createdAt: now - 1800000
    },
    {
      id: 'seed-3',
      title: 'Planejar blocos de foco da semana',
      emoji: '🌿',
      tag: 'Pessoal',
      priority: 'baixa',
      completed: false,
      pomodorosDone: 0,
      pomodorosGoal: 1,
      notes: 'Separar metas de leitura e períodos sem notificações.',
      subtasks: [
        { id: 'sub-7', title: 'Listar 3 prioridades da semana', completed: false },
        { id: 'sub-8', title: 'Exportar backup JSON ao final do dia', completed: false }
      ],
      createdAt: now - 900000
    }
  ];
}

function createDefaultState() {
  const tasks = createInitialTasks();
  return {
    theme: 'dark',
    activeTaskId: tasks[0].id,
    tasks,
    preferences: {
      sound: true,
      voice: true,
      vibration: true,
      wakeLock: true
    },
    stats: {
      date: getTodayKey(),
      completedTasks: 0,
      completedPomodoros: 0,
      focusedMinutes: 0
    }
  };
}

function sanitizeSubtask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title ?? '').trim().slice(0, 100);
  if (!title) return null;
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('sub'),
    title,
    completed: Boolean(raw.completed)
  };
}

function sanitizeTask(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const title = String(raw.title ?? '').trim().slice(0, 120);
  if (!title) return null;
  const tag = VALID_TAGS.includes(raw.tag) ? raw.tag : 'Pessoal';
  const priority = VALID_PRIORITIES.includes(raw.priority) ? raw.priority : 'media';
  const goal = Math.min(8, Math.max(1, Number.parseInt(raw.pomodorosGoal, 10) || 1));
  const done = Math.max(0, Number.parseInt(raw.pomodorosDone, 10) || 0);
  const emoji = String(raw.emoji ?? '🎯').trim().slice(0, 4) || '🎯';
  const subtasks = Array.isArray(raw.subtasks)
    ? raw.subtasks.map(sanitizeSubtask).filter(Boolean)
    : [];

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : generateId('task'),
    title,
    emoji,
    tag,
    priority,
    completed: Boolean(raw.completed),
    pomodorosDone: done,
    pomodorosGoal: goal,
    notes: String(raw.notes ?? '').slice(0, 2000),
    subtasks,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now()
  };
}

function normalizeStats(stats) {
  const today = getTodayKey();
  if (!stats || stats.date !== today) {
    return {
      date: today,
      completedTasks: 0,
      completedPomodoros: 0,
      focusedMinutes: 0
    };
  }
  return {
    date: today,
    completedTasks: Math.max(0, Number(stats.completedTasks) || 0),
    completedPomodoros: Math.max(0, Number(stats.completedPomodoros) || 0),
    focusedMinutes: Math.max(0, Number(stats.focusedMinutes) || 0)
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDefaultState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    const tasks = Array.isArray(parsed.tasks)
      ? parsed.tasks.map(sanitizeTask).filter(Boolean)
      : [];
    const activeExists = tasks.some((t) => t.id === parsed.activeTaskId);
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      activeTaskId: activeExists ? parsed.activeTaskId : (tasks.find((t) => !t.completed)?.id ?? null),
      tasks,
      preferences: {
        sound: parsed.preferences?.sound !== false,
        voice: parsed.preferences?.voice !== false,
        vibration: parsed.preferences?.vibration !== false,
        wakeLock: parsed.preferences?.wakeLock !== false
      },
      stats: normalizeStats(parsed.stats)
    };
  } catch {
    return createDefaultState();
  }
}

let state = loadState();
const listeners = new Set();

function persistAndNotify() {
  state.stats = normalizeStats(state.stats);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((listener) => listener(state));
}

export function getState() {
  state.stats = normalizeStats(state.stats);
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  persistAndNotify();
}

export function updatePreference(key, value) {
  if (!(key in state.preferences)) return;
  state.preferences[key] = Boolean(value);
  persistAndNotify();
}

export function setActiveTask(taskId) {
  const exists = state.tasks.some((t) => t.id === taskId);
  state.activeTaskId = exists ? taskId : null;
  persistAndNotify();
}

export function getTaskById(taskId) {
  return state.tasks.find((t) => t.id === taskId) ?? null;
}

export function getActiveTask() {
  return getTaskById(state.activeTaskId);
}

export function addTask(payload) {
  const task = sanitizeTask({
    ...payload,
    id: generateId('task'),
    completed: false,
    pomodorosDone: 0,
    createdAt: Date.now()
  });
  if (!task) return null;
  state.tasks.unshift(task);
  if (!state.activeTaskId) {
    state.activeTaskId = task.id;
  }
  persistAndNotify();
  return task;
}

export function updateTask(taskId, patch) {
  const index = state.tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return null;
  const current = state.tasks[index];
  const updated = sanitizeTask({
    ...current,
    ...patch,
    id: current.id,
    createdAt: current.createdAt
  });
  if (!updated) return null;
  state.tasks[index] = updated;
  persistAndNotify();
  return updated;
}

export function toggleTaskCompleted(taskId) {
  const task = getTaskById(taskId);
  if (!task) return null;
  state.stats = normalizeStats(state.stats);
  task.completed = !task.completed;
  if (task.completed) {
    state.stats.completedTasks += 1;
  } else {
    state.stats.completedTasks = Math.max(0, state.stats.completedTasks - 1);
  }
  persistAndNotify();
  return task;
}

export function deleteTask(taskId) {
  const index = state.tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return null;
  const [removed] = state.tasks.splice(index, 1);
  const wasActive = state.activeTaskId === taskId;
  if (wasActive) {
    state.activeTaskId = state.tasks.find((t) => !t.completed)?.id ?? state.tasks[0]?.id ?? null;
  }
  persistAndNotify();
  return { task: removed, index, wasActive };
}

export function restoreTask(snapshot) {
  if (!snapshot?.task) return;
  const insertAt = Math.min(snapshot.index, state.tasks.length);
  state.tasks.splice(insertAt, 0, snapshot.task);
  if (snapshot.wasActive) {
    state.activeTaskId = snapshot.task.id;
  }
  persistAndNotify();
}

export function addSubtask(taskId, title) {
  const task = getTaskById(taskId);
  const cleanTitle = String(title ?? '').trim().slice(0, 100);
  if (!task || !cleanTitle) return null;
  const sub = { id: generateId('sub'), title: cleanTitle, completed: false };
  task.subtasks.push(sub);
  persistAndNotify();
  return sub;
}

export function toggleSubtask(taskId, subtaskId) {
  const task = getTaskById(taskId);
  if (!task) return null;
  const sub = task.subtasks.find((s) => s.id === subtaskId);
  if (!sub) return null;
  sub.completed = !sub.completed;
  persistAndNotify();
  return sub;
}

export function deleteSubtask(taskId, subtaskId) {
  const task = getTaskById(taskId);
  if (!task) return false;
  const prevLen = task.subtasks.length;
  task.subtasks = task.subtasks.filter((s) => s.id !== subtaskId);
  if (task.subtasks.length === prevLen) return false;
  persistAndNotify();
  return true;
}

export function recordCompletedPomodoro(durationSeconds) {
  state.stats = normalizeStats(state.stats);
  state.stats.completedPomodoros += 1;
  const minutes = Math.max(1, Math.round(durationSeconds / 60));
  state.stats.focusedMinutes += minutes;
  const activeTask = getActiveTask();
  if (activeTask) {
    activeTask.pomodorosDone += 1;
  }
  persistAndNotify();
}

export function exportBackupJson() {
  const payload = {
    app: 'ZenTask',
    version: 1,
    exportedAt: new Date().toISOString(),
    theme: state.theme,
    activeTaskId: state.activeTaskId,
    preferences: state.preferences,
    stats: normalizeStats(state.stats),
    tasks: state.tasks
  };
  return JSON.stringify(payload, null, 2);
}

export function importBackupData(data) {
  const tasks = data.tasks.map(sanitizeTask).filter(Boolean);
  const activeExists = tasks.some((t) => t.id === data.activeTaskId);
  state = {
    theme: data.theme === 'light' ? 'light' : state.theme,
    activeTaskId: activeExists ? data.activeTaskId : (tasks.find((t) => !t.completed)?.id ?? null),
    tasks,
    preferences: {
      sound: data.preferences?.sound ?? state.preferences.sound,
      voice: data.preferences?.voice ?? state.preferences.voice,
      vibration: data.preferences?.vibration ?? state.preferences.vibration,
      wakeLock: data.preferences?.wakeLock ?? state.preferences.wakeLock
    },
    stats: normalizeStats(data.stats)
  };
  persistAndNotify();
  return tasks.length;
}

export function importTasksFromLines(lines) {
  const created = [];
  for (const line of lines) {
    const task = sanitizeTask({
      id: generateId('task'),
      title: line,
      emoji: '📝',
      tag: 'Pessoal',
      priority: 'media',
      pomodorosGoal: 1,
      pomodorosDone: 0,
      completed: false,
      notes: '',
      subtasks: []
    });
    if (task) created.push(task);
  }
  if (created.length > 0) {
    state.tasks = [...created, ...state.tasks];
    if (!state.activeTaskId) {
      state.activeTaskId = created[0].id;
    }
    persistAndNotify();
  }
  return created.length;
}

export function formatTaskForClipboard(task) {
  const status = task.completed ? '[x]' : '[ ]';
  const priorityLabel = { baixa: 'Baixa', media: 'Média', alta: 'Alta' }[task.priority] ?? 'Média';
  const lines = [
    `- ${status} ${task.emoji} **${task.title}**`,
    `  - Categoria: ${task.tag} | Prioridade: ${priorityLabel} | Pomodoros: ${task.pomodorosDone}/${task.pomodorosGoal} 🍅`
  ];
  if (task.notes.trim()) {
    lines.push(`  - Notas: ${task.notes.trim()}`);
  }
  if (task.subtasks.length > 0) {
    lines.push('  - Subtarefas:');
    task.subtasks.forEach((sub) => {
      lines.push(`    - [${sub.completed ? 'x' : ' '}] ${sub.title}`);
    });
  }
  return lines.join('\n');
}

export function buildDailyMarkdownReport() {
  const current = getState();
  const dateFormatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(new Date());

  const completed = current.tasks.filter((t) => t.completed);
  const pending = current.tasks.filter((t) => !t.completed);

  const lines = [
    `# ZenTask — Resumo (${dateFormatted})`,
    '',
    `- Tarefas concluídas hoje: **${current.stats.completedTasks}**`,
    `- Pomodoros finalizados: **${current.stats.completedPomodoros} 🍅**`,
    `- Tempo focado: **${current.stats.focusedMinutes} min**`,
    ''
  ];

  if (completed.length > 0) {
    lines.push('## Concluídas');
    completed.forEach((t) => {
      lines.push(`- [x] ${t.emoji} ${t.title} (${t.pomodorosDone}/${t.pomodorosGoal} 🍅)`);
    });
    lines.push('');
  }

  if (pending.length > 0) {
    lines.push('## Pendentes');
    pending.forEach((t) => {
      lines.push(`- [ ] ${t.emoji} ${t.title} [${t.tag}] (${t.pomodorosDone}/${t.pomodorosGoal} 🍅)`);
    });
  } else {
    lines.push('_Todas as tarefas concluídas!_');
  }

  return lines.join('\n').trim();
}
