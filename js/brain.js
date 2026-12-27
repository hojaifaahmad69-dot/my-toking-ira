// Small rule-based brain. No tap, no scolding, never stuck,
// progress never gated on recognition. States: correct |
// attempt (close/partial/any child speech, even unclear) |
// silent (only true silence). Attempt always earns praise;
// only silence earns one gentle retry, then teacher tells.
export function decideNext(step, result) {
  let state = (result && result.state) || "silent";
  if (state === "partial" || state === "wrong") state = "attempt";
  if (!["correct", "attempt", "silent"].includes(state)) state = "silent";
  const route = {
    correct: step.onCorrect,
    attempt: step.onAttempt || step.onCorrect,
    silent: step.onSilent,
  }[state];
  return { state, nextId: route || step.next || null };
}
