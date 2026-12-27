// Update-03 local repeat-back FUN mode logic (pure, testable).
// No recognition, no correct/wrong, no "আবার চেষ্টা করো".
// Child sound -> fun repeat + praise. Silence -> teacher fun sound.
// Every few repeats a gentle teach moment rotates in; ANY attempt
// gets mashallah, silence gets the teacher saying it herself.

export const FUN = {
  minSegmentMs: 300,      // shorter blips are noise, ignored
  maxSegmentMs: 6000,     // hard cap per repeat
  quietEndMs: 750,        // child stopped -> repeat now
  silenceFunMs: 9000,     // no sound this long -> teacher fun line
  teachEveryRepeats: 5,   // teach moment after this many repeats
  teachEveryMs: 80000,    // ...or this long, whichever comes first
  teachListenMs: 8000,
  praiseEvery: 2,         // mashallah on repeat 1,3,5... (vary)
};

// Voice-activity segment detector. Feed RMS level + timestamp.
// Returns "start" | "end" | null. Adaptive noise floor so a quiet
// room and a noisy room both work; gated input never reaches here.
export function createSegmentDetector(opts = {}) {
  const minMs = opts.minSegmentMs ?? FUN.minSegmentMs;
  const maxMs = opts.maxSegmentMs ?? FUN.maxSegmentMs;
  const quietMs = opts.quietEndMs ?? FUN.quietEndMs;
  let noiseFloor = 0.006; // update-04: quieter start
  let active = false;
  let startedAt = 0;
  let lastLoudAt = 0;
  let peak = 0;
  return {
    feed(rms, now) {
      const threshold = Math.max(0.014, noiseFloor * 2.2); // update-04: catch quiet speech (vivo)
      const loud = rms > threshold;
      if (!active) {
        if (!loud) noiseFloor = noiseFloor * 0.97 + Math.min(rms, 0.05) * 0.03;
        if (loud) {
          active = true; startedAt = now; lastLoudAt = now; peak = rms;
          return "start";
        }
        return null;
      }
      if (loud) { lastLoudAt = now; peak = Math.max(peak, rms); }
      const dur = now - startedAt;
      if (dur >= maxMs || now - lastLoudAt >= quietMs) {
        active = false;
        // Too short / too quiet = noise blip, not a child sound.
        if (lastLoudAt - startedAt < minMs || peak < threshold * 1.05) return "noise"; // loud part, not quiet tail
        return "end";
      }
      return null;
    },
    reset() { active = false; peak = 0; },
    get active() { return active; },
    get noiseFloor() { return noiseFloor; },
  };
}

// Fun-loop planner: decides next action from events, so the whole
// loop is simulated in tests without a microphone.
export function createFunPlanner(opts = {}) {
  const teachEvery = opts.teachEveryRepeats ?? FUN.teachEveryRepeats;
  const teachEveryMs = opts.teachEveryMs ?? FUN.teachEveryMs;
  const teachItems = opts.teachItems || ["give-salaam", "salaam-reply", "eating-dua"];
  let repeats = 0;
  let teachIndex = 0;
  let lastTeachAt = opts.startedAt ?? 0;
  return {
    // Child made a sound in fun loop.
    onSound(now) {
      repeats++;
      const praise = repeats % FUN.praiseEvery === 1;
      if (repeats >= teachEvery || now - lastTeachAt >= teachEveryMs) {
        const item = teachItems[teachIndex % teachItems.length];
        teachIndex++; repeats = 0; lastTeachAt = now;
        return { action: "repeat-then-teach", praise, item };
      }
      return { action: "repeat", praise };
    },
    // Silence in fun loop: teacher fun sound, or teach if due.
    onSilence(now) {
      if (now - lastTeachAt >= teachEveryMs) {
        const item = teachItems[teachIndex % teachItems.length];
        teachIndex++; repeats = 0; lastTeachAt = now;
        return { action: "teach", item };
      }
      return { action: "fun-line" };
    },
    // Teach moment result: ANY attempt = mashallah; silence =
    // teacher says it herself. Never retry, never scold.
    onTeachResult(attempted) {
      return attempted
        ? { action: "praise-repeat" }
        : { action: "self-tell" };
    },
    get repeats() { return repeats; },
    get teachIndex() { return teachIndex; },
  };
}
