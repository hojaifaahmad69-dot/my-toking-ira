# Kids Talking App — update-01 (2026-12-27)

ছোটদের talking teacher app। Screen-এ কোনো লেখা নেই, button দেখা যায় না।
**বাচ্চার tap লাগবে না** — সব কথা, শোনা আর অপেক্ষা নিজে নিজে হবে।

## update-01-এ যা আছে

1. খুললেই সালাম → একটু শোনা → "তুমি কেমন আছো?" → শোনা → বন্ধুর মতো কথা
   → "চলো, আমরা কিছু শিখি।"
2. তারপর একই নিয়মে তিনটা শেখা: সালাম দেওয়া, সালামের উত্তর, খাবারের দোয়া।
   প্রতিটায়: শেখানো → ১০ সেকেন্ড চুপ করে শোনা → ঠিক/চেষ্টা করলেই
   "মাশাল্লাহ" + ঠিকটা আবার বলে দেওয়া। শুধু একদম চুপ থাকলে
   "আবার চেষ্টা করো" → আবার শোনা → না পারলে নিজে বলে দেবে। বকা নেই।
3. Microphone একবার অন হয়ে পুরো সময় অন থাকে — teacher-এর কথা শেষ
   হওয়ার সঙ্গে সঙ্গে বাচ্চার কথা ধরা যায়, বারবার mic-on sound হয় না।
   Teacher নিজের কথা নিজে গ্রহণ করে না। বাচ্চার কথা save হয় না।
4. Audio হালকা করা (mono, প্রায় 48 kbps), common লাইন একটাই file সব জায়গায়।
5. Night mode: সন্ধ্যা ৬টার পর পেছনে নরম রাতের theme (চাঁদ, তারা),
   সকাল ৬টায় আবার দিনের classroom। Teacher একই থাকে।
6. পুরো script শেষে আবার শুরু থেকে loop হবে। পুরোনো
   "চলো আমরা কিছু দোয়া শিখি" লাইনটা পুরোপুরি সরানো হয়েছে।

প্রথমবার browser sound/microphone আটকালে বাবা-মা একবার tap করে
**Allow** করবে। তারপর বাচ্চার আর tap লাগবে না।

## GitHub-এ upload করার নিয়ম (update-01)

ZIP-এর নাম: `kids-app-github-update-01.zip`
ZIP খুলে ভিতরের সব file/folder একসঙ্গে drag করে upload করো।
ZIP file-টা নিজে upload কোরো না, বাইরের folder-টাও drag কোরো না —
folder খুলে ভিতরের সবকিছু select করে drag করো। `index.html` থাকবে
repository-র মূল জায়গায় (root-এ), `audio`, `data`, `js`, `css`,
`assets` যাবে folder হিসেবে। নাম একই থাকায় পুরোনো file-এর উপরেই
update হবে। Replace/update চাইলে সেটা বেছে নাও, তারপর
**Commit changes** চাপো। কোনো file delete কোরো না।
Live link: https://hojaifaahmad69-dot.github.io/my-toking-ira/
পুরোনো version দেখালে একটু পরে আবার খুলো (browser cache)।

## পরে update করার নিয়ম

- নতুন কথা / lesson: `data/lessons.js` আর নতুন `audio/` file
- শোনার শব্দ: `data/listen.js`
- ছোট AI brain-এর নিয়ম: `js/brain.js`
- Animation: `js/character-threejs.js`
- Design / রং: `css/style.css`
- Background ছবি: `assets/classroom-bg.webp`
- প্রতিটা update ZIP-এর নামে নম্বর থাকবে (update-02, update-03, ...)

## Recap / Revert switches

File: `data/config.js` — শুধু এই file-এ true/false বদলে GitHub-এ
এই একটা file upload করলেই revert হবে।

| Switch | এখন (default) | Revert করতে |
|---|---|---|
| `loopScript` | `true` — পুরো script loop হবে | `false` — script শেষে থামবে |
| `showFlowerButton` | `false` — flower button লুকানো | `true` — button আবার দেখা যাবে |
| `salaamFirst` | `true` — salaam সবার আগে | `false` — আগের startup |
| `nightMode` | `true` — রাতে night theme | `false` — সবসময় দিনের classroom |

## Approved dua list for later batch (not added yet)
1. Eating start — বিসমিল্লাহ (added)
2. Eating end — আলহামদুলিল্লাহ
3. Sleep
4. Waking — full: “আলহামদুলিল্লাহিল্লাজি আহইয়ানা বাদা মা আমাতানা ওয়া ইলাইহিন নুশুর।”
5. Bathroom enter
6. Bathroom exit
7. Leave home
8. Enter home
9. Sneeze
10. Drinking
