# Kids Talking App — update-04 (2026-12-27)

ছোটদের talking teacher app। Screen-এ কোনো লেখা নেই, button দেখা যায় না।
**বাচ্চার tap লাগবে না** — সব কথা, শোনা আর অপেক্ষা নিজে নিজে হবে।

## update-04 — record চালু না হওয়ার fix

Phone test-এ mic Allow দেওয়ার পরও record/repeat চালু হয়নি।
কারণ: sound system (AudioContext) tap-এর আগে তৈরি হয়ে ঘুমিয়ে
(suspended) ছিল, তাই শোনার অংশ চলতই না; আর mic একবার fail
করলে আর চেষ্টা হতো না। এখন screen-এ tap করলেই sound system
জেগে ওঠে, mic fail হলে আবার চেষ্টা হয়, আর আস্তে বললেও ধরে
(noise suppression বন্ধ, শোনার মাত্রা কমানো)। বাকি সব update-03-এর মতোই।

## update-03 — repeat মজার mode (নতুন দিক: মজা আগে)

বাচ্চা যা আওয়াজ/কথা বলবে, teacher মজার উঁচু গলায় সেটাই repeat
করবে, লাফ/হাততালি/তারা হবে, মাঝে মাঝে "মাশাল্লাহ!" বলবে।
ঠিক-ভুলের বিচার নেই, "আবার চেষ্টা করো" নেই। প্রতি ৫ বার repeat
বা প্রায় ৮০ সেকেন্ড পর একটা ছোট্ট শেখার মুহূর্ত আসবে (সালাম দেওয়া,
সালামের উত্তর, খাবারের দোয়া — ঘুরে ঘুরে): বাচ্চা যেকোনো আওয়াজ
করলেই মাশাল্লাহ + repeat, চুপ থাকলে teacher নিজেই খুশি হয়ে বলে
দেবে। চুপ থাকলে teacher নিজে মজার আওয়াজ করে খেলতে ডাকবে।
Screen-এ tap করলে তারা আর pop আওয়াজ (tap লাগবে না, শুধু মজা)।

গোপনীয়তা: বাচ্চার আওয়াজ শুধু phone-এর memory-তে থাকে, একবার
repeat করেই মুছে যায়। Save/log/upload হয় না, internet লাগে না,
কথা-বোঝার recognition নেই বলে mic beep/restart-এর ঝামেলাও নেই।
Teacher কথা বলার সময় আর repeat-এর সময় mic শোনা বন্ধ থাকে,
তাই নিজের আওয়াজ নিজে শুনে echo loop হবে না।

আগের সব একই: সালাম আগে, একই teacher/look/voice, night mode,
হালকা background sound শুধু বন্ধুর মতো কথায় (শোনা/repeat-এর
সময় বন্ধ), screen-এ লেখা নেই, button লুকানো।

## update-02-এ যা ছিল (phone test-এর পর)

1. Teacher-এর নিজের আওয়াজ আর listening চালু করবে না: teacher কথা
   বলার পুরো সময় আর শেষ হওয়ার পর ছোট্ট ফাঁক (700ms) পর্যন্ত সব
   শোনা বন্ধ/বাদ। Teacher-এর কথা মাঝখানে কাটবে না।
2. Mic বারবার অন-অফ কমানো হয়েছে: কথা বলার সময় recognition
   restart হবে না; Chrome নিজে বন্ধ করে দিলে শুধু শোনার সময়
   একবার চালু হবে। সত্যি কথা: mobile Chrome তবু মাঝে মাঝে নিজে
   restart করে beep দিতে পারে — এটা browser-এর নিয়ম, পরে আসল
   APK app বানালে এই ঝামেলা থাকবে না।
3. ঠিক / আধা / চুপ আলাদা: পুরো কথাটা কাছাকাছি ঠিক বললেই কেবল
   "মাশাল্লাহ"। একটা শব্দ বা আধা বললে মাশাল্লাহ না — teacher আবার
   বলে দেবে, "আবার চেষ্টা করো" বলবে, আবার শুনবে। চুপ থাকলেও
   আবার বলতে বলবে, তারপর নিজে বলে দেবে। বকা নেই।
4. শোনার ভঙ্গি এখন পরিষ্কার: কানে হাত দিয়ে, কান বাড়িয়ে, মাথা
   কাত করে শুনবে — বাচ্চা দেখলেই বুঝবে এখন তার বলার পালা।
5. খুব হালকা background sound শুধু বন্ধুর মতো কথা বলার অংশে।
   শোনার আগে আস্তে বন্ধ হয়ে যাবে, শোনার সময় আর দোয়া শেখানোর
   সময় একদম বন্ধ — বাচ্চার আওয়াজ শুনতে সমস্যা হবে না।
6. আগের সব একই: সালাম আগে, একই script, night mode, loop,
   হালকা audio, screen-এ লেখা নেই, button লুকানো, tap লাগবে না।
   পুরোনো "চলো আমরা কিছু দোয়া শিখি" লাইন নেই।

প্রথমবার browser sound/microphone আটকালে বাবা-মা একবার tap করে
**Allow** করবে। তারপর বাচ্চার আর tap লাগবে না।

## GitHub-এ upload করার নিয়ম (update-03)

ZIP-এর নাম: `kids-app-github-update-03.zip`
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
- Repeat মজার mode-এর নিয়ম: `js/fun.js`
- Animation: `js/character-threejs.js`
- Design / রং: `css/style.css`
- Background ছবি: `assets/classroom-bg.webp`
- প্রতিটা update ZIP-এর নামে নম্বর থাকবে (update-03, update-03, ...)

## Recap / Revert switches

File: `data/config.js` — শুধু এই file-এ true/false বদলে GitHub-এ
এই একটা file upload করলেই revert হবে।

| Switch | এখন (default) | Revert করতে |
|---|---|---|
| `loopScript` | `true` — পুরো script loop হবে | `false` — script শেষে থামবে |
| `showFlowerButton` | `false` — flower button লুকানো | `true` — button আবার দেখা যাবে |
| `salaamFirst` | `true` — salaam সবার আগে | `false` — আগের startup |
| `nightMode` | `true` — রাতে night theme | `false` — সবসময় দিনের classroom |
| `backgroundSound` | `true` — হালকা background sound | `false` — background sound বন্ধ |
| `funMode` | `true` — repeat মজার mode | `false` — update-02-এর শেখা/শোনা আচরণ |
| `repeatPitch` | `1.35` — repeat গলার pitch | 1.25–1.4-এর মধ্যে বদলানো যায় |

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
