import { LESSONS, START_ID } from "../data/lessons.js";
import { LISTEN, classifySpeech } from "../data/listen.js";
import { createConversation } from "./engine.js";
import { createThreeTeacher } from "./character-threejs.js";

// Single-file build embeds audio + background as data URIs.
const EMBEDDED = window.__EMBEDDED__ || null;


let currentAudio = null;

function playAudio(step) {
  return new Promise((resolve, reject) => {
    const src = (EMBEDDED && EMBEDDED.audio[step.id]) || step.audio;
    const audio = new Audio(src);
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
    audio.onerror = finish;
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
// she listens the full capped window (flower pulses), transient errors
// retry, permission/service blocks simply wait, and the brain then
// prompts/reteaches/moves on by itself. Progress is never gated.
let activeRecognition = null;
let cancelActiveListen = null;
let micRequestPending = false;
let micRequested = false;

// Only used if autoplay was blocked and a parent taps once to start:
// ask mic permission in that gesture, stop tracks immediately.
// Denied/unavailable is fine: she still speaks, waits, and moves on.
async function requestMicPermission() {
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return true;
  } catch (err) {
    return false;
  }
}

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
});

async function handleTap() {
  // Child tap = stars only, never advance. Only if the browser blocked
  // autoplay does one parent tap also unlock sound + microphone.
  if (conversation.mode === "autoplay-pending" && !micRequested) {
    micRequested = true;
    micRequestPending = true;
    try { await requestMicPermission(); } finally { micRequestPending = false; }
  }
  conversation.tap();
}

document.getElementById("tapBtn").addEventListener("click", (e) => {
  e.preventDefault();
  handleTap();
});

// Opening: salaam by herself, then she listens for the reply.
// If sound is blocked, she keeps waving; one parent tap starts her.
setTimeout(() => conversation.start(), 350);
