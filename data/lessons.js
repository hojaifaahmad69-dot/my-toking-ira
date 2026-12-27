// Lessons data — character-agnostic. No line is rendered as text on screen.
// NO child tap is ever needed: every step moves by voice, listening,
// or a capped timeout. The flower is only a listening indicator / stars.
export const START_ID = "salaam";

export const LESSONS = [
  // 1) Beautiful salaam, then listen for the reply.
  { id: "salaam", type: "greeting", line: "আসসালামু আলাইকুম!", audio: "audio/salaam.mp3", event: "greet", poseHint: "salaam",
    listen: true, listenTarget: "salaam", attempt: 1, listenTimeoutMs: 6000,
    onCorrect: "salaam-praise", onSilent: "salaam-prompt",
    onPartial: "salaam-reteach", onWrong: "salaam-reteach" },
  // Silent once: prompt the reply once, listen again.
  { id: "salaam-prompt", type: "prompt", line: "বলো, ওয়া আলাইকুমুস সালাম।", audio: "audio/salaam-prompt.mp3", event: "talk", poseHint: "talk",
    listen: true, listenTarget: "salaam", attempt: 2, listenTimeoutMs: 7000,
    onCorrect: "salaam-praise", onSilent: "salaam-reteach-final", onLongSilence: "salaam-reteach-final",
    onPartial: "salaam-reteach-final", onWrong: "salaam-reteach-final" },
  // Tried but not right: praise the attempt, reteach, listen once more.
  { id: "salaam-reteach", type: "reteach", line: "খুব ভালো চেষ্টা করেছো। আচ্ছা, আমি আবার বলে দিচ্ছি। ওয়া আলাইকুমুস সালাম।", audio: "audio/salaam-reteach.mp3", event: "talk", poseHint: "talk",
    listen: true, listenTarget: "salaam", attempt: 2, listenTimeoutMs: 7000,
    onCorrect: "salaam-praise", onSilent: "elders-salaam", onLongSilence: "elders-salaam",
    onPartial: "elders-salaam", onWrong: "elders-salaam" },
  // Still silent/wrong after the prompt: reteach once, then move on gently.
  { id: "salaam-reteach-final", type: "reteach", line: "খুব ভালো চেষ্টা করেছো। আচ্ছা, আমি আবার বলে দিচ্ছি। ওয়া আলাইকুমুস সালাম।", audio: "audio/salaam-reteach.mp3", event: "talk", poseHint: "talk",
    pauseAfterMs: 700, next: "elders-salaam" },
  { id: "salaam-praise", type: "praise", line: "মাশাল্লাহ!", audio: "audio/mashallah.mp3", event: "praise", poseHint: "celebrate", stars: 8,
    pauseAfterMs: 600, next: "elders-salaam" },
  // 2) Good habit, then duas one by one.
  { id: "elders-salaam", type: "habit", line: "বড়দেরকে সালাম দিতে হয়।", audio: "audio/elders-salaam.mp3", event: "talk", poseHint: "talk",
    pauseAfterMs: 900, next: "dua-teach" },
  // 3) Eating dua — exact wording, teach first, then listen.
  { id: "dua-teach", type: "dua", line: "খাবারের শুরুতে বিসমিল্লাহ পড়তে হয়।", audio: "audio/eating-dua.mp3", event: "talk", poseHint: "talk",
    listen: true, listenTarget: "bismillah", attempt: 1, listenTimeoutMs: 6000,
    onCorrect: "dua-praise", onSilent: "say-dua",
    onPartial: "dua-reteach", onWrong: "dua-reteach" },
  // Silent once: prompt once, listen again; then she says it herself.
  { id: "say-dua", type: "prompt", line: "বলো, দোয়াটা আবার বলো।", audio: "audio/say-dua.mp3", event: "talk", poseHint: "talk",
    listen: true, listenTarget: "bismillah", attempt: 2, listenTimeoutMs: 8000,
    onCorrect: "dua-praise", onSilent: "bismillah", onLongSilence: "bismillah",
    onPartial: "bismillah", onWrong: "bismillah" },
  // Tried but not right: praise attempt + reteach, then teach/listen once more.
  { id: "dua-reteach", type: "reteach", line: "খুব ভালো চেষ্টা করেছো। আচ্ছা, আমি তোমাকে আবার দোয়াটা বলে দিচ্ছি।", audio: "audio/dua-reteach.mp3", event: "talk", poseHint: "talk",
    pauseAfterMs: 500, next: "dua-teach-again" },
  { id: "dua-teach-again", type: "dua", line: "খাবারের শুরুতে বিসমিল্লাহ পড়তে হয়।", audio: "audio/eating-dua.mp3", event: "talk", poseHint: "talk",
    listen: true, listenTarget: "bismillah", attempt: 2, listenTimeoutMs: 8000,
    onCorrect: "dua-praise", onSilent: "bismillah", onLongSilence: "bismillah",
    onPartial: "bismillah", onWrong: "bismillah" },
  { id: "dua-praise", type: "praise", line: "মাশাল্লাহ!", audio: "audio/mashallah.mp3", event: "praise", poseHint: "celebrate", stars: 8,
    pauseAfterMs: 600, next: "bismillah" },
  // She always finishes by saying the dua herself. No tap, no scolding.
  { id: "bismillah", type: "dua", line: "বিসমিল্লাহির রাহমানির রাহিম", audio: "audio/bismillah.mp3", event: "talk", poseHint: "talk",
    pauseAfterMs: 800, next: null },
];
