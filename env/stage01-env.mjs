let envRoot = null;
let netPlane = null;
let fgPlane = null;
let netBasePos = null;
let netBaseY = 0.62;
let fgBasePos = { x: 5.1, y: 0.52, z: 4.2 };
let netHitAmp = 0;
let netHitPhase = 0;
let initialized = false;

function init({ THREE, scene, renderer, legacyCourtNodes = [], backdropPlane = null }) {
  if (initialized || !THREE || !scene) return;
  initialized = true;

  envRoot = new THREE.Group();
  envRoot.name = "Stage01EnvRoot";
  scene.add(envRoot);

  for (const node of legacyCourtNodes) {
    if (node && node !== backdropPlane) node.visible = false;
  }
  if (backdropPlane) backdropPlane.visible = true;

  const texLoader = new THREE.TextureLoader();
  const load25DTex = (url) => {
    const tex = texLoader.load(url);
    tex.encoding = renderer?.outputEncoding || THREE.sRGBEncoding;
    return tex;
  };

  const stageYaw = -0.08;

  // 1. 2.5D Illustrated Court Surface
  const courtTex = load25DTex("env/slice_court_25d.png");
  const courtPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(14.8, 13.4),
    new THREE.MeshBasicMaterial({ map: courtTex, transparent: true, alphaTest: 0.05 })
  );
  courtPlane.name = "Slice_Court_25D";
  courtPlane.rotation.order = "YXZ";
  courtPlane.rotation.x = -Math.PI / 2;
  courtPlane.rotation.y = Math.PI / 2 + stageYaw;
  courtPlane.position.set(0, 0.006, 0);
  envRoot.add(courtPlane);

  // 2. 2.5D Paper-Cutout Net Plane (independent occlusion & paper-flex on ball hit)
  const netTex = load25DTex("env/slice_net_25d.png");
  const netGeo = new THREE.PlaneGeometry(10.8, 1.35, 16, 4);
  netBasePos = netGeo.attributes.position.array.slice();
  netPlane = new THREE.Mesh(
    netGeo,
    new THREE.MeshBasicMaterial({
      map: netTex,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
    })
  );
  netPlane.name = "Slice_Net_25D";
  netPlane.position.set(0, netBaseY, -0.4);
  netPlane.rotation.y = stageYaw;
  envRoot.add(netPlane);

  // 3. 2.5D Foreground Foliage Cutout (96 BPM Super-Mario-3-style groove, holds on STOP)
  const fgTex = load25DTex("env/slice_fg_foliage_25d.png");
  fgPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.95),
    new THREE.MeshBasicMaterial({
      map: fgTex,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
    })
  );
  fgPlane.name = "Slice_FG_Foliage_25D";
  fgPlane.position.set(fgBasePos.x, fgBasePos.y, fgBasePos.z);
  fgPlane.renderOrder = 5;
  envRoot.add(fgPlane);
}

function update(dt, songTime = 0, beatPhase = 0, _beatIndex = 0, isBridgeStop = false) {
  if (!initialized || !netPlane || !netBasePos) return;

  // Ambient 96 BPM groove ("everything dancing" — holds cleanly during Coach Dill's STOP)
  if (fgPlane) {
    if (isBridgeStop) {
      fgPlane.rotation.z *= Math.exp(-dt * 12);
      fgPlane.scale.set(1, 1, 1);
      fgPlane.position.y = fgBasePos.y;
    } else {
      const pulse = Math.pow(Math.abs(Math.sin(beatPhase * Math.PI)), 1.6);
      const sway = Math.sin(songTime * (Math.PI * 96 / 60) * 0.5);
      fgPlane.rotation.z = 0.035 * sway;
      fgPlane.scale.set(1 + 0.025 * pulse, 1 - 0.022 * pulse, 1);
      fgPlane.position.y = fgBasePos.y + 0.015 * pulse;
    }
  }

  if (!isBridgeStop) {
    const netPulse = Math.pow(Math.abs(Math.sin(beatPhase * Math.PI)), 2.0);
    netPlane.position.y = netBaseY + 0.012 * netPulse;
  }

  if (netHitAmp > 0.001) {
    netHitPhase += dt * 28;
    netHitAmp *= Math.exp(-dt * 7.5);
    const pos = netPlane.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = netBasePos[i * 3];
      const by = netBasePos[i * 3 + 1];
      const nx = bx / 5.4;
      const ny = (by + 0.675) / 1.35;
      const flex = Math.sin(netHitPhase) * netHitAmp * (1 - nx * nx) * ny;
      pos.setZ(i, netBasePos[i * 3 + 2] + flex);
    }
    pos.needsUpdate = true;
  }
}

function onBallHit(strength = 1) {
  if (!initialized) return;
  netHitAmp = Math.min(0.22, 0.12 * strength);
  netHitPhase = 0;
}

window.Stage01Env = {
  init,
  update,
  onBallHit,
  get isInitialized() {
    return initialized;
  },
};
