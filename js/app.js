import { LESSONS, START_ID } from "../data/lessons.js";
import { LISTEN, classifySpeech } from "../data/listen.js";
import { CONFIG } from "../data/config.js";
import { createConversation } from "./engine.js";
import { createSpeechGate, backgroundVolumeFor } from "./brain.js";
import { createThreeTeacher } from "./character-threejs.js";

const EMBEDDED = window.__EMBEDDED__ || null;
const byId = new Map(LESSONS.map((s) => [s.id, s]));

/* ---------- Night / day theme (config switch, auto by time) ---------- */
function isNightAt(date) {
  const h = date.getHours();
  return CONFIG.nightStartHour <= CONFIG.nightEndHour
    ? h >= CONFIG.nightStartHour && h < CONFIG.nightEndHour
    : h >= CONFIG.nightStartHour || h < CONFIG.nightEndHour;
}
function applyTheme() {
  document.body.classList.toggle("night", !!CONFIG.nightMode && isNightAt(new Date()));
}
applyTheme();
setInterval(applyTheme, 60000);

/* ---------- Audio: preload only current + likely next ---------- */
const audioCache = new Map();
function getAudio(step) {
  const src = (EMBEDDED && EMBEDDED.audio[step.id]) || step.audio;
  if (!audioCache.has(src)) {
    const a = new Audio(src);
    a.preload = "auto";
    audioCache.set(src, a);
  }
  return audioCache.get(src);
}
if (CONFIG.salaamFirst) { try { getAudio(byId.get("salaam")).load(); } catch (e) {} }

function preloadNext(step) {
  const ids = [step.next, step.onCorrect, step.onAttempt, step.onSilent]
    .filter(Boolean).slice(0, 2);
  ids.forEach((id) => { const s = byId.get(id); if (s) { try { getAudio(s).load(); } catch (e) {} } });
  // Keep cache small on low-end phones: drop far-away lines.
  if (audioCache.size > 6) {
    for (const key of audioCache.keys()) {
      if (audioCache.size <= 6) break;
      if (!ids.some((id) => byId.get(id) && byId.get(id).audio === key) &&
          key !== step.audio) audioCache.delete(key);
    }
  }
}

/* Update-02 strict gate: while teacher audio plays + 700ms grace
   after, ALL recognition/VAD input is discarded. Listening can
   never interrupt or be triggered by the teacher's own voice. */
const gate = createSpeechGate(700);

/* Very soft background sound: friendly-talk steps only, fades out
   before listening, completely off while listening / dua teaching. */
const bg = { audio: null, timer: null, target: 0 };
function bgAudio() {
  if (!bg.audio) {
    bg.audio = new Audio("audio/bg-soft.mp3");
    bg.audio.loop = true; bg.audio.preload = "auto"; bg.audio.volume = 0;
  }
  return bg.audio;
}
function fadeBackground(target, ms = 900) {
  bg.target = target;
  const a = bgAudio();
  clearInterval(bg.timer);
  if (target > 0) { const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); }
  const from = a.volume, started = Date.now();
  bg.timer = setInterval(() => {
    const u = Math.min(1, (Date.now() - started) / ms);
    a.volume = Math.max(0, Math.min(1, from + (target - from) * u));
    if (u >= 1) {
      clearInterval(bg.timer); bg.timer = null;
      if (target === 0) { try { a.pause(); } catch (e) {} }
    }
  }, 60);
}
function backgroundForStep(step) {
  fadeBackground(backgroundVolumeFor(step, CONFIG));
}
function playAudio(step) {
  return new Promise((resolve, reject) => {
    const audio = getAudio(step);
    try { audio.currentTime = 0; } catch (e) {}
    gate.beginSpeaking();
    backgroundForStep(step);
    let done = false, safety = null;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(safety); gate.endSpeaking(); resolve();
    };
    audio.onended = finish;
    audio.onerror = () => {
      if (step.id === START_ID && !done) {
        done = true; clearTimeout(safety); gate.endSpeaking();
        const e = new Error("audio not ready"); e.name = "NotAllowedError"; reject(e);
      } else finish();
    };
    let played;
    try { played = audio.play(); } catch (err) { gate.endSpeaking(); reject(err); return; }
    if (played && played.then) {
      played.then(() => {
        const secs = audio.duration && isFinite(audio.duration) ? audio.duration + 1.5 : 8;
        safety = setTimeout(finish, secs * 1000);
      }).catch((err) => { gate.endSpeaking(); reject(err); });
    } else safety = setTimeout(finish, 8000);
  });
}

