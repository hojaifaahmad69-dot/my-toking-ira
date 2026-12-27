// Small rule-based brain (v1). Pure decisions, no tap, no scolding,
// no endless loop: every listening step has a capped attempt count and
// always moves forward — correct, partial/attempt, silent, wrong/other
// speech, and long silence (silent again on the second attempt).
export function decideNext(step, result) {
  let state = (result && result.state) || "silent";
  if (!["correct", "partial", "wrong", "silent"].includes(state)) state = "silent";
  if (state === "silent" && (step.attempt || 1) >= 2) state = "long-silence";
  const route = {
    "correct": step.onCorrect,
    "partial": step.onPartial,
    "wrong": step.onWrong,
    "silent": step.onSilent,
    "long-silence": step.onLongSilence || step.onSilent,
  }[state];
  return { state, nextId: route || step.next || null };
}
