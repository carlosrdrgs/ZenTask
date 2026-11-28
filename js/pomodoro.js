export const POMODORO_MODES = {
  focus: { id: 'focus', label: 'Foco', duration: 25 * 60, isFocus: true },
  short: { id: 'short', label: 'Pausa curta', duration: 5 * 60, isFocus: false },
  long: { id: 'long', label: 'Pausa longa', duration: 15 * 60, isFocus: false },
  demo: { id: 'demo', label: 'Demo 10s', duration: 10, isFocus: true }
};

export function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function createPomodoroEngine({ onTick, onStateChange, onComplete } = {}) {
  let modeId = 'focus';
  let totalMs = POMODORO_MODES.focus.duration * 1000;
  let remainingMs = totalMs;
  let endTimestamp = null;
  let intervalId = null;

  function getSnapshot() {
    const mode = POMODORO_MODES[modeId];
    const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
    const progress = totalMs > 0 ? Math.min(1, Math.max(0, 1 - remainingMs / totalMs)) : 0;
    return {
      mode: mode.id,
      label: mode.label,
      isFocus: mode.isFocus,
      totalSeconds: mode.duration,
      remainingSeconds,
      formatted: formatTime(remainingSeconds),
      progress,
      isRunning: intervalId !== null
    };
  }

  function clearTicker() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
    endTimestamp = null;
  }

  function notifyTick() {
    if (typeof onTick === 'function') {
      onTick(getSnapshot());
    }
  }

  function notifyState() {
    if (typeof onStateChange === 'function') {
      onStateChange(getSnapshot());
    }
  }

  function tick() {
    if (endTimestamp === null) return;
    remainingMs = Math.max(0, endTimestamp - Date.now());
    notifyTick();

    if (remainingMs <= 0) {
      clearTicker();
      const finishedSnapshot = getSnapshot();
      notifyState();
      if (typeof onComplete === 'function') {
        onComplete(finishedSnapshot);
      }
    }
  }

  function setMode(nextModeId) {
    const mode = POMODORO_MODES[nextModeId];
    if (!mode) return;
    clearTicker();
    modeId = mode.id;
    totalMs = mode.duration * 1000;
    remainingMs = totalMs;
    notifyState();
    notifyTick();
  }

  function start() {
    if (intervalId !== null) return false;
    if (remainingMs <= 0) {
      remainingMs = totalMs;
    }
    endTimestamp = Date.now() + remainingMs;
    intervalId = setInterval(tick, 200);
    notifyState();
    notifyTick();
    return true;
  }

  function pause() {
    if (intervalId === null) return false;
    remainingMs = Math.max(0, endTimestamp - Date.now());
    clearTicker();
    notifyState();
    notifyTick();
    return true;
  }

  function toggle() {
    if (intervalId !== null) {
      pause();
      return false;
    }
    start();
    return true;
  }

  function reset() {
    clearTicker();
    remainingMs = totalMs;
    notifyState();
    notifyTick();
  }

  function startFocusSession() {
    const current = POMODORO_MODES[modeId];
    if (!current.isFocus) {
      setMode('focus');
    } else if (remainingMs <= 0) {
      remainingMs = totalMs;
    }
    if (intervalId === null) {
      start();
    }
  }

  return {
    getSnapshot,
    setMode,
    start,
    pause,
    toggle,
    reset,
    startFocusSession
  };
}
