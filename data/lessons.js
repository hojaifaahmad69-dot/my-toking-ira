// Lessons data — character-agnostic. No line is rendered as text on screen.
export const START_ID = "salaam";

export const LESSONS = [
  { id: "salaam", type: "greeting", line: "আসসালামু আলাইকুম!", audio: "audio/salaam.mp3", event: "greet", poseHint: "salaam", waitForTap: false, pauseAfterMs: 700, next: "how-are-you" },
  { id: "how-are-you", type: "question", line: "তুমি কেমন আছো?", audio: "audio/how-are-you.mp3", event: "talk", poseHint: "talk", waitForTap: true, next: "dua-teach" },
  { id: "dua-teach", type: "dua", line: "খাবারের শুরুতে পড়তে হয় বিসমিল্লাহ।", audio: "audio/eating-dua.mp3", event: "talk", poseHint: "talk", waitForTap: false, listen: true, listenTimeoutMs: 6000, onMatch: "mashallah", onNoMatch: "say-dua", onTap: "mashallah", next: "mashallah" },
  { id: "say-dua", type: "prompt", line: "বলো, দোয়াটা বলো।", audio: "audio/say-dua.mp3", event: "talk", poseHint: "talk", waitForTap: false, listen: true, listenTimeoutMs: 8000, onMatch: "mashallah", onNoMatch: "bismillah", onTap: "mashallah", next: "mashallah" },
  { id: "mashallah", type: "praise", line: "মাশাল্লাহ!", audio: "audio/mashallah.mp3", event: "praise", poseHint: "celebrate", stars: 8, waitForTap: false, pauseAfterMs: 600, next: "bismillah" },
  { id: "bismillah", type: "dua", line: "বিসমিল্লাহির রাহমানির রাহিম", audio: "audio/bismillah.mp3", event: "talk", poseHint: "talk", waitForTap: true, next: null },
];
