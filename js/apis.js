export function createWakeLockController(onStatusChange) {
  let sentinel = null;
  let shouldMaintain = false;

  const isSupported = () => typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  const emitStatus = (active) => {
    if (typeof onStatusChange === 'function') {
      onStatusChange(active);
    }
  };

  async function request(enabled = true) {
    if (!enabled || !isSupported()) {
      shouldMaintain = false;
      await release();
      return false;
    }
    shouldMaintain = true;
    if (sentinel) {
      emitStatus(true);
      return true;
    }
    try {
      sentinel = await navigator.wakeLock.request('screen');
      emitStatus(true);
      sentinel.addEventListener('release', () => {
        sentinel = null;
        emitStatus(false);
      });
      return true;
    } catch {
      sentinel = null;
      emitStatus(false);
      return false;
    }
  }

  async function release() {
    shouldMaintain = false;
    if (!sentinel) {
      emitStatus(false);
      return;
    }
    try {
      await sentinel.release();
    } catch {
    } finally {
      sentinel = null;
      emitStatus(false);
    }
  }

  function bindVisibilityReacquire(canReacquire) {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && shouldMaintain && canReacquire()) {
        request(true);
      }
    });
  }

  return { isSupported, request, release, bindVisibilityReacquire };
}

export const fullscreenApi = {
  isSupported(element) {
    return Boolean(
      element &&
      (element.requestFullscreen || element.webkitRequestFullscreen) &&
      (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true)
    );
  },

  isActive() {
    return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  },

  async toggle(element) {
    if (!this.isSupported(element)) {
      return { ok: false, active: false, reason: 'Modo tela cheia não suportado neste navegador.' };
    }
    try {
      if (this.isActive()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (document.webkitExitFullscreen) {
          await document.webkitExitFullscreen();
        }
        return { ok: true, active: false };
      }
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if (element.webkitRequestFullscreen) {
        await element.webkitRequestFullscreen();
      }
      return { ok: true, active: true };
    } catch {
      return { ok: false, active: this.isActive(), reason: 'Tela cheia bloqueada pelo navegador ou dispositivo.' };
    }
  },

  onChange(callback) {
    const handler = () => callback(this.isActive());
    document.addEventListener('fullscreenchange', handler);
    document.addEventListener('webkitfullscreenchange', handler);
    return () => {
      document.removeEventListener('fullscreenchange', handler);
      document.removeEventListener('webkitfullscreenchange', handler);
    };
  }
};

let audioContext = null;

function getAudioContext() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext) {
    audioContext = new Ctor();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

function scheduleTone(ctx, { freq, start, duration, type = 'sine', gain = 0.14 }) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t0 = ctx.currentTime + start;
  const attack = Math.min(0.018, duration * 0.25);

  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);

  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  osc.connect(amp);
  amp.connect(ctx.destination);

  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

export const soundApi = {
  isSupported() {
    return Boolean(window.AudioContext || window.webkitAudioContext);
  },

  playTaskComplete(enabled = true) {
    if (!enabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone(ctx, { freq: 620, start: 0, duration: 0.08, type: 'sine', gain: 0.12 });
    scheduleTone(ctx, { freq: 930, start: 0.055, duration: 0.14, type: 'triangle', gain: 0.11 });
  },

  playFocusStart(enabled = true) {
    if (!enabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone(ctx, { freq: 440, start: 0, duration: 0.16, type: 'sine', gain: 0.11 });
    scheduleTone(ctx, { freq: 554.37, start: 0.1, duration: 0.18, type: 'sine', gain: 0.11 });
    scheduleTone(ctx, { freq: 659.25, start: 0.2, duration: 0.28, type: 'sine', gain: 0.12 });
  },

  playCycleEnd(enabled = true) {
    if (!enabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    const chordOne = [523.25, 659.25, 783.99];
    const chordTwo = [698.46, 880, 1046.5];

    chordOne.forEach((freq) => {
      scheduleTone(ctx, { freq, start: 0, duration: 0.42, type: 'sine', gain: 0.085 });
    });
    chordTwo.forEach((freq) => {
      scheduleTone(ctx, { freq, start: 0.36, duration: 0.65, type: 'sine', gain: 0.095 });
    });
  }
};

function selectPtBrVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === 'pt-br') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('pt')) ??
    null
  );
}

