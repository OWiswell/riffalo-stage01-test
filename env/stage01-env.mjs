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

function update(dt, songTime, phase, beatIndex, stop, off) {
  if (!fgPlane) return;
  const beat = songTime / .625;
  const u = (beat + 1.65) % 4;
  const dip = (n,w) => n > 0 && n < w ? Math.sin(Math.PI*n/w)**2 : 0;
  fgPlane.rotation.z = off || stop ? 0 : .055*dip(u,.82)-.019*dip(u-.75,.55);
}
window.Stage01Env = {init,update,get isInitialized(){return initialized}};
