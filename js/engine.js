// Character-agnostic conversation engine.
// Lessons data drives the sequence; the character only receives events:
//   greet / talk / praise / idle / idle-attract
// plus setSpeaking(true|false), tapFeedback() and burstStars(n).
// That is why the Blender v2 character can return later without
// losing any functionality: it only has to answer the same events.

export function createConversation({ lessons, startId, character, playAudio, listenFor, cancelListen, onLine, onHint }) {
  const byId = new Map(lessons.map((step) => [step.id, step]));
  let mode = "ready"; // ready | speaking | listening | waiting | finished | autoplay-pending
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
      if (mode !== "waiting" && mode !== "finished") return;
      character.onEvent("idle-attract");
      attractTimer = setTimeout(() => {
        if (mode !== "waiting" && mode !== "finished") return;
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
      let matched = false;
      try { matched = await listenFor(step); } catch (err) { matched = false; }
      if (token !== listenToken || mode !== "listening") return; // tap cancelled
      playStep(matched ? (step.onMatch || step.next) : (step.onNoMatch || step.next), true);
      return;
    }

    if (!step.waitForTap && step.next) {
      // Short pause in the same pose, then the next line by herself.
      pauseTimer = setTimeout(() => playStep(step.next, false), step.pauseAfterMs || 900);
      return;
    }
    mode = step.next ? "waiting" : "finished";
    if (onHint) onHint(step.next ? "default" : "replay");
    // Brief tail in the speaking pose, then rest and wait for a tap.
    settleTimer = setTimeout(() => {
      if (mode === "waiting" || mode === "finished") character.onEvent("idle");
    }, 400);
    scheduleIdleAttract();
  }

  function tap() {
    attractWaitMs = 8000;
    if (mode === "listening") {
      // Tap fallback: stop listening, praise + dua as in approved flow.
      listenToken++;
      if (cancelListen) cancelListen();
      character.tapFeedback(12);
      const step = byId.get(currentId);
      playStep((step && (step.onTap || step.next)) || startId, true);
      return;
    }
    if (mode === "speaking") {
      // Stars only: a tap during speech never skips the line.
      character.tapFeedback(5);
      return;
    }
    clearTimers();
    character.tapFeedback(12);
    if (mode === "autoplay-pending" || mode === "finished" || mode === "ready") {
      playStep(startId, true);
      return;
    }
    const step = byId.get(currentId);
    if (step && step.next) playStep(step.next, true);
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
