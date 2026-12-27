// Lessons data — character-agnostic. No line is rendered as text.
// NO child tap is ever needed: voice, listening, or timeout only.
//
// ONE uniform template for every teach item (salaam giving, salaam
// reply, every dua), so behaviour can never drift between items:
//   teach -> quiet 10s listen
//     near-complete correct phrase
//       -> "মাশাল্লাহ" + teacher gently repeats the correct line
//     partial / one word / wrong attempt (NOT mashallah)
//       -> "আবার চেষ্টা করো" + teacher models it again -> ask
//          -> quiet 10s listen -> correct: praise; else self-tell
//     silence
//       -> "আবার চেষ্টা করো" + ask again -> quiet 10s listen
//         correct -> praise; partial/silent -> teacher tells it
//   Never scolds, never stuck, progress never gated on recognition.
// Common lines (mashallah / retry / self-tell) are single shared
// audio files reused by every item.
export const START_ID = "salaam";

const LISTEN_MS = 10000;
const BRIEF_MS = 4000;

function teachItem({ id, target, teachLine, teachAudio, askLine, askAudio,
                     repeatLine, repeatAudio, next, endPauseMs = 800 }) {
  return [
    { id: `${id}-teach`, type: "teach", line: teachLine, audio: teachAudio,
      event: "talk", poseHint: "talk", listen: true, listenTarget: target,
      attempt: 1, listenTimeoutMs: LISTEN_MS,
      onCorrect: `${id}-praise`, onAttempt: `${id}-reteach`,
      onSilent: `${id}-retry` },
    { id: `${id}-reteach`, type: "prompt", line: "আবার চেষ্টা করো।",
      audio: "audio/retry.mp3", event: "talk", poseHint: "talk",
      pauseAfterMs: 250, next: `${id}-model` },
    { id: `${id}-model`, type: "repeat", line: repeatLine, audio: repeatAudio,
      event: "talk", poseHint: "talk", pauseAfterMs: 250, next: `${id}-ask` },
    { id: `${id}-retry`, type: "prompt", line: "আবার চেষ্টা করো।",
      audio: "audio/retry.mp3", event: "talk", poseHint: "talk",
      pauseAfterMs: 250, next: `${id}-ask` },
    { id: `${id}-ask`, type: "prompt", line: askLine, audio: askAudio,
      event: "talk", poseHint: "talk", listen: true, listenTarget: target,
      attempt: 2, listenTimeoutMs: LISTEN_MS,
      onCorrect: `${id}-praise`, onAttempt: `${id}-self`,
      onSilent: `${id}-self` },
    { id: `${id}-praise`, type: "praise", line: "মাশাল্লাহ!",
      audio: "audio/mashallah.mp3", event: "praise", poseHint: "celebrate",
      stars: 8, pauseAfterMs: 300, next: `${id}-repeat` },
    { id: `${id}-self`, type: "reteach", line: "আচ্ছা, আমি বলে দিচ্ছি।",
      audio: "audio/self-tell.mp3", event: "talk", poseHint: "talk",
      pauseAfterMs: 250, next: `${id}-repeat` },
    { id: `${id}-repeat`, type: "repeat", line: repeatLine, audio: repeatAudio,
      event: "talk", poseHint: "talk", pauseAfterMs: endPauseMs, next },
  ];
}

export const LESSONS = [
  { id: "salaam", type: "greeting", line: "আসসালামু আলাইকুম!",
    audio: "audio/salaam.mp3", event: "greet", poseHint: "salaam",
    listen: true, listenAny: true, listenTimeoutMs: BRIEF_MS,
    onCorrect: "how-are-you", onAttempt: "how-are-you", onSilent: "how-are-you" },
  { id: "how-are-you", type: "talk", line: "তুমি কেমন আছো?",
    audio: "audio/how-are-you.mp3", event: "talk", poseHint: "talk",
    listen: true, listenAny: true, listenTimeoutMs: BRIEF_MS,
    onCorrect: "glad", onAttempt: "glad", onSilent: "glad" },
  { id: "glad", type: "talk",
    line: "আলহামদুলিল্লাহ! তোমাকে দেখে আমার খুব ভালো লাগছে।",
    audio: "audio/glad.mp3", event: "talk", poseHint: "talk", bgSound: true,
    pauseAfterMs: 500, next: "play-with-me" },
  { id: "play-with-me", type: "talk", line: "তুমি কি আমার সঙ্গে খেলবে?",
    audio: "audio/play-with-me.mp3", event: "talk", poseHint: "talk", bgSound: true,
    listen: true, listenAny: true, listenTimeoutMs: BRIEF_MS,
    onCorrect: "good-child", onAttempt: "good-child", onSilent: "good-child" },
  { id: "good-child", type: "talk", line: "তুমি খুব ভালো বাচ্চা।",
    audio: "audio/good-child.mp3", event: "talk", poseHint: "talk", bgSound: true,
    pauseAfterMs: 500, next: "fun-learn" },
  { id: "fun-learn", type: "talk", line: "আজ আমরা মজা করে শিখব।",
    audio: "audio/fun-learn.mp3", event: "talk", poseHint: "talk", bgSound: true,
    pauseAfterMs: 500, next: "lets-learn" },
  { id: "lets-learn", type: "talk", line: "চলো, আমরা কিছু শিখি।",
    audio: "audio/lets-learn.mp3", event: "talk", poseHint: "talk", bgSound: true,
    pauseAfterMs: 600, next: "give-salaam-teach" },

  ...teachItem({
    id: "give-salaam", target: "give-salaam",
    teachLine: "কারো সঙ্গে দেখা হলে বলতে হয়, আসসালামু আলাইকুম। বলো, আসসালামু আলাইকুম।",
    teachAudio: "audio/teach-give-salaam.mp3",
    askLine: "বলো, আসসালামু আলাইকুম।", askAudio: "audio/ask-give-salaam.mp3",
    repeatLine: "আসসালামু আলাইকুম।", repeatAudio: "audio/repeat-give-salaam.mp3",
    next: "salaam-reply-teach",
  }),
  ...teachItem({
    id: "salaam-reply", target: "salaam-reply",
    teachLine: "সালামের উত্তরে বলতে হয়, ওয়া আলাইকুমুস সালাম। বলো, ওয়া আলাইকুমুস সালাম।",
    teachAudio: "audio/teach-salaam-reply.mp3",
    askLine: "বলো, ওয়া আলাইকুমুস সালাম।", askAudio: "audio/ask-salaam-reply.mp3",
    repeatLine: "ওয়া আলাইকুমুস সালাম।", repeatAudio: "audio/repeat-salaam-reply.mp3",
    next: "eating-dua-teach",
  }),
  ...teachItem({
    id: "eating-dua", target: "bismillah",
    teachLine: "খাবারের শুরুতে বিসমিল্লাহ পড়তে হয়। বলো, বিসমিল্লাহ।",
    teachAudio: "audio/eating-dua.mp3",
    askLine: "বলো, বিসমিল্লাহ।", askAudio: "audio/say-dua.mp3",
    repeatLine: "বিসমিল্লাহির রাহমানির রাহিম।", repeatAudio: "audio/bismillah.mp3",
    next: "salaam", endPauseMs: 3500,
  }),
];
