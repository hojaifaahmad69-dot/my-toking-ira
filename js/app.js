import { LESSONS, START_ID } from "../data/lessons.js";
import { LISTEN, classifySpeech } from "../data/listen.js";
import { CONFIG } from "../data/config.js";
import { createConversation } from "./engine.js";
import { createSpeechGate, backgroundVolumeFor } from "./brain.js";
import { FUN, createSegmentDetector, createFunPlanner } from "./fun.js";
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
const gate = createSpeechGate(CONFIG.funMode ? 500 : 700);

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
  // update-03 fun mode capture (memory only, discarded after repeat)
  audioCtx: null, processor: null, source: null, streamStarting: false, streamFailed: false, detector: createSegmentDetector(),
  ring: [], ringSamples: 0, segmentChunks: null, funWait: null,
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

function ensureAudioCtx() {
  // Update-04: create/resume INSIDE a tap gesture. A context created
  // before any gesture stays "suspended" on Android Chrome and the
  // ScriptProcessor never fires -> record never started (update-03 bug).
  try {
    if (!mic.audioCtx || mic.audioCtx.state === "closed") {
      mic.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (mic.audioCtx.state === "suspended") mic.audioCtx.resume().catch(() => {});
  } catch (e) {}
  return mic.audioCtx;
}

async function startMicStream() {
  if (mic.stream) {
    // Already have mic: just wake the context + ensure capture attached.
    const ctx = ensureAudioCtx();
    if (ctx && CONFIG.funMode && !mic.processor && mic.source) startFunCapture(ctx, mic.source);
    return;
  }
  if (mic.streamStarting) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  mic.streamStarting = true;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      // noiseSuppression off: it was eating quiet child speech on vivo.
      audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true },
    });
    mic.stream = stream; mic.streamFailed = false;
    stream.getTracks().forEach((t) => { t.onended = () => {
      if (mic.stream === stream) { mic.stream = null; mic.processor = null; mic.source = null; }
    }; });
    const ctx = ensureAudioCtx();
    if (ctx && ctx.state === "suspended") { try { await ctx.resume(); } catch (e) {} }
    const src = ctx.createMediaStreamSource(stream);
    mic.source = src;
    mic.analyser = ctx.createAnalyser();
    mic.analyser.fftSize = 512;
    src.connect(mic.analyser);
    if (CONFIG.funMode && !mic.processor) startFunCapture(ctx, src);
    if (mic.vadTimer) clearInterval(mic.vadTimer);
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
      if (rms > Math.max(0.016, mic.noiseFloor * 2.4)) {
        mic.window.voiceHeard = true;
        mic.window.lastActivityAt = Date.now();
      }
    }, 90);
  } catch (e) {
    // Update-04: do NOT swallow forever. Next tap retries.
    mic.stream = null; mic.streamFailed = true;
  } finally { mic.streamStarting = false; }
}


/* ---------- Update-03 repeat-back FUN mode ----------
   One mic stream, NO SpeechRecognition (no beep/restart), no
   correct/wrong. Child sound is captured in memory only, played
   back pitch-shifted once, then discarded. Never saved/logged/
   uploaded. Mic input is fully gated while the teacher speaks or
   repeats (+500ms grace), so there is no echo loop. */
function startFunCapture(ctx, src) {
  // ScriptProcessor: deprecated but the most reliable capture path
  // on Android Chrome + Capacitor WebView for this simple job.
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  mic.processor = proc;
  const mute = ctx.createGain(); mute.gain.value = 0;
  src.connect(proc); proc.connect(mute); mute.connect(ctx.destination);
  const ringMax = Math.floor(ctx.sampleRate * 0.45); // pre-roll
  proc.onaudioprocess = (e) => {
    if (document.hidden) return;
    const data = e.inputBuffer.getChannelData(0);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    const rms = Math.sqrt(sum / data.length);
    if (!gate.accepts() || !mic.funWait) {
      // Teacher speaking / repeating / grace: discard everything.
      mic.detector.reset(); mic.segmentChunks = null;
      mic.ring = []; mic.ringSamples = 0;
      return;
    }
    const copy = new Float32Array(data);
    mic.ring.push(copy); mic.ringSamples += copy.length;
    while (mic.ringSamples > ringMax && mic.ring.length > 1) {
      mic.ringSamples -= mic.ring.shift().length;
    }
    if (mic.segmentChunks) mic.segmentChunks.push(copy);
    const ev = mic.detector.feed(rms, Date.now());
    if (ev === "start") {
      mic.segmentChunks = mic.ring.slice(); // include pre-roll
      document.body.classList.add("hearing");
    } else if (ev === "end" || ev === "noise") {
      document.body.classList.remove("hearing");
      const chunks = mic.segmentChunks; mic.segmentChunks = null;
      mic.ring = []; mic.ringSamples = 0;
      if (ev === "end" && mic.funWait) {
        const w = mic.funWait; mic.funWait = null; clearTimeout(w.timer);
        w.resolve({ chunks, sampleRate: ctx.sampleRate });
      }
    }
  };
}

