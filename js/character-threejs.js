// Lively Three.js shape teacher (the earlier main character).
// Character build, springy pose system and animation are preserved
// from teacher-3d: body/hand/head movement, wave while speaking,
// talk gestures, clap, celebrate jumps, tap stars/squash, blink,
// breathing, dress/drape/bow/flower follow-through.
// Only the old hardcoded lesson sequence was removed; the
// conversation engine now drives her through events.
import * as THREE from "three";

export function createThreeTeacher({ onTap }) {

/* =========================================================
   Lightweight renderer
   - adaptive 60/30 fps pacing, pixel ratio cap 1.5, no shadow map
   - shared geometry/materials and few meshes for low-end phones
   ========================================================= */
const reducedMotion = window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionScale = reducedMotion ? 0.35 : 1;

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  alpha: true,
  powerPreference: 'low-power'
});
let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 0);
if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
if (THREE.NoToneMapping !== undefined) {
  renderer.toneMapping = THREE.NoToneMapping;
}
renderer.domElement.setAttribute('role', 'img');
renderer.domElement.setAttribute('aria-label', 'ছোটদের জন্য হাসিখুশি 3D শিক্ষিকা');
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 50);
let distance = 6.1;
let targetDistance = distance;
cam.position.set(0, 1.48, distance);
cam.lookAt(0, 1.18, 0);

/* Soft pastel lighting keeps the original pink/magenta colours clear. */
scene.add(new THREE.HemisphereLight(0xffffff, 0xf3d6e8, 0.95));
const keyLight = new THREE.DirectionalLight(0xfff6ef, 0.85);
keyLight.position.set(3, 6, 5);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0xffd6ea, 0.4);
rimLight.position.set(-3.5, 3.5, -3.5);
scene.add(rimLight);

