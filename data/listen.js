// Listening config — separate from engine/character. Transcript is only
// checked in memory on the device; it is never saved, sent, or logged
// by our code. (Chrome recognition itself may use a browser speech service.)
export const LISTEN = {
  lang: "bn-BD",
  timeoutMs: 8000,
  targets: {
    "salaam-reply": {
      accepted: [
        "ওয়া আলাইকুমুস সালাম", "ওয়ালাইকুমুস সালাম", "ওয়ালাইকুমুসসালাম",
        "ওয়া আলাইকুম সালাম", "ওয়ালাইকুম সালাম", "আলাইকুমুস সালাম",
        "وعليكم السلام", "wa alaikum assalam", "walaikum assalam",
        "wa alaikumus salam", "alaikum assalam"
      ],
      partial: ["সালাম", "আলাইকুম", "ওয়ালাইকুম", "assalam", "alaikum", "salam", "السلام"]
    },
    "give-salaam": {
      accepted: [
        "আসসালামু আলাইকুম", "আসসালামুআলাইকুম", "সালামু আলাইকুম",
        "السلام عليكم", "assalamu alaikum", "assalamualaikum", "salamu alaikum"
      ],
      partial: ["সালাম", "আলাইকুম", "assalam", "alaikum", "salam", "السلام"]
    },
    bismillah: {
      accepted: [
        "বিসমিল্লাহ", "বিসমিল্লাহির", "বিসমিল্লাহির রাহমানির রাহিম",
        "بسم الله", "بسم", "bismillah", "bis millah", "bismilla",
        "bismillahir", "bismillahir rahmanir rahim"
      ],
      partial: ["বিসমি", "মিল্লাহ", "রাহমান", "রাহিম", "bismi", "millah", "rahman", "rahim"]
    }
  }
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

function containsAny(heard, words) {
  const padded = " " + heard + " ";
  const compact = heard.replace(/\s+/g, "");
  return words.some((word) => {
    const w = normalizeSpeech(word);
    return w && (padded.includes(" " + w + " ") || heard.includes(w) ||
      compact.includes(w.replace(/\s+/g, "")));
  });
}

// Small-brain hearing states: correct | partial | wrong | silent.
export function classifySpeech(text, target = "bismillah") {
  const heard = normalizeSpeech(text);
  if (!heard) return "silent";
  const t = LISTEN.targets[target] || LISTEN.targets.bismillah;
  if (containsAny(heard, t.accepted)) return "correct";
  if (containsAny(heard, t.partial)) return "partial";
  return "wrong";
}

export function matchesAccepted(text, target = "bismillah") {
  return classifySpeech(text, target) === "correct";
}