function waitForChildSound(timeoutMs) {
  return new Promise((resolve) => {
    fadeBackground(0, 450); // bg completely off while listening
    document.body.classList.add("listening");
    const done = (v) => {
      document.body.classList.remove("listening");
      document.body.classList.remove("hearing");
      resolve(v);
    };
    const timer = setTimeout(() => {
      if (mic.funWait && mic.funWait.timer === timer) mic.funWait = null;
      mic.detector.reset(); mic.segmentChunks = null;
      done(null); // silence
    }, timeoutMs);
    mic.funWait = { timer, resolve: done };
  });
}

async function playRepeat(segment) {
  const ctx = mic.audioCtx;
  if (!ctx || !segment || !segment.chunks || !segment.chunks.length) return;
  const total = segment.chunks.reduce((n, c) => n + c.length, 0);
  if (!total) return;
  const buffer = ctx.createBuffer(1, total, segment.sampleRate);
  const out = buffer.getChannelData(0);
  let off = 0, peak = 0;
  for (const c of segment.chunks) {
    out.set(c, off); off += c.length;
    for (let i = 0; i < c.length; i++) peak = Math.max(peak, Math.abs(c[i]));
  }
  segment.chunks = null; // discard child audio right after copying
  if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) {} }
  fadeBackground(0, 200);
  gate.beginSpeaking();
  character.onEvent("praise");
  character.burstStars(10);
  character.setSpeaking(true);
  await new Promise((resolve) => {
    const srcNode = ctx.createBufferSource();
    srcNode.buffer = buffer;
    srcNode.playbackRate.value = CONFIG.repeatPitch || 1.35; // pitch up = fun
    const gain = ctx.createGain();
    gain.gain.value = peak > 0 ? Math.min(3, 0.9 / peak) : 1;
    srcNode.connect(gain); gain.connect(ctx.destination);
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    srcNode.onended = finish;
    setTimeout(finish, (total / segment.sampleRate) * 1000 + 1500);
    try { srcNode.start(); } catch (e) { finish(); }
  });
  character.setSpeaking(false);
  gate.endSpeaking(); // +500ms grace, no echo loop
}

// Original synthesized fun sounds (no copied audio): pop / chime.
async function playFunSound(kind) {
  const ctx = mic.audioCtx;
  if (!ctx) return;
  if (ctx.state === "suspended") { try { await ctx.resume(); } catch (e) {} }
  gate.beginSpeaking();
  character.onEvent("praise"); character.burstStars(8);
  const notes = kind === "pop" ? [520, 780] : [660, 880, 1100];
  const t0 = ctx.currentTime + 0.02;
  notes.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(f, t0 + i * 0.13);
    o.frequency.exponentialRampToValueAtTime(f * 1.4, t0 + i * 0.13 + 0.11);
    g.gain.setValueAtTime(0.0001, t0 + i * 0.13);
    g.gain.exponentialRampToValueAtTime(0.16, t0 + i * 0.13 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.13 + 0.16);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0 + i * 0.13); o.stop(t0 + i * 0.13 + 0.18);
  });
  await new Promise((r) => setTimeout(r, notes.length * 130 + 220));
  gate.endSpeaking();
}

