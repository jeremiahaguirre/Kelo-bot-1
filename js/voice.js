// Kelo-bot-1 — js/voice.js
// Loaded after pastimes.js. Gives Kelo-1 a spoken voice using the browser's Web Speech API
// (window.speechSynthesis / SpeechSynthesisUtterance) when sound is unmuted and voice is enabled.
// Syncs with keloHuman (js/humanize.js) so his mouth and head-nodding match active speech.

const keloVoice = {
  booted: false,
  speaking: false,
  currentUtterance: null,
  preferredVoice: null,
  lastBubbleRaw: '',
  lastSpokenClean: '',
  lastSpokenAt: 0,
  bubbleTimer: null,
  watchdogTimer: null
};

function keloVoiceSupported() {
  return typeof window !== 'undefined'
    && 'speechSynthesis' in window
    && typeof SpeechSynthesisUtterance !== 'undefined';
}

function keloVoiceCleanText(text) {
  let s = String(text ?? '');
  if (typeof stripCoords === 'function') s = stripCoords(s);
  // Strip pictographic emojis so the speech synthesizer does not read emoji names aloud
  try {
    s = s.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, ' ');
  } catch (e) {}
  return s.replace(/\s+/g, ' ').trim();
}

function keloPickVoice() {
  if (!keloVoiceSupported()) return null;
  if (keloVoice.preferredVoice) return keloVoice.preferredVoice;
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const en = voices.filter(v => /^en\b/i.test(v.lang));
    const pool = en.length ? en : voices;
    keloVoice.preferredVoice = pool.find(v => v.default) || pool[0] || null;
    return keloVoice.preferredVoice;
  } catch (e) {
    return null;
  }
}

function keloShouldSpeakBubble(text) {
  const raw = String(text ?? '');
  if (!raw.trim()) return false;
  // Skip live coding ticks (js/upgrades.js)
  if (/⌨️/.test(raw)) return false;
  const clean = keloVoiceCleanText(raw);
  if (clean.length < 4) return false;
  // Skip rapid progress counters and percentage ticks
  if (/^\s*[\[\(]?\d+\s*\/\s*\d+[\]\)]?/.test(clean)) return false;
  if (/\b(?:step|pass|stage|frame|line|item|chunk|batch)\s+\d+(?:\s*(?:of|\/)\s*\d+)?\b/i.test(clean) && clean.length < 80) return false;
  if (/\b\d{1,3}%\s*(?:done|complete|filled|loaded|progress|ready)\b/i.test(clean)) return false;
  if (/^\s*(?:loading|saving|building|printing|mining|welding|coding|scanning)\b.*\.{3}\s*\d+%?/i.test(clean)) return false;
  return true;
}

function keloVoiceSyncHuman(active) {
  if (typeof keloHuman === 'undefined') return;
  keloHuman.ttsSpeaking = Boolean(active);
  if (active) {
    const nowT = (typeof keloAnim !== 'undefined' && Number.isFinite(keloAnim.lastT)) ? keloAnim.lastT : 0;
    keloHuman.talkStart = nowT;
    keloHuman.ttsDriven = true;
  } else if (keloHuman.ttsDriven) {
    keloHuman.talkUntil = -9;
    keloHuman.ttsDriven = false;
  }
}