/* ---------- Microphone (update-02) ----------
   One getUserMedia stream for voice-activity, opened once.
   Recognition is started once and kept alive across windows; it
   is NEVER restarted during teacher speech (that was the mobile
   beep / cut-off bug). If Chrome Android forcibly ends it, it is
   restarted only when a listening window actually opens, with
   backoff — so restarts/beeps are as rare as the browser allows.
   Honest limit: Chrome may still force a restart (and its beep);
   a native APK later removes that. While the teacher speaks and
   for 700ms after, every result/VAD tick is discarded by the
   gate. Nothing is saved or logged. Mic stops on hide/close. */
const mic = {
  started: false, blocked: false, recognition: null, stream: null,
  analyser: null, starts: 0, restarts: 0, window: null, vadTimer: null,
  needsRestart: false, restartBackoffMs: 350,
  noiseFloor: 0.012,
};
window.__kidsTest = { mic, isNightAt, CONFIG, gate, bg };

function startRecognition() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition || mic.blocked || document.hidden) return;
  if (mic.recognition) return;
  let rec;
  try { rec = new Recognition(); } catch (e) { return; }
  mic.recognition = rec;
  rec.lang = LISTEN.lang;
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 3;
  rec.onresult = (event) => {
    const w = mic.window;
    // Strict gate: speaking or grace period -> discard everything,
    // including queued/late finals of the teacher's own voice.
    if (!w || !gate.accepts()) return;
    for (let i = event.resultIndex; i < event.results.length; i++) {
      for (let j = 0; j < event.results[i].length; j++) {
        const text = event.results[i][j].transcript || "";
        if (!text.trim()) continue;
        if (text.length > w.heardText.length) w.heardText = text;
        w.lastActivityAt = Date.now();
        if (w.step.listenTarget &&
            classifySpeech(text, w.step.listenTarget) === "correct") w.correct = true;
      }
    }
  };
  rec.onerror = (event) => {
    if (event && (event.error === "not-allowed" || event.error === "service-not-allowed")) {
      mic.blocked = true; // parent denied: teacher-led flow continues
    }
  };
  rec.onend = () => {
    if (mic.recognition === rec) mic.recognition = null;
    mic.needsRestart = true;
    // Restart ONLY inside an open listening window (never while the
    // teacher speaks), with backoff. Otherwise wait quietly until
    // the next window opens — no beep, no cut-off teacher speech.
    if (mic.started && !mic.blocked && !document.hidden && mic.window) {
      mic.restarts++;
      const wait = mic.restartBackoffMs;
      mic.restartBackoffMs = Math.min(2000, mic.restartBackoffMs * 1.6);
      setTimeout(() => { if (mic.window) startRecognition(); }, wait);
    }
  };
  try {
    rec.start(); mic.starts++; mic.needsRestart = false;
    mic.restartBackoffMs = 350;
  } catch (e) { mic.recognition = null; mic.needsRestart = true; }
}

async function startMicStream() {
  if (mic.stream || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  try {
    mic.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const src = ctx.createMediaStreamSource(mic.stream);
    mic.analyser = ctx.createAnalyser();
    mic.analyser.fftSize = 512;
    src.connect(mic.analyser);
    const buf = new Uint8Array(mic.analyser.fftSize);
    mic.vadTimer = setInterval(() => {
      if (!mic.analyser) return;
      mic.analyser.getByteTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
      const rms = Math.sqrt(sum / buf.length);
      if (!mic.window || !gate.accepts()) {
        mic.noiseFloor = mic.noiseFloor * 0.98 + Math.min(rms, 0.05) * 0.02;
        return;
      }
      if (rms > Math.max(0.035, mic.noiseFloor * 3.2)) {
        mic.window.voiceHeard = true;
        mic.window.lastActivityAt = Date.now();
      }
    }, 90);
  } catch (e) { /* VAD unavailable: transcript path still works */ }
}

function startContinuousMic() {
  if (mic.started) return;
  mic.started = true;
  startRecognition();
  startMicStream();
}
function stopContinuousMic() {
  mic.started = false;
  fadeBackground(0, 200);
  if (mic.recognition) { try { mic.recognition.abort(); } catch (e) {} mic.recognition = null; }
  if (mic.vadTimer) { clearInterval(mic.vadTimer); mic.vadTimer = null; }
  if (mic.stream) { mic.stream.getTracks().forEach((t) => t.stop()); mic.stream = null; }
  mic.analyser = null;
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopContinuousMic();
  else if (conversationStarted) startContinuousMic();
});
window.addEventListener("pagehide", stopContinuousMic);