let tapWaitResolve = null;
async function playStepById(id) {
  const step = byId.get(id);
  if (!step) return;
  character.onEvent(step.event, step);
  if (step.stars) character.burstStars(step.stars);
  preloadNext(step);
  character.setSpeaking(true);
  try { await playAudio(step); }
  catch (err) {
    character.setSpeaking(false);
    if (err && err.name === "NotAllowedError") {
      // Autoplay blocked: one parent tap starts her (stars show).
      await new Promise((r) => { tapWaitResolve = r; });
      character.setSpeaking(true);
      try { await playAudio(step); } catch (e) {}
    }
  }
  character.setSpeaking(false);
  await new Promise((r) => setTimeout(r, step.pauseAfterMs || 350));
}

async function funTeachMoment(item) {
  await playStepById(`${item}-teach`);
  character.onEvent("listen");
  const seg = await waitForChildSound(FUN.teachListenMs);
  const result = planner.onTeachResult(!!seg);
  if (result.action === "praise-repeat") {
    await playRepeat(seg);              // fun repeat of any attempt
    await playStepById(`${item}-praise`); // mashallah
    await playStepById(`${item}-repeat`); // correct line, gently
  } else {
    await playStepById(`${item}-repeat`); // she happily says it herself
  }
}

const planner = createFunPlanner({ startedAt: Date.now() });
let funRunning = false;
async function funLoop() {
  if (funRunning) return;
  funRunning = true;
  // Short friendly opening, then unlimited fun.
  await playStepById("salaam");
  await playStepById("glad");
  await playStepById("fun-learn");
  let silenceCount = 0;
  while (CONFIG.funMode) {
    while (document.hidden) await new Promise((r) => setTimeout(r, 800));
    character.onEvent("listen");
    const seg = await waitForChildSound(FUN.silenceFunMs);
    if (seg) {
      silenceCount = 0;
      const plan = planner.onSound(Date.now());
      await playRepeat(seg);
      if (plan.praise) await playStepById("give-salaam-praise");
      if (plan.action === "repeat-then-teach") await funTeachMoment(plan.item);
    } else {
      silenceCount++;
      const plan = planner.onSilence(Date.now());
      if (plan.action === "teach") await funTeachMoment(plan.item);
      else if (silenceCount % 3 === 0) await playStepById("play-with-me");
      else await playFunSound(silenceCount % 2 ? "chime" : "pop");
    }
  }
  funRunning = false;
}

function startContinuousMic() {
  // Update-04: called on every tap too. Even if already "started",
  // resume the context (gesture!) and retry a failed/missing stream.
  ensureAudioCtx();
  if (!mic.started) {
    mic.started = true;
    if (!CONFIG.funMode) startRecognition(); // fun mode: no recognition, no beep
  }
  startMicStream();
}
function stopContinuousMic() {
  mic.started = false;
  fadeBackground(0, 200);
  if (mic.recognition) { try { mic.recognition.abort(); } catch (e) {} mic.recognition = null; }
  if (mic.vadTimer) { clearInterval(mic.vadTimer); mic.vadTimer = null; }
  if (mic.stream) { mic.stream.getTracks().forEach((t) => t.stop()); mic.stream = null; }
  mic.analyser = null; mic.source = null; mic.streamFailed = false;
  if (mic.processor) { try { mic.processor.disconnect(); } catch (e) {} mic.processor = null; }
  mic.segmentChunks = null; mic.ring = []; mic.ringSamples = 0;
  mic.detector.reset();
  if (mic.funWait) { const w = mic.funWait; mic.funWait = null; clearTimeout(w.timer); w.resolve(null); }
  if (mic.audioCtx && mic.audioCtx.state === "running") mic.audioCtx.suspend().catch(() => {});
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
  // Stars + fun pop only; never required, never advances a lesson.
  // One parent tap may be needed if autoplay/mic was blocked.
  startContinuousMic();
  if (tapWaitResolve) { const r = tapWaitResolve; tapWaitResolve = null; r(); }
  if (CONFIG.funMode) { character.tapFeedback(10); if (!gate.speaking && !mic.segmentChunks) playFunSound("pop"); }
  else conversation.tap();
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
  if (CONFIG.funMode) funLoop(); // salaam, then repeat-back fun
  else conversation.start(); // update-02 behaviour (revert)
}
if (CONFIG.salaamFirst) begin();
else setTimeout(begin, 350);
