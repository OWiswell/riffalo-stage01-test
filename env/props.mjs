// RC-12 (Trash Bin), RC-13 (Potted Plants), RC-20 (Cast Shadows) + Tree-Side Bleachers
export function createTrashBin(THREE) {
  const root = new THREE.Group();
  root.name = "RC_12_TrashBin";
  const INK = 0x3b1f6b;
  const VIOLET = 0x65369a;
  const VIOLET_LIGHT = 0x8e58c7;
  const mat = (c) => new THREE.MeshBasicMaterial({ color: c });

  // Tapered ribbed bin body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.68, 12), mat(VIOLET));
  body.position.y = 0.34;
  root.add(body);

  // Vertical ribs around circumference
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.56, 0.035), mat(INK));
    rib.position.set(Math.sin(a) * 0.255, 0.34, Math.cos(a) * 0.255);
    rib.rotation.y = a;
    root.add(rib);
  }

  // Rim & flared lid
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.30, 0.08, 12), mat(INK));
  rim.position.y = 0.69;
  root.add(rim);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.32, 0.09, 12), mat(VIOLET_LIGHT));
  lid.position.y = 0.76;
  root.add(lid);

  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.05), mat(INK));
  handle.position.y = 0.83;
  root.add(handle);

  return { root };
}

export function createPottedPlant(THREE, { scale = 1, variant = 0 } = {}) {
  const root = new THREE.Group();
  root.name = "RC_13_PottedPlant";
  root.scale.setScalar(scale);

  const INK = 0x3b1f6b;
  const POT = 0xff7e1a;
  const POT_RIM = 0xd95b12;
  const LEAF_BRIGHT = 0x6ec92b;
  const LEAF_DARK = 0x479c18;
  const mat = (c, extra = {}) => new THREE.MeshBasicMaterial({ color: c, ...extra });

  // Tapered pot + rim
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.18, 0.42, 12), mat(POT));
  pot.position.y = 0.21;
  root.add(pot);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.08, 12), mat(POT_RIM));
  rim.position.y = 0.43;
  root.add(rim);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 12), mat(INK));
  soil.position.y = 0.46;
  root.add(soil);

  // Geometric angular leaf blades
  const blades = new THREE.Group();
  blades.position.y = 0.46;
  root.add(blades);

  const angles = variant % 2 === 0
    ? [-0.55, -0.20, 0.14, 0.48, -0.35, 0.30]
    : [-0.48, -0.10, 0.24, 0.56, -0.25, 0.12];

  angles.forEach((ang, idx) => {
    const leafShape = new THREE.Shape();
    const h = 0.45 + (idx % 3) * 0.10;
    const w = 0.13;
    leafShape.moveTo(0, 0);
    leafShape.lineTo(-w, h * 0.45);
    leafShape.lineTo(0, h);
    leafShape.lineTo(w, h * 0.45);
    leafShape.closePath();

    const geo = new THREE.ShapeGeometry(leafShape);
    const leaf = new THREE.Mesh(
      geo,
      mat(idx % 2 === 0 ? LEAF_BRIGHT : LEAF_DARK, { side: THREE.DoubleSide })
    );
    leaf.rotation.z = ang;
    leaf.rotation.y = (idx - 2.5) * 0.35;
    leaf.position.z = (idx % 2 === 0 ? 0.03 : -0.03);
    blades.add(leaf);
  });

  function update(timeSec = 0) {
    blades.rotation.z = Math.sin(timeSec * 1.8 + variant * 1.4) * 0.035;
  }

  return { root, update };
}

export function createBleachers(THREE) {
  const root = new THREE.Group();
  root.name = "RecCenter_Bleachers";
  const INK = 0x3b1f6b;
  const PURPLE = 0x65369a;
  const ORANGE = 0xff921c;
  const HIGHLIGHT = 0xffbd38;
  const mat = (c) => new THREE.MeshBasicMaterial({ color: c });

  const width = 4.6;
  for (let row = 0; row < 3; row++) {
    const y = 0.34 + row * 0.38;
    const z = -row * 0.55;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.10, 0.42), mat(ORANGE));
    plank.position.set(0, y, z);
    root.add(plank);

    const edge = new THREE.Mesh(new THREE.BoxGeometry(width, 0.025, 0.03), mat(HIGHLIGHT));
    edge.position.set(0, y + 0.04, z + 0.20);
    root.add(edge);

    for (const sx of [-width * 0.40, 0, width * 0.40]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, y, 0.14), mat(PURPLE));
      post.position.set(sx, y * 0.5, z);
      root.add(post);
    }
  }
  const backRail = new THREE.Mesh(new THREE.BoxGeometry(width + 0.2, 0.10, 0.10), mat(INK));
  backRail.position.set(0, 1.55, -1.28);
  root.add(backRail);

  return { root };
}

export function createGroundShadow(THREE, { w = 1, d = 1, opacity = 0.28, skewX = -0.3 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    if (y > 0) pos.setX(i, x + skewX * d);
  }
  pos.needsUpdate = true;
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: 0x5c2c82,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.003;
  return mesh;
}
