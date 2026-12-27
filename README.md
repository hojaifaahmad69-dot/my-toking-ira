# Kids Talking App

ছোটদের talking teacher app। Screen-এ কোনো লেখা নেই, একটা flower button আছে।

## GitHub-এ upload করার নিয়ম

1. এই ZIP fileটা খুলো (unzip করো)।
2. GitHub-এ তোমার `my-toking-ira` repository খোলো।
3. **Add file → Upload files**-এ যাও।
4. ZIP খুলে পাওয়া সব file আর folder (`index.html`, `css`, `js`, `data`, `audio`, `assets`) একসঙ্গে drag করে upload করো। খেয়াল রাখো: `index.html` যেন repository-র মূল জায়গায় (root-এ) থাকে, কোনো folder-এর ভিতরে না।
5. নিচে **Commit changes** চাপো।
6. একটু অপেক্ষা করে live link খোলো: https://hojaifaahmad69-dot.github.io/my-toking-ira/
7. প্রথম tap-এই microphone **Allow** চাইবে। বাবা-মা একবার Allow করলেই Chrome এই site-এর জন্য মনে রাখবে, পরে app খুললে আর চাইবে না। (প্রথমবার automatic allow হয় না, এটা browser-এর নিয়ম।)
8. Teacher বলবে "খাবারের শুরুতে পড়তে হয় বিসমিল্লাহ", তারপর চুপ করে শুনবে। তখন বলো: বিসমিল্লাহ। চুপ থাকলে সে বলবে "বলো, দোয়াটা বলো", আবার শুনবে।

## পরে update করার নিয়ম

পুরো app আবার upload করতে হবে না। শুধু বদলানো fileটা একই নামে, একই folder-এ upload করলেই live app update হবে।

- নতুন কথা / lesson: `data/lessons.js` আর নতুন `audio/` file
- দোয়া শোনার শব্দ: `data/listen.js`
- Animation: `js/character-threejs.js`
- Design / রং: `css/style.css`
- Background ছবি: `assets/classroom-bg.webp`
- নতুন audio যোগ হলে: `audio/` folder-এ নতুন `.mp3` file

## File গুলো কী

- `index.html` — মূল page
- `css/style.css` — design
- `js/app.js` — সব জোড়া দেওয়া + microphone শোনা
- `js/engine.js` — কথা বলার নিয়ম (কখন বলবে, কখন শুনবে, কখন অপেক্ষা করবে)
- `js/character-threejs.js` — teacher-এর animation
- `data/lessons.js` — সব কথা আর কোনটার পর কোনটা
- `data/listen.js` — কোন শব্দ শুনলে ঠিক ধরবে
- `audio/` — সব voice file
- `assets/` — background ছবি
