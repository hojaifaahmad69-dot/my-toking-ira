// Character-agnostic conversation engine + small rule-based brain.
// NO child tap dependence: steps move by voice/listening/timeout only.
// A tap only makes small stars (except one parent tap if the browser
// blocks autoplay sound/mic at the very start).
// Lessons data drives the sequence; the character only receives events:
//   greet / talk / praise / idle / idle-attract
// plus setSpeaking(true|false), tapFeedback() and burstStars(n).
// That is why the Blender v2 character can return later without
// losing any functionality: it only has to answer the same events.

import { decideNext } from "./brain.js";

export function createConversation({ lessons, startId, character, playAudio, listenFor, cancelListen, onLine, onHint, loopScript = true }) {
  const byId = new Map(lessons.map((step) => [step.id, step]));
  let mode = "ready"; // ready | speaking | listening | finished | autoplay-pending
  let listenToken = 0;
  let currentId = startId;
  let idleTimer = null;
  let attractTimer = null;
  let attractWaitMs = 8000;
  let settleTimer = null;
  let pauseTimer = null;

  function clearTimers() {
    clearTimeout(idleTimer);
    clearTimeout(attractTimer);
    clearTimeout(settleTimer);
    clearTimeout(pauseTimer);
    idleTimer = attractTimer = settleTimer = pauseTimer = null;
  }

  function scheduleIdleAttract() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (mode !== "finished") return;
      character.onEvent("idle-attract");
      attractTimer = setTimeout(() => {
        if (mode !== "finished") return;
        character.onEvent("idle");
        attractWaitMs = Math.min(attractWaitMs + 4000, 18000);
        scheduleIdleAttract();
      }, 2400);
    }, attractWaitMs);
  }

  async function playStep(id, userInitiated) {
    const step = byId.get(id);
    if (!step) return;
    clearTimers();
    currentId = id;
    mode = "speaking";
    attractWaitMs = 8000;
    character.onEvent(step.event, step);
    if (step.stars) character.burstStars(step.stars);
    if (onLine) onLine(step);
    if (onHint) onHint("default");
    character.setSpeaking(true);
    try {
      await playAudio(step);
    } catch (err) {
      character.setSpeaking(false);
      if (err && err.name === "NotAllowedError" && !userInitiated && id === startId) {
        // Autoplay blocked: keep greeting pose, first tap plays salaam.
        mode = "autoplay-pending";
        character.onEvent(step.event, step);
        if (onHint) onHint("salaam");
        return;
      }
      // Any other audio problem: move on quietly instead of freezing.
    }
    character.setSpeaking(false);

    if (step.listen && listenFor) {
      mode = "listening";
      const token = ++listenToken;
      character.onEvent("listen", step);
      let result = { state: "silent" };
      try { result = await listenFor(step); } catch (err) { result = { state: "silent" }; }
      if (token !== listenToken || mode !== "listening") return;
      const decision = decideNext(step, result);
      if (decision.nextId && (loopScript || decision.nextId !== startId)) playStep(decision.nextId, true);
      else if (loopScript) pauseTimer = setTimeout(() => playStep(startId, true), 3500);
      else { mode = "finished"; character.onEvent("idle"); scheduleIdleAttract(); }
      return;
    }

    if (step.next && (loopScript || step.next !== startId)) {
      pauseTimer = setTimeout(() => playStep(step.next, false), step.pauseAfterMs || 900);
      return;
    }
    if (!loopScript) { // revert: script ends, teacher idles, no loop
      mode = "finished"; character.onEvent("idle"); scheduleIdleAttract(); return;
    }
    mode = "loop-pause";
    character.onEvent("idle");
    pauseTimer = setTimeout(() => playStep(startId, true), 3500);
  }

  function tap() {
    // Stars only. A tap NEVER advances, skips, or ends listening.
    // Sole exception: one parent tap starts her if autoplay was blocked.
    character.tapFeedback(5);
    if (mode === "autoplay-pending") playStep(startId, true);
  }

  return {
    start() {
      playStep(startId, false);
    },
    tap,
    get mode() {
      return mode;
    },
    get currentId() {
      return currentId;
    },
  };
}
