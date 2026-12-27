import { LESSONS, START_ID } from "../data/lessons.js";
import { LISTEN, classifySpeech } from "../data/listen.js";
import { CONFIG } from "../data/config.js";
import { createConversation } from "./engine.js";
import { createThreeTeacher } from "./character-threejs.js";

// Single-file build embeds audio + background as data URIs.
const EMBEDDED = window.__EMBEDDED__ || null;


let currentAudio = null;
// salaamFirst switch: preload salaam so it is first audible line.
const salaamAudio = new Audio((EMBEDDED && EMBEDDED.audio.salaam) || "audio/salaam.mp3");
if (CONFIG.salaamFirst) { salaamAudio.preload = "auto"; try { salaamAudio.load(); } catch (err) {} }

function playAudio(step) {
  return new Promise((resolve, reject) => {
    const src = (EMBEDDED && EMBEDDED.audio[step.id]) || step.audio;
    const audio = step.id === "salaam" ? salaamAudio : new Audio(src);
    try { audio.currentTime = 0; } catch (err) {}
    audio.preload = "auto";
    currentAudio = audio;
    let done = false;
    let safety = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(safety);
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onended = finish;
    audio.onerror = () => {
      if (CONFIG.salaamFirst && step.id === "salaam" && !done) {
        done = true; clearTimeout(safety);
        const e = new Error("salaam audio not ready"); e.name = "NotAllowedError"; reject(e);
      } else finish();
    };
    let played;
    try {
      played = audio.play();
    } catch (err) {
      reject(err);
      return;
    }
    if (played && played.then) {
      played
        .then(() => {
          const secs =
            audio.duration && isFinite(audio.duration) ? audio.duration + 1.5 : 8;
          safety = setTimeout(finish, secs * 1000);
        })
        .catch(reject);
    } else {
      safety = setTimeout(finish, 8000);
    }
  });
}


// Listening: Web Speech API, bn-BD. Transcript checked in memory only;
// never saved, sent, or logged by our code. NO tap fallback/advance:
// she listens the full capped window (small dot pulses), transient errors
// retry, permission/service blocks simply wait, and the brain then
// prompts/reteaches/moves on by itself. Progress is never gated.
let activeRecognition = null;
let cancelActiveListen = null;

function listenFor(step) {
  const timeoutMs = (step && step.listenTimeoutMs) || LISTEN.timeoutMs;
  return new Promise((resolve) => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const deadline = Date.now() + timeoutMs;
    let done = false;
    let blocked = false; // permission/service block: retrying is pointless
    let retryTimer = null;
    document.body.classList.add("listening");

    let bestText = "";
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(retryTimer);
      document.body.classList.remove("listening");
      if (cancelActiveListen === cancel) cancelActiveListen = null;
      if (activeRecognition) {
        try { activeRecognition.abort(); } catch (err) {}
        activeRecognition = null;
      }
      resolve({ state: classifySpeech(bestText, step && step.listenTarget) });
    };
    const cancel = () => finish();
    cancelActiveListen = cancel;
    // Full capped window: only this timer or a correct answer ends it.
    const timer = setTimeout(finish, timeoutMs);

    if (!Recognition) return; // unsupported: wait visibly, then move on

    const scheduleRetry = () => {
      if (done || blocked) return;
      const remaining = deadline - Date.now();
      if (remaining <= 400) return; // timer will finish the window
      clearTimeout(retryTimer);
      retryTimer = setTimeout(startAttempt, Math.min(350, remaining - 100));
    };

    function startAttempt() {
      if (done || blocked || Date.now() >= deadline) return;
      let rec;
      try { rec = new Recognition(); } catch (err) { scheduleRetry(); return; }
      activeRecognition = rec;
      rec.lang = LISTEN.lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 3;
      let attemptOver = false;
      const attemptEnded = (errorName) => {
        if (attemptOver || done) return;
        attemptOver = true;
        if (activeRecognition === rec) activeRecognition = null;
        if (errorName === "not-allowed" || errorName === "service-not-allowed") {
          blocked = true; // wait out the window quietly, then move on
          return;
        }
        scheduleRetry();
      };
      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          for (let j = 0; j < result.length; j++) {
            const text = result[j].transcript || "";
            if (text.length > bestText.length) bestText = text;
            if (classifySpeech(text, step && step.listenTarget) === "correct") {
              bestText = text; finish(); return;
            }
          }
        }
      };
      rec.onerror = (event) => attemptEnded(event && event.error);
      rec.onend = () => attemptEnded(null);
      try { rec.start(); } catch (err) { attemptEnded(null); }
    }

    startAttempt();
  });
}

function cancelListen() {
  document.body.classList.remove("listening");
  if (cancelActiveListen) cancelActiveListen();
  else if (activeRecognition) { try { activeRecognition.abort(); } catch (err) {} }
}

const character = createThreeTeacher({
  onTap: () => handleTap(),
});

const conversation = createConversation({
  lessons: LESSONS,
  startId: START_ID,
  character,
  playAudio,
  listenFor,
  cancelListen,
  loopScript: CONFIG.loopScript,
});

function handleTap() {
  // Stars only. If autoplay was blocked, one parent interaction anywhere
  // starts salaam immediately; microphone is requested only later, by
  // recognition after salaam, never before it.
  conversation.tap();
}

// showFlowerButton switch: button element only exists when shown.
if (CONFIG.showFlowerButton) {
  document.body.classList.add("show-flower");
  const btn = document.createElement("button");
  btn.id = "tapBtn"; btn.type = "button"; btn.setAttribute("aria-label", "");
  btn.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="28" r="17" fill="#ef6fae"/><circle cx="72" cy="44" r="17" fill="#ef6fae"/><circle cx="64" cy="69" r="17" fill="#ef6fae"/><circle cx="36" cy="69" r="17" fill="#ef6fae"/><circle cx="28" cy="44" r="17" fill="#ef6fae"/><circle cx="50" cy="50" r="18" fill="#ffc94d"/></svg>';
  document.body.appendChild(btn);
}
document.addEventListener("pointerdown", handleTap, { passive: true });
document.addEventListener("keydown", handleTap);

// Opening: salaam immediately by herself, then she listens for the reply.
// No mic permission/recognition or other lesson comes before salaam.
// If browser blocks autoplay, one parent interaction anywhere starts salaam.
if (CONFIG.salaamFirst) conversation.start();
else setTimeout(() => conversation.start(), 350); // old startup (revert)
