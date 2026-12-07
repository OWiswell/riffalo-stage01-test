// RC-16 (Left Tree), RC-17 (Distant Trees & Bushes), RC-18 (Foreground Leaves), RC-19 (Cream Clouds)
export function createFoliageAndSky(THREE) {
  const root = new THREE.Group();
  root.name = "RC_16_19_FoliageAndSky";

  const INK = 0x3b1f6b;
  const TRUNK = 0x8c4287;
  const TRUNK_DARK = 0x5a265c;
  const GREEN_BRIGHT = 0x6ec92b;
  const GREEN_MID = 0x52ad22;
  const GREEN_DARK = 0x3a851a;
  const CREAM = 0xfff5e4;

  const mat = (c, extra = {}) =>
    new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, ...extra });

  function makeCutoutShape(points, color, outlineColor = INK) {
    const grp = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) shape.lineTo(points[i][0], points[i][1]);
    shape.closePath();

    const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(color));
    grp.add(fill);

    const outlinePts = points.map(([x, y]) => [x * 1.03, y * 1.03]);
    const oShape = new THREE.Shape();
    oShape.moveTo(outlinePts[0][0], outlinePts[0][1]);
    for (let i = 1; i < outlinePts.length; i++) oShape.lineTo(outlinePts[i][0], outlinePts[i][1]);
    oShape.closePath();
    const back = new THREE.Mesh(new THREE.ShapeGeometry(oShape), mat(outlineColor));
    back.position.z = -0.02;
    grp.add(back);
    return grp;
  }

  // --- RC-16: Large Left Tree & Overhead Canopy ---
  const tree = new THREE.Group();
  tree.position.set(-8.2, 0, -6.8);
  root.add(tree);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.55, 5.2, 10), mat(TRUNK));
  trunk.position.set(0, 2.5, 0);
  trunk.rotation.z = -0.18;
  tree.add(trunk);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.6, 8), mat(TRUNK_DARK));
  branch.position.set(0.95, 3.8, 0.1);
  branch.rotation.z = -0.82;
  tree.add(branch);

  const canopy = new THREE.Group();
  canopy.position.set(0.7, 5.5, 0.2);
  tree.add(canopy);

  const canopyPts = [
    [-2.4, -0.5], [-1.8, 0.9], [-0.4, 1.5], [1.4, 1.2], [2.5, 0.3],
    [1.8, -0.8], [0.4, -0.4], [-0.9, -1.1],
  ];
  canopy.add(makeCutoutShape(canopyPts, GREEN_BRIGHT));
  const canopyInner = makeCutoutShape(
    canopyPts.map(([x, y]) => [x * 0.65 - 0.3, y * 0.65 - 0.3]),
    GREEN_MID
  );
  canopyInner.position.z = 0.04;
  canopy.add(canopyInner);

  // --- RC-17: Distant Bushes/Trees Behind Fence + Low Right Bush ---
  const bushConfigs = [
    { x: -5.2, y: 1.5, z: -7.6, s: 1.45, color: GREEN_MID },
    { x: -2.8, y: 1.7, z: -8.1, s: 1.65, color: GREEN_DARK },
    { x: 4.5, y: 1.5, z: -7.5, s: 1.35, color: GREEN_MID },
    { x: 7.4, y: 1.6, z: -7.9, s: 1.55, color: GREEN_DARK },
    { x: 5.4, y: 0.0, z: -5.85, s: 0.95, color: GREEN_BRIGHT }, // Low right bush in front of fence
  ];
  const bushPts = [
    [-1.4, 0.0], [-1.2, 0.7], [-0.5, 1.15], [0.2, 0.85], [0.9, 1.05], [1.45, 0.55], [1.55, 0.0],
  ];
  const bushes = [];
  for (const cfg of bushConfigs) {
    const b = makeCutoutShape(bushPts, cfg.color);
    b.scale.setScalar(cfg.s);
    b.position.set(cfg.x, cfg.y, cfg.z);
    root.add(b);
    bushes.push(b);
  }

  // --- RC-18: Foreground Right Framing Leaves (far outside play lane) ---
  const fgLeaves = new THREE.Group();
  fgLeaves.position.set(7.6, 0.0, 1.6);
  root.add(fgLeaves);
  const fgPts = [
    [0, 0], [-0.9, 0.8], [-0.4, 1.6], [0.4, 1.1], [0.9, 0.2],
  ];
  fgLeaves.add(makeCutoutShape(fgPts, GREEN_DARK));

  // --- RC-19: Two Cream Cut-Paper Clouds ---
  const cloudPts = [
    [-1.4, -0.2], [-0.9, 0.25], [-0.4, 0.05], [0.1, 0.45], [0.7, 0.15],
    [1.3, 0.35], [1.5, -0.15], [0.7, -0.35], [-0.3, -0.25],
  ];
  const cloudA = makeCutoutShape(cloudPts, CREAM);
  cloudA.position.set(1.8, 7.6, -12.0);
  cloudA.scale.setScalar(1.35);
  root.add(cloudA);

  const cloudB = makeCutoutShape(cloudPts, CREAM);
  cloudB.position.set(5.4, 6.2, -12.5);
  cloudB.scale.setScalar(1.05);
  root.add(cloudB);

  function update(timeSec = 0) {
    canopy.rotation.z = Math.sin(timeSec * 0.9) * 0.025;
    fgLeaves.rotation.z = Math.sin(timeSec * 1.4 + 1.0) * 0.03;
    cloudA.position.x = 1.8 + Math.sin(timeSec * 0.12) * 0.45;
    cloudB.position.x = 5.4 + Math.cos(timeSec * 0.10) * 0.38;
  }

  return { root, update };
}