function keloVoiceStop() {
  if (keloVoice.bubbleTimer) {
    clearTimeout(keloVoice.bubbleTimer);
    keloVoice.bubbleTimer = null;
  }
  if (keloVoice.watchdogTimer) {
    clearTimeout(keloVoice.watchdogTimer);
    keloVoice.watchdogTimer = null;
  }
  keloVoice.speaking = false;
  keloVoice.currentUtterance = null;
  keloVoiceSyncHuman(false);
  if (keloVoiceSupported()) {
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
}

function keloVoiceMoodParams() {
  let rate = 1.0;
  let pitch = 1.05;
  if (typeof state === 'undefined' || !state) return { rate, pitch };

  const mood = String(state.moodTitle || '').toLowerCase();
  if (/\b(excit\w*|happy|joy\w*|inspir\w*|curious|proud|amaz\w*|wonder\w*|thrill\w*|discover\w*|rested)\b/.test(mood)) {
    rate += 0.04;
    pitch += 0.05;
  } else if (/\b(calm\w*|peace\w*|relax\w*|seren\w*|content|cozy|unwind\w*|quiet|stroll\w*|shore)\b/.test(mood)) {
    rate -= 0.04;
    pitch -= 0.02;
  } else if (/\b(tired|sleep\w*|exhaust\w*|drowsy|foggy|muddled|heavy|collapsed|dozing|hungry|thirsty)\b/.test(mood)) {
    rate -= 0.07;
    pitch -= 0.05;
  } else if (/\b(worried|anxious|nervous|overwhelm\w*|frustrat\w*|stuck)\b/.test(mood)) {
    rate += 0.03;
    pitch += 0.03;
  }

  if (typeof state.calmLevel === 'number' && Number.isFinite(state.calmLevel)) {
    if (state.calmLevel >= 75) {
      rate -= 0.02;
      pitch -= 0.01;
    } else if (state.calmLevel <= 25) {
      rate += 0.03;
      pitch += 0.02;
    }
  }

  if (typeof state.health === 'number' && Number.isFinite(state.health)) {
    if (state.health < 30) {
      rate -= 0.05;
      pitch -= 0.04;
    } else if (state.health >= 85) {
      rate += 0.01;
      pitch += 0.01;
    }
  }

  return {
    rate: Math.round(Math.max(0.88, Math.min(1.12, rate)) * 1000) / 1000,
    pitch: Math.round(Math.max(0.95, Math.min(1.15, pitch)) * 1000) / 1000
  };
}

function keloSpeak(text, opts = {}) {
  if (opts.source !== 'bubble' && keloVoice.bubbleTimer) {
    clearTimeout(keloVoice.bubbleTimer);
    keloVoice.bubbleTimer = null;
  }
  if (!keloVoiceSupported()) return false;
  if (typeof state !== 'undefined' && (state.soundMuted || state.voiceEnabled === false)) return false;

  const clean = keloVoiceCleanText(text);
  if (!clean) return false;

  // Deduplicate identical consecutive lines spoken within a short window (e.g. Talk reply + speechBubble)
  const now = Date.now();
  if (!opts.force && clean === keloVoice.lastSpokenClean && (now - keloVoice.lastSpokenAt) < 3000) {
    return false;
  }
  keloVoice.lastSpokenClean = clean;
  keloVoice.lastSpokenAt = now;

  if (opts.interrupt !== false) {
    if (keloVoice.watchdogTimer) {
      clearTimeout(keloVoice.watchdogTimer);
      keloVoice.watchdogTimer = null;
    }
    try { window.speechSynthesis.cancel(); } catch (e) {}
    keloVoice.speaking = false;
    keloVoice.currentUtterance = null;
    keloVoiceSyncHuman(false);
  }

  const moodParams = keloVoiceMoodParams();
  const utter = new SpeechSynthesisUtterance(clean);
  utter.rate = typeof opts.rate === 'number' ? opts.rate : moodParams.rate;
  utter.pitch = typeof opts.pitch === 'number' ? opts.pitch : moodParams.pitch;
  utter.volume = typeof opts.volume === 'number' ? opts.volume : 0.9;
  const voice = keloPickVoice();
  if (voice) utter.voice = voice;

  const finish = () => {
    if (keloVoice.currentUtterance === utter) {
      if (keloVoice.watchdogTimer) {
        clearTimeout(keloVoice.watchdogTimer);
        keloVoice.watchdogTimer = null;
      }
      keloVoice.currentUtterance = null;
      keloVoice.speaking = false;
      keloVoiceSyncHuman(false);
    }
  };

  utter.onstart = () => {
    if (opts.interrupt === false) {
      keloVoice.currentUtterance = utter;
    } else if (keloVoice.currentUtterance !== utter) {
      return;
    }
    if (keloVoice.watchdogTimer) {
      clearTimeout(keloVoice.watchdogTimer);
      keloVoice.watchdogTimer = null;
    }
    keloVoice.speaking = true;
    keloVoiceSyncHuman(true);
    const maxMs = Math.max(8000, Math.min(45000, (clean.length * 110) / Math.max(0.5, utter.rate) + 3000));
    keloVoice.watchdogTimer = setTimeout(() => {
      if (keloVoice.currentUtterance === utter) finish();
    }, maxMs);
    if (typeof opts.onstart === 'function') opts.onstart(utter);
  };

  utter.onend = () => {
    finish();
    if (typeof opts.onend === 'function') opts.onend(utter);
  };

  utter.onerror = () => {
    finish();
    if (typeof opts.onerror === 'function') opts.onerror(utter);
  };

  if (opts.interrupt !== false) {
    keloVoice.currentUtterance = utter;
  }
  try {
    window.speechSynthesis.speak(utter);
    return true;
  } catch (e) {
    finish();
    return false;
  }
}

function keloSpeakBubble(text) {
  const raw = String(text ?? '');
  if (!keloVoice.booted) {
    keloVoice.booted = true;
    keloVoice.lastBubbleRaw = raw;
    return;
  }
  if (raw === keloVoice.lastBubbleRaw) return;
  keloVoice.lastBubbleRaw = raw;

  if (keloVoice.bubbleTimer) {
    clearTimeout(keloVoice.bubbleTimer);
    keloVoice.bubbleTimer = null;
  }
  if (!keloShouldSpeakBubble(raw)) return;
  if (typeof state !== 'undefined' && (state.soundMuted || state.voiceEnabled === false)) return;

  keloVoice.bubbleTimer = setTimeout(() => {
    keloVoice.bubbleTimer = null;
    if (typeof state !== 'undefined' && (state.soundMuted || state.voiceEnabled === false)) return;
    keloSpeak(raw, { source: 'bubble' });
  }, 450);
}

function setVoiceEnabled(enabled) {
  if (typeof state !== 'undefined') state.voiceEnabled = Boolean(enabled);
  if (typeof state !== 'undefined' && !state.voiceEnabled) keloVoiceStop();
  renderVoiceToggle();
  if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
}

function renderVoiceToggle() {
  const btn = document.getElementById('btnVoiceToggle');
  if (!btn) return;
  const enabled = typeof state === 'undefined' ? true : state.voiceEnabled !== false;
  const muted = typeof state !== 'undefined' && Boolean(state.soundMuted);
  btn.textContent = enabled ? 'Voice on' : 'Voice off';
  btn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
  btn.title = muted
    ? 'Switch Kelo-1\'s spoken voice on or off (sound is currently muted)'
    : 'Switch Kelo-1\'s spoken voice on or off';
}

if (keloVoiceSupported() && typeof window.speechSynthesis.addEventListener === 'function') {
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    keloVoice.preferredVoice = null;
    keloPickVoice();
  });
}

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    renderVoiceToggle();
    document.getElementById('btnVoiceToggle')?.addEventListener('click', () => {
      const currentlyEnabled = typeof state === 'undefined' ? true : state.voiceEnabled !== false;
      setVoiceEnabled(!currentlyEnabled);
    });
  }, 0);
});

window.addEventListener('pagehide', keloVoiceStop);
