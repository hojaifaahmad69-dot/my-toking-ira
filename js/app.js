import { LESSONS, START_ID } from "../data/lessons.js";
import { LISTEN, matchesAccepted } from "../data/listen.js";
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


// Dua listening: Web Speech API, bn-BD. Transcript checked in memory only;
// never saved, sent, or logged by our code. Tap always works as fallback.
//
// Bug fix (v2): a recognition error/end must NOT jump straight to the dua.
// She keeps visibly listening for the full window: transient errors retry,
// permission/service blocks simply wait, and only a match, the timeout, or
// a tap ends the listening state.
let activeRecognition = null;
let cancelActiveListen = null;
let micRequestPending = false;
let micRequested = false;

// Ask for microphone permission inside the tap gesture, before the dua
// question plays. Tracks are stopped immediately; recognition opens its
// own session after the question. Denied/unavailable is fine: she still
// asks, waits, and tap remains the fallback. No text, no scolding.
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

    const finish = (matched) => {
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
      resolve(!!matched);
    };
    const cancel = () => finish(false);
    cancelActiveListen = cancel;
    // The full listening window: only this timer (or match/tap) ends it.
    const timer = setTimeout(() => finish(false), timeoutMs);

    if (!Recognition) return; // unsupported: wait visibly, tap still works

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
          blocked = true; // wait out the window quietly; tap still works
          return;
        }
        scheduleRetry();
      };
      rec.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          for (let j = 0; j < result.length; j++) {
            if (matchesAccepted(result[j].transcript)) { finish(true); return; }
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
  if (micRequestPending) return;
  // Earliest possible: the very first tap asks mic permission (parent
  // allows once; Chrome remembers for this site afterwards). If this tap
  // advances toward the dua, wait for the answer first; otherwise let
  // salaam play while the prompt is answered.
  if (!micRequested) {
    micRequested = true;
    const pending = requestMicPermission();
    if (conversation.mode === "waiting") {
      micRequestPending = true;
      try { await pending; } finally { micRequestPending = false; }
    }
  }
  conversation.tap();
}

document.getElementById("tapBtn").addEventListener("click", (e) => {
  e.preventDefault();
  handleTap();
});

// Opening: salaam, then how-are-you without tap.
// If sound is blocked, she keeps waving and the first tap plays it.
setTimeout(() => conversation.start(), 350);
