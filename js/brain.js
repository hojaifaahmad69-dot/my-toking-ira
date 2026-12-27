// Small rule-based brain. No tap, no scolding, never stuck,
// progress never gated on recognition.
// Update-02 states: correct (near-complete phrase) -> mashallah;
// attempt (partial / one word / wrong words / unclear voice) ->
// re-teach + "আবার চেষ্টা করো", NOT mashallah; silent -> prompt
// again, then teacher gently tells it herself.
export function decideNext(step, result) {
  let state = (result && result.state) || "silent";
  if (state === "partial" || state === "wrong") state = "attempt";
  if (!["correct", "attempt", "silent"].includes(state)) state = "silent";
  const route = {
    correct: step.onCorrect,
    attempt: step.onAttempt || step.onSilent || step.onCorrect,
    silent: step.onSilent,
  }[state];
  return { state, nextId: route || step.next || null };
}

// Strict speech gate (update-02): while ANY teacher audio plays,
// and for a short grace period after it ends, recognition results
// and voice-activity are fully discarded. Queued/late results of
// the teacher's own voice can never open or satisfy a window, and
// listening can never interrupt teacher audio.
export function createSpeechGate(graceMs = 700) {
  let speaking = false;
  let graceUntil = 0;
  let generation = 0;
  return {
    beginSpeaking() { speaking = true; generation++; return generation; },
    endSpeaking(now = Date.now()) {
      speaking = false; graceUntil = now + graceMs; generation++;
    },
    // Earliest moment child speech may be accepted.
    acceptFrom(now = Date.now()) { return Math.max(now, graceUntil); },
    accepts(now = Date.now()) { return !speaking && now >= graceUntil; },
    get speaking() { return speaking; },
    get graceUntil() { return graceUntil; },
    get generation() { return generation; },
  };
}

// Soft background sound: ONLY friendly-talk steps, very low.
// Listening and dua teaching always get 0 (completely off).
export function backgroundVolumeFor(step, config) {
  if (!config || !config.backgroundSound || !step) return 0;
  return step.bgSound ? 0.85 : 0;
}