export const speechApi = {
  isSupported() {
    return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  },

  isSpeaking() {
    return this.isSupported() && window.speechSynthesis.speaking;
  },

  cancel() {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  },

  speak(text, { onStart, onEnd } = {}) {
    if (!this.isSupported() || !text) {
      return false;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'pt-BR';
    utterance.rate = 1.02;
    const voice = selectPtBrVoice();
    if (voice) {
      utterance.voice = voice;
    }
    if (onStart) utterance.onstart = onStart;
    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  },

  speakPendingTasks(tasks, callbacks = {}) {
    const pending = tasks.filter((t) => !t.completed);
    if (pending.length === 0) {
      return this.speak('Você não tem tarefas pendentes. Excelente trabalho!', callbacks);
    }
    const intro = pending.length === 1
      ? 'Você tem 1 tarefa pendente.'
      : `Você tem ${pending.length} tarefas pendentes.`;
    const titles = pending.slice(0, 8).map((t, i) => `${i + 1}: ${t.title}.`).join(' ');
    const suffix = pending.length > 8 ? ` E mais ${pending.length - 8} tarefas na lista.` : '';
    return this.speak(`${intro} ${titles}${suffix}`, callbacks);
  },

  announceCycleEnd(mode, enabled = true) {
    if (!enabled) return false;
    const messages = {
      focus: 'Ciclo de foco concluído! Hora de fazer uma pausa.',
      short: 'Pausa curta finalizada! Pronto para voltar ao foco?',
      long: 'Pausa longa concluída! Vamos retomar suas tarefas.',
      demo: 'Ciclo de demonstração concluído!'
    };
    return this.speak(messages[mode] ?? 'Ciclo finalizado!');
  }
};

export const vibrationApi = {
  isSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  },

  pulseTask(enabled = true) {
    if (!enabled || !this.isSupported()) return false;
    return navigator.vibrate(50);
  },

  pulseCycleEnd(enabled = true) {
    if (!enabled || !this.isSupported()) return false;
    return navigator.vibrate([200, 100, 200]);
  }
};

export const clipboardApi = {
  async copyText(text) {
    if (!text) return false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(area);
      return copied;
    } catch {
      return false;
    }
  }
};

export const shareApi = {
  isSupported() {
    return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  },

  async shareMarkdown({ title, text }) {
    if (this.isSupported()) {
      try {
        await navigator.share({ title, text });
        return { status: 'shared' };
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return { status: 'cancelled' };
        }
      }
    }
    const copied = await clipboardApi.copyText(text);
    return { status: copied ? 'fallback-copied' : 'failed' };
  }
};

export const fileApi = {
  async readImportFile(file) {
    if (!file) {
      return { ok: false, error: 'Nenhum arquivo selecionado.' };
    }
    const name = file.name.toLowerCase();
    let content = '';
    try {
      content = await file.text();
    } catch {
      return { ok: false, error: 'Não foi possível ler o arquivo selecionado.' };
    }

    if (name.endsWith('.json') || file.type === 'application/json') {
      try {
        const parsed = JSON.parse(content);
        const validStructure =
          parsed &&
          typeof parsed === 'object' &&
          Array.isArray(parsed.tasks) &&
          parsed.tasks.every((t) => t && typeof t === 'object' && typeof t.title === 'string' && t.title.trim().length > 0);

        if (!validStructure) {
          return { ok: false, error: 'JSON inválido: estrutura de tarefas incompatível.' };
        }
        return { ok: true, type: 'json', data: parsed };
      } catch {
        return { ok: false, error: 'Arquivo JSON corrompido ou malformado.' };
      }
    }

    if (name.endsWith('.txt') || file.type.startsWith('text/')) {
      const lines = content
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-*•]\s*/, '').trim())
        .filter(Boolean);
      if (lines.length === 0) {
        return { ok: false, error: 'O arquivo .txt está vazio.' };
      }
      return { ok: true, type: 'txt', lines };
    }

    return { ok: false, error: 'Formato não suportado. Use arquivos .json ou .txt.' };
  },

  downloadJsonFile(content, filename) {
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
};
