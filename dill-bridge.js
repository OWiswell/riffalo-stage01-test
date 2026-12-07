/* Stage 01 · Coach Dill Countdown Bridge (Bars 47–50, samples 5,520,000..6,000,000). */
window.DillBridge = (() => {
  const INK = "#351b45";
  const MOUTH_SHAPES = {
    narrow: ["M-26 0 Q0 9 26 -2 Q20 10 0 13 Q-16 12 -26 0Z"],
    wide: [
      "M-32 -4 Q0 2 32 -7 Q27 21 2 22 Q-23 21 -32 -4Z",
      "M-26 -3 Q0 1 26 -6 L23 4 Q0 12 -23 6Z",
    ],
    round: ["M-17 1 C-17 -22 15 -23 18 -1 C21 23 -15 26 -17 1Z"],
    open: ["M-29 -9 Q2 0 29 -12 Q25 33 1 32 Q-19 28 -29 -9Z"],
    teeth: [
      "M-35 -1 Q0 4 35 -9 Q25 20 0 18 Q-25 16 -35 -1Z",
      "M-29 1 Q1 5 28 -5 Q18 9 -2 10 Q-21 10 -29 1Z",
    ],
  };

  function loadImage(src) {
    const img = new Image();
    return new Promise((resolve, reject) => {
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Cannot load bridge asset: " + src));
      img.src = src;
    });
  }

  function sampleSkinRgb(canvas, [cx, cy, hx, hy]) {
    try {
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      const sx = Math.max(0, Math.min(canvas.width - 1, Math.round(cx - hx - 6)));
      const sy = Math.max(0, Math.min(canvas.height - 1, Math.round(cy)));
      const data = ctx.getImageData(sx, sy, 1, 1).data;
      if (data[3] > 200) return `${data[0]},${data[1]},${data[2]}`;
    } catch {}
    return "198,205,2";
  }

  function paintMouth(ctx, mouthReg, mouthShape, skinRgb) {
    const shape = MOUTH_SHAPES[mouthShape];
    if (!mouthReg || !shape) return;
    const [cx, cy, hx, hy] = mouthReg;
    const rx = Math.max(18, hx * 0.65);
    const ry = Math.max(12, hy * 0.72);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const patch = ctx.createRadialGradient(0, 0, 0.72, 0, 0, 1);
    patch.addColorStop(0, `rgb(${skinRgb})`);
    patch.addColorStop(1, `rgba(${skinRgb},0)`);
    ctx.fillStyle = patch;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    const scale = Math.max(0.62, Math.min(1.15, hx / 48));
    ctx.scale(scale, scale);
    const [contour, detail] = shape;
    ctx.fillStyle = INK;
    ctx.fill(new Path2D(contour));
    if (detail) {
      ctx.fillStyle = "#fff2d9";
      ctx.fill(new Path2D(detail));
    }
    ctx.restore();
  }

  function clockCenterAtPalm(palm, dimensions, clockwiseRadians = 0, gripPixels = [63, 311], originalPixels = [360, 390]) {
    const [w, h] = dimensions;
    const x = (gripPixels[0] / originalPixels[0] - 0.5) * w;
    const y = (gripPixels[1] / originalPixels[1] - 0.5) * h;
    const sin = Math.sin(clockwiseRadians);
    const cos = Math.cos(clockwiseRadians);
    return [palm[0] - (cos * x - sin * y), palm[1] - (sin * x + cos * y)];
  }

  async function load(THREE, encoding) {
    const [spec, registration] = await Promise.all([
      fetch("dill/bridge/bridge-integration.json").then((r) => {
        if (!r.ok) throw new Error("Missing dill/bridge/bridge-integration.json");
        return r.json();
      }),
      fetch("dill/bridge/registration/registration.json").then((r) => {
        if (!r.ok) throw new Error("Missing dill/bridge/registration/registration.json");
        return r.json();
      }),
    ]);

    const poses = {};
    await Promise.all(Object.entries(registration).map(async ([name, profile]) => {
      const img = await loadImage(`dill/bridge/${spec.celDirectory}${profile.file}`);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const restTex = new THREE.CanvasTexture(canvas);
      restTex.encoding = encoding;
      const skinRgb = profile.mouth ? sampleSkinRgb(canvas, profile.mouth) : "198,205,2";
      poses[name] = { profile, baseCanvas: img, skinRgb, textures: { rest: restTex } };
    }));

    const clockTextures = { count: {}, alarm: {} };
    const pad2 = (n) => String(n).padStart(2, "0");
    await Promise.all(Array.from({ length: 10 }, (_, idx) => idx + 1).flatMap((n) => [
      loadImage(`dill/bridge/${spec.clockDirectory}count-${pad2(n)}.png`).then((img) => {
        const tex = new THREE.CanvasTexture(img);
        tex.encoding = encoding;
        clockTextures.count[n] = tex;
      }),
      loadImage(`dill/bridge/${spec.clockDirectory}alarm-${pad2(n)}.png`).then((img) => {
        const tex = new THREE.CanvasTexture(img);
        tex.encoding = encoding;
        clockTextures.alarm[n] = tex;
      }),
    ]));

    function textureFor(pose, mouth = "rest") {
      const entry = poses[pose];
      if (!entry) return null;
      // Preserve drawn acting expressions on stop-hit, clock-*, final-secret, and final-coil
      const skipMouthOverlay = pose.startsWith("clock-") || pose === "stop-hit" || pose === "final-secret" || pose === "final-coil";
      if (skipMouthOverlay || !mouth || mouth === "rest" || !entry.profile.mouth) return entry.textures.rest;
      if (entry.textures[mouth]) return entry.textures[mouth];
      const canvas = document.createElement("canvas");
      canvas.width = entry.baseCanvas.naturalWidth;
      canvas.height = entry.baseCanvas.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(entry.baseCanvas, 0, 0);
      paintMouth(ctx, entry.profile.mouth, mouth, entry.skinRgb);
      const tex = new THREE.CanvasTexture(canvas);
      tex.encoding = encoding;
      entry.textures[mouth] = tex;
      return tex;
    }

    function valueAt(track, time, fallback) {
      let value = fallback;
      for (const [start, key] of track || []) {
        if (start > time) break;
        value = key;
      }
      return value;
    }

    function cameraCropAt(localTime) {
      const ref = spec.cameraCropReference;
      if (!ref?.rows?.length) return null;
      const rows = ref.rows;
      let prev = rows[0];
      let next = rows[rows.length - 1];
      for (let i = 0; i < rows.length - 1; i++) {
        if (localTime >= rows[i][0] && localTime <= rows[i + 1][0]) {
          prev = rows[i];
          next = rows[i + 1];
          break;
        }
      }
      if (localTime >= rows[rows.length - 1][0]) {
        prev = next = rows[rows.length - 1];
      }
      const span = next[0] - prev[0];
      const u = span > 0 ? Math.max(0, Math.min(1, (localTime - prev[0]) / span)) : 0;
      const s = u * u * (3 - 2 * u);
      return {
        x: prev[1] + (next[1] - prev[1]) * s,
        y: prev[2] + (next[2] - prev[2]) * s,
        width: prev[3] + (next[3] - prev[3]) * s,
        assetWidth: ref.assetPixels[0],
        assetHeight: ref.assetPixels[1],
      };
    }

    function sample(songSample, activeVocal = null) {
      if (songSample < spec.startSample || songSample >= spec.endExclusiveSample) return null;
      const time = (songSample - spec.startSample) / spec.audioSampleRate;
      const cue = activeVocal ? spec.vocalCues.find(({ path }) => path === activeVocal.path) : null;
      const frame = cue ? Math.floor(activeVocal.elapsedSamples * spec.reviewFrameRate / spec.audioSampleRate) : -1;
      const mouth = cue && frame >= 0 ? (cue.reviewMouthExposures[frame] ?? "rest") : "rest";
      const { appears, attach, detach, initialCount } = spec.clockWindow;
      const clock = time < appears ? "hidden" : time < attach ? "incoming" : time < detach ? "palm" : "released";
      const count = Math.max(1, initialCount - Math.max(0, Math.floor(time - 2.625)));
      const subTick = time - 2.625;
      const isAlarm = subTick >= 0 && (subTick % 1) < 0.22;
      return {
        time,
        coachPose: valueAt(spec.bodyExposures, time, "listen"),
        riffaloPose: valueAt(spec.riffaloExposures, time, "ready"),
        mouth,
        clock,
        count,
        isAlarm,
        crop: cameraCropAt(time),
      };
    }

    return { spec, registration, poses, clockTextures, sample, textureFor, clockCenterAtPalm };
  }

  return { load };
})();
