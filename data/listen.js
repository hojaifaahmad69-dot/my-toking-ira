// Listening config — separate from engine/character. Transcript is only
// checked in memory on the device; it is never saved, sent, or logged
// by our code. (Chrome recognition itself may use a browser speech service.)
//
// Update-02 strict classification:
//   correct = near-complete phrase: EVERY key-word group is heard.
//             One small word alone is never "correct".
//   partial = some of the phrase heard (one word / fragment).
//   wrong   = speech heard, none of the phrase in it.
//   silent  = nothing heard.
// Note: "বিসমিল্লাহ" is itself the complete word the teacher asks for
// ("বলো, বিসমিল্লাহ"), so the full word is correct; fragments like
// "বিসমি" / "মিল্লাহ" are partial. The salaam phrases need both parts.
export const LISTEN = {
  lang: "bn-BD",
  timeoutMs: 8000,
  targets: {
    "salaam-reply": {
      keyGroups: [
        ["ওয়া", "ওয়ালাইকুম", "ওয়ালাইকুমুস", "আলাইকুমুস", "wa", "walaikum",
         "walaikumus", "alaikumus", "وعليكم"],
        ["সালাম", "salam", "السلام"],
      ],
      partial: ["সালাম", "আলাইকুম", "ওয়ালাইকুম", "assalam", "alaikum", "salam", "السلام"],
    },
    "give-salaam": {
      keyGroups: [
        ["আসসালামু", "সালামু", "assalamu", "salamu", "السلام"],
        ["আলাইকুম", "alaikum", "عليكم"],
      ],
      partial: ["সালাম", "আলাইকুম", "assalam", "alaikum", "salam", "السلام"],
    },
    bismillah: {
      keyGroups: [
        ["বিসমিল্লাহ", "bismillah", "بسم الله"],
      ],
      partial: ["বিসমি", "মিল্লাহ", "রাহমান", "রাহিম", "bismi", "millah", "rahman", "rahim"],
    },
  },
};

export function normalizeSpeech(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKC")
    .replace(/\p{Mn}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function containsWord(heard, word) {
  const w = normalizeSpeech(word);
  if (!w) return false;
  const padded = " " + heard + " ";
  const compact = heard.replace(/\s+/g, "");
  return padded.includes(" " + w + " ") || heard.includes(w) ||
    compact.includes(w.replace(/\s+/g, ""));
}

// How many of the phrase's key-word groups were heard (0..1).
export function phraseCoverage(text, target = "bismillah") {
  const heard = normalizeSpeech(text);
  const t = LISTEN.targets[target] || LISTEN.targets.bismillah;
  if (!heard || !t.keyGroups.length) return 0;
  const hit = t.keyGroups.filter((group) =>
    group.some((word) => containsWord(heard, word))).length;
  return hit / t.keyGroups.length;
}

// Small-brain hearing states: correct | partial | wrong | silent.
export function classifySpeech(text, target = "bismillah") {
  const heard = normalizeSpeech(text);
  if (!heard) return "silent";
  const t = LISTEN.targets[target] || LISTEN.targets.bismillah;
  const coverage = phraseCoverage(heard, target);
  if (coverage >= 1) return "correct";
  if (coverage > 0) return "partial";
  if (t.partial.some((word) => containsWord(heard, word))) return "partial";
  return "wrong";
}

export function matchesAccepted(text, target = "bismillah") {
  return classifySpeech(text, target) === "correct";
}