/* She stands on the rug in the picture; only a soft fake shadow. */
const contactShadow = new THREE.Mesh(
  new THREE.CircleGeometry(0.78, 32),
  new THREE.MeshBasicMaterial({ color: 0x8a3d74, transparent: true, opacity: 0.16, depthWrite: false })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.012;
contactShadow.scale.set(1, 0.42, 1);
scene.add(contactShadow);

/* Materials */
const mat = color => new THREE.MeshLambertMaterial({ color });
const skinMat   = new THREE.MeshLambertMaterial({
  color: 0xf6cba6, emissive: 0x1f0d06
});
const sleeveMat = mat(0xfffafc);
const skinDark  = mat(0xeeb08c);
const hijabMat  = mat(0xa3287f);   /* original magenta hijab */
const hijabDark = mat(0x7d1a60);   /* magenta shade for the drape */
const rimMat    = mat(0x8e1e6d);   /* deeper magenta face rim */
const dressMat  = new THREE.MeshLambertMaterial({ color: 0x9c1f78, side: THREE.DoubleSide });
const pinkMat   = mat(0xf5a3c7);   /* original soft pink bow and trims */
const whiteMat  = mat(0xfffafc);
const shoeMat   = mat(0xb02a88);
const greenMat  = mat(0x2e9e55);
const darkMat   = mat(0x1f1420);
const blushMat  = mat(0xf58fae);
const goldMat   = mat(0xfff0b8);
const mouthMat  = mat(0xc0475e);
const tongueMat = mat(0xf28bab);
const browMat   = mat(0x4a2c1d);
const smileMat  = new THREE.MeshLambertMaterial({ color: 0xc0475e, transparent: true });

/* Shared geometry keeps memory and setup cost low. */
const ballGeo = new THREE.SphereGeometry(1, 20, 14);
const smallBallGeo = new THREE.SphereGeometry(1, 14, 10);
const limbGeo = new THREE.CylinderGeometry(1, 0.92, 1, 14);

function addBall(parent, material, pos, scale, geo) {
  const m = new THREE.Mesh(geo || ballGeo, material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  parent.add(m);
  return m;
}
function addMesh(geo, material, parent, pos, scale, rot) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scale) m.scale.set(scale[0], scale[1], scale[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

/* =========================================================
   Chibi character: big head and eyes, short wide dress
   ========================================================= */
const character = new THREE.Group();
scene.add(character);

const torso = new THREE.Group();
character.add(torso);

const dressGroup = new THREE.Group();
torso.add(dressGroup);

/* Bell-shaped skirt: wide rounded hem narrowing to the waist. */
const dressProfile = [
  [0, 0], [0.68, 0], [0.675, 0.1], [0.61, 0.34], [0.51, 0.62],
  [0.45, 0.86], [0.435, 1.0], [0.425, 1.05], [0, 1.05]
].map(p => new THREE.Vector2(p[0], p[1]));
const dress = new THREE.Mesh(new THREE.LatheGeometry(dressProfile, 36), dressMat);
dressGroup.add(dress);

/* Waist ring and bow */
addMesh(new THREE.TorusGeometry(0.5, 0.045, 8, 32), pinkMat, dressGroup,
  [0, 0.84, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
const bowGroup = new THREE.Group();
bowGroup.position.set(0, 0.84, 0.47);
dressGroup.add(bowGroup);
addBall(bowGroup, pinkMat, [-0.13, 0, 0], [0.17, 0.11, 0.075]);
addBall(bowGroup, pinkMat, [0.13, 0, 0], [0.17, 0.11, 0.075]);
addBall(bowGroup, goldMat, [0, 0, 0.035], [0.065, 0.065, 0.055], smallBallGeo);
/* Hanging bow ribbons, reusing the shared limb geometry. */
[-1, 1].forEach(s => {
  addMesh(limbGeo, pinkMat, bowGroup, [s * 0.08, -0.17, 0.07],
    [0.045, 0.24, 0.024], [-0.22, 0, s * 0.22]);
});

/* Hem group pivots at the waist so it can lag behind body motion. */
const hemGroup = new THREE.Group();
hemGroup.position.y = 0.48;
dressGroup.add(hemGroup);
addMesh(new THREE.TorusGeometry(0.66, 0.028, 8, 40), pinkMat, hemGroup,
  [0, -0.445, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);

/* Twelve hem dots in one instanced draw call. */
const hemDots = new THREE.InstancedMesh(smallBallGeo, pinkMat, 12);
{
  const m = new THREE.Matrix4();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    m.makeScale(0.036, 0.036, 0.036);
    m.setPosition(Math.cos(a) * 0.66, -0.405, Math.sin(a) * 0.66);
    hemDots.setMatrixAt(i, m);
  }
  hemDots.instanceMatrix.needsUpdate = true;
}
hemGroup.add(hemDots);

/* Shoes */
[-0.23, 0.23].forEach(x => {
  addBall(torso, shoeMat, [x, 0.075, 0.49], [0.17, 0.095, 0.24]);
  addBall(torso, goldMat, [x, 0.14, 0.66], [0.038, 0.038, 0.038], smallBallGeo);
});

/* Stubby arms with shoulder and elbow pivots. */
function makeArm(side) {
  const shoulder = new THREE.Group();
  shoulder.position.set(side * 0.47, 0.94, 0);
  torso.add(shoulder);

  /* Magenta sleeve cap and upper arm, white forearm, pink cuff. */
  addBall(shoulder, hijabMat, [0, 0, 0], [0.145, 0.145, 0.145]);
  addMesh(limbGeo, hijabMat, shoulder, [0, -0.21, 0], [0.135, 0.42, 0.135]);

  const elbow = new THREE.Group();
  elbow.position.set(0, -0.43, 0);
  shoulder.add(elbow);

  addBall(elbow, hijabMat, [0, 0, 0], [0.125, 0.125, 0.125]);
  addMesh(limbGeo, sleeveMat, elbow, [0, -0.19, 0], [0.115, 0.38, 0.115]);
  addMesh(new THREE.TorusGeometry(0.11, 0.028, 8, 20), pinkMat, elbow,
    [0, -0.37, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);

  const wrist = new THREE.Group();
  wrist.position.set(0, -0.41, 0);
  elbow.add(wrist);
  addBall(wrist, skinMat, [0, -0.09, 0], [0.14, 0.16, 0.12]);
  addBall(wrist, skinMat, [-side * 0.12, -0.07, 0.045], [0.052, 0.052, 0.052], smallBallGeo);

  return { shoulder, elbow, baseY: 0.94 };
}
const armL = makeArm(-1);
const armR = makeArm(1);

/* Head */
const neck = new THREE.Group();
neck.position.set(0, 1.02, 0);
torso.add(neck);

const head = new THREE.Group();
head.position.set(0, 0.58, 0);
neck.add(head);

addBall(head, skinMat, [0, 0, 0], [0.76, 0.73, 0.71]);

/* Hijab cap, thick magenta rim framing the face, thin pale-gold trim. */
addMesh(
  new THREE.SphereGeometry(0.83, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.42),
  hijabMat, head, [0, 0.03, -0.02], [1, 0.97, 0.98]
);
addMesh(new THREE.TorusGeometry(0.56, 0.078, 10, 36), rimMat, head,
  [0, -0.015, 0.46], [1, 1.08, 1]);
addMesh(new THREE.TorusGeometry(0.565, 0.018, 6, 36), goldMat, head,
  [0, -0.015, 0.53], [1, 1.08, 1]);

/* Drape group lags behind head turns for follow-through. */
const drapeGroup = new THREE.Group();
head.add(drapeGroup);
addBall(drapeGroup, hijabDark, [0, -0.42, -0.3], [0.8, 0.88, 0.62]);
addBall(drapeGroup, hijabMat, [-0.65, -0.38, -0.05], [0.25, 0.68, 0.4]);
addBall(drapeGroup, hijabMat, [0.65, -0.38, -0.05], [0.25, 0.68, 0.4]);

/* Big eyes; iris groups move for gaze. */
const eyes = [];
const irisGroups = [];
[-0.27, 0.27].forEach(x => {
  const eye = new THREE.Group();
  eye.position.set(x, 0.025, 0.655);
  head.add(eye);
  addBall(eye, whiteMat, [0, 0, 0], [0.175, 0.205, 0.09]);

  const iris = new THREE.Group();
  iris.position.z = 0.055;
  eye.add(iris);
  addBall(iris, greenMat, [0, -0.008, 0], [0.12, 0.138, 0.055]);
  addBall(iris, darkMat, [0, -0.008, 0.045], [0.06, 0.078, 0.035], smallBallGeo);
  addBall(iris, whiteMat, [0.04, 0.045, 0.075], [0.026, 0.026, 0.018], smallBallGeo);
  addBall(iris, whiteMat, [-0.035, -0.045, 0.07], [0.014, 0.014, 0.012], smallBallGeo);
  eyes.push(eye);
  irisGroups.push(iris);

  const brow = addMesh(
    new THREE.TorusGeometry(0.11, 0.017, 6, 16, Math.PI * 0.62),
    browMat, head, [x, 0.245, 0.675]
  );
  brow.rotation.z = Math.PI / 2 - Math.PI * 0.31;

  /* Soft upper eyelash arc hugging the top of the eye. */
  const lash = addMesh(
    new THREE.TorusGeometry(0.172, 0.019, 6, 18, Math.PI * 0.85),
    darkMat, head, [x, 0.055, 0.7], [1, 1.12, 1]
  );
  lash.rotation.z = Math.PI * 0.075;
});

/* Cheeks and nose */
[-0.43, 0.43].forEach(x => {
  const cheek = addBall(head, blushMat, [x, -0.135, 0.595], [0.135, 0.078, 0.035]);
  cheek.rotation.y = x < 0 ? -0.38 : 0.38;
});
addBall(head, skinDark, [0, -0.095, 0.715], [0.037, 0.03, 0.037], smallBallGeo);

/* Closed smile crossfades into a smooth open mouth. */
const smile = addMesh(
  new THREE.TorusGeometry(0.088, 0.016, 6, 20, Math.PI),
  smileMat, head, [0, -0.215, 0.69]
);
smile.rotation.z = Math.PI;

const openMouth = new THREE.Group();
openMouth.position.set(0, -0.255, 0.68);
head.add(openMouth);
addBall(openMouth, mouthMat, [0, 0, 0], [0.088, 0.105, 0.038]);
addBall(openMouth, tongueMat, [0, -0.042, 0.028], [0.052, 0.036, 0.022], smallBallGeo);
openMouth.scale.set(0.7, 0.01, 1);
openMouth.visible = false;

/* Flower with its own spring lag. */
const flower = new THREE.Group();
flower.position.set(0.48, 0.42, 0.56);
head.add(flower);
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * Math.PI * 2;
  addBall(flower, pinkMat,
    [Math.cos(a) * 0.095, Math.sin(a) * 0.095, 0],
    [0.078, 0.078, 0.04], smallBallGeo);
}
addBall(flower, goldMat, [0, 0, 0.035], [0.043, 0.043, 0.043], smallBallGeo);

/* =========================================================
   Tap stars: one instanced mesh, animated only during a burst
   ========================================================= */
function makeStarGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.09 : 0.042;
    const a = Math.PI / 2 + i * Math.PI / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}
const STAR_COUNT = 12;
const starMat = new THREE.MeshBasicMaterial({
  color: 0xffc94d, transparent: true, opacity: 0,
  side: THREE.DoubleSide, depthWrite: false
});
const stars = new THREE.InstancedMesh(makeStarGeometry(), starMat, STAR_COUNT);
stars.visible = false;
stars.frustumCulled = false;
scene.add(stars);

const starData = [];
for (let i = 0; i < STAR_COUNT; i++) {
  starData.push({ vx: 0, vy: 0, vz: 0, spin: 0, phase: 0 });
}
let starLife = 0;
const starMatrix = new THREE.Matrix4();
const starPos = new THREE.Vector3();
const starQuat = new THREE.Quaternion();
const starScale = new THREE.Vector3();
const starEuler = new THREE.Euler();

function burstStars(count) {
  const n = Math.min(count || STAR_COUNT, STAR_COUNT);
  starLife = 0.78;
  stars.visible = true;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const speed = 0.75 + Math.random() * 0.55;
    starData[i].vx = Math.cos(a) * speed;
    starData[i].vy = Math.sin(a) * speed * 0.72 + 0.55;
    starData[i].vz = 0.25 + Math.random() * 0.35;
    starData[i].spin = (Math.random() - 0.5) * 9;
    starData[i].phase = Math.random() * Math.PI * 2;
  }
}

function updateStars(dt) {
  if (starLife <= 0) return;
  starLife -= dt;
  if (starLife <= 0) {
    stars.visible = false;
    starMat.opacity = 0;
    return;
  }
  const age = 0.78 - starLife;
  const fade = Math.min(1, starLife / 0.28);
  starMat.opacity = fade;
  for (let i = 0; i < STAR_COUNT; i++) {
    const s = starData[i];
    starPos.set(
      s.vx * age,
      1.48 + s.vy * age - 0.55 * age * age,
      0.55 + s.vz * age
    );
    starEuler.set(0, 0, s.phase + s.spin * age);
    starQuat.setFromEuler(starEuler);
    const pop = Math.min(1, age / 0.12);
    const sc = pop * (0.75 + 0.25 * Math.sin(s.phase + age * 10));
    starScale.set(sc, sc, sc);
    starMatrix.compose(starPos, starQuat, starScale);
    stars.setMatrixAt(i, starMatrix);
  }
  stars.instanceMatrix.needsUpdate = true;
}

/* =========================================================
   Pose system: springy values + crossfade between states
   ========================================================= */
const POSE_KEYS = [
  'liftL', 'liftR', 'fwdL', 'fwdR', 'elbXL', 'elbXR', 'elbZL', 'elbZR',
  'headX', 'headY', 'headZ', 'mouth', 'rootX', 'rootY', 'squash',
  'lean', 'twist'
];
const cur = {};
const vel = {};
POSE_KEYS.forEach(k => { cur[k] = 0; vel[k] = 0; });
cur.liftL = cur.liftR = 0.24;
cur.elbXL = cur.elbXR = -0.32;
cur.squash = 1;

/* Softer springs for arms/head, firmer for jumps and mouth. */
const SPRINGS = {
  mouth: [78, 16], rootY: [72, 12.5], squash: [85, 13.5],
  rootX: [38, 10.5], lean: [38, 10.5], twist: [34, 10],
  headX: [42, 11.5], headY: [36, 10.5], headZ: [42, 11.5]
};
const DEFAULT_SPRING = [42, 11.5];

const clamp = THREE.MathUtils.clamp;
const smoothstep = x => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};

/* Future Bangla voice hook: an audio analyser can call
   setTeacherVoiceLevel(level) with 0..1 while speaking, then
   setTeacherVoiceLevel(0, false) when playback ends. Until then,
   the talk state uses the gentle procedural mouth motion below. */
let voiceTarget = 0;
let voiceLevel = 0;
let voiceActive = false;
window.setTeacherVoiceLevel = function (level, active) {
  voiceTarget = clamp(Number(level) || 0, 0, 1);
  voiceActive = active !== false;
};

/* True only while a recorded line is actually sounding, so the
   mouth and hands move with the voice and rest in the pauses. */
let speaking = false;

/* Jump with anticipation crouch, stretch in the air, squash on landing. */
function jumpPose(phase, height) {
  phase = ((phase % 1) + 1) % 1;
  if (phase < 0.2) {
    return { y: 0, squash: 1 - 0.115 * smoothstep(phase / 0.2) };
  }
  if (phase < 0.62) {
    const u = (phase - 0.2) / 0.42;
    return {
      y: height * 4 * u * (1 - u),
      squash: 1 + 0.055 * Math.sin(u * Math.PI)
    };
  }
  if (phase < 0.8) {
    const u = (phase - 0.62) / 0.18;
    return { y: 0, squash: 1 - 0.1 * Math.sin(u * Math.PI) };
  }
  const u = (phase - 0.8) / 0.2;
  return { y: 0, squash: 1 + 0.018 * Math.sin(u * Math.PI) };
}

function targetFor(state, p, t) {
  /* Idle base: breathing, weight shift, slow looking around. */
  const breath = Math.sin(t * 1.85);
  const T = {
    liftL: 0.24 + Math.sin(t * 1.85 + 0.5) * 0.035,
    liftR: 0.24 + Math.sin(t * 1.85) * 0.035,
    fwdL: -0.05 + Math.cos(t * 1.85) * 0.025,
    fwdR: -0.05 + Math.cos(t * 1.85 + 0.5) * 0.025,
    elbXL: -0.32, elbXR: -0.32,
    elbZL: Math.sin(t * 0.9) * 0.045,
    elbZR: -Math.sin(t * 0.9) * 0.045,
    headX: 0.02 + Math.sin(t * 0.8) * 0.028,
    headY: Math.sin(t * 0.42) * 0.32 + Math.sin(t * 0.17) * 0.12,
    headZ: Math.sin(t * 0.55) * 0.045,
    mouth: 0,
    rootX: Math.sin(t * 0.55) * 0.045,
    rootY: 0,
    squash: 1 + breath * 0.008,
    lean: Math.sin(t * 0.55 + 0.7) * 0.035,
    twist: Math.sin(t * 0.42) * 0.05
  };

  if (state === 'salaam') {
    /* Gentle wave, head tilted, mouth follows the salaam voice. */
    const w = Math.sin(p * 4.6);
    const c = Math.cos(p * 4.6);
    T.liftR = 2.48 + w * 0.08;
    T.fwdR = -0.28 + c * 0.13;
    T.elbXR = -0.48 + c * 0.14;
    T.elbZR = w * 0.42;
    T.liftL = 0.3 + Math.sin(p * 2.0) * 0.04;
    T.headY = Math.sin(p * 0.8) * 0.12;
    T.headZ = 0.07 + w * 0.02;
    T.headX = 0.03;
    if (speaking) {
      const syllable = 0.55 + 0.4 * Math.sin(p * 8.4) + 0.12 * Math.sin(p * 13.7 + 1.2);
      T.mouth = clamp(syllable, 0, 1) * 0.85;
    } else {
      T.mouth = 0;
    }
    T.rootX = 0.02;
    T.rootY = Math.abs(Math.sin(p * 2.3)) * 0.02 * motionScale;
    T.lean = -0.02;
  } else if (state === 'wave') {
    const w = Math.sin(p * 6.4);
    const c = Math.cos(p * 6.4);
    T.liftR = 2.56 + w * 0.1;
    T.fwdR = -0.3 + c * 0.17;          /* hand travels in an arc */
    T.elbXR = -0.5 + c * 0.18;
    T.elbZR = w * 0.56;
    T.liftL = 0.3 + Math.sin(p * 2.2) * 0.05;
    T.headY = Math.sin(p * 0.9) * 0.16;
    T.headZ = 0.09 + w * 0.025;
    T.mouth = 0.16 + 0.08 * (0.5 + 0.5 * Math.sin(p * 3.2));
    T.rootX = 0.025;
    T.rootY = Math.abs(Math.sin(p * 3.2)) * 0.028 * motionScale;
    T.lean = -0.025;
  } else if (state === 'talk') {
    const g1 = Math.sin(p * 2.45);
    const g2 = Math.sin(p * 2.45 + Math.PI);
    T.liftL = 0.5 + g1 * 0.13;
    T.liftR = 0.5 + g2 * 0.13;
    T.fwdL = -0.64 + Math.cos(p * 2.45) * 0.17;       /* arcing gestures */
    T.fwdR = -0.64 + Math.cos(p * 2.45 + Math.PI) * 0.17;
    T.elbXL = -0.98 + g2 * 0.16;
    T.elbXR = -0.98 + g1 * 0.16;
    T.elbZL = g1 * 0.2;
    T.elbZR = g2 * 0.2;
    T.headX = 0.055 + Math.sin(p * 2.7) * 0.045;
    T.headY = Math.sin(p * 0.65) * 0.14;
    T.headZ = Math.sin(p * 1.3) * 0.035;
    T.rootX = Math.sin(p * 1.25) * 0.025;
    T.lean = Math.sin(p * 1.25 + 0.6) * 0.025;
    T.twist = Math.sin(p * 0.65) * 0.035;

    /* Volume-like mouth: phrases with pauses, soft syllables inside.
       A real voice level, when connected later, replaces this shape. */
    if (!speaking) {
      T.mouth = 0;
    } else if (voiceActive) {
      T.mouth = clamp(voiceLevel * 1.05, 0, 1);
    } else {
      const phrase = 0.5 + 0.5 * Math.sin(p * 1.35 - 0.7);
      const gate = smoothstep((phrase - 0.16) / 0.3);
      const syllable = 0.58 + 0.38 * Math.sin(p * 9.2) + 0.08 * Math.sin(p * 15.8 + 1.1);
      T.mouth = clamp(gate * syllable, 0, 1) * 0.9;
    }
  } else if (state === 'clap') {
    const osc = Math.cos(p * 9.6);
    const jump = jumpPose(p / 0.68, 0.1 * motionScale);
    T.liftL = T.liftR = -0.17 - 0.15 * (0.5 + 0.5 * osc);
    T.fwdL = T.fwdR = -1.16 + Math.sin(p * 9.6) * 0.08;
    T.elbXL = T.elbXR = -1.42 + osc * 0.08;
    T.elbZL = -osc * 0.1;
    T.elbZR = osc * 0.1;
    T.headX = 0.07;
    T.headY = Math.sin(p * 2.4) * 0.06;
    T.headZ = Math.sin(p * 4.8) * 0.03;
    T.mouth = speaking
      ? clamp(0.55 + 0.4 * Math.sin(p * 9.2), 0, 1) * 0.85
      : 0.2 + 0.08 * (0.5 + 0.5 * osc);
    T.rootX = 0;
    T.rootY = jump.y;
    T.squash = 1 + (jump.squash - 1) * motionScale;
    T.lean = Math.sin(p * 4.8) * 0.02;
    T.twist = 0;
  } else if (state === 'celebrate') {
    const jump = jumpPose(p / 0.95, 0.34 * motionScale);
    const sway = Math.sin(p * 5.2);
    T.liftL = 2.84 + sway * 0.13;
    T.liftR = 2.84 - sway * 0.13;
    T.fwdL = -0.18 + Math.cos(p * 5.2) * 0.18;
    T.fwdR = -0.18 - Math.cos(p * 5.2) * 0.18;
    T.elbXL = T.elbXR = -0.2 + Math.sin(p * 5.2 + 1) * 0.14;
    T.elbZL = -0.3 - sway * 0.18;
    T.elbZR = 0.3 - sway * 0.18;
    T.headX = -0.17;
    T.headY = Math.sin(p * 2.6) * 0.22;
    T.headZ = Math.sin(p * 2.6) * 0.06;
    T.mouth = speaking
      ? clamp(0.55 + 0.4 * Math.sin(p * 9.2), 0, 1) * 0.85
      : 0.42 + 0.14 * Math.sin(p * 5.2);
    T.rootX = Math.sin(p * 2.6) * 0.02;
    T.rootY = jump.y;
    T.squash = 1 + (jump.squash - 1) * motionScale;
    T.lean = sway * 0.035;
    T.twist = Math.sin(p * 2.6) * 0.05;
  } else if (state === 'listen') {
    /* CLEARLY listening (update-02, Hojaifa's phone feedback):
       right hand cupped to her ear, ear/head leaned toward the
       child, head tilted, closed-mouth smile, gentle nodding
       sway. Unmistakably different from speaking. */
    const nod = Math.sin(p * 1.7);
    T.liftR = 2.02 + nod * 0.035;      /* right arm raised to ear */
    T.fwdR = -0.34;
    T.elbXR = -2.18 + nod * 0.05;      /* forearm folded, hand at ear */
    T.elbZR = 0.38;
    T.liftL = 0.34 + Math.sin(p * 1.6) * 0.03;
    T.fwdL = -0.38;
    T.elbXL = -0.62;
    T.elbZL = -0.08;
    T.headX = 0.13 + nod * 0.025;      /* lean in toward child */
    T.headY = -0.20 + Math.sin(p * 0.5) * 0.04; /* ear turned to child */
    T.headZ = -0.24 + Math.sin(p * 0.9) * 0.02; /* clear head tilt */
    T.mouth = 0;                       /* closed-mouth smile */
    T.rootX = 0.055 + Math.sin(p * 0.8) * 0.012; /* shift toward ear side */
    T.rootY = 0.014 + Math.sin(p * 1.6) * 0.006;
    T.lean = 0.085;
    T.twist = -0.05;
  }
  return T;
}

/* Secondary springs for dress hem, hijab drape, bow and flower. */
function makeSpring() { return { x: 0, v: 0 }; }
const skirtLag = makeSpring();
const drapeLagY = makeSpring();
const drapeLagZ = makeSpring();
const bowLag = makeSpring();
const flowerLag = makeSpring();
const tapSquash = makeSpring();

function springTo(s, target, stiffness, damping, dt) {
  s.v += ((target - s.x) * stiffness - s.v * damping) * dt;
  s.x += s.v * dt;
  return s.x;
}

/* Blink, sometimes a quick double blink. */
let blinkTimer = 1.8 + Math.random() * 2;
let blinkPhase = -1;
let blinkCount = 1;
function updateBlink(dt) {
  let s = 1;
  if (blinkPhase < 0) {
    blinkTimer -= dt;
    if (blinkTimer <= 0) {
      blinkPhase = 0;
      blinkCount = Math.random() < 0.22 ? 2 : 1;
    }
  }
  if (blinkPhase >= 0) {
    blinkPhase += dt;
    const one = 0.16;
    const local = blinkPhase % one;
    s = Math.max(0.08, 1 - Math.sin((local / one) * Math.PI) * 0.92);
    if (blinkPhase >= one * blinkCount) {
      blinkPhase = -1;
      blinkTimer = 2.3 + Math.random() * 2.6;
      s = 1;
    }
  }
  eyes[0].scale.y = s;
  eyes[1].scale.y = s;
}


/* =========================================================
   Character adapter: the conversation engine talks in events
   (greet / talk / praise / idle / idle-attract). This lively
   Three.js teacher maps them to her springy poses. A future
   Blender character only has to answer the same events.
   ========================================================= */
let pose = 'salaam';
let prevState = 'salaam';
let prevStatePhase = 0;
let stateTime = 0;
let blendTime = 1;
let isAttracting = false;

function setPose(next) {
  prevState = isAttracting ? 'clap' : pose;
  prevStatePhase = stateTime;
  isAttracting = false;
  pose = next;
  stateTime = 0;
  blendTime = 0;
}

function startAttractClap() {
  isAttracting = true;
  prevState = pose;
  prevStatePhase = stateTime;
  stateTime = 0;
  blendTime = 0;
}

const EVENT_POSES = { greet: 'salaam', talk: 'talk', praise: 'celebrate', idle: 'idle', listen: 'listen' };

/* Input: tap = next action, drag = rotate, scroll/pinch = zoom */
const canvas = renderer.domElement;
let isDown = false, moved = false, startX = 0, startY = 0, lastX = 0;
let targetRotY = 0;
let rotY = 0, rotVel = 0;
const pointers = new Map();
let pinchDist = 0;

canvas.addEventListener('pointerdown', e => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) {
    isDown = true;
    moved = false;
    startX = lastX = e.clientX;
    startY = e.clientY;
  } else if (pointers.size === 2) {
    moved = true;
    const pts = [...pointers.values()];
    pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }
  try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
});

