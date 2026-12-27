// Listening config — separate from engine/character. Transcript is only
// checked in memory on the device; it is never saved or sent by our code.
export const LISTEN = {
  lang: "bn-BD",
  timeoutMs: 8000,
  accepted: [
    "বিসমিল্লাহ", "বিসমিল্লাহির", "বিসমিল্লাহির রাহমানির রাহিম",
    "بسم الله", "بسم", "bismillah", "bis millah", "bismilla",
    "bismillahir", "bismillahir rahmanir rahim"
  ]
};

export function normalizeSpeech(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesAccepted(text, accepted = LISTEN.accepted) {
  const heard = " " + normalizeSpeech(text) + " ";
  const compact = heard.replace(/\s+/g, "");
  return accepted.some((word) => {
    const w = normalizeSpeech(word);
    return heard.includes(" " + w + " ") || heard.includes(w) || compact.includes(w.replace(/\s+/g, ""));
  });
}
