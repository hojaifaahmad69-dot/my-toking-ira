import { LESSONS, START_ID } from "../data/lessons.js";
import { LISTEN, classifySpeech } from "../data/listen.js";
import { CONFIG } from "../data/config.js";
import { createConversation } from "./engine.js";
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

let teacherSpeaking = false;
let lastTeacherLine = "";
function playAudio(step) {
  return new Promise((resolve, reject) => {
    const audio = getAudio(step);
    try { audio.currentTime = 0; } catch (e) {}
    teacherSpeaking = true;
    lastTeacherLine = step.line || "";
    let done = false, safety = null;
    const finish = () => {
      if (done) return;
      done = true; clearTimeout(safety); teacherSpeaking = false; resolve();
    };
    audio.onended = finish;
    audio.onerror = () => {
      if (step.id === START_ID && !done) {
        done = true; clearTimeout(safety); teacherSpeaking = false;
        const e = new Error("audio not ready"); e.name = "NotAllowedError"; reject(e);
      } else finish();
    };
    let played;
    try { played = audio.play(); } catch (err) { teacherSpeaking = false; reject(err); return; }
    if (played && played.then) {
      played.then(() => {
        const secs = audio.duration && isFinite(audio.duration) ? audio.duration + 1.5 : 8;
        safety = setTimeout(finish, secs * 1000);
      }).catch((err) => { teacherSpeaking = false; reject(err); });
    } else safety = setTimeout(finish, 8000);
  });
}

/* ---------- Continuous microphone ----------
   Recognition + mic stream turn ON ONCE at start and stay on for
   the whole open-app session, so there is no recorder-start gap
   after the teacher stops and no repeated mic-on beep. While the
   teacher speaks, everything heard is gated out (her own voice is
   never accepted); only the listening window accepts the child.
   Voice-activity detection counts ANY child speech sound as an
   attempt, even when the transcript is unclear. Nothing is saved
   or logged. Mic stops when the tab hides/closes. If the browser
   forcibly ends recognition, it restarts immediately. */
const mic = {
  started: false, blocked: false, recognition: null, stream: null,
  analyser: null, starts: 0, restarts: 0, window: null, vadTimer: null,
  noiseFloor: 0.012,
};
window.__kidsTest = { mic, isNightAt, CONFIG };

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
    if (!w || teacherSpeaking) return; // gate: teacher's own voice ignored
    for (let i = event.resultIndex; i < event.results.length; i++) {
      for (let j = 0; j < event.results[i].length; j++) {
        const text = event.results[i][j].transcript || "";
        if (!text.trim()) continue;
        // A late final of the teacher's own line arriving just after
        // she stops, with no child voice heard, is not the child.
        if (!w.voiceHeard && Date.now() - w.openedAt < 700 &&
            classifySpeech(text, w.step.listenTarget) !== "silent" &&
            lastTeacherLine.includes(text.trim().slice(0, 12))) continue;
        w.heardText = text.length > w.heardText.length ? text : w.heardText;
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
    if (mic.started && !mic.blocked && !document.hidden) {
      mic.restarts++;
      setTimeout(startRecognition, 60); // immediate, minimal gap
    }
  };
  try { rec.start(); mic.starts++; } catch (e) { mic.recognition = null; }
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
      if (teacherSpeaking || !mic.window) {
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
    document.body.classList.add("listening");
    const w = { step, openedAt: Date.now(), heardText: "", voiceHeard: false,
                correct: false, lastActivityAt: 0 };
    mic.window = w;
    const tick = setInterval(() => {
      const now = Date.now();
      const attempted = w.correct || w.voiceHeard || w.heardText.trim();
      const childFinished = attempted && w.lastActivityAt &&
        now - w.lastActivityAt >= 1200 && now - w.openedAt >= 900;
      if (childFinished || now - w.openedAt >= timeoutMs) {
        clearInterval(tick);
        if (mic.window === w) mic.window = null;
        document.body.classList.remove("listening");
        let state = "silent";
        if (w.correct) state = "correct";
        else if (attempted) {
          state = step.listenTarget &&
            classifySpeech(w.heardText, step.listenTarget) === "correct"
            ? "correct" : "attempt";
        }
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