canvas.addEventListener('pointermove', e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 2) {
    const pts = [...pointers.values()];
    const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchDist > 0 && d > 0) {
      targetDistance = clamp(targetDistance * (pinchDist / d), 3.6, 9.5);
    }
    pinchDist = d;
    moved = true;
    return;
  }

  if (!isDown) return;
  const dx = e.clientX - lastX;
  lastX = e.clientX;
  if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) moved = true;
  if (moved) targetRotY += dx * 0.01;
});

function endPointer(e) {
  const wasSingle = pointers.size === 1;
  pointers.delete(e.pointerId);
  if (wasSingle && isDown && !moved) onTap();
  if (pointers.size === 0) {
    isDown = false;
    pinchDist = 0;
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', e => {
  pointers.delete(e.pointerId);
  if (pointers.size === 0) { isDown = false; pinchDist = 0; }
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  targetDistance = clamp(targetDistance + e.deltaY * 0.004, 3.6, 9.5);
}, { passive: false });

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h);
  cam.aspect = w / h;
  cam.fov = cam.aspect < 0.8 ? 50 : 35;
  cam.updateProjectionMatrix();
}
window.addEventListener('resize', onResize);
onResize();

/* Apply eased pose values to the character. */
let prevHeadY = 0, prevHeadZ = 0, prevLean = 0, prevRootY = 0;