/* One listening window inside the continuous session. Full window
   for silence; an attempt ends it only after the child finishes
   (1.2s of quiet), never interrupting mid-speech. */
function listenFor(step) {
  const timeoutMs = step.listenTimeoutMs || LISTEN.timeoutMs;
  return new Promise((resolve) => {
    fadeBackground(0, 450); // completely off while listening
    document.body.classList.add("listening");
    const openedAt = Date.now();
    // Child speech is accepted only after the grace period; the
    // full listening window runs from that accept moment.
    const acceptFrom = gate.acceptFrom(openedAt);
    const w = { step, openedAt, acceptFrom, heardText: "",
                voiceHeard: false, correct: false, lastActivityAt: 0 };
    mic.window = w;
    // Recognition died earlier (e.g. during teacher speech):
    // restart it now, once, for this window — not repeatedly.
    if (mic.started && !mic.recognition && !mic.blocked) startRecognition();
    const tick = setInterval(() => {
      const now = Date.now();
      const attempted = w.correct || w.voiceHeard || !!w.heardText.trim();
      const childFinished = attempted && w.lastActivityAt &&
        now - w.lastActivityAt >= 1200 && now - acceptFrom >= 900;
      if (childFinished || now - acceptFrom >= timeoutMs) {
        clearInterval(tick);
        if (mic.window === w) mic.window = null;
        document.body.classList.remove("listening");
        // Update-02: mashallah ONLY for a near-complete phrase.
        // Partial / one word / wrong / unclear voice = attempt
        // (re-teach + retry), never praise-and-done.
        let state = "silent";
        if (step.listenTarget) {
          const cls = classifySpeech(w.heardText, step.listenTarget);
          if (w.correct || cls === "correct") state = "correct";
          else if (attempted) state = "attempt";
        } else if (attempted) state = "attempt";
        resolve({ state });
      }
    }, 120);
  });
}

/* ---------- Wire up ---------- */
const character = createThreeTeacher({ onTap: () => handleTap() });
const conversation = createConversation({
  lessons: LESSONS, startId: START_ID, character, playAudio, listenFor,
  cancelListen: () => document.body.classList.remove("listening"),
  onLine: preloadNext, loopScript: CONFIG.loopScript,
});
let conversationStarted = false;
function handleTap() {
  // Stars only; never advances. One parent tap may be needed if the
  // browser blocked autoplay/mic at the very start.
  startContinuousMic();
  conversation.tap();
}
if (CONFIG.showFlowerButton) {
  document.body.classList.add("show-flower");
  const btn = document.createElement("button");
  btn.id = "tapBtn"; btn.type = "button"; btn.setAttribute("aria-label", "");
  btn.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="28" r="17" fill="#ef6fae"/><circle cx="72" cy="44" r="17" fill="#ef6fae"/><circle cx="64" cy="69" r="17" fill="#ef6fae"/><circle cx="36" cy="69" r="17" fill="#ef6fae"/><circle cx="28" cy="44" r="17" fill="#ef6fae"/><circle cx="50" cy="50" r="18" fill="#ffc94d"/></svg>';
  document.body.appendChild(btn);
}
document.addEventListener("pointerdown", handleTap, { passive: true });
document.addEventListener("keydown", handleTap);

function begin() {
  conversationStarted = true;
  startContinuousMic(); // once, for the whole session
  conversation.start(); // salaam first
}
if (CONFIG.salaamFirst) begin();
else setTimeout(begin, 350);
