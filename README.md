# Kids Talking App

ছোটদের talking teacher app। Screen-এ কোনো লেখা নেই, কোনো button দেখা যায় না।
**বাচ্চার tap লাগবে না** — সব কথা, শোনা আর অপেক্ষা নিজে নিজে হবে। Flower-এ tap করলে শুধু তারা (stars) আসবে, কথা এগিয়ে যাবে না।

## এখন যা হবে

1. খুললেই teacher সুন্দর করে সালাম দেবে, তারপর সালামের উত্তর শুনবে।
2. চুপ থাকলে একবার বলবে, "বলো, ওয়া আলাইকুমুস সালাম", আবার শুনবে।
3. চেষ্টা করে না পারলে প্রশংসা করে আবার বলে দেবে। বকা দেবে না, আটকে থাকবে না।
4. তারপর বলবে, "বড়দেরকে সালাম দিতে হয়।"
5. তারপর দোয়া: "খাবারের শুরুতে বিসমিল্লাহ পড়তে হয়।" বলে শুনবে।
6. চুপ থাকলে বলবে, "বলো, দোয়াটা আবার বলো।" ঠিক বললে "মাশাল্লাহ!" না পারলে নিজে দোয়াটা বলে দেবে।

শোনার সময় ছোট্ট একটা dot জ্বলজ্বল করবে। বাচ্চার কণ্ঠ বা কথা app save করে না।

## GitHub-এ upload করার নিয়ম (এই update)

শুধু বদলানো fileগুলো একই নামে, একই folder-এ upload করলেই হবে:

- `data/lessons.js`
- `data/listen.js`
- `js/app.js`
- `js/engine.js`
- `js/brain.js` (নতুন file, `js` folder-এ)
- `audio/salaam-prompt.mp3` (নতুন)
- `audio/salaam-reteach.mp3` (নতুন)
- `audio/elders-salaam.mp3` (নতুন)
- `audio/dua-reteach.mp3` (নতুন)
- `audio/eating-dua.mp3` (বদলানো)
- `audio/say-dua.mp3` (বদলানো)

অথবা পুরো ZIP খুলে সব file/folder একসঙ্গে drag করে upload করলেও হবে। খেয়াল রাখো: `index.html` যেন repository-র মূল জায়গায় (root-এ) থাকে, কোনো folder-এর ভিতরে না। তারপর **Commit changes** চাপো।

Live link: https://hojaifaahmad69-dot.github.io/my-toking-ira/

প্রথমবার browser sound/microphone আটকালে বাবা-মা একবার tap করে **Allow** করবে। তারপর বাচ্চার আর tap লাগবে না।

## পরে update করার নিয়ম

- নতুন কথা / lesson: `data/lessons.js` আর নতুন `audio/` file
- শোনার শব্দ: `data/listen.js`
- ছোট AI brain-এর নিয়ম: `js/brain.js`
- Animation: `js/character-threejs.js`
- Design / রং: `css/style.css`
- Background ছবি: `assets/classroom-bg.webp`

## File গুলো কী

- `index.html` — মূল page
- `css/style.css` — design
- `js/app.js` — সব জোড়া দেওয়া + microphone শোনা
- `js/engine.js` — কথা বলার নিয়ম
- `js/brain.js` — ছোট AI brain (ঠিক / চেষ্টা / চুপ / ভুল বুঝে সিদ্ধান্ত)
- `js/character-threejs.js` — teacher-এর animation
- `data/lessons.js` — সব কথা আর কোনটার পর কোনটা
- `data/listen.js` — কোন শব্দ শুনলে ঠিক/চেষ্টা ধরবে
- `audio/` — সব voice file
- `assets/` — background ছবি

## Approved dua list for later batch (not added yet)
1. Eating start — বিসমিল্লাহ
2. Eating end — আলহামদুলিল্লাহ
3. Sleep
4. Waking — full wording: “আলহামদুলিল্লাহিল্লাজি আহইয়ানা বাদা মা আমাতানা ওয়া ইলাইহিন নুশুর।” (do not shorten)
5. Bathroom enter
6. Bathroom exit
7. Leave home
8. Enter home
9. Sneeze
10. Drinking

## Recap / Revert switches (সব switch এক জায়গায়)

File: `data/config.js` — শুধু এই file-এ true/false বদলে GitHub-এ এই একটা file upload করলেই revert হবে।

| Switch | এখন (default) | Revert করতে |
|---|---|---|
| `loopScript` | `true` — পুরো script loop হবে | `false` — script শেষে থামবে, loop হবে না |
| `showFlowerButton` | `false` — flower button লুকানো | `true` — flower button আবার দেখা যাবে |
| `salaamFirst` | `true` — salaam preload, সবার আগে শোনা যাবে, mic salaam-এর পরে | `false` — আগের startup (350ms দেরি, preload নেই) |

উদাহরণ: button ফিরিয়ে আনতে `showFlowerButton: false` বদলে `showFlowerButton: true` করে `data/config.js` upload করো।