function applyPose(dt, t) {
  armL.shoulder.rotation.z = -cur.liftL;
  armL.shoulder.rotation.x = cur.fwdL;
  armL.elbow.rotation.x = cur.elbXL;
  armL.elbow.rotation.z = cur.elbZL;

  armR.shoulder.rotation.z = cur.liftR;
  armR.shoulder.rotation.x = cur.fwdR;
  armR.elbow.rotation.x = cur.elbXR;
  armR.elbow.rotation.z = cur.elbZR;

  /* Breathing lifts shoulders and head very slightly. */
  const breath = Math.sin(t * 1.85);
  armL.shoulder.position.y = armL.baseY + breath * 0.012;
  armR.shoulder.position.y = armR.baseY + breath * 0.012;
  head.position.y = 0.58 + breath * 0.01;
  dressGroup.scale.set(1 + breath * 0.008, 1 + breath * 0.006, 1 + breath * 0.008);

  neck.rotation.set(cur.headX, cur.headY, cur.headZ);

  /* Gaze follows the head turn a little. */
  const gazeX = Math.sin(cur.headY) * 0.035;
  const gazeY = -cur.headX * 0.035;
  irisGroups[0].position.x = gazeX;
  irisGroups[1].position.x = gazeX;
  irisGroups[0].position.y = gazeY;
  irisGroups[1].position.y = gazeY;

  /* Whole-body squash keeps the feet planted at the floor. */
  const squashY = clamp(cur.squash + tapSquash.x, 0.78, 1.18);
  const squashXZ = 1 + (1 - squashY) * 0.55;
  character.scale.set(squashXZ, squashY, squashXZ);
  character.position.x = cur.rootX;
  character.position.y = Math.max(0, cur.rootY);
  character.rotation.y = rotY;
  torso.rotation.z = cur.lean;
  torso.rotation.y = cur.twist;

  /* Shadow shrinks and fades as she jumps. */
  const air = clamp(cur.rootY / 0.34, 0, 1);
  const sh = 1 - air * 0.32;
  contactShadow.scale.set(sh, 0.42 * sh, 1);
  contactShadow.material.opacity = 0.16 - air * 0.07;
  contactShadow.position.x = cur.rootX;

  /* Follow-through from body/head velocity. */
  const headYVel = dt > 0 ? (cur.headY - prevHeadY) / dt : 0;
  const headZVel = dt > 0 ? (cur.headZ - prevHeadZ) / dt : 0;
  const leanVel = dt > 0 ? (cur.lean - prevLean) / dt : 0;
  const rootYVel = dt > 0 ? (cur.rootY - prevRootY) / dt : 0;
  prevHeadY = cur.headY;
  prevHeadZ = cur.headZ;
  prevLean = cur.lean;
  prevRootY = cur.rootY;

  hemGroup.rotation.z = springTo(skirtLag, clamp(-leanVel * 0.055, -0.16, 0.16), 42, 7.5, dt);
  hemGroup.rotation.x = clamp(rootYVel * 0.035, -0.08, 0.08);
  drapeGroup.rotation.y = springTo(drapeLagY, clamp(-headYVel * 0.045, -0.14, 0.14), 38, 7, dt);
  drapeGroup.rotation.z = springTo(drapeLagZ, clamp(-headZVel * 0.05, -0.12, 0.12), 38, 7, dt);
  bowGroup.rotation.x = springTo(bowLag, clamp(-rootYVel * 0.09, -0.22, 0.22), 55, 8, dt);
  flower.rotation.z = springTo(flowerLag, clamp(-headZVel * 0.09, -0.25, 0.25), 60, 8, dt);

  /* Mouth: open shape grows while the smile fades, no hard swap. */
  const open = clamp(cur.mouth, 0, 1);
  openMouth.visible = open > 0.03;
  openMouth.position.y = -0.255 - open * 0.018;
  openMouth.scale.set(0.65 + open * 0.4, Math.max(0.01, open), 1);
  smileMat.opacity = clamp(1 - open * 1.7, 0, 1);
  smile.visible = smileMat.opacity > 0.02;
  const smileScale = 1 - open * 0.25;
  smile.scale.set(smileScale, smileScale, 1);
}

