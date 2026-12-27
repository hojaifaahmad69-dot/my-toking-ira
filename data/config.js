// Kids app update-03 (2026-12-27)
// ============================================================
// RECAP / REVERT SWITCHES — change ONLY here, then upload this
// one file (data/config.js) to GitHub. true = on, false = off.
// Defaults: loop ON, button HIDDEN, salaam FIRST, night mode ON.
// ============================================================
export const CONFIG = {
  update: "update-03",
  funMode: true,           // false: update-02 teach/listen behaviour (revert)
  repeatPitch: 1.35,       // fun repeat voice pitch (1.25-1.4 sweet spot)
  loopScript: true,        // false: stops at end (revert loop)
  showFlowerButton: false, // true: flower button shown (revert hide)
  salaamFirst: true,       // false: old startup (revert salaam-first)
  nightMode: true,         // false: always day classroom (revert night)
  nightStartHour: 18,      // 6 PM
  nightEndHour: 6,         // 6 AM
  backgroundSound: true,   // false: no soft background sound (revert)
};
