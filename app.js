(() => {
  "use strict";

  const BPM = 96;
  const BAR_SECONDS = 2.5;
  const SAMPLE_RATE = 48000;
  const TOLERANCE_S = 0.175;
  const BTN_KEY_HINT = { TRIANGLE: "↑", CIRCLE: "→", CROSS: "↓", SQUARE: "←" };

  const OPENING_END = 15;
  const OPENING_AUDIO = "intro/coach-dill-opening.wav";
  const openingVideo = document.getElementById("opening-video");
  let openingSource = null;
  let openingActive = false;
  let starting = false;

  const COACH_SOLO = {
    1: "intro_a_01_02.wav",
    3: "intro_b_03_04.wav",
    5: "setup1_05_06.wav",
    19: "setup2_19_20.wav",
    33: "setup3_33_34.wav",
    47: "bridge_a_47_48.wav",
    49: "bridge_b_49_50.wav",
    61: "outro_a_61_62.wav",
    63: "outro_b_63_64.wav",
  };
  const COACH_CALLS = {
    7: "call_p01.wav",
    9: "call_p02.wav",
    11: "call_p03.wav",
    13: "call_p04.wav",
    15: "call_p05.wav",
    17: "call_p06.wav",
    21: "call_p07.wav",
    23: "call_p08.wav",
    25: "call_p09.wav",
    27: "call_p10.wav",
    29: "call_p11.wav",
    31: "call_p12.wav",
    35: "call_p13.wav",
    37: "call_p14.wav",
    39: "call_p15.wav",
    41: "call_p16.wav",
    43: "call_p17.wav",
    45: "call_p18.wav",
    51: "call_p19.wav",
    53: "call_p20.wav",
    55: "call_p21.wav",
    57: "call_p22.wav",
  };
  const COACH_REACTIONS = [
    "react_good_1.wav", "react_good_2.wav", "react_bad_1.wav", "react_bad_2.wav",
    "outro_fail_a_61_62.wav", "outro_fail_b_63_64.wav",
  ];

  // --- Three.js Setup (Matched to Stage 01 Key Art Palette) ---
  const canvas = document.getElementById("webgl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x34c6c8);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 2.35, 9.10);
  const camLookTarget = new THREE.Vector3(0, 1.25, 1.8);
  camera.lookAt(camLookTarget);

  function handleViewportResize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  new ResizeObserver(handleViewportResize).observe(canvas);
  window.addEventListener("resize", handleViewportResize);
  window.addEventListener("orientationchange", () => setTimeout(handleViewportResize, 120));

  const registration = window.reviewContactRegistration;
  const courtContactY = 0.018;
  const reviewArt = (file) => `review-art/${file}`;
  const heroArt = (pose) => reviewArt(`${pose}.png`);
  const groundedCenter = (height, sole) => courtContactY + height * (sole - 0.5);

  const texLoader = new THREE.TextureLoader();
  const textures = {};
  function loadTex(path, repeatX = 1) {
    if (textures[path] && repeatX === 1) return textures[path];
    const t = texLoader.load(path);
    t.encoding = (path.startsWith("review-art/") || path.startsWith("dill/")) ? renderer.outputEncoding : THREE.sRGBEncoding;
    if (repeatX > 1) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(repeatX, 1);
    }
    if (repeatX === 1) textures[path] = t;
    return t;
  }

  function addFlatBox(parent, w, h, d, color, x, y, z) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function makeCutoutPlane(path, width, height, x = 0, y = 0, z = 0, repeatX = 1, segs = 6) {
    const geo = new THREE.PlaneGeometry(width, height, segs, segs);
    geo.userData.basePos = geo.attributes.position.array.slice();
    geo.userData.w = width;
    geo.userData.h = height;
    const mat = new THREE.MeshBasicMaterial({
      map: loadTex(path, repeatX),
      transparent: true,
      alphaTest: 0.10,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    return mesh;
  }

  function bendPaperMesh(mesh, curlAmount, leanAmount = 0) {
    const geo = mesh.geometry;
    const base = geo.userData.basePos;
    if (!base) return;
    const pos = geo.attributes.position;
    const hw = geo.userData.w * 0.5 || 1;
    const hh = geo.userData.h * 0.5 || 1;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const nx = bx / hw;
      const ny = (by + hh) / (2 * hh);
      const bz = curlAmount * (nx * nx) + leanAmount * (ny * ny);
      pos.setXYZ(i, bx, by, bz);
    }
    pos.needsUpdate = true;
  }

  // 1. Stage 01 Key Art Backdrop + Royal-Indigo & Golden-Apron 3D Court
  const courtEnv = new THREE.Group();
  scene.add(courtEnv);

  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(54, 42),
    new THREE.MeshBasicMaterial({ color: 0xffc125 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.set(0, -0.02, -4);
  courtEnv.add(grass);

  const courtMain = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 13.0),
    new THREE.MeshBasicMaterial({ color: 0x4356c6 })
  );
  courtMain.rotation.x = -Math.PI / 2;
  courtMain.position.set(0, 0, 0);
  courtEnv.add(courtMain);

  const kitchenZone = new THREE.Mesh(
    new THREE.PlaneGeometry(9.8, 3.3),
    new THREE.MeshBasicMaterial({ color: 0x586be0 })
  );
  kitchenZone.rotation.x = -Math.PI / 2;
  kitchenZone.position.set(0, 0.004, 0);
  courtEnv.add(kitchenZone);

  const lineColor = 0xfff5e4;
  const lineH = (z, w = 9.8) => addFlatBox(courtEnv, w, 0.015, 0.18, lineColor, 0, 0.010, z);
  const lineV = (x) => addFlatBox(courtEnv, 0.18, 0.015, 11.4, lineColor, x, 0.010, 0);
  const legacyCourtNodes = [
    courtMain,
    kitchenZone,
    lineH(1.65),
    lineH(-1.65),
    lineH(5.6),
    lineH(-5.6),
    lineV(-4.9),
    lineV(4.9),
    addFlatBox(courtEnv, 0.14, 0.015, 3.9, lineColor, 0, 0.010, 3.6),
    addFlatBox(courtEnv, 0.14, 0.015, 3.9, lineColor, 0, 0.010, -3.6),
    addFlatBox(courtEnv, 0.18, 1.05, 0.18, 0x7b42bc, -4.95, 0.525, -0.4),
    addFlatBox(courtEnv, 0.18, 1.05, 0.18, 0x7b42bc, 4.95, 0.525, -0.4),
    addFlatBox(courtEnv, 0.20, 0.14, 0.20, 0xffd21f, -4.95, 1.12, -0.4),
    addFlatBox(courtEnv, 0.20, 0.14, 0.20, 0xffd21f, 4.95, 1.12, -0.4),
  ];
  const netMesh = makeCutoutPlane("art/sprites/court_net.png", 9.8, 1.15, 0, 0.58, -0.4, 1, 2);
  netMesh.material.opacity = 0.78;
  courtEnv.add(netMesh);
  legacyCourtNodes.push(netMesh);

  function ensureStage01Env() {
    if (window.Stage01Env && !window.Stage01Env.isInitialized) {
      window.Stage01Env.init({ THREE, scene, renderer, legacyCourtNodes, backdropPlane });
    }
  }

  // Stage 01 Pickleball Rec Center Key Art Backdrop
  const backdropPlane = makeCutoutPlane("art/sprites/stage01_backdrop_v2.jpg", 30.0, 16.875, 0, 4.20, -10.5, 1, 4);
  backdropPlane.material.transparent = false;
  backdropPlane.material.alphaTest = 0;
  courtEnv.add(backdropPlane);
  const ensemble = window.CourtEnsemble.attach(THREE,backdropPlane);

  // Two musical paper cutouts launch from the painted bin on a completed fill.
  const accents = ['#ffd21f','#34c6c8'].map(color=>{
    const paper=document.createElement("canvas");
    paper.width=paper.height=96;
    const ctx=paper.getContext("2d");
    const note=new Path2D("M38 63 V20 L78 9 Q87 33 51 39 V70 C51 87 10 94 10 75 Q10 57 38 63Z");
    ctx.lineJoin="round";
    ctx.strokeStyle="#fff5e4";ctx.lineWidth=15;ctx.stroke(note);
    ctx.strokeStyle="#3b1c52";ctx.lineWidth=9;ctx.stroke(note);
    ctx.fillStyle=color;ctx.fill(note);
    const texture=new THREE.CanvasTexture(paper);
    texture.encoding=renderer.outputEncoding;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
    mesh.visible=false;
    backdropPlane.add(mesh);
    return mesh;
  });
  function binBeat(age) {
    accents.forEach((note,i)=>{
      const u=(age-i*.10)/.42;
      note.visible=!reduceMotion && u>=0 && u<1;
      if(!note.visible)return;
      note.position.set(-2.19+(i?1:-1)*u*.95,-1.38+1.8*u,.12);
      note.rotation.z=(i?1:-1)*(.45-u);
      note.scale.setScalar(.62+.52*Math.sin(Math.PI*u));
      note.material.opacity=Math.min(1,4*(1-u));
    });
  }

  // Real Perforated Pickleball Prop!
  const ballMesh = makeCutoutPlane("art/sprites/pickleball_prop.png", 0.36, 0.36, 0, 1.4, 2.15, 1, 1);
  scene.add(ballMesh);
  ballMesh.visible = false;
  const ballShadow = makeContactShadows(scene, .52, .36, 1)[0];
  ballShadow.visible = false;

  // Painted comic impact burst sprite (world-space at paddle blade, visual-only)
  const impactBurstMesh = (() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.translate(128, 128);
    const spikes = 10;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 112 : 52;
      const a = (i * Math.PI) / spikes;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "#ffd21f";
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#3b1f6b";
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 58 : 26;
      const a = (i * Math.PI) / spikes + 0.15;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = "#fff5e4";
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = renderer.outputEncoding;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), mat);
    mesh.visible = false;
    mesh.renderOrder = 10;
    scene.add(mesh);
    return mesh;
  })();

  function showLessonBall(state) {
    ballMesh.visible = ballShadow.visible = Boolean(state);
    if (!state) {
      ballMesh.scale.set(1, 1, 1);
      return;
    }
    if (typeof hitstopUntilCtx !== "undefined" && audioCtx && audioCtx.currentTime < hitstopUntilCtx) {
      return;
    }
    ballMesh.position.set(state.x, state.y, state.z);
    ballMesh.rotation.z = state.angle;
    ballMesh.material.opacity = state.opacity;
    if (reduceMotion) {
      ballMesh.scale.set(1, 1, 1);
    } else if (state.y < 0.25) {
      ballMesh.scale.set(1.16, 0.86, 1);
    } else {
      ballMesh.scale.set(0.94, 1.07, 1);
    }
    ballShadow.position.set(state.x, .022, state.z);
    ballShadow.material.opacity = state.opacity * .43 / (1 + state.y);
  }

  // 2. Riffalo Registered 16-Drawing Cel Pack + Shared Groove Profile + Coach Dill Rig
  const RIFFALO_CEL_KEYS = [
    "listen-rest", "land-rest", "compress-rest", "rebound-rest", "tall-rest",
    "gather-rest", "raise-rest", "windup-rest", "load-rest", "load-onset",
    "extend-onset", "hit-vowel", "hit-p-close", "retract-p-close", "retract-rest",
    "catch-rest", "release-rest", "lower-rest", "settle-rest",
    "dink-ready", "dink-load", "dink-contact", "dink-finish", "dink-recover", "dink-miss",
    "swing-ready", "swing-load", "swing-turn", "swing-strike", "swing-carry", "swing-finish", "swing-recover", "swing-miss",
    "drive-coil", "drive-strike", "drive-finish", "drive-recover",
  ];
  const heroCelTex = {};
  RIFFALO_CEL_KEYS.forEach((k) => {
    heroCelTex[k] = loadTex(heroArt(k));
  });

  let faceTrack = null;

  let grooveProfile = {
    clock: "continuousSongBeat",
    preLandingMs: 55,
    tracks: {
      groove: {
        default: {
          beatsPerCycle: 1,
          exposures: [
            { pose: "compress", untilMs: 80 },
            { pose: "rebound", untilMs: 180 },
            { pose: "tall", untilMs: 310 },
          ],
          hold: "listen",
        },
      },
    },
  };

  const coachMouthTex = {};
  ["A", "E", "I", "O", "U", "M"].forEach((m) => {
    coachMouthTex[m] = loadTex(reviewArt(`coach_mouth_${m}.png`));
  });

  // Acoustic mouth-swap timelines (ms from audioCtx.currentTime playback start)
  const VOCAL_FACE_PROFILES = {
    voc_step:  { onset: 240, vowel: 340, pclose: 410, rest: 540 },
    voc_dink:  { onset: 60,  vowel: 240, pclose: 350, rest: 460 },
    voc_swing: { onset: 130, vowel: 300, pclose: 380, rest: 490 },
    voc_drive: { onset: 110, vowel: 290, pclose: 380, rest: 500 },
    adlib:     { onset: 70,  vowel: 230, pclose: 310, rest: 400 },
  };

  // --- Riffalo Registered Cel Rig (Planted Soles + Transparent Leg Gap) ---
  const heroRig = new THREE.Group();
  heroRig.position.set(-1.75, 0, 2.35);
  scene.add(heroRig);

  function makeContactShadows(parent, width, depth, count = 2) {
    return Array.from({ length: count }, () => {
      const shadow = makeCutoutPlane(reviewArt("sole-shadow.png"), width, depth, 0, 0.019, 0, 1, 1);
      shadow.rotation.x = -Math.PI / 2;
      shadow.material.alphaTest = 0;
      shadow.material.depthWrite = false;
      parent.add(shadow);
      return shadow;
    });
  }

  function placeContactShadows(shadows, footPositions) {
    shadows.forEach((shadow, index) => {
      shadow.position.x = footPositions[index];
    });
  }

  const heroShadows = makeContactShadows(heroRig, 0.80, 0.65);
  const heroHeight = 2.48;
  const heroWidth = 2.37;
  const heroCelMesh = makeCutoutPlane(heroArt("dink-ready"), heroWidth, heroHeight, 0, 1.18, 0.01);
  heroRig.add(heroCelMesh);

  function groundHero(pose) {
    const contact = registration[pose];
    if (!contact) return;
    heroCelMesh.position.y = groundedCenter(heroHeight, contact.sole);
    const wide = pose.startsWith("swing-") || pose.startsWith("drive-");
    const width = heroWidth * (wide ? 252 / 236 : 1);
    const rightFoot = registration["dink-ready"] ? (registration["dink-ready"].feet[1] - 0.5) * heroWidth : 0;
    heroCelMesh.scale.x = width / heroWidth;
    heroCelMesh.position.x = wide ? rightFoot - (contact.feet[1] - 0.5) * width : 0;
    placeContactShadows(heroShadows, contact.feet.map((x) => heroCelMesh.position.x + (x - 0.5) * width));
  }

  groundHero("dink-ready");

  // --- Coach Dill Rig (Idle Modular + 4 Full-Body Action Poses!) ---
  const coachRig = new THREE.Group();
  coachRig.position.set(1.75, 0, 2.15);
  scene.add(coachRig);

  const coachShadows = makeContactShadows(coachRig, 0.77, 0.64);
  const coachIdleGroup = new THREE.Group();
  coachRig.add(coachIdleGroup);
  const coachIdleFeet = ["coach_leg_l", "coach_leg_r"].map((part, index) => {
    const { sole, feet } = registration[part];
    const x = index === 0 ? -0.22 : 0.24;
    const leg = makeCutoutPlane(reviewArt(`${part}.png`), 0.64, 1.10, x, groundedCenter(1.10, sole), -0.03);
    coachIdleGroup.add(leg);
    return x + (feet[0] - 0.5) * 0.64;
  });
  placeContactShadows(coachShadows, coachIdleFeet);

  const coachHip = new THREE.Group();
  coachHip.position.set(0, 0.95, 0);
  coachIdleGroup.add(coachHip);

  const coachTorsoMesh = makeCutoutPlane(reviewArt("coach_torso.png"), 0.91, 1.79, 0, 0.74, 0);
  coachTorsoMesh.scale.x = -1;
  coachHip.add(coachTorsoMesh);

  const coachArmL = new THREE.Group();
  coachArmL.position.set(-0.28, 0.70, -0.025);
  const coachArmLPlane = makeCutoutPlane(reviewArt("coach_arm_l.png"), 1.15, 0.78, -0.32, 0.0, 0);
  coachArmLPlane.scale.x = -1;
  coachArmL.add(coachArmLPlane);
  coachHip.add(coachArmL);

  const coachArmR = new THREE.Group();
  coachArmR.position.set(0.28, 0.70, -0.025);
  coachArmR.add(makeCutoutPlane(reviewArt("coach_arm_r.png"), 1.24, 1.10, 0.30, 0.06, 0));
  coachHip.add(coachArmR);

  // Full-Body Action Pose Cutouts for Coach Dill!
  const coachPoseSpecs = {
    TRIANGLE: { path: reviewArt("coach_pose_up.png"),    w: 1.95, h: 2.30, y: 1.15, mx: -0.06, my: 1.62 },
    CIRCLE:   { path: reviewArt("coach_pose_right.png"), w: 2.40, h: 1.95, y: 0.98, mx: -0.20, my: 1.44 },
    CROSS:    { path: reviewArt("coach_pose_down.png"),  w: 2.05, h: 1.90, y: 0.95, mx: -0.02, my: 1.32 },
    SQUARE:   { path: reviewArt("coach_pose_left.png"),  w: 2.05, h: 2.05, y: 1.02, mx: -0.10, my: 1.48 },
  };
  const coachPoseMeshes = {};
  Object.entries(coachPoseSpecs).forEach(([k, sp]) => {
    const m = makeCutoutPlane(sp.path, sp.w, sp.h, 0, sp.y, 0);
    m.visible = false;
    coachRig.add(m);
    coachPoseMeshes[k] = m;
  });

  // Large Coach Dill Mouth Overlay (moves cleanly to match Idle or active Action Pose!)
  const coachMouthMesh = makeCutoutPlane(reviewArt("coach_mouth_M.png"), 0.44, 0.19, 0.02, 1.71, 0.03, 1, 1);
  coachMouthMesh.scale.x = -1;
  coachMouthMesh.visible = false;
  coachRig.add(coachMouthMesh);

  // Immediate Cream-Polo Coach Dill stand-in on the title screen before initAssets() runs
  const dillPreviewUpp = (2.02 * 1.55) / (1270 - 52);
  const dillPreviewW = 1145 * dillPreviewUpp;
  const dillPreviewH = 1374 * dillPreviewUpp;
  const dillPreviewMesh = makeCutoutPlane("dill/dill-listen.png", dillPreviewW, dillPreviewH, 0, groundedCenter(dillPreviewH, 0.924309), 0, 1, 1);
  coachRig.add(dillPreviewMesh);
  coachIdleGroup.visible = false;
  placeContactShadows(coachShadows, [0.359825, 0.655022].map((u) => (u - 0.5) * dillPreviewW));

  // --- Beat Bar Icons ---
  const guiImgs = {};
  ["TRIANGLE", "CIRCLE", "CROSS", "SQUARE"].forEach((btn) => {
    const img = new Image();
    img.src = `art/sprites/gui_${btn.toLowerCase()}.png`;
    guiImgs[btn] = img;
  });
  const coachIconImg = new Image();
  coachIconImg.src = "dill/dill-listen.png";
  const heroIconImg = new Image();
  heroIconImg.src = "art/sprites/gui_hero_head.png";

  // --- Web Audio & Rhythm Engine ---
  let audioCtx = null;
  let chartData = null;
  let eventMap = null;
  const audioBuffers = {};
  let stemNodes = null;
  let coachAnalyser = null;
  let coachAnalyserData = null;
  let activeCoachSource = null;
  let activeCoachGain = null;
  let playing = false;
  let paused = false;
  let startTimeCtx = 0;
  let startOffsetSec = 0;
  let rank = "GOOD";
  let score = 0;
  let streak = 0;
  let goodPhraseStreak = 0;
  let badPhraseStreak = 0;
  let triggeredBars = new Set();
  let triggeredPickupBars = new Set();
  let evaluatedPhrases = new Set();
  let triggeredTeacherCues = new Set();
  let judgedCues = new Set();
  let correctCues = new Set();
  let missedCues = new Set();
  let resolvedContactCues = new Set();
  let activeOneShots = new Set();
  let ballLaunch = null;
  let coachActionPose = "IDLE";
  let coachActionTimer = 0;
  let activeVocalAnim = null;
  let activeCelAction = null;
  const dillExchange = window.DillExchange;
  let dillReaction = null;
  let activeCoachClipUrl = null;
  let activeCoachStart = null;
  let dillCallStart = null;
  const lessonClipStarts = new Map();
  const lessonClips = [7, 9, 11, 13, 15, 17].map(bar => "audio/coach/" + COACH_CALLS[bar]);
  const comboCalls = [21, 23].map(bar => "audio/coach/" + COACH_CALLS[bar]);
  const lessonCue = /^(?:[1-6]_0|[78]_[01])$/;
  let watchOpening = false;
  const fullWatch = new URLSearchParams(location.search).get("court")==="watch";
  const trial = window.RiffTrial();
  function resetTrial(mode='') {
    trial.reset(mode);
    document.body.dataset.remix = mode;
    document.body.dataset.fills = '0';
    binBeat(-1);
  }
  const watchedInputs = new Set();
  let lastLessonInput = null;
  let lastLessonContact = null;
  let riffStepSettleStart = null;
  let riffDinkStart = null;
  const swingContactMs = 250;
  const swingExposures = [
    [80, "swing-ready"], [166.67, "swing-load"], [swingContactMs, "swing-turn"],
    [316.67, "swing-strike"], [395, "swing-carry"], [470, "swing-finish"], [540, "swing-recover"],
  ];
  let handoffTextures = null;
  let carryTrack = null;
  let paddleGroove = null;
  let useDrawnGroove = true;
  let reduceMotion = (() => {
    try {
      const saved = localStorage.getItem("riffalo_reduce_motion");
      if (saved !== null) return saved === "true";
    } catch {}
    return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
  })();
  let hitstopUntilCtx = 0;
  let impactBurstState = null;
  let dillPerformance = null;
  const dillMeshes = {};
  let dillBridge = null;
  const bridgeMeshes = {};
  let bridgeClockMesh = null;
  let dillV3 = null;
  const dillV3Meshes = {};
  let dillV3MouthMesh = null;
  function clearBridgeVisuals() {
    Object.values(bridgeMeshes).forEach((m) => { m.visible = false; });
    if (bridgeClockMesh) {
      bridgeClockMesh.visible = false;
      bridgeClockMesh.material.opacity = 1;
    }
    document.body.classList.remove("bridge-letterbox");
  }
  let coachMouthTimer = 0;
  let coachTargetVowel = "A";
  let lastFrameMs = performance.now();
  const padState = new Map();

  const $ = (id) => document.getElementById(id);
  const beatCanvas = $("beat-bar");
  const beatCtx = beatCanvas.getContext("2d");
  let feedbackFadeTimer = null;
  function showFeedback(text, { persist = false, paused = false, durationMs = 780 } = {}) {
    const el = $("feedback-banner");
    if (feedbackFadeTimer) { clearTimeout(feedbackFadeTimer); feedbackFadeTimer = null; }
    el.className = paused ? "paused" : "";
    el.textContent = text || "";
    if (!text) return;
    if (!paused) {
      void el.offsetWidth;
      el.classList.add("visible");
      if (!persist) {
        feedbackFadeTimer = setTimeout(() => {
          el.classList.remove("visible");
        }, durationMs);
      }
    }
  }

  function syllableToMouth(syl) {
    const u = (syl || "").toUpperCase();
    if (u.includes("O") || u.includes("LOW") || u.includes("HOLD") || u.includes("BOUNCE")) return "O";
    if (u.includes("U") || u.includes("YOU") || u.includes("DO")) return "U";
    if (u.includes("I") || u.includes("DINK") || u.includes("SWING") || u.includes("LINE") || u.includes("SPLIT")) return "I";
    if (u.includes("E") || u.includes("STEP") || u.includes("KEEP") || u.includes("NET")) return "E";
    return "A";
  }

  async function fetchAudioBuffer(url) {
    if (audioBuffers[url]) return audioBuffers[url];
    try {
      const resp = await fetch(url);
      if (!resp.ok) return null;
      const buf = await audioCtx.decodeAudioData(await resp.arrayBuffer());
      audioBuffers[url] = buf;
      return buf;
    } catch {
      return null;
    }
  }

  async function initAssets(statusCb) {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      coachAnalyser = audioCtx.createAnalyser();
      coachAnalyser.fftSize = 256;
      coachAnalyserData = new Uint8Array(coachAnalyser.frequencyBinCount);
      coachAnalyser.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") await audioCtx.resume();
    if (!chartData) {
      statusCb("Loading Stage 01...");
      chartData = await (await fetch("audio/chart.json")).json();
      eventMap = await (await fetch("audio/audio_event_map.json")).json();
      try {
        const gpResp = await fetch("art/riffalo_cels/groove-profile.json");
        if (gpResp.ok) grooveProfile = await gpResp.json();
      } catch {}
    }
    if (!faceTrack && window.RiffaloFaceTrack) {
      faceTrack = await window.RiffaloFaceTrack.load(
        THREE, new URL("face/", location.href), heroArt, renderer.outputEncoding
      );
    }
    if (!handoffTextures && window.RiffHandoff) {
      handoffTextures = await window.RiffHandoff.load(THREE, renderer.outputEncoding, heroArt);
      for (const [name, { texture, contact }] of Object.entries(handoffTextures)) {
        heroCelTex[name] = texture;
        registration[name] = contact;
      }
    }
    if (!carryTrack) {
      carryTrack = await PaddleCarry.load(THREE, renderer.outputEncoding);
      for (const [key, pose] of Object.entries(carryTrack.poses)) {
        heroCelTex[key] = pose.variants.rest;
        registration[key] = pose.contact;
      }
    }
    if (!paddleGroove) {
      paddleGroove = await PaddleGroove.load(THREE, renderer.outputEncoding);
      for (const [key, pose] of Object.entries(paddleGroove)) {
        heroCelTex[key] = pose.texture;
        registration[key] = pose.contact;
      }
    }
    if (!dillPerformance && window.DillPerformance) {
      dillPerformance = await window.DillPerformance.load(THREE, renderer.outputEncoding);
      const listenProfile = dillPerformance.poses.listen.profile;
      const riffaloVisibleHeight = 2.02;
      const unitsPerPixel = riffaloVisibleHeight * 1.55 / (listenProfile.opaqueBounds[3] - listenProfile.opaqueBounds[1]);
      const supportX = (listenProfile.feet[1] - 0.5) * listenProfile.size[0] * unitsPerPixel;
      for (const [name, { profile, textures }] of Object.entries(dillPerformance.poses)) {
        const [w, h] = profile.size.map((pixels) => pixels * unitsPerPixel * (profile.scale || 1));
        const x = supportX - (profile.feet[1] - 0.5) * w;
        const material = new THREE.MeshBasicMaterial({
          map: textures.rest, transparent: true, alphaTest: 0.10, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
        const anchoredSupport = name.startsWith("step-") || name.startsWith("drive-") || name.startsWith("swing-") || ["windup", "pivot", "freeze", "unwind"].includes(name);
        const soleVal = anchoredSupport && profile.footSoles ? profile.footSoles[1] : profile.sole;
        mesh.position.set(x, groundedCenter(h, soleVal), 0);
        mesh.visible = false;
        dillMeshes[name] = mesh;
        coachRig.add(mesh);
      }
      dillPreviewMesh.visible = false;
    }
    if (!dillBridge && window.DillBridge && dillPerformance) {
      dillBridge = await window.DillBridge.load(THREE, renderer.outputEncoding);
      const listenProfile = dillPerformance.poses.listen.profile;
      const targetDillHeight = 2.02 * 1.55;
      const unitsPerPixel = targetDillHeight / (listenProfile.opaqueBounds[3] - listenProfile.opaqueBounds[1]);
      const supportX = (listenProfile.feet[1] - 0.5) * listenProfile.size[0] * unitsPerPixel;
      const bridgePostureScale = {
        "clock-catch": 0.82,
        "final-secret": 0.90,
        "clock-recoil": 1.04,
      };
      for (const [name, { profile, textures }] of Object.entries(dillBridge.poses)) {
        const postureHeight = targetDillHeight * (bridgePostureScale[name] || 1.0);
        const poseUpp = postureHeight / (profile.size[1] * (profile.sole || 0.96));
        const [w, h] = profile.size.map((px) => px * poseUpp);
        const x = supportX - (profile.feet[1] - 0.5) * w;
        const mat = new THREE.MeshBasicMaterial({
          map: textures.rest, transparent: true, alphaTest: 0.10, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        mesh.position.set(x, groundedCenter(h, profile.sole), 0);
        mesh.visible = false;
        bridgeMeshes[name] = mesh;
        coachRig.add(mesh);
      }
      const [cw, ch] = dillBridge.spec.clockOriginalPixels.map((px) => px * unitsPerPixel);
      bridgeClockMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(cw, ch),
        new THREE.MeshBasicMaterial({ map: dillBridge.clockTextures.count[10], transparent: true, alphaTest: 0.05, side: THREE.DoubleSide })
      );
      bridgeClockMesh.position.set(0, 1.5, -0.02);
      bridgeClockMesh.visible = false;
      coachRig.add(bridgeClockMesh);
    }
    if (!dillV3 && window.DillV3 && dillPerformance) {
      dillV3 = await window.DillV3.load(THREE, renderer.outputEncoding);
      const listenProfile = dillPerformance.poses.listen.profile;
      const targetDillHeight = 2.02 * 1.55;
      const unitsPerPixel = targetDillHeight / (listenProfile.opaqueBounds[3] - listenProfile.opaqueBounds[1]);
      const supportX = (listenProfile.feet[1] - 0.5) * listenProfile.size[0] * unitsPerPixel;
      for (const [name, entry] of Object.entries(dillV3.poses)) {
        const { reg, texture, width: pxW, height: pxH } = entry;
        const poseUpp = targetDillHeight / (reg.standingHeight || 1260);
        const w = pxW * poseUpp;
        const h = pxH * poseUpp;
        const anchorFrac = (reg.anchor || pxW * 0.5) / pxW;
        const soleFrac = (reg.sole || pxH * 0.92) / pxH;
        const x = supportX - (anchorFrac - 0.5) * w;
        const mat = new THREE.MeshBasicMaterial({
          map: texture, transparent: true, alphaTest: 0.10, side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
        mesh.position.set(x, groundedCenter(h, soleFrac), 0);
        mesh.userData = { poseUpp, pxW, pxH, w, h };
        mesh.visible = false;
        dillV3Meshes[name] = mesh;
        coachRig.add(mesh);
      }
      dillV3MouthMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.05, depthTest: true, side: THREE.DoubleSide })
      );
      dillV3MouthMesh.visible = false;
      coachRig.add(dillV3MouthMesh);
    }
    const stemNames = ["good", "cool", "bad", "awful"];
    for (let i = 0; i < stemNames.length; i++) {
      const s = stemNames[i];
      statusCb(`Loading audio (${i + 1}/4)...`);
      await fetchAudioBuffer(`audio/stems/pickleball_${s}_96bpm.m4a`);
    }
    const introClips = [1, 3, 5].map(bar => "audio/coach/" + COACH_SOLO[bar]);
    const replyClips = ["step", "dink", "swing", "drive"].map(kind => "audio/" + eventMap.events["voc_" + kind].wav);
    const requiredAudio = [...introClips, ...lessonClips, ...comboCalls, LessonBridge.setupClip, ...replyClips, "audio/clips/sfx_paddle_pop.wav"];
    // A cold non-opening start can play the whistle immediately after initAssets.
    const contactAudio = ["dill_intro_whistle_pickup.wav", "dill_court_pock_hard.wav", "dill_court_pat_precise.wav"];
    const [requiredBuffers, [whistle]] = await Promise.all([
      Promise.all(requiredAudio.map(url => fetchAudioBuffer(url))),
      Promise.all(contactAudio.map(name => fetchAudioBuffer("audio/clips/" + name)))
    ]);
    if (!whistle) await fetchAudioBuffer("audio/clips/sfx_whistle_start.wav");
    if (requiredBuffers.some(buffer => !buffer)) throw new Error("Intro or lesson audio could not load");
    Object.values(COACH_SOLO).forEach((f) => fetchAudioBuffer(`audio/coach/${f}`));
    Object.values(COACH_CALLS).forEach((f) => fetchAudioBuffer(`audio/coach/${f}`));
    COACH_REACTIONS.forEach((f) => fetchAudioBuffer(`audio/coach/${f}`));
    ["sfx_whistle_start.wav", "sfx_paddle_pop.wav", "sfx_fault_buzz.wav", "sfx_pickup_tick.wav", "dill_intro_whistle_pickup.wav", "dill_intro_motif_bar2.wav", "dill_intro_motif_bar4_answer.wav", "dill_court_pock_hard.wav", "dill_court_pat_precise.wav"].forEach((f) =>
      fetchAudioBuffer(`audio/clips/${f}`)
    );
    Object.values(eventMap.events || {}).forEach((ev) => {
      if (ev.wav) fetchAudioBuffer(`audio/${ev.wav}`);
    });
  }

  function applyRankMix() {
    if (!stemNodes) return;
    const now = audioCtx.currentTime;
    const duck = activeCoachSource ? 0.78 : 1.0;
    const stemBoost = { GOOD: 1.05, COOL: 1.15, BAD: 0.95, AWFUL: 0.85 };
    ["GOOD", "COOL", "BAD", "AWFUL"].forEach((r) => {
      stemNodes[r].gain.gain.setTargetAtTime(r === rank ? stemBoost[r] * duck : 0.0, now, 0.04);
    });
    document.querySelectorAll(".rank-step").forEach((el) => {
      el.classList.toggle("active", el.dataset.rank === rank);
    });
  }

  function stopCoachAudio() {
    if (activeCoachSource && audioCtx) {
      const now = audioCtx.currentTime;
      try {
        activeCoachGain.gain.setTargetAtTime(0.0, now, 0.015);
        activeCoachSource.stop(now + 0.035);
      } catch {}
    }
    activeCoachSource = null;
    activeCoachGain = null;
    activeCoachClipUrl = null;
    activeCoachStart = null;
    applyRankMix();
  }

  function stopAllOneShots() {
    for (const src of activeOneShots) {
      try {
        src.stop();
        src.disconnect();
      } catch {}
    }
    activeOneShots.clear();
  }

  function clearOpening() {
    ensemble.reset();
    openingActive = false;
    if (openingSource) {
      try { openingSource.stop(); } catch {}
      openingSource = null;
    }
    if (openingVideo) {
      openingVideo.pause();
      openingVideo.hidden = true;
    }
    document.body.dataset.opening = "off";
  }

  function showOpening(t) {
    if (!openingVideo) return;
    openingVideo.hidden = false;
    document.body.dataset.opening = "on";
    if (Math.abs(openingVideo.currentTime - t) > 0.15) openingVideo.currentTime = t;
    if (openingVideo.paused) openingVideo.play().catch(() => {});
  }

  function stopStage() {
    resetTrial();
    clearOpening();
    showLessonBall(null);
    playing = false;
    paused = false;
    stopCoachAudio();
    stopAllOneShots();
    if (stemNodes) {
      Object.values(stemNodes).forEach((n) => {
        try { n.src.stop(); } catch {}
      });
      stemNodes = null;
    }
    $("btn-restart").disabled = true;
    $("btn-pause").disabled = true;
    shotPauseActive = false;
    syncShotPauseButton();
    if ($("btn-skip-end")) $("btn-skip-end").disabled = true;
    $("btn-pause").textContent = "Pause";
    $("turn-badge").textContent = "READY";
    $("turn-badge").className = "";
    showFeedback("");
    $("overlay").classList.remove("hidden");
    document.body.classList.add("in-overlay");
    document.body.classList.remove("solo-bar");
    clearBridgeVisuals();
  }

  let shotPauseActive = false;
  function syncShotPauseButton() {
    const btn = $("btn-shot-pause");
    if (!btn) return;
    btn.disabled = !playing;
    btn.setAttribute("aria-pressed", paused ? "true" : "false");
    btn.setAttribute("aria-label", paused ? "Resume game" : "Pause for screenshot");
    btn.title = paused ? "Resume (P)" : "Pause / clean screenshot (P)";
  }

  async function togglePause({ clean = false } = {}) {
    if (!playing || !audioCtx) return;
    if (!paused) {
      await audioCtx.suspend();
      if (openingVideo) openingVideo.pause();
      paused = true;
      shotPauseActive = clean;
      $("btn-pause").textContent = "Resume";
      showFeedback(clean ? "" : "PAUSED — Press P to Resume", clean ? {} : { persist: true, paused: true });
    } else {
      await audioCtx.resume();
      paused = false;
      shotPauseActive = false;
      $("btn-pause").textContent = "Pause";
      showFeedback("");
    }
    syncShotPauseButton();
  }

  async function startStage(startBar = 1, watch = false, trialMode = '') {
    if (starting) return;
    starting = true;
    $("overlay-play").disabled = true;
    try {
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        coachAnalyser = audioCtx.createAnalyser();
        coachAnalyser.fftSize = 256;
        coachAnalyserData = new Uint8Array(coachAnalyser.frequencyBinCount);
        coachAnalyser.connect(audioCtx.destination);
      }
      if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
      const withOpening = startBar === 1;
      if (playing) stopStage();
      await initAssets((msg) => { $("load-status").textContent = msg; });
      const introBuffer = withOpening ? await fetchAudioBuffer(OPENING_AUDIO) : null;
      if (withOpening && (!introBuffer || Math.abs(introBuffer.duration - OPENING_END) > 0.002)) {
        throw new Error("Opening audio could not load");
      }
      clearOpening();
      if (stemNodes) {
        Object.values(stemNodes).forEach((n) => { try { n.src.stop(); } catch {} });
        stemNodes = null;
      }
      stopCoachAudio();
      stopAllOneShots();
      $("overlay").classList.add("hidden");
      document.body.classList.remove("in-overlay");

      resetTrial(trialMode);
      watchOpening = watch;
      watchedInputs.clear();
      rank = "GOOD";
      score = 0;
      streak = 0;
      goodPhraseStreak = 0;
      badPhraseStreak = 0;
      paused = false;
      triggeredBars = new Set();
      triggeredPickupBars = new Set();
      evaluatedPhrases = new Set(
        chartData.phrases.filter(phrase => phrase.player_bar < startBar).map(phrase => phrase.phrase_id)
      );
      triggeredTeacherCues = new Set();
      judgedCues = new Set();
      correctCues = new Set();
      missedCues = new Set();
      resolvedContactCues = new Set();
      ballLaunch = null;
      dillReaction = null;
      dillCallStart = null;
      lessonClipStarts.clear();
      lastLessonInput = lastLessonContact = null;
      showLessonBall(null);
      riffStepSettleStart = null;
      riffDinkStart = null;
      activeVocalAnim = null;
      activeCelAction = null;
      clearBridgeVisuals();
      heroCelMesh.material.map = heroCelTex["dink-ready"];
      heroCelMesh.scale.set(1, 1, 1);
      groundHero("dink-ready");
      coachActionPose = "IDLE";
      coachActionTimer = 0;
      startOffsetSec = (startBar - 1) * BAR_SECONDS;

      const t0 = audioCtx.currentTime + 0.12;
      startTimeCtx = t0;
      if (withOpening) {
        if (openingVideo) openingVideo.currentTime = 0;
        openingActive = true;
        openingSource = audioCtx.createBufferSource();
        openingSource.buffer = introBuffer;
        openingSource.connect(audioCtx.destination);
        openingSource.start(t0);
      }
      stemNodes = {};
      ["GOOD", "COOL", "BAD", "AWFUL"].forEach((r) => {
        const buf = audioBuffers[`audio/stems/pickleball_${r.toLowerCase()}_96bpm.m4a`];
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        const gain = audioCtx.createGain();
        gain.gain.value = r === rank ? 1.0 : 0.0;
        src.connect(gain).connect(audioCtx.destination);
        src.start(t0 + (withOpening ? OPENING_END : 0), withOpening ? OPENING_END : startOffsetSec);
        stemNodes[r] = { src, gain };
      });

      playing = true;
      $("btn-restart").disabled = false;
      $("btn-pause").disabled = false;
      syncShotPauseButton();
      if ($("btn-skip-end")) $("btn-skip-end").disabled = false;
      $("btn-pause").textContent = "Pause";
      $("feedback-banner").className = "";
      $("feedback-banner").textContent = "";
      $("score-val").textContent = "00000";
      applyRankMix();
      if (!withOpening) {
        if (playOneShot("audio/clips/dill_intro_whistle_pickup.wav") === null) {
          playOneShot("audio/clips/sfx_whistle_start.wav");
        }
      }
    } catch (err) {
      clearOpening();
      $("load-status").textContent = `Error: ${err.message}`;
      $("overlay").classList.remove("hidden");
    } finally {
      starting = false;
      $("overlay-play").disabled = false;
    }
  }

  function songTime() {
    if (!playing || !audioCtx) return 0;
    return Math.max(0, (audioCtx.currentTime - startTimeCtx) + startOffsetSec);
  }

  function seekToBar(targetBar) {
    if (!playing || !audioCtx || !chartData) return;
    resetTrial();
    const clampedBar = Math.max(1, Math.min(64, Math.floor(targetBar)));
    clearOpening();
    stopCoachAudio();
    stopAllOneShots();
    if (stemNodes) {
      Object.values(stemNodes).forEach((n) => { try { n.src.stop(); } catch {} });
      stemNodes = null;
    }
    if (paused) {
      audioCtx.resume();
      paused = false;
      $("btn-pause").textContent = "Pause";
    }
    startOffsetSec = (clampedBar - 1) * BAR_SECONDS;
    const t0 = audioCtx.currentTime + 0.05;
    startTimeCtx = t0;
    stemNodes = {};
    ["GOOD", "COOL", "BAD", "AWFUL"].forEach((r) => {
      const buf = audioBuffers[`audio/stems/pickleball_${r.toLowerCase()}_96bpm.m4a`];
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const gain = audioCtx.createGain();
      gain.gain.value = r === rank ? 1.0 : 0.0;
      src.connect(gain).connect(audioCtx.destination);
      src.start(t0, startOffsetSec);
      stemNodes[r] = { src, gain };
    });
    triggeredBars = new Set();
    triggeredPickupBars = new Set();
    for (let b = 1; b < clampedBar; b++) {
      triggeredBars.add(b);
      triggeredPickupBars.add(b);
    }
    evaluatedPhrases = new Set();
    triggeredTeacherCues = new Set();
    (chartData.phrases || []).forEach((ph) => {
      if (ph.player_bar < clampedBar) evaluatedPhrases.add(ph.phrase_id);
      if (ph.teacher_bar < clampedBar) {
        (ph.cues || []).forEach((_, idx) => triggeredTeacherCues.add(`${ph.phrase_id}_t_${idx}`));
      }
    });
    ballLaunch = null;
    lessonClipStarts.clear();
    lastLessonInput = lastLessonContact = null;
    showLessonBall(null);
    clearBridgeVisuals();
    activeCelAction = null;
    coachActionPose = "IDLE";
    coachActionTimer = 0;
    heroCelMesh.material.map = heroCelTex["dink-ready"];
    heroCelMesh.scale.set(1, 1, 1);
    applyRankMix();
    $("feedback-banner").className = "";
    $("feedback-banner").textContent = `DEV SKIP → BAR ${clampedBar}`;
  }

  function playOneShot(url, rate = 1.0, throughCoachBus = false, delaySec = 0, limit = 0) {
    const buf = audioBuffers[url];
    if (!buf) return null;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    src.connect(throughCoachBus && coachAnalyser ? coachAnalyser : audioCtx.destination);
    activeOneShots.add(src);
    src.onended = () => {
      activeOneShots.delete(src);
    };
    const scheduledAt = audioCtx.currentTime + Math.max(0, delaySec);
    if (limit) src.start(scheduledAt, 0, limit);
    else src.start(scheduledAt);
    return scheduledAt;
  }

  function playCoachClip(url) {
    const buf = audioBuffers[url];
    if (!buf) return false;
    stopCoachAudio();
    const src = audioCtx.createBufferSource();
    const gain = audioCtx.createGain();
    src.buffer = buf;
    gain.gain.value = 1.0;
    src.connect(gain).connect(coachAnalyser || audioCtx.destination);
    activeCoachStart = audioCtx.currentTime;
    if (lessonClips.includes(url) || comboCalls.includes(url) || url === LessonBridge.setupClip) lessonClipStarts.set(url, activeCoachStart);
    if (url === "audio/coach/call_p01.wav" || url === "audio/coach/call_p02.wav" || url === "audio/coach/call_p05.wav" || url === "audio/coach/call_p06.wav") {
      dillCallStart = activeCoachStart;
    }
    src.start(activeCoachStart);
    src.onended = () => {
      if (activeCoachSource === src) {
        activeCoachSource = null;
        activeCoachGain = null;
        activeCoachClipUrl = null;
        activeCoachStart = null;
        applyRankMix();
      }
    };
    activeCoachSource = src;
    activeCoachClipUrl = url;
    activeCoachGain = gain;
    applyRankMix();
    return true;
  }

  function playFallbackPop() {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(340, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(140, audioCtx.currentTime + 0.09);
    g.gain.setValueAtTime(0.25, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    osc.connect(g).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  }

  function triggerCoachBar(barNum) {
    if (barNum === 61 && (rank === "BAD" || rank === "AWFUL")) {
      playCoachClip("audio/coach/outro_fail_a_61_62.wav");
      coachMouthTimer = 4.5;
    } else if (barNum === 63 && (rank === "BAD" || rank === "AWFUL")) {
      playCoachClip("audio/coach/outro_fail_b_63_64.wav");
      coachMouthTimer = 4.5;
    } else if (COACH_SOLO[barNum]) {
      playCoachClip(`audio/coach/${COACH_SOLO[barNum]}`);
      coachMouthTimer = 4.5;
    } else if (COACH_CALLS[barNum]) {
      playCoachClip(`audio/coach/${COACH_CALLS[barNum]}`);
      coachMouthTimer = 2.1;
    } else if (barNum === 59 && rank !== "COOL") {
      const reactClip = (rank === "BAD" || rank === "AWFUL") ? "react_bad_2.wav" : "react_good_2.wav";
      playCoachClip(`audio/coach/${reactClip}`);
      coachMouthTimer = 1.9;
    }
  }

  function missPose(key, cueId) {
    if (lessonCue.test(key) && cueId === "voc_step") return "step-miss";
    if (lessonCue.test(key) && cueId === "voc_drive") return "drive-miss";
    return cueId === "voc_swing" ? "swing-miss" : "miss";
  }

  function reactToCombo(key, start) {
    const [id, index] = key.split("_");
    if (!StageOneCombos.get(Number(id)) || index !== "1") return;
    const bothAccepted = correctCues.has(id + "_0") && correctCues.has(key);
    dillReaction = {name: bothAccepted ? "acknowledge" : "encourage", start};
  }

  function handlePlayerButton(btn, demoInput=false) {
    if (trial.mode==="demo" && !demoInput) return;
    if (!playing || paused || !chartData || openingActive) return;
    const t = songTime();
    const barNum = Math.floor(t / BAR_SECONDS) + 1;
    const activePhrase = getActivePhrase(barNum);
    let closest = null;
    let closestErr = Infinity;
    let nearJudgedCue = false;

    for (const phrase of chartData.phrases || []) {
      const cues = phrase.cues || [];
      for (let idx = 0; idx < cues.length; idx++) {
        const cue = cues[idx];
        const key = `${phrase.phrase_id}_${idx}`;
        const targetT = cue.target_sample / SAMPLE_RATE;
        const err = t - targetT;
        if (judgedCues.has(key)) {
          if (Math.abs(err) <= TOLERANCE_S) nearJudgedCue = true;
          continue;
        }
        if (Math.abs(err) <= TOLERANCE_S && Math.abs(err) < Math.abs(closestErr)) {
          closest = { cue, key, err };
          closestErr = err;
        }
      }
    }

    if (!closest) {
      const fill = trial.accept(barNum, t, btn, correctCues);
      if (fill) {
        const cueId = 'voc_' + fill.word;
        const start = playOneShot('audio/' + eventMap.events[cueId].wav, 1, false, 0, .40);
        if (start === null) return;
        activeVocalAnim = { startCtxTime:start, cueId, durationMs:400 };
        activeCelAction = { startCtxTime:start, mode:fill.word==='step'?'paddle-step':fill.word,
          durationMs:410, lateOffsetMs:0, pose:btn };
        document.body.dataset.fills = String(trial.fills.size);
        const double = Boolean(trial.answer(t));

        showFeedback(double ? 'DOUBLE!' : fill.word.toUpperCase()+'!', {durationMs:350});
        return;
      }
    }
    if (closest) {
      judgedCues.add(closest.key);
      if (lessonCue.test(closest.key)) {
        lastLessonInput = {id: closest.key, result: closest.cue.button === btn ? "accepted" : "wrong", errorMs: closest.err * 1000};
      }
      if (closest.cue.button === btn) {
        correctCues.add(closest.key);
        score += 100;
        streak += 1;
        const cueId = closest.cue.cue_id;
        const ev = eventMap?.events?.[cueId];
        const vocStart = ev ? playOneShot(`audio/${ev.wav}`) : null;
        if (vocStart === null) playFallbackPop();

        const lateOffsetSec = Math.max(0, closest.err);
        const lateOffsetMs = lateOffsetSec * 1000;
        const mode = cueId === "voc_dink" ? "dink" : (cueId === "voc_swing" ? "swing" : (cueId === "voc_drive" ? "drive" : "p01"));
        const baseContactSec = mode === "dink" ? 0.083333 : (mode === "swing" ? 0.250 : (mode === "drive" ? 0.166667 : 0));
        const contactDelaySec = Math.max(0, baseContactSec - lateOffsetSec);
        const isPaddleHit = cueId !== "voc_step";

        if (isPaddleHit && !resolvedContactCues.has(closest.key)) {
          resolvedContactCues.add(closest.key);
          const hitSfx = mode === "dink" ? "audio/clips/dill_court_pat_precise.wav" : "audio/clips/dill_court_pock_hard.wav";
          if (playOneShot(hitSfx, 1.0, false, contactDelaySec) === null) {
            playOneShot("audio/clips/sfx_paddle_pop.wav", 1.0, false, contactDelaySec);
          }
          // Paddle contact has its own burst. The net stays planted.
          ballLaunch = {
            id: "riffalo-" + closest.key,
            kind: mode,
            strikePose: mode + (mode === "dink" ? "-contact" : "-strike"),
            startCtxTime: (vocStart ?? audioCtx.currentTime) + contactDelaySec,
            feedSeconds: contactDelaySec,
            duration: mode === "dink" ? .60 : mode === "swing" ? .46 : .38,
          };
        }
        const durationMap = { dink: 460, swing: 540, drive: 480, p01: 650 };
        activeCelAction = {
          startCtxTime: vocStart !== null ? vocStart : audioCtx.currentTime,
          lateOffsetMs,
          durationMs: durationMap[mode] || 650,
          mode: cueId === "voc_step" ? "paddle-step" : mode,
          pose: btn,
        };
        if (vocStart !== null) {
          activeVocalAnim = { startCtxTime: vocStart, cueId, durationMs: (VOCAL_FACE_PROFILES[cueId]?.rest || 540) };
        }
        if (mode === "dink" && (closest.key === "2_0" || closest.key === "5_0") && ballLaunch) {
          if (closest.key === "2_0") riffDinkStart = activeCelAction.startCtxTime;
          dillReaction = { name: "acknowledge", start: ballLaunch.startCtxTime + ballLaunch.duration };
        } else if ((closest.key === "3_0" || closest.key === "4_0") && ballLaunch) {
          dillReaction = { name: "acknowledge", start: ballLaunch.startCtxTime + ballLaunch.duration };
        } else if (mode === "p01" && (closest.key === "1_0" || closest.key === "6_0")) {
          if (closest.key === "1_0") riffStepSettleStart = activeCelAction.startCtxTime + 0.65;
          dillReaction = { name: "acknowledge", start: (vocStart !== null ? vocStart : audioCtx.currentTime) + 0.35 };
        }
        reactToCombo(closest.key, activeCelAction.startCtxTime + .59);
        const ms = Math.round(closest.err * 1000);
        const isAce = Math.abs(ms) <= 45;
        const grade = isAce ? "ACE!" : "SOLID!";
        const word = (closest.cue.syllable || "").trim();
        showFeedback(word ? `${word} · ${grade}` : grade, { durationMs: 750 });

        // Visual-only hitstop (4/2/0 frames @ 60 Hz, clamped & non-stacking); flashes/burst gated by reduceMotion
        if (isPaddleHit && audioCtx) {
          const nowCtx = audioCtx.currentTime;
          const thisCueMs = (closest.cue.target_sample / SAMPLE_RATE) * 1000;
          let nextCueMs = null;
          for (const ph of chartData.phrases || []) {
            for (const c of ph.cues || []) {
              if (c.target_sample > closest.cue.target_sample) {
                const cMs = (c.target_sample / SAMPLE_RATE) * 1000;
                if (nextCueMs === null || cMs < nextCueMs) nextCueMs = cMs;
              }
            }
          }
          const tierFrames = isAce ? 4 : 2;
          const maxFrames = nextCueMs !== null ? Math.max(0, Math.floor((nextCueMs - thisCueMs) * 60 / 1000) - 1) : tierFrames;
          const freezeFrames = Math.min(tierFrames, maxFrames);
          if (freezeFrames > 0 && nowCtx >= hitstopUntilCtx) {
            hitstopUntilCtx = nowCtx + freezeFrames / 60;
          }
          if (!reduceMotion) {
            const burstX = heroRig.position.x + 0.85;
            const burstY = mode === "dink" ? 0.92 : (mode === "drive" ? 0.96 : 1.15);
            impactBurstState = {
              startCtx: nowCtx + contactDelaySec,
              duration: 0.16,
              x: burstX,
              y: burstY,
              z: 2.38,
              scale: isAce ? 1.15 : 0.82,
            };
          }
        }
      } else {
        streak = 0;
        const missMode = missPose(closest.key, closest.cue.cue_id);
        activeCelAction = {
          startCtxTime: audioCtx.currentTime,
          lateOffsetMs: 0,
          durationMs: 420,
          mode: missMode,
          pose: btn,
        };
        if (/^[1-6]_0$/.test(closest.key)) {
          dillReaction = { name: "encourage", start: audioCtx.currentTime + 0.24 };
        }
        reactToCombo(closest.key, audioCtx.currentTime + .24);
        playOneShot("audio/clips/sfx_fault_buzz.wav");
        $("feedback-banner").className = "";
        $("feedback-banner").textContent = `OOPS! (${BTN_KEY_HINT[closest.cue.button]})`;
      }
    } else if (!nearJudgedCue && !activePhrase && (barNum === 59 || barNum === 60) && rank === "COOL") {
      const adlibs = ["adlib_yeah.wav", "adlib_check.wav", "adlib_uh.wav"];
      const pick = adlibs[Math.floor(Math.random() * adlibs.length)];
      const adlibStart = playOneShot(`audio/clips/${pick}`);
      activeCelAction = {
        startCtxTime: adlibStart !== null ? adlibStart : audioCtx.currentTime,
        lateOffsetMs: 0,
        durationMs: 520,
        mode: "p01",
        pose: btn,
      };
    }
  }

  const menu = $("stage-menu");
  const whistle = $("whistle");
  $("transport").append($("btn-pause"), $("btn-restart"), $("btn-skip-end"));
  let resumeOnClose = false;
  async function openMenu() {
    if (starting || menu.open || whistle.disabled) return;
    resumeOnClose = playing && !paused;
    whistle.disabled = true;
    try {
      if (resumeOnClose) await togglePause();
      $("menu-title").textContent = playing ? "Paused" : "Stage menu";
      $("transport").hidden = !playing;
      menu.showModal();
    } finally { whistle.disabled = false; }
  }
  function closeMenu(resume = resumeOnClose) {
    menu.close();
    whistle.focus();
    if (resume && playing && paused) togglePause();
    resumeOnClose = false;
  }
  whistle.onclick = openMenu;
  $("menu-close").onclick = () => closeMenu();
  menu.oncancel = e => { e.preventDefault(); closeMenu(); };
  menu.addEventListener("click", e => {
    if (e.target.closest("#transport button, [id^='overlay-']")) closeMenu(false);
  }, true);
  window.addEventListener("keydown", (e) => {
    if (menu.open) {
      if (e.code === "KeyP" && !e.repeat) closeMenu(true);
      return;
    }
    if (e.repeat) return;
    if (e.code === "KeyP") {
      e.preventDefault();
      if (playing) togglePause({ clean: true });
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      if (playing && paused && shotPauseActive) togglePause({ clean: true });
      else if (playing) openMenu();
      return;
    }
    if (playing && ((e.shiftKey && e.code === "KeyE") || e.code === "Digit0")) {
      e.preventDefault();
      seekToBar(57);
      return;
    }
    if (playing && ((e.shiftKey && e.code === "ArrowRight") || e.code === "BracketRight")) {
      e.preventDefault();
      seekToBar(Math.floor(songTime() / BAR_SECONDS) + 5);
      return;
    }
    if (playing && ((e.shiftKey && e.code === "ArrowLeft") || e.code === "BracketLeft")) {
      e.preventDefault();
      seekToBar(Math.floor(songTime() / BAR_SECONDS) - 3);
      return;
    }
    const map = {
      KeyW: "TRIANGLE", ArrowUp: "TRIANGLE",    KeyI: "TRIANGLE", Digit3: "TRIANGLE",
      KeyD: "CIRCLE",   ArrowRight: "CIRCLE",   KeyL: "CIRCLE",   Digit4: "CIRCLE",
      KeyS: "CROSS",    ArrowDown: "CROSS",     KeyK: "CROSS",    Digit2: "CROSS",
      KeyA: "SQUARE",   ArrowLeft: "SQUARE",    KeyJ: "SQUARE",   Digit1: "SQUARE",
    };
    if (map[e.code]) {
      e.preventDefault();
      handlePlayerButton(map[e.code]);
    }
  });

  document.querySelectorAll(".touch-pad[data-btn]").forEach((pad) => {
    const btn = pad.dataset.btn;
    pad.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      pad.classList.add("pressed");
      if (navigator.vibrate) navigator.vibrate(12);
      handlePlayerButton(btn);
    });
    const clearPad = () => pad.classList.remove("pressed");
    pad.addEventListener("pointerup", clearPad);
    pad.addEventListener("pointercancel", clearPad);
    pad.addEventListener("pointerleave", clearPad);
  });

  const urlStartBar = parseInt(new URLSearchParams(window.location.search).get("bar") || "1", 10);
  const selected = new URLSearchParams(location.search).get('riff');
  const trialNames = {A:'Echo', B:'Remix', demo:'Watch remix'};
  const trialLink = Object.hasOwn(trialNames,selected);
  function launchTrial(mode) {
    $("load-status").textContent = 'Loading the court…';
    return startStage(13,false,mode);
  }
  if (trialLink) {
    $("overlay-play").textContent = trialNames[selected]+' ▶';
    $("load-status").textContent = selected==='A'?'Echo Dill with ← Drive, ↓ Dink, ↑ Step.': 'Echo ← ↓ ↑ on your turns. Add any arrows on the rings!';
  }
  $("overlay-play").onclick = () => trialLink ? launchTrial(selected) : startStage(Number.isFinite(urlStartBar) && urlStartBar >= 1 ? urlStartBar : 1);
  if(fullWatch && !trialLink){
    $("overlay-play").textContent="Watch full song ▶";
    $("overlay-play").onclick=()=>startStage(1,true);
  }
  $("overlay-original").onclick=()=>launchTrial('A');
  $("overlay-remix").onclick=()=>launchTrial('B');
  $("overlay-demo").onclick=()=>launchTrial('demo');
  $("overlay-drill").onclick = () => startStage(9);
  $("overlay-combos").onclick = () => startStage(21);
  $("overlay-watch-opening").onclick = () => startStage(1, true);
  let duoDeckMode = (() => {
    try {
      return localStorage.getItem("riffalo_duo_deck") === "on";
    } catch { return false; }
  })();
  function syncDuoDeckUI() {
    document.body.dataset.duo = duoDeckMode ? "on" : "auto";
    const btn = $("btn-duo-deck");
    if (btn) {
      btn.textContent = duoDeckMode ? "Duo Deck: On" : "Duo Deck: Auto";
      btn.setAttribute("aria-pressed", String(duoDeckMode));
    }
    requestAnimationFrame(handleViewportResize);
  }
  syncDuoDeckUI();
  if ($("btn-duo-deck")) {
    $("btn-duo-deck").onclick = () => {
      duoDeckMode = !duoDeckMode;
      try { localStorage.setItem("riffalo_duo_deck", duoDeckMode ? "on" : "auto"); } catch {}
      syncDuoDeckUI();
    };
  }
  $("btn-groove").onclick = () => {
    useDrawnGroove = !useDrawnGroove;
    $("btn-groove").textContent = useDrawnGroove ? "Groove: New" : "Groove: Previous";
    $("btn-groove").setAttribute("aria-pressed", String(useDrawnGroove));
  };
  function syncReduceMotionUI() {
    document.body.dataset.reduceMotion = String(reduceMotion);
    const btn = $("btn-reduce-motion");
    if (btn) {
      btn.textContent = reduceMotion ? "Reduce flashes and shake: On" : "Reduce flashes and shake: Off";
      btn.setAttribute("aria-pressed", String(reduceMotion));
    }
    if (reduceMotion) {
      impactBurstState = null;
      impactBurstMesh.visible = false;
      ballMesh.scale.set(1, 1, 1);
    }
  }
  syncReduceMotionUI();
  if ($("btn-reduce-motion")) {
    $("btn-reduce-motion").onclick = () => {
      reduceMotion = !reduceMotion;
      try { localStorage.setItem("riffalo_reduce_motion", String(reduceMotion)); } catch {}
      syncReduceMotionUI();
    };
  }
  if ($("overlay-bridge")) $("overlay-bridge").onclick = () => startStage(46);
  if ($("overlay-finale")) $("overlay-finale").onclick = () => startStage(57);
  $("btn-pause").onclick = () => togglePause({ clean: false });
  if ($("btn-shot-pause")) $("btn-shot-pause").onclick = () => togglePause({ clean: true });
  $("btn-restart").onclick = () => trial.mode ? launchTrial(trial.mode) : startStage(1, watchOpening);
  if ($("btn-skip-end")) $("btn-skip-end").onclick = () => seekToBar(57);

  function getActivePhrase(barNum) {
    if (!chartData) return null;
    return (chartData.phrases || []).find(
      (p) => p.teacher_bar === barNum || p.player_bar === barNum
    ) || null;
  }

  function isPlayerBar(barNum) {
    if (barNum === 59 || barNum === 60) return rank === "COOL";
    return Boolean((chartData?.phrases || []).find((p) => p.player_bar === barNum));
  }

  // Beat Bar with 4-cell (1 beat) Lead-In Runway so player always sees approach before Beat 1!
  function drawBeatBar(t, barNum, playerTurn) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = beatCanvas.clientWidth || 960;
    const h = beatCanvas.clientHeight || 70;
    if (beatCanvas.width !== Math.round(w * dpr) || beatCanvas.height !== Math.round(h * dpr)) {
      beatCanvas.width = Math.round(w * dpr);
      beatCanvas.height = Math.round(h * dpr);
    }
    beatCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    beatCtx.clearRect(0, 0, w, h);

    // 20 total slots: slots 0..3 are the 1-beat lead-in runway; slots 4..19 are cells 0..15
    const padX = w < 420 ? 20 : 36;
    const spanW = w - padX * 2;
    const slotX = (slot) => padX + (slot / 20) * spanW;
    const barProgress = playing ? ((t % BAR_SECONDS) / BAR_SECONDS) : 0;

    // Subtle divider between Lead-In Runway and Beat 1 (slot 4)
    beatCtx.strokeStyle = "rgba(255, 248, 231, 0.25)";
    beatCtx.lineWidth = 2;
    beatCtx.beginPath();
    beatCtx.moveTo(slotX(3.5), 8);
    beatCtx.lineTo(slotX(3.5), h - 8);
    beatCtx.stroke();

    for (let c = 0; c < 16; c++) {
      const x = slotX(c + 4);
      const isMainBeat = c % 4 === 0;
      beatCtx.fillStyle = isMainBeat ? "rgba(244, 196, 48, 0.65)" : "rgba(255, 248, 231, 0.22)";
      beatCtx.beginPath();
      beatCtx.arc(x, 26, isMainBeat ? 4.5 : 2.5, 0, Math.PI * 2);
      beatCtx.fill();
    }

    const phrase = getActivePhrase(barNum);
    if (playing && phrase) {
      phrase.cues.forEach((cue, idx) => {
        const x = slotX(cue.cell + 4);
        const key = `${phrase.phrase_id}_${idx}`;
        const judged = judgedCues.has(key);
        const hit = correctCues.has(key);
        const badgeColors = {
          TRIANGLE: "#2ea89c",
          CIRCLE: "#e94e87",
          CROSS: "#398dc9",
          SQUARE: "#7b42bc",
        };
        beatCtx.save();
        if (judged) beatCtx.globalAlpha = 0.45;
        beatCtx.fillStyle = hit ? "#4c9f50" : (badgeColors[cue.button] || "#f4c430");
        beatCtx.strokeStyle = "#3b1f6b";
        beatCtx.lineWidth = 2.5;
        beatCtx.beginPath();
        beatCtx.arc(x, 24, w < 360 ? 11 : 15, 0, Math.PI * 2);
        beatCtx.fill();
        beatCtx.stroke();
        beatCtx.fillStyle = "#fff5e4";
        beatCtx.font = "900 16px system-ui, sans-serif";
        beatCtx.textAlign = "center";
        beatCtx.textBaseline = "middle";
        beatCtx.fillText(BTN_KEY_HINT[cue.button] || "", x, 25);
        beatCtx.restore();
        beatCtx.fillStyle = hit ? "#4c9f50" : (judged ? "#d9534f" : "#f4c430");
        beatCtx.font = "900 12px system-ui, sans-serif";
        beatCtx.textAlign = "center";
        beatCtx.fillText(cue.syllable || BTN_KEY_HINT[cue.button] || "", x, Math.min(58, h - 4), Math.min(84, spanW / 5));
      });
    }

    if (playing) {
      if (trial.unlocked(barNum,correctCues)) {
        for (const slot of trial.slots) {
          const x=slotX(4+slot*4), used=trial.fills.get(barNum+'-'+slot);
          const passed=t-(barNum-1)*BAR_SECONDS > slot*.625+.175;
          beatCtx.save();
          beatCtx.strokeStyle=used?'#ffd21f':'#34c6c8';
          if (!used && passed) beatCtx.globalAlpha=.28;
          beatCtx.lineWidth=3;
          beatCtx.beginPath();beatCtx.arc(x,24,w<360?11:15,0,Math.PI*2);beatCtx.stroke();
          beatCtx.fillStyle=used?'#ffd21f':'#fff5e4';
          beatCtx.textAlign='center';beatCtx.font='bold 16px system-ui';
          beatCtx.fillText(used?BTN_KEY_HINT[used.btn]:'+',x,29);
          beatCtx.font='bold 11px system-ui';
          beatCtx.fillText(used?used.word.toUpperCase():'FILL',x,Math.min(58,h-4),spanW/5);
          beatCtx.restore();
        }
      }
      // Main sliding head across slots 4..19
      const headX = slotX(4 + barProgress * 16);
      beatCtx.strokeStyle = playerTurn ? "#f4c430" : "#2ea89c";
      beatCtx.lineWidth = 3;
      beatCtx.beginPath();
      beatCtx.moveTo(headX, 4);
      beatCtx.lineTo(headX, h - 4);
      beatCtx.stroke();

      const icon = playerTurn ? heroIconImg : coachIconImg;
      if (icon && icon.complete) {
        if (playerTurn) beatCtx.drawImage(icon, headX - 16, 2, 32, 32);
        else beatCtx.drawImage(icon, 445, 44, 370, 522, headX - 12, 2, 24, 34);
      }

      // Pre-roll warning: during the last beat of Coach's bar, Fox Hero's head enters the runway!
      if (!playerTurn && isPlayerBar(barNum + 1) && barProgress >= 0.75) {
        const leadFrac = (barProgress - 0.75) / 0.25; // 0 -> 1 over last beat
        const preX = slotX(leadFrac * 4);
        beatCtx.fillStyle = "#f4c430";
        beatCtx.font = "900 11px system-ui, sans-serif";
        beatCtx.textAlign = "center";
        beatCtx.fillText("READY!", preX, Math.min(56, h - 4));
        if (heroIconImg && heroIconImg.complete) {
          beatCtx.drawImage(heroIconImg, preX - 15, 2, 30, 30);
        }
      }
    }
  }

  function pollGamepad() {
    const pads = navigator.getGamepads?.() || [];
    const btnMap = ["CROSS", "CIRCLE", "SQUARE", "TRIANGLE"];
    for (const pad of pads) {
      if (!pad || pad.mapping !== "standard") continue;
      const prev = padState.get(pad.index) || [];
      const curr = btnMap.map((_, i) => Boolean(pad.buttons[i]?.pressed));
      if (prev.length) {
        curr.forEach((down, i) => {
          if (down && !prev[i]) handlePlayerButton(btnMap[i]);
        });
      }
      padState.set(pad.index, curr);
    }
  }

  function updateLyricText(barNum, phrase) {
    if (barNum === 1 || barNum === 2) return "Step! Dink! Stay behind the line! Take it serious, kid—it's pickleball time!";
    if (barNum === 3 || barNum === 4) return "First match comin'—don't look like a fool! Listen to Dill and you'll play it cool!";
    if (barNum === 5 || barNum === 6) return "No jokes! No games! Keep your toes off the paint! Show me four clean moves—no time to complain!";
    if (barNum === 19 || barNum === 20) return "Not bad! Okay, now keep your eyes tight! Two moves together—do it clean, do it right!";
    if (barNum === 33 || barNum === 34) return "Think you're ready? Don't get cocky on me! Three moves in a row—let's see what we see!";
    if (barNum === 47 || barNum === 48) return "Hold up! Listen! Hear that whistle blow? Ten seconds left 'til it's time to go!";
    if (barNum === 49 || barNum === 50) return "Show me your best—no messin' around! Four-move finish—lock it down!";
    if (barNum === 59 || barNum === 60) return rank === "COOL" ? "ACE FREESTYLE! Show off your moves!" : "Keep that groove locked in!";
    if (barNum === 61 || barNum === 62) {
      return (rank === "BAD" || rank === "AWFUL")
        ? "Whoa—stop the clock! You stepped in the box!"
        : "Point! Game! Match! Now that's how you play!";
    }
    if (barNum >= 63) {
      return (rank === "BAD" || rank === "AWFUL")
        ? "Shake it off, kid—back to the top till you earn your play!"
        : "Came in a rookie, walkin' out tall! Now hit that court and win it all!";
    }
    if (phrase) {
      return phrase.cues.map((c) => c.syllable).join(" ");
    }
    return "First Match Ready!";
  }

  function getCoachAudioLevel() {
    if (!coachAnalyser || !coachAnalyserData) return 0;
    coachAnalyser.getByteTimeDomainData(coachAnalyserData);
    let sum = 0;
    for (let i = 0; i < coachAnalyserData.length; i++) {
      const v = (coachAnalyserData[i] - 128) / 128;
      sum += v * v;
    }
    return Math.sqrt(sum / coachAnalyserData.length);
  }

  function animate(nowMs) {
    const delta = Math.min(0.1, (nowMs - lastFrameMs) / 1000);
    lastFrameMs = nowMs;

    ensureStage01Env();
    pollGamepad();

    if (playing && !paused && audioCtx.currentTime >= startTimeCtx) {
      const t = songTime();
      if (openingActive && t < OPENING_END) {
        showOpening(t);
        ensemble.intro(openingVideo.currentTime,reduceMotion);
        const openingBar = Math.floor(t / BAR_SECONDS) + 1;
        document.body.dataset.bar = openingBar;
        $("turn-badge").textContent = "INTRO";
        $("lyric-bar").textContent = "Listen to Coach Dill";
        drawBeatBar(t, openingBar, false);
        requestAnimationFrame(animate);
        return;
      }
      if (openingActive) clearOpening();
      const barNum = Math.floor(t / BAR_SECONDS) + 1;
      const beatPhase = (t / (BAR_SECONDS / 4)) % 1;
      const halfBeat = (t / (BAR_SECONDS / 2)) % 1;
      const groove = Math.abs(Math.sin(beatPhase * Math.PI));
      const paperSway = Math.sin(halfBeat * Math.PI * 2);

      coachActionTimer = Math.max(0, coachActionTimer - delta);
      if (coachActionTimer <= 0) coachActionPose = "IDLE";

      if (trial.mode && t>=45) {
        const label=trialNames[trial.mode], hits=correctCues.size, count=trial.fills.size, extra=trial.mode!=='A';
        stopStage();
        $("load-status").textContent=label+' · '+hits+'/3 echoes'+(extra?' · '+count+' fills':'')+' · Whistle to switch';
        requestAnimationFrame(animate);
        return;
      }
      if (trial.mode==='demo') {
        const demo=[[32.5,'SQUARE'],[37.5,'CROSS'],[38.125,'CROSS'],[39.375,'TRIANGLE'],
          [42.5,'TRIANGLE'],[43.125,'CIRCLE'],[44.375,'SQUARE']];
        for (const [at,btn] of demo) {
          if (t>=at && !watchedInputs.has(at)) {
            watchedInputs.add(at);
            if (t-at<=TOLERANCE_S) handlePlayerButton(btn,true);
          }
        }
      }
      if (watchOpening) {
        for (const lesson of chartData.phrases) {
          if (lesson.player_bar !== barNum || (!fullWatch && lesson.phrase_id > 8)) continue;
          lesson.cues.forEach((cue, index) => {
            const key = lesson.phrase_id + "_" + index;
            if (t < cue.target_sample / SAMPLE_RATE || watchedInputs.has(key)) return;
            watchedInputs.add(key);
            if (!judgedCues.has(key)) handlePlayerButton(cue.button);
          });
        }
      }
      const doubleBar = t < 40.5 ? 16 : 18;
      const second = trial.fills.get(doubleBar+'-3');
      binBeat(second && trial.fills.has(doubleBar+'-1') ? t-second.time : -1);
      const playerTurn = isPlayerBar(barNum);
      const coachTurn = !playerTurn;
      const phrase = getActivePhrase(barNum);
      const songSample = Math.round(t * SAMPLE_RATE);
      const activeVocalForBridge = (activeCoachClipUrl && activeCoachStart !== null)
        ? { path: activeCoachClipUrl, elapsedSamples: (audioCtx.currentTime - activeCoachStart) * SAMPLE_RATE }
        : null;
      const bridgeSample = dillBridge ? dillBridge.sample(songSample, activeVocalForBridge) : null;
      document.body.classList.toggle("bridge-letterbox", Boolean(bridgeSample));

      const isCreamPoloPhrase = phrase && phrase.cues?.length === 1 &&
        ["voc_step", "voc_dink", "voc_swing", "voc_drive"].includes(phrase.cues[0].cue_id);
      const combo = StageOneCombos.get(phrase?.phrase_id);
      const comboTeacher = combo && phrase.teacher_bar === barNum;
      const lessonTwoSetup = barNum === 19 || barNum === 20;
      const lessonThreeSetup = barNum === 33 || barNum === 34;
      const exchange = Boolean(phrase || lessonTwoSetup || lessonThreeSetup);
      const reaction = dillExchange
        ? dillExchange.reactionAt(dillReaction?.name, audioCtx.currentTime - (dillReaction?.start ?? audioCtx.currentTime))
        : { name: "listen", weight: 0 };
      const activeClipForPerf = activeCoachClipUrl === "audio/coach/call_p05.wav"
        ? "audio/coach/call_p02.wav"
        : (activeCoachClipUrl === "audio/coach/call_p06.wav" ? "audio/coach/call_p01.wav" : activeCoachClipUrl);
      const coachCalling = exchange && activeCoachStart !== null;

      // Coach Dill's exact beat-locked choreography & warmup cues
      if (phrase && phrase.teacher_bar === barNum) {
        phrase.cues.forEach((cue, idx) => {
          const teacherT = (barNum - 1) * BAR_SECONDS + (cue.cell / 16) * BAR_SECONDS;
          const tKey = `${phrase.phrase_id}_t_${idx}`;
          if (t >= teacherT && !triggeredTeacherCues.has(tKey)) {
            triggeredTeacherCues.add(tKey);
            coachActionPose = cue.button;
            coachActionTimer = 0.52;
            coachTargetVowel = syllableToMouth(cue.syllable);
            coachMouthTimer = 0.34;

          }
        });
      }

      // Camera framing: P02 two-shot exchange + Beat-4 lead-in to Riffalo (D17 ~1/3 height)
      const barProgressNow = (t % BAR_SECONDS) / BAR_SECONDS;
      const leadInToPlayer = !playerTurn && isPlayerBar(barNum + 1) && barProgressNow >= 0.75;
      let targetCamX = 0.0;
      let targetCamY = 2.35;
      let targetCamZ = 9.10;
      let targetLookX = 0.0;
      let targetLookY = 1.25;
      if (bridgeSample) {
        // Subtle layout-matched two-shot framing so bridge poses stay grounded on the court
        const isCloseCue = bridgeSample.coachPose === "final-count" || bridgeSample.coachPose === "final-direct";
        targetCamX = isCloseCue ? 0.35 : 0.15;
        targetCamY = 2.22;
        targetCamZ = isCloseCue ? 7.95 : 8.35;
        targetLookX = isCloseCue ? 0.25 : 0.10;
        targetLookY = 1.32;
      } else if (exchange) {
        targetCamX = 0.0;
        targetCamY = 2.28;
        const intensityZ = barNum >= 51 ? 7.95 : (barNum >= 35 ? 8.20 : 8.50);
        targetCamZ = lessonTwoSetup ? 8.50 - .42 * Math.sin(Math.PI * (t - 45) / 5) ** 2 : intensityZ;
        targetLookX = 0.0;
        targetLookY = 1.35;
      } else if (playerTurn || leadInToPlayer) {
        targetCamX = -1.25;
        targetCamY = 1.85;
        targetCamZ = 8.40;
        targetLookX = -1.05;
        targetLookY = 1.25;
      } else if (coachTurn) {
        targetCamX = 1.25;
        targetCamY = 1.90;
        targetCamZ = 8.45;
        targetLookX = 1.05;
        targetLookY = 1.30;
      }
      const camLerp = 1.0 - Math.exp(-delta * (leadInToPlayer ? 6.5 : 4.5));
      camera.position.x += (targetCamX - camera.position.x) * camLerp;
      camera.position.y += (targetCamY - camera.position.y) * camLerp;
      camera.position.z += (targetCamZ - camera.position.z) * camLerp;
      camLookTarget.x += (targetLookX - camLookTarget.x) * camLerp;
      camLookTarget.y += (targetLookY - camLookTarget.y) * camLerp;
      camera.lookAt(camLookTarget);

      // --- Riffalo Registered Cel Packs (Shared Groove + P01 Step + P02 Dink + P03 Swing + P04 Drive) ---
      const beatMs = (60 / BPM) * 1000;
      const beatPosMs = ((t * 1000) % beatMs + beatMs) % beatMs;
      const preLandingMs = grooveProfile.preLandingMs ?? 55;
      const defaultGroove = grooveProfile.tracks?.groove?.default || {
        exposures: [
          { pose: "compress", untilMs: 80 },
          { pose: "rebound", untilMs: 180 },
          { pose: "tall", untilMs: 310 },
        ],
        hold: "listen",
      };
      let groovePose = defaultGroove.hold || "listen";
      if (beatPosMs >= beatMs - preLandingMs) {
        groovePose = "land";
      } else {
        for (const ex of defaultGroove.exposures || []) {
          if (beatPosMs < ex.untilMs) {
            groovePose = ex.pose;
            break;
          }
        }
      }
      const firstDink = chartData?.phrases?.find((p) => p.phrase_id === 2);
      const firstSwing = chartData?.phrases?.find((p) => p.phrase_id === 3);
      const firstDinkCue = firstDink?.cues?.[0];
      const dinkHandoff = Boolean(firstDinkCue) &&
        t >= (firstDink.teacher_bar - 1) * BAR_SECONDS - BAR_SECONDS / 4 &&
        t < firstDinkCue.target_sample / SAMPLE_RATE + TOLERANCE_S;
      let celKey = dinkHandoff ? "dink-ready" : `${groovePose}-rest`;
      if (handoffTextures && window.RiffHandoff && t >= 15.0 && t < 27.5) {
        celKey = window.RiffHandoff.poseAt({
          songTime: t,
          stepSettleElapsed: riffStepSettleStart === null ? -Infinity : audioCtx.currentTime - riffStepSettleStart,
          dinkCallElapsed: dillCallStart === null ? -Infinity : audioCtx.currentTime - dillCallStart,
          dillContactMs: dillPerformance?.demonstration?.contactMs ?? 1534,
          noDinkYet: !judgedCues.has("2_0"),
          dinkHandoff,
        }) || celKey;
      }
      if (barNum === firstDink?.player_bar && judgedCues.has("2_0")) {
        const dinkElapsed = riffDinkStart === null ? Infinity : audioCtx.currentTime - riffDinkStart;
        if (dinkElapsed >= 0.46 && dinkElapsed < 0.56) celKey = "handoff-track";
        else celKey = "dink-recover";
        if (firstSwing && t >= (firstSwing.teacher_bar - 1) * BAR_SECONDS - 0.36) celKey = "swing-recover";
      }
      if (firstSwing && (barNum === firstSwing.teacher_bar || barNum === firstSwing.player_bar)) {
        celKey = judgedCues.has("3_0") ? "swing-recover" : "swing-ready";
      }

      const firstDrive = chartData?.phrases?.find(p => p.phrase_id === 4);
      const driveStart = ((firstDrive?.teacher_bar ?? Infinity) - 1) * BAR_SECONDS;
      const driveTarget = (firstDrive?.cues?.[0]?.target_sample ?? Infinity) / SAMPLE_RATE;
      if (barNum === firstSwing?.player_bar && t >= driveStart - .31) celKey = "drive-recover";
      if (barNum === firstDrive?.teacher_bar || barNum === firstDrive?.player_bar) {
        celKey = judgedCues.has("4_0") || t < driveTarget - .25 ? "drive-recover" : "drive-coil";
      }

      if (phrase?.phrase_id === 5) celKey = judgedCues.has("5_0") ? "dink-recover" : "dink-ready";
      if (phrase?.phrase_id === 6 && barNum === phrase.player_bar && correctCues.has("6_0") &&
          t - phrase.cues[0].target_sample / SAMPLE_RATE < .80) celKey = "carry-load";
      if (combo) {
        celKey = comboTeacher ? combo.ready
          : StageOneCombos.replyPose(combo, phrase, t, SAMPLE_RATE, judgedCues, correctCues);
      }
      if (bridgeSample) {
        celKey = bridgeSample.riffaloPose === "gather" ? "gather-rest"
          : (bridgeSample.riffaloPose === "miss" ? "dink-miss" : "dink-ready");
      }

      if (activeCelAction !== null) {
        const elapsedMs = (audioCtx.currentTime - activeCelAction.startCtxTime) * 1000 + (activeCelAction.lateOffsetMs || 0);
        if (elapsedMs >= activeCelAction.durationMs) {
          activeCelAction = null;
        } else if (activeCelAction.mode === "dink") {
          if (elapsedMs < 35) celKey = "dink-ready";
          else if (elapsedMs < 83.33) celKey = "dink-load";
          else if (elapsedMs < 190) celKey = "dink-contact";
          else if (elapsedMs < 330) celKey = "dink-finish";
          else celKey = "dink-recover";
        } else if (activeCelAction.mode === "swing") {
          celKey = (swingExposures.find(([until]) => elapsedMs < until) || [0, "swing-recover"])[1];
        } else if (activeCelAction.mode === "drive") {
          if (elapsedMs < 166.67) celKey = "drive-coil";
          else if (elapsedMs < 275) celKey = "drive-strike";
          else if (elapsedMs < 390) celKey = "drive-finish";
          else celKey = "drive-recover";
        } else if (activeCelAction.mode === "paddle-step") {
          celKey = PaddleCarry.stepPose(elapsedMs);
        } else if (activeCelAction.mode === "step-miss") {
          celKey = "listen-rest";
        } else if (activeCelAction.mode === "drive-miss") {
          celKey = "drive-recover";
        } else if (activeCelAction.mode === "swing-miss") {
          celKey = elapsedMs < 280 ? "swing-miss" : "swing-recover";
        } else if (activeCelAction.mode === "miss") {
          celKey = elapsedMs < 270 ? "dink-miss" : "dink-recover";
        } else {
          const u = elapsedMs / activeCelAction.durationMs;
          if (u < 0.08) celKey = "gather-rest";
          else if (u < 0.16) celKey = "raise-rest";
          else if (u < 0.25) celKey = "windup-rest";
          else if (u < 0.34) celKey = elapsedMs >= 160 ? "load-onset" : "load-rest";
          else if (u < 0.43) celKey = "extend-onset";
          else if (u < 0.56) celKey = "hit-vowel";
          else if (u < 0.66) celKey = "hit-p-close";
          else if (u < 0.75) celKey = u < 0.71 ? "retract-p-close" : "retract-rest";
          else if (u < 0.83) celKey = "catch-rest";
          else if (u < 0.90) celKey = "release-rest";
          else if (u < 0.95) celKey = "lower-rest";
          else celKey = "settle-rest";
        }
      }

      const nextUnresolved = phrase?.cues.find((cue, index) =>
        !judgedCues.has(phrase.phrase_id + "_" + index) && cue.target_sample / SAMPLE_RATE >= t - TOLERANCE_S);
      const timeToCue = nextUnresolved ? nextUnresolved.target_sample / SAMPLE_RATE - t : Infinity;
      const canGroove = useDrawnGroove &&
        PaddleGroove.canGroove(celKey, activeCelAction, activeVocalAnim, ballLaunch, timeToCue);
      celKey = canGroove ? PaddleGroove.poseAt(t, BPM) : PaddleCarry.heldPose(celKey, groovePose);
      document.body.dataset.groove = useDrawnGroove ? "new" : "previous";
      const isWideCel = celKey.startsWith("swing-") || celKey.startsWith("drive-");
      heroCelMesh.scale.set(isWideCel ? 252 / 236 : 1, 1, 1);
      const faceTexture = faceTrack?.textureFor(
        celKey,
        activeVocalAnim?.cueId,
        activeVocalAnim ? (audioCtx.currentTime - activeVocalAnim.startCtxTime) * 1000 : 0
      );
      const stepVoiceMs = activeVocalAnim?.cueId === "voc_step"
        ? (audioCtx.currentTime - activeVocalAnim.startCtxTime) * 1000 : -1;
      const hitstopFrozen = audioCtx.currentTime < hitstopUntilCtx;
      if (!hitstopFrozen) {
        const carryFace = carryTrack.textureFor(celKey, stepVoiceMs);
        heroCelMesh.material.map = carryFace || faceTexture || heroCelTex[celKey] || heroCelTex["dink-ready"];
        groundHero(celKey);
        const shadowScale = groovePose === "compress" ? 1.06 : (groovePose === "tall" ? 0.94 : 1.0);
        heroShadows.forEach((s) => s.scale.set(shadowScale, shadowScale, 1));
      }

      // --- Coach Dill Pose Switching (96 BPM Rest Groove + Key-Word Eyes/Mouth + Step/Dink Performance) ---
      const creamPolo = Boolean(dillPerformance);
      const lessonTeacher = creamPolo && phrase?.teacher_bar === barNum && phrase.phrase_id <= 6
        ? lessonClips[phrase.phrase_id - 1] : null;
      const comboClip = comboTeacher ? "audio/coach/" + COACH_CALLS[barNum] : null;
      const bridgeClip = lessonTwoSetup ? LessonBridge.setupClip : lessonTeacher;
      const bridgeTrack = LessonBridge.tracks[bridgeClip];
      const performanceClip = comboClip ?? bridgeClip ?? activeClipForPerf;
      const performanceStart = comboClip || bridgeClip ? lessonClipStarts.get(performanceClip) : activeCoachStart;
      const performanceElapsed = performanceStart == null ? -1 : (audioCtx.currentTime - performanceStart) * 1000;
      let dynamicComboCue = null;
      if (creamPolo && !comboTeacher && !bridgeTrack && phrase && phrase.teacher_bar === barNum && phrase.phrase_id > 8) {
        for (const c of phrase.cues || []) {
          const cT = (barNum - 1) * BAR_SECONDS + (c.cell / 16) * BAR_SECONDS;
          if (t >= cT - 0.12 && t < cT + 0.36) {
            dynamicComboCue = { cue: c, elapsedMs: (t - cT) * 1000 };
          }
        }
      }
      const dynamicComboFrame = dynamicComboCue ? (() => {
        const cid = dynamicComboCue.cue.cue_id;
        const em = dynamicComboCue.elapsedMs;
        let pose = "listen";
        if (cid === "voc_step") pose = em < 0 ? "step-load" : (em < 120 ? "step-release" : "step-plant");
        else if (cid === "voc_dink") pose = em < 0 ? "gather" : "dink-demo";
        else if (cid === "voc_swing") pose = em < 0 ? "swing-load" : (em < 140 ? "swing-strike" : "swing-arc");
        else if (cid === "voc_drive") pose = em < 0 ? "drive-load" : (em < 140 ? "drive-strike" : "drive-finish");
        return { pose, mouth: em >= -40 && em < 220 ? "wide" : "rest", eyes: "rest" };
      })() : null;
      const frame = creamPolo && comboTeacher && performanceElapsed >= 0
        ? StageOneCombos.coachFrame(combo, performanceElapsed)
        : creamPolo && bridgeTrack && performanceElapsed >= 0
          ? LessonBridge.frame(bridgeTrack, performanceElapsed)
          : dynamicComboFrame ?? (creamPolo ? dillPerformance.frameAt(
            performanceClip,
            performanceElapsed,
            reaction,
            beatPhase
          ) : null);
      const coachShowPose = false;
      const bridgePose = bridgeSample?.coachPose;
      const bridgeUsesRuntime = Boolean(bridgePose && dillMeshes[bridgePose]);
      const bridgeUsesCel = Boolean(bridgePose && bridgeMeshes[bridgePose]);
      const keepActionPose = frame && ["step-load", "step-release", "step-plant", "dink-demo", "swing-load", "swing-strike", "swing-arc", "pivot", "unwind", "drive-load", "drive-strike", "drive-finish"].includes(frame.pose);
      const isFailRoute = rank === "BAD" || rank === "AWFUL";
      const v3Pose = trial.answer(t) || (!bridgeSample && !keepActionPose && dillV3) ? dillV3.poseAt(barNum, t, isFailRoute) : null;
      const useV3Pose = Boolean(v3Pose && dillV3Meshes[v3Pose]);
      for (const [name, mesh] of Object.entries(dillMeshes)) {
        mesh.visible = bridgeSample ? (bridgeUsesRuntime && name === bridgePose) : (!useV3Pose && Boolean(frame && frame.pose === name));
      }
      for (const [name, mesh] of Object.entries(dillV3Meshes)) {
        mesh.visible = Boolean(useV3Pose && name === v3Pose);
      }
      if (dillV3MouthMesh) {
        let showMouth = false;
        if (useV3Pose && dillV3) {
          const v3Mouth = dillV3.mouthAt(barNum, t, isFailRoute);
          const viseme = dillV3.getViseme(v3Pose, v3Mouth);
          if (viseme) {
            const bodyMesh = dillV3Meshes[v3Pose];
            const { poseUpp, pxW, pxH } = bodyMesh.userData;
            const cxPx = viseme.origin[0] + viseme.width * 0.5;
            const cyPx = viseme.origin[1] + viseme.height * 0.5;
            dillV3MouthMesh.material.map = viseme.texture;
            dillV3MouthMesh.material.needsUpdate = true;
            dillV3MouthMesh.scale.set(viseme.width * poseUpp, viseme.height * poseUpp, 1);
            dillV3MouthMesh.position.set(
              bodyMesh.position.x + (cxPx - pxW * 0.5) * poseUpp,
              bodyMesh.position.y + (pxH * 0.5 - cyPx) * poseUpp,
              0.015
            );
            showMouth = true;
          }
        }
        dillV3MouthMesh.visible = showMouth;
      }
      for (const [name, mesh] of Object.entries(bridgeMeshes)) {
        mesh.visible = Boolean(bridgeUsesCel && name === bridgePose);
      }
      dillPreviewMesh.visible = !dillPerformance;
      coachIdleGroup.visible = false;
      coachMouthMesh.visible = false;
      Object.values(coachPoseMeshes).forEach((m) => { m.visible = false; });
      const activeCoachPoseName = bridgeSample ? bridgePose : frame?.pose;
      coachShadows[0].material.opacity = activeCoachPoseName === "step-release" ? 0.38 : 1;

      if (bridgeSample && bridgeUsesCel) {
        const mesh = bridgeMeshes[bridgePose];
        const { profile } = dillBridge.poses[bridgePose];
        mesh.material.map = dillBridge.textureFor(bridgePose, bridgeSample.mouth) || dillBridge.poses[bridgePose].textures.rest;
        placeContactShadows(coachShadows, profile.feet.map((u) =>
          mesh.position.x + (u - 0.5) * mesh.geometry.parameters.width));
        if (bridgeClockMesh) {
          const clockSet = bridgeSample.isAlarm ? dillBridge.clockTextures.alarm : dillBridge.clockTextures.count;
          bridgeClockMesh.material.map = clockSet[bridgeSample.count] || dillBridge.clockTextures.count[10];
          const { width: mw, height: mh } = mesh.geometry.parameters;
          const palmX = mesh.position.x + (profile.hand[0] - 0.5) * mw;
          const palmY = mesh.position.y + (0.5 - profile.hand[1]) * mh;
          const { width: cw, height: ch } = bridgeClockMesh.geometry.parameters;
          const gripX = (dillBridge.spec.clockPinPixels[0] / dillBridge.spec.clockOriginalPixels[0] - 0.5) * cw;
          const gripY = (0.5 - dillBridge.spec.clockPinPixels[1] / dillBridge.spec.clockOriginalPixels[1]) * ch;
          if (bridgeSample.clock === "hidden") {
            bridgeClockMesh.visible = false;
          } else if (bridgeSample.clock === "incoming") {
            const u = Math.max(0, Math.min(1, (bridgeSample.time - dillBridge.spec.clockWindow.appears) / (dillBridge.spec.clockWindow.attach - dillBridge.spec.clockWindow.appears)));
            bridgeClockMesh.visible = true;
            bridgeClockMesh.material.opacity = Math.min(1, u * 1.4);
            bridgeClockMesh.rotation.z = (1 - u) * 0.55;
            bridgeClockMesh.position.set((palmX - gripX) + (1 - u) * 0.65, (palmY - gripY) + (1 - u) * 1.35, -0.02);
          } else if (bridgeSample.clock === "palm") {
            bridgeClockMesh.visible = true;
            bridgeClockMesh.material.opacity = 1;
            bridgeClockMesh.rotation.z = 0;
            bridgeClockMesh.position.set(palmX - gripX, palmY - gripY, -0.02);
          } else {
            const rElapsed = bridgeSample.time - dillBridge.spec.clockWindow.detach;
            const fade = Math.max(0, 1 - rElapsed / 0.55);
            bridgeClockMesh.visible = fade > 0.01;
            bridgeClockMesh.material.opacity = fade;
            bridgeClockMesh.rotation.z = -rElapsed * 0.6;
            bridgeClockMesh.position.set((palmX - gripX) + rElapsed * 1.4, (palmY - gripY) + rElapsed * 0.9, -0.02);
          }
        }
      } else if (bridgeSample && bridgeUsesRuntime) {
        const mesh = dillMeshes[bridgePose];
        const { profile } = dillPerformance.poses[bridgePose];
        mesh.material.map = dillPerformance.textureFor(bridgePose, bridgeSample.mouth, "rest") || dillPerformance.poses[bridgePose].textures.rest;
        placeContactShadows(coachShadows, profile.feet.map((u) =>
          mesh.position.x + (u - 0.5) * mesh.geometry.parameters.width));
        if (bridgeClockMesh) bridgeClockMesh.visible = false;
      } else if (frame && dillMeshes[frame.pose]) {
        if (bridgeClockMesh) bridgeClockMesh.visible = false;
        const mesh = dillMeshes[frame.pose];
        const { profile } = dillPerformance.poses[frame.pose];
        mesh.material.map = dillPerformance.textureFor(frame.pose, frame.mouth, frame.eyes) || dillPerformance.poses[frame.pose].textures.rest;
        placeContactShadows(coachShadows, profile.feet.map((u) =>
          mesh.position.x + (u - 0.5) * mesh.geometry.parameters.width));
      } else if (coachShowPose) {
        coachMouthMesh.rotation.z = 0;
        const sp = coachPoseSpecs[coachActionPose];
        const poseMesh = coachPoseMeshes[coachActionPose];
        const poseReg = registration[sp.path.split("/").pop().replace(".png", "")];
        if (poseReg) {
          poseMesh.position.y = groundedCenter(sp.h * poseMesh.scale.y, poseReg.sole);
          placeContactShadows(coachShadows, poseReg.feet.map((x) => (x - 0.5) * sp.w * poseMesh.scale.x));
        }
        coachMouthMesh.position.set(
          sp.mx * poseMesh.scale.x,
          poseMesh.position.y + (sp.my - sp.y) * poseMesh.scale.y,
          0.03
        );
      } else {
        placeContactShadows(coachShadows, coachIdleFeet);
        const nod = reaction.name === "acknowledge" ? reaction.weight : 0;
        const prompt = reaction.name === "encourage" ? reaction.weight : 0;
        coachHip.position.y = 0.95 - 0.05 * groove - 0.08 * nod;
        coachHip.rotation.z = 0.05 * paperSway + 0.055 * nod + 0.035 * prompt;
        coachArmL.rotation.z = exchange ? 0.08 * paperSway - 0.22 * prompt : 0.28 * Math.sin(beatPhase * Math.PI * 2);
        coachArmR.rotation.z = exchange ? -0.07 * paperSway + 0.11 * nod : -0.24 * Math.sin(beatPhase * Math.PI * 2);
        bendPaperMesh(coachTorsoMesh, 0.07 * paperSway, 0);
        const hipAngle = coachHip.rotation.z;
        coachMouthMesh.position.set(
          0.02 * Math.cos(hipAngle) - 0.76 * Math.sin(hipAngle),
          coachHip.position.y + 0.02 * Math.sin(hipAngle) + 0.76 * Math.cos(hipAngle),
          0.03
        );
        coachMouthMesh.rotation.z = hipAngle;
      }

      if (true) {
        let ball = null;
        let shotId = "";
        const bridgeShot = bridgeTrack?.demonstration;
        const comboShot = comboTeacher ? StageOneCombos.teacherShot(combo, performanceElapsed) : bridgeShot;
        let dynamicTeacherKind = null;
        let dynamicShotElapsed = -1;
        if (!comboShot && !lessonTeacher && phrase && phrase.teacher_bar === barNum && phrase.phrase_id > 8) {
          for (const c of phrase.cues || []) {
            if (c.cue_id === "voc_step") continue;
            const cT = (barNum - 1) * BAR_SECONDS + (c.cell / 16) * BAR_SECONDS;
            const eSec = t - cT;
            if (eSec >= -0.08 && eSec < 0.52) {
              dynamicTeacherKind = c.cue_id.replace("voc_", "");
              dynamicShotElapsed = eSec * 1.25;
            }
          }
        }
        const lessonKind = comboShot?.kind ?? dynamicTeacherKind ?? (lessonTeacher ? [null, "dink", "swing", "drive"][phrase.phrase_id - 1] : null);
        if (lessonKind && (performanceElapsed >= 0 || dynamicTeacherKind)) {
          const track = lessonKind === "dink" ? dillPerformance : dillPerformance[lessonKind];
          const {contactMs, bladeEdgeUV: [u, v]} = track.demonstration;
          const mesh = dillMeshes[lessonKind === "dink" ? "dink-demo" : lessonKind + "-strike"];
          const {width, height} = mesh.geometry.parameters;
          const blade = coachRig.localToWorld(new THREE.Vector3(
            mesh.position.x + (u - .5) * width - .15,
            mesh.position.y + (.5 - v) * height, .04
          ));
          const shotElapsed = dynamicTeacherKind ? dynamicShotElapsed : (performanceElapsed - (comboShot?.at ?? contactMs)) / 1000;
          const compactElapsed = shotElapsed >= 0 ? shotElapsed * (comboShot?.rate ?? 1) : shotElapsed;
          ball = StageBallMotion.sample(lessonKind, compactElapsed, blade, -1);
          if (ball && comboShot) ball.opacity *= comboShot.opacity;
          if (ball && barProgressNow > .92) ball.opacity *= (1 - barProgressNow) / .08;
          shotId = "dill-" + lessonKind;
        } else if (ballLaunch?.id) {
          const {kind, strikePose, startCtxTime, feedSeconds} = ballLaunch;
          const elapsed = audioCtx.currentTime - startCtxTime;
          if (!ballLaunch.blade) {
            const wide = kind !== "dink";
            const width = heroWidth * (wide ? 252 / 236 : 1);
            const {sole, feet} = registration[strikePose];
            const [u, v] = kind === "drive" ? [225 / 252, 144 / 247]
              : kind === "swing" ? [240 / 252, 132 / 247] : [377 / 472, 315 / 494];
            const support = (registration["dink-ready"].feet[1] - .5) * heroWidth;
            ballLaunch.blade = heroRig.localToWorld(new THREE.Vector3(
              (wide ? support - (feet[1] - .5) * width : 0) + (u - .5) * width + .15,
              groundedCenter(heroHeight, sole) + (.5 - v) * heroHeight, .04
            ));
          }
          if (elapsed >= 0 && !ballLaunch.contactShown) {
            ballLaunch.contactShown = true;
            lastLessonContact = {id: ballLaunch.id, pose: celKey, time: t};
          }
          ball = StageBallMotion.sample(kind, elapsed, ballLaunch.blade, 1, feedSeconds);
          shotId = ballLaunch.id;
          if (!ball && elapsed >= 0) ballLaunch = null;
        }
        showLessonBall(ball);
        document.body.dataset.ballShot = ball ? shotId : "";
        document.body.dataset.ballPhase = ball?.phase || "clear";
      } else {
        ballShadow.visible = false;
        ballMesh.material.opacity = 1;
        document.body.dataset.ballShot = "";
        document.body.dataset.ballPhase = "";
        // Teacher demonstration is visual only. The player ball still uses judged input.
        const demo = creamPolo && phrase?.teacher_bar === barNum && phrase?.cues?.[0]?.cue_id === "voc_dink";
        const demoTimeMs = dillCallStart === null ? -Infinity : (audioCtx.currentTime - dillCallStart) * 1000;
        if (demo) {
          const { contactMs, bladeEdgeUV: [u, v], flightMs } = dillPerformance.demonstration;
          const mesh = dillMeshes["dink-demo"];
          const { width, height } = mesh.geometry.parameters;
          const fromX = coachRig.position.x + mesh.position.x + (u - 0.5) * width - 0.17;
          const fromY = mesh.position.y + (0.5 - v) * height;
          const progress = Math.max(0, Math.min(1, (demoTimeMs - contactMs) / flightMs));
          ballMesh.visible = demoTimeMs >= contactMs - 70;
          ballMesh.position.set(
            fromX + (-1.15 - fromX) * progress,
            fromY + (0.85 - fromY) * progress + 0.32 * Math.sin(Math.PI * progress),
            2.15
          );
          ballMesh.rotation.z += delta * 7;
        } else if (ballLaunch) {
          ballMesh.visible = true;
          const u = (audioCtx.currentTime - ballLaunch.startCtxTime) / ballLaunch.duration;
          if (u < 0) {
            ballMesh.position.set(ballLaunch.fromX, ballLaunch.fromY, 2.15);
          } else if (u < 1.0) {
            ballMesh.position.x = ballLaunch.fromX + (ballLaunch.toX - ballLaunch.fromX) * u;
            const baseY = ballLaunch.fromY + (ballLaunch.toY - ballLaunch.fromY) * u;
            ballMesh.position.y = baseY + Math.sin(u * Math.PI) * (ballLaunch.peakY - Math.max(ballLaunch.fromY, ballLaunch.toY));
            ballMesh.rotation.z += delta * 9.0;
          } else {
            ballMesh.position.set(ballLaunch.toX, ballLaunch.toY, 2.15);
            ballLaunch = null;
          }
        } else {
          ballMesh.visible = true;
          const idleTargetX = playerTurn ? -1.15 : 1.15;
          const idleTargetY = playerTurn ? 0.85 : 1.05;
          ballMesh.position.x += (idleTargetX - ballMesh.position.x) * Math.min(1, delta * 6.0);
          ballMesh.position.y += (idleTargetY - ballMesh.position.y) * Math.min(1, delta * 6.0);
          ballMesh.rotation.z += delta * 2.2;
        }
      }

      ensemble.update(t,reduceMotion,isFailRoute);

      if (!triggeredBars.has(barNum) && (!watchOpening || fullWatch || t < 60)) {
        triggeredBars.add(barNum);
        if (barNum === 19) {
          $("feedback-banner").className = "";
          $("feedback-banner").textContent = "";
        }
        triggerCoachBar(barNum);
      }

      // Beat-4 Audio Pickup Tick right before every player bar
      const barProgress = (t % BAR_SECONDS) / BAR_SECONDS;
      if (!playerTurn && isPlayerBar(barNum + 1) && barProgress >= 0.75 && !triggeredPickupBars.has(barNum)) {
        triggeredPickupBars.add(barNum);
        playOneShot("audio/clips/sfx_pickup_tick.wav");
      }

      // Omitted-cue (no-input) detection & Dink miss recovery
      if (phrase && phrase.player_bar === barNum) {
        (phrase.cues || []).forEach((cue, idx) => {
          const key = `${phrase.phrase_id}_${idx}`;
          const targetT = cue.target_sample / SAMPLE_RATE;
          if (!judgedCues.has(key) && !missedCues.has(key) && t > targetT + TOLERANCE_S) {
            missedCues.add(key);
            judgedCues.add(key);
            streak = 0;
            showFeedback("MISS!", { durationMs: 650 });
            if (lessonCue.test(key)) lastLessonInput = {id: key, result: "omitted"};
            reactToCombo(key, audioCtx.currentTime + .24);
            if (/^[1-6]_0$/.test(key)) {
              dillReaction = { name: "encourage", start: audioCtx.currentTime + 0.24 };
            }
            if (lessonCue.test(key) || cue.cue_id === "voc_dink" || cue.cue_id === "voc_swing") {
              activeCelAction = {
                startCtxTime: audioCtx.currentTime,
                lateOffsetMs: 0,
                durationMs: 420,
                mode: missPose(key, cue.cue_id),
                pose: cue.button,
              };
            }
          }
        });
      }

      // 2-Line Rank Latching (evaluate each completed player phrase)
      for (const ph of chartData?.phrases || []) {
        if (barNum > ph.player_bar && !evaluatedPhrases.has(ph.phrase_id)) {
          evaluatedPhrases.add(ph.phrase_id);
          const allHit = (ph.cues || []).every((_, idx) => correctCues.has(`${ph.phrase_id}_${idx}`));
          ensemble.react(t,allHit);
          if (allHit) {
            const phraseText = (ph.cues || []).map((c) => c.syllable).join(" ").trim();
            if (phraseText) {
              showFeedback(`${phraseText} — CLEAN PHRASE!`, { durationMs: 950 });
            }
            goodPhraseStreak += 1;
            badPhraseStreak = 0;
            if (rank === "AWFUL" && goodPhraseStreak >= 2) rank = "BAD";
            else if (rank === "BAD" && goodPhraseStreak >= 2) rank = "GOOD";
            else if (rank === "GOOD" && goodPhraseStreak >= 2 && streak >= 6) rank = "COOL";
          } else {
            badPhraseStreak += 1;
            goodPhraseStreak = 0;
            if (rank === "COOL" && badPhraseStreak >= 2) rank = "GOOD";
            else if (rank === "GOOD" && badPhraseStreak >= 2) rank = "BAD";
            else if (rank === "BAD" && badPhraseStreak >= 2) rank = "AWFUL";
          }
          applyRankMix();
        }
      }


      if (activeVocalAnim !== null) {
        const vElapsedMs = (audioCtx.currentTime - activeVocalAnim.startCtxTime) * 1000;
        if (vElapsedMs >= activeVocalAnim.durationMs) activeVocalAnim = null;
      }

      const coachRms = getCoachAudioLevel();
      if (exchange) {
        coachMouthMesh.material.map = coachCalling && coachRms > 0.016
          ? coachMouthTex[coachRms > 0.05 ? "A" : "I"]
          : coachMouthTex.M;
      } else if (coachMouthTimer > 0) {
        coachMouthTimer -= delta;
        if (phrase && phrase.teacher_bar === barNum) {
          coachMouthMesh.material.map = coachRms > 0.018 || coachMouthTimer > 0.14
            ? coachMouthTex[coachTargetVowel]
            : coachMouthTex.M;
        } else {
          const soloVowels = ["A", "O", "E", "I", "U"];
          if (coachRms > 0.045) {
            coachMouthMesh.material.map = coachMouthTex[soloVowels[Math.floor(t * 7) % soloVowels.length]];
          } else if (coachRms > 0.015) {
            coachMouthMesh.material.map = coachMouthTex.E;
          } else {
            coachMouthMesh.material.map = coachMouthTex.M;
          }
        }
      } else {
        coachMouthMesh.material.map = coachMouthTex.M;
      }

      document.body.dataset.songTime = t.toFixed(4);
      document.body.dataset.bar = barNum;
      document.body.dataset.riffPose = celKey;
      document.body.dataset.coachClip = activeCoachClipUrl || "";
      document.body.dataset.lessonInput = lastLessonInput ? JSON.stringify(lastLessonInput) : "";
      document.body.dataset.lessonContact = lastLessonContact ? JSON.stringify(lastLessonContact) : "";
      document.body.dataset.dillPose = frame?.pose || "legacy";
      document.body.dataset.dillMouth = frame?.mouth || "rest";
      document.body.dataset.dillBeat = exchange
        ? (barNum === phrase?.teacher_bar ? (coachCalling ? "call" : "hold") : reaction.name)
        : "outside";

      document.body.classList.toggle("solo-bar", !phrase && !playerTurn && !isPlayerBar(barNum + 1));
      $("score-val").textContent = String(score).padStart(5, "0");
      $("lyric-bar").textContent = trial.unlocked(barNum,correctCues)
        ? "Any arrow on +  ·  Make it yours!" : updateLyricText(barNum, phrase);
      $("turn-badge").textContent = playerTurn ? "YOUR TURN" : "COACH";
      $("turn-badge").className = playerTurn ? "player" : "coach";

      if (impactBurstState && !reduceMotion) {
        const bElapsed = audioCtx.currentTime - impactBurstState.startCtx;
        if (bElapsed >= impactBurstState.duration) {
          impactBurstState = null;
          impactBurstMesh.visible = false;
        } else if (bElapsed >= 0) {
          const u = bElapsed / impactBurstState.duration;
          impactBurstMesh.visible = true;
          impactBurstMesh.position.set(impactBurstState.x, impactBurstState.y, impactBurstState.z);
          const sc = impactBurstState.scale * (0.7 + 0.65 * Math.sin(u * Math.PI * 0.6));
          impactBurstMesh.scale.set(sc, sc, 1);
          impactBurstMesh.rotation.z = u * 0.45;
          impactBurstMesh.material.opacity = 1 - u * u;
        } else {
          impactBurstMesh.visible = false;
        }
      } else {
        impactBurstMesh.visible = false;
      }

      const isBridgeStop = Boolean(bridgeSample && String(bridgeSample.coachPose || "").startsWith("stop-"));
      window.Stage01Env?.update(delta, t, beatPhase, Math.floor(t / (BAR_SECONDS / 4)), isBridgeStop,reduceMotion);
      drawBeatBar(t, barNum, playerTurn);
      if (watchOpening && !fullWatch && t >= 60) {
        const result = score;
        stopStage();
        $("load-status").textContent = `Opening review complete · ${result} / 1000 points`;
      } else if (t >= 160.2) stopStage();
    } else if (!playing) {
      window.Stage01Env?.update(delta, 0, 0, 0,false,true);
      drawBeatBar(0, 0, false);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();