let animT = 0;
let fpsFrames = 0;
let fpsLast = performance.now();
let lastFrame = 0;
let lastRender = 0;
let slowFrameEma = 1 / 60;
let framesSinceCheck = 0;
let frameInterval = 15.5;

document.addEventListener('visibilitychange', () => {
  /* Reset timing so returning to the tab does not cause a jump. */
  lastFrame = performance.now();
  lastRender = 0;
});

function loop(now) {
  requestAnimationFrame(loop);
  if (document.hidden) {
    lastFrame = now;
    return;
  }
  if (lastRender && now - lastRender < frameInterval) return;

  let dt = lastFrame ? (now - lastFrame) / 1000 : 1 / 30;
  lastFrame = now;
  lastRender = now;
  if (!(dt > 0)) dt = 1 / 30;

  /* If the phone cannot hold the frame rate, first step resolution
     down, then settle at 30 fps so motion stays even, not choppy. */
  if (dt < 0.12) {
    slowFrameEma = slowFrameEma * 0.94 + dt * 0.06;
    framesSinceCheck++;
    if (framesSinceCheck >= 90) {
      framesSinceCheck = 0;
      if (slowFrameEma > 0.026) {
        if (pixelRatio > 1) {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          onResize();
        } else {
          frameInterval = 31;
        }
      }
    }
  }
  dt = Math.min(dt, 0.05);

  animT += dt;
  stateTime += dt;
  blendTime += dt;

  /* Smooth any future voice level before it reaches the mouth. */
  voiceLevel += (voiceTarget - voiceLevel) * (1 - Math.exp(-dt * 18));
  if (!voiceActive && voiceLevel < 0.001) voiceLevel = 0;

  /* Crossfade pose targets from the previous state to the new one. */
  const activeState = isAttracting ? 'clap' : pose;
  const current = targetFor(activeState, stateTime, animT);
  let target = current;
  if (blendTime < 0.55) {
    const previous = targetFor(prevState, prevStatePhase + blendTime, animT);
    const w = smoothstep(blendTime / 0.55);
    target = {};
    POSE_KEYS.forEach(k => { target[k] = previous[k] + (current[k] - previous[k]) * w; });
  }

  /* Spring integration in two substeps stays stable at either pace. */
  const sub = dt / 2;
  for (let s = 0; s < 2; s++) {
    POSE_KEYS.forEach(k => {
      const sp = SPRINGS[k] || DEFAULT_SPRING;
      vel[k] += ((target[k] - cur[k]) * sp[0] - vel[k] * sp[1]) * sub;
      cur[k] += vel[k] * sub;
    });
    springTo(tapSquash, 0, 90, 10, sub);
  }

  /* Smooth rotation and zoom. */
  rotVel += ((targetRotY - rotY) * 42 - rotVel * 11) * dt;
  rotY += rotVel * dt;
  distance += (targetDistance - distance) * (1 - Math.exp(-dt * 7));

  if (document.body.classList.contains('speaking') !== speaking) {
    document.body.classList.toggle('speaking', speaking);
  }
  applyPose(dt, animT);
  updateBlink(dt);
  updateStars(dt);

  cam.position.z = distance;
  cam.lookAt(0, 1.18, 0);
  fpsFrames++;
  if (now - fpsLast >= 500) {
    const fpsEl = document.getElementById('fps');
    if (fpsEl) fpsEl.textContent = Math.round(fpsFrames * 1000 / (now - fpsLast)) + ' fps · test';
    fpsFrames = 0;
    fpsLast = now;
  }
  renderer.render(scene, cam);
}
requestAnimationFrame(loop);


return {
  onEvent(event, step) {
    if (event === 'idle-attract') { startAttractClap(); return; }
    const hint = event === 'listen' ? 'listen' : (step && step.poseHint);
    setPose(hint || EVENT_POSES[event] || 'idle');
  },
  setSpeaking(value) { speaking = !!value; },
  tapFeedback(stars) {
    tapSquash.v -= 2.4 * motionScale;
    burstStars(stars || 12);
  },
  burstStars(count) { burstStars(count); },
};
}
