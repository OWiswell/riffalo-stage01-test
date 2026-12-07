// RC-04 to RC-09: Crooked Pink Pickleball Rec Center Clubhouse (Stage 01 Key Art 1:1 palette & silhouette)
export function createClubhouse(THREE) {
  const root = new THREE.Group();
  root.name = "RC_04_09_Clubhouse";

  const INK = 0x3b1f6b;
  const PINK = 0xe94e87;
  const PINK_SIDE = 0xc7356e;
  const ORANGE = 0xff8b1f;
  const ORANGE_SHADE = 0xd96214;
  const GOLD = 0xffd21f;
  const VIOLET_DOOR = 0x572687;
  const GLASS_LIGHT = 0x79c8f2;
  const GLASS_DARK = 0x4aa3d8;

  const mat = (color, extra = {}) =>
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...extra });

  function makeExtrudedShape(points2D, depth, frontColor, sideColor = INK, zOffset = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i][0], points2D[i][1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 12,
    });
    const mesh = new THREE.Mesh(geo, [mat(frontColor), mat(sideColor)]);
    mesh.position.z = zOffset;
    return mesh;
  }

  function makeInkOutline(points2D, z = 0.02, lineWidth = 0.06) {
    const group = new THREE.Group();
    const inkMat = mat(INK);
    for (let i = 0; i < points2D.length; i++) {
      const [x1, y1] = points2D[i];
      const [x2, y2] = points2D[(i + 1) % points2D.length];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 1e-4) continue;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(len + lineWidth * 0.5, lineWidth, 0.04), inkMat);
      bar.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, z);
      bar.rotation.z = Math.atan2(dy, dx);
      group.add(bar);
    }
    return group;
  }

  // --- RC-04: Crooked Pink Clubhouse Body + Left Return Wall ---
  const frontPts = [
    [-3.85, 0.0],
    [3.85, 0.0],
    [3.35, 3.05],
    [0.55, 4.15],
    [-3.45, 2.55],
  ];
  const frontBody = makeExtrudedShape(frontPts, 2.8, PINK, PINK_SIDE, -2.8);
  root.add(frontBody);
  root.add(makeInkOutline(frontPts, 0.02, 0.075));

  // Left angled return wall (visible from 3/4 camera)
  const leftSideGeo = new THREE.PlaneGeometry(2.85, 2.55);
  const leftSide = new THREE.Mesh(leftSideGeo, mat(PINK_SIDE));
  leftSide.position.set(-3.65, 1.275, -1.4);
  leftSide.rotation.y = -Math.PI / 2 - 0.14;
  root.add(leftSide);

  // Base plinth trim
  const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(7.75, 0.14, 0.12), mat(INK));
  baseTrim.position.set(0, 0.07, 0.01);
  root.add(baseTrim);

  // --- RC-05: Kinked Orange Roof, Underside Overhang & Chimney ---
  const roofPts = [
    [-4.30, 2.38],
    [0.62, 4.45],
    [4.15, 2.88],
    [3.88, 2.48],
    [0.58, 3.98],
    [-4.05, 2.02],
  ];
  const roof = makeExtrudedShape(roofPts, 3.25, ORANGE, ORANGE_SHADE, -3.0);
  root.add(roof);
  root.add(makeInkOutline(roofPts, 0.27, 0.08));

  // Dark roof underside overhang
  const eaveLeft = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.14, 0.45), mat(INK));
  eaveLeft.position.set(-1.68, 3.10, 0.06);
  eaveLeft.rotation.z = 0.39;
  root.add(eaveLeft);

  const eaveRight = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.14, 0.45), mat(INK));
  eaveRight.position.set(2.30, 3.38, 0.06);
  eaveRight.rotation.z = -0.41;
  root.add(eaveRight);

  // Crooked Pink Chimney + Orange Cap
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.95), mat(PINK));
  chimney.position.set(-1.35, 4.15, -1.3);
  chimney.rotation.z = 0.06;
  root.add(chimney);

  const chimneyShade = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.35), mat(PINK_SIDE));
  chimneyShade.position.set(-1.83, 4.15, -1.3);
  chimneyShade.rotation.y = -Math.PI / 2;
  chimneyShade.rotation.x = 0.06;
  root.add(chimneyShade);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.36, 1.15), mat(ORANGE));
  chimneyCap.position.set(-1.38, 4.86, -1.3);
  chimneyCap.rotation.z = 0.06;
  root.add(chimneyCap);

  // --- RC-06: Irregular Gold Sign with "PICKLEBALL REC CENTER" ---
  const signCanvas = document.createElement("canvas");
  signCanvas.width = 1024;
  signCanvas.height = 384;
  const sctx = signCanvas.getContext("2d");
  sctx.clearRect(0, 0, 1024, 384);

  // Irregular polygon sign background
  sctx.beginPath();
  sctx.moveTo(58, 74);
  sctx.lineTo(540, 22);
  sctx.lineTo(968, 86);
  sctx.lineTo(942, 302);
  sctx.lineTo(512, 344);
  sctx.lineTo(42, 286);
  sctx.closePath();
  sctx.fillStyle = "#ffd21f";
  sctx.fill();
  sctx.lineWidth = 18;
  sctx.strokeStyle = "#3b1f6b";
  sctx.stroke();

  sctx.fillStyle = "#3b1f6b";
  sctx.textAlign = "center";
  sctx.textBaseline = "middle";
  sctx.font = "900 108px 'Arial Black', Impact, system-ui, sans-serif";
  sctx.fillText("PICKLEBALL", 512, 134);
  sctx.font = "900 98px 'Arial Black', Impact, system-ui, sans-serif";
  sctx.fillText("REC CENTER", 512, 248);

  const signTex = new THREE.CanvasTexture(signCanvas);
  signTex.encoding = THREE.sRGBEncoding;
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.65, 1.38),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true, alphaTest: 0.1 })
  );
  signMesh.position.set(0.55, 2.86, 0.10);
  signMesh.rotation.z = -0.03;
  root.add(signMesh);

  // --- RC-07: Yellow Paddle-Shaped Entrance & Recessed Violet Door ---
  const doorCanvas = document.createElement("canvas");
  doorCanvas.width = 512;
  doorCanvas.height = 640;
  const dctx = doorCanvas.getContext("2d");
  dctx.clearRect(0, 0, 512, 640);

  // Yellow keyhole/paddle outer surround
  dctx.fillStyle = "#ffd21f";
  dctx.strokeStyle = "#3b1f6b";
  dctx.lineWidth = 18;
  dctx.beginPath();
  dctx.arc(256, 236, 185, Math.PI * 0.72, Math.PI * 2.28, false);
  dctx.lineTo(356, 624);
  dctx.lineTo(156, 624);
  dctx.closePath();
  dctx.fill();
  dctx.stroke();

  // Recessed violet inner doorway
  dctx.fillStyle = "#572687";
  dctx.beginPath();
  dctx.arc(256, 236, 136, Math.PI * 0.72, Math.PI * 2.28, false);
  dctx.lineTo(318, 624);
  dctx.lineTo(194, 624);
  dctx.closePath();
  dctx.fill();
  dctx.lineWidth = 12;
  dctx.stroke();

  const doorTex = new THREE.CanvasTexture(doorCanvas);
  doorTex.encoding = THREE.sRGBEncoding;
  const doorMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.78, 2.22),
    new THREE.MeshBasicMaterial({ map: doorTex, transparent: true, alphaTest: 0.1 })
  );
  doorMesh.position.set(0.62, 1.11, 0.08);
  root.add(doorMesh);

  // --- RC-08: Skewed Front & Side Windows ---
  function makeWindow(w, h, skew = 0.06, colorA = GLASS_LIGHT, colorB = GLASS_DARK) {
    const wc = document.createElement("canvas");
    wc.width = 256;
    wc.height = 256;
    const wctx = wc.getContext("2d");
    wctx.fillStyle = colorA;
    wctx.fillRect(16, 16, 224, 224);
    // Diagonal reflection band
    wctx.fillStyle = colorB;
    wctx.beginPath();
    wctx.moveTo(16, 140);
    wctx.lineTo(240, 80);
    wctx.lineTo(240, 240);
    wctx.lineTo(16, 240);
    wctx.closePath();
    wctx.fill();
    // Plum frame + mullions
    wctx.strokeStyle = "#3b1f6b";
    wctx.lineWidth = 22;
    wctx.strokeRect(16, 16, 224, 224);
    wctx.lineWidth = 16;
    wctx.beginPath();
    wctx.moveTo(128, 16);
    wctx.lineTo(128, 240);
    wctx.moveTo(16, 128);
    wctx.lineTo(240, 128);
    wctx.stroke();

    const tex = new THREE.CanvasTexture(wc);
    tex.encoding = THREE.sRGBEncoding;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.1 })
    );
    m.rotation.z = skew;
    return m;
  }

  const winLeft = makeWindow(0.84, 0.78, -0.06);
  winLeft.position.set(-0.75, 1.56, 0.07);
  root.add(winLeft);

  const winRight = makeWindow(0.76, 0.72, 0.05);
  winRight.position.set(1.98, 1.54, 0.07);
  root.add(winRight);

  const winSide = makeWindow(0.86, 0.82, 0.03, 0x6b3da3, 0x4b2478);
  winSide.position.set(-3.72, 1.38, -1.25);
  winSide.rotation.y = -Math.PI / 2 - 0.14;
  root.add(winSide);

  // --- RC-09: Crossed-Paddles & Pickleball Wall Decal ---
  const decalCanvas = document.createElement("canvas");
  decalCanvas.width = 512;
  decalCanvas.height = 512;
  const pctx = decalCanvas.getContext("2d");
  pctx.clearRect(0, 0, 512, 512);

  // Yellow burst rays
  pctx.strokeStyle = "#ffd21f";
  pctx.lineWidth = 14;
  pctx.lineCap = "round";
  [
    [135, 120, 110, 92],
    [118, 162, 82, 152],
    [375, 120, 400, 92],
    [392, 162, 428, 152],
  ].forEach(([x1, y1, x2, y2]) => {
    pctx.beginPath();
    pctx.moveTo(x1, y1);
    pctx.lineTo(x2, y2);
    pctx.stroke();
  });

  // Top yellow pickleball
  pctx.fillStyle = "#ffd21f";
  pctx.strokeStyle = "#fff5e4";
  pctx.lineWidth = 10;
  pctx.beginPath();
  pctx.arc(256, 138, 62, 0, Math.PI * 2);
  pctx.fill();
  pctx.stroke();
  pctx.fillStyle = "#3b1f6b";
  [
    [234, 122], [274, 118], [254, 146], [228, 156], [278, 156],
  ].forEach(([hx, hy]) => {
    pctx.beginPath();
    pctx.arc(hx, hy, 8, 0, Math.PI * 2);
    pctx.fill();
  });

  // Helper for crossed paddles
  function drawPaddle(cx, cy, angle, fill) {
    pctx.save();
    pctx.translate(cx, cy);
    pctx.rotate(angle);
    pctx.fillStyle = fill;
    pctx.strokeStyle = "#fff5e4";
    pctx.lineWidth = 12;
    pctx.beginPath();
    pctx.roundRect(-62, -96, 124, 150, 42);
    pctx.fill();
    pctx.stroke();
    pctx.fillRect(-16, 52, 32, 86);
    pctx.strokeRect(-16, 52, 32, 86);
    pctx.restore();
  }
  drawPaddle(212, 290, 0.68, "#6a34a6");
  drawPaddle(300, 290, -0.68, "#398dc9");

  const decalTex = new THREE.CanvasTexture(decalCanvas);
  decalTex.encoding = THREE.sRGBEncoding;
  const decalMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({ map: decalTex, transparent: true, alphaTest: 0.1 })
  );
  decalMesh.position.set(-2.32, 1.78, 0.08);
  root.add(decalMesh);

  return { root };
}
