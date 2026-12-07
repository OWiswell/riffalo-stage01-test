/* Coach Dill performance, 96 BPM rest groove, and clip-relative eye + mouth rendering. */
window.DillPerformance = (() => {
  const ink = "#351b45";
  const mouthRegistration = {
    listen: {box: [543, 431, 52, 21], center: [543, 431], skin: "#c6cd02"},
    "step-load": {box: [469, 508, 50, 20], center: [469, 508], skin: "#c6ce02"},
    "step-plant": {box: [528, 456, 52, 21], center: [528, 456], skin: "#c6ce02"},
    gather: {box: [500, 471, 52, 21], center: [500, 473], skin: "#c2ca01"},
    "dink-demo": {box: [544, 503, 53, 48], center: [546, 503], skin: "#c3cb01"},
  };
  const shapes = {
    closed: ["M-31 0 Q0 8 30 -8", "stroke"],
    narrow: ["M-26 0 Q0 9 26 -2 Q20 10 0 13 Q-16 12 -26 0Z"],
    wide: [
      "M-32 -4 Q0 2 32 -7 Q27 21 2 22 Q-23 21 -32 -4Z",
      "M-26 -3 Q0 1 26 -6 L23 4 Q0 12 -23 6Z",
    ],
    round: ["M-17 1 C-17 -22 15 -23 18 -1 C21 23 -15 26 -17 1Z"],
    open: ["M-29 -9 Q2 0 29 -12 Q25 33 1 32 Q-19 28 -29 -9Z"],
    bite: [
      "M-27 -5 Q0 3 27 -7 Q14 16 -4 14 Q-18 12 -27 -5Z",
      "M-23 -4 Q0 3 22 -6 L18 3 Q0 9 -18 5Z",
    ],
    teeth: [
      "M-35 -1 Q0 4 35 -9 Q25 20 0 18 Q-25 16 -35 -1Z",
      "M-29 1 Q1 5 28 -5 Q18 9 -2 10 Q-21 10 -29 1Z",
    ],
  };

  function valueAt(track, time, fallback) {
    let value = fallback;
    for (const [at, key] of track || []) {
      if (time < at) break;
      value = key;
    }
    return value;
  }

  function paintMouth(ctx, pose, mouth, kwReg) {
    if (kwReg && (pose === "listen" || pose.startsWith("groove-"))) {
      const shape = shapes[mouth];
      if (!shape) return;
      const [x, y, hx, hy] = kwReg.mouth;
      const rgb = kwReg.skin.join(",");
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(hx + 3, hy + 3);
      const patch = ctx.createRadialGradient(0, 0, 0.91, 0, 0, 1);
      patch.addColorStop(0, `rgb(${rgb})`);
      patch.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = patch;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(x, y);
      const [contour, detail] = shape;
      if (detail === "stroke") {
        ctx.strokeStyle = ink;
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.stroke(new Path2D(contour));
      } else {
        ctx.fillStyle = ink;
        ctx.fill(new Path2D(contour));
        if (detail) {
          ctx.fillStyle = "#fff2d9";
          ctx.fill(new Path2D(detail));
        }
      }
      ctx.restore();
      return;
    }

    const reg = mouthRegistration[pose];
    if (!reg) return;
    const {box: [x, y, rx, ry], center, skin} = reg;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const fill = ctx.createRadialGradient(0, 0, 0.8, 0, 0, 1);
    fill.addColorStop(0, skin);
    fill.addColorStop(1, skin + "00");
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(...center);
    const [shapeInk, teeth] = shapes[mouth] || ["M-26 2 Q0 14 26 -5 Q1 23 -26 2Z"];
    ctx.fillStyle = "#351845";
    ctx.fill(new Path2D(shapeInk));
    if (teeth) {
      ctx.fillStyle = "#fff0d1";
      ctx.fill(new Path2D(teeth));
    }
    ctx.restore();
  }

  function paintEyes(ctx, kwReg, eyes) {
    if (!kwReg || !eyes || eyes === "rest") return;
    const lift = {engaged: 0.17, wide: 0.30}[eyes] || 0;
    for (const {box: [l, t, r, b], whiteContour} of kwReg.eyes) {
      const w = r - l;
      const h = b - t;
      ctx.save();
      ctx.beginPath();
      for (const [i, [x, y]] of whiteContour.entries()) {
        const relativeX = (x - l) / w;
        const arc = 0.45 + 0.55 * Math.sin(Math.PI * relativeX);
        const openedY = y - (b - y) * lift * arc;
        if (i === 0) ctx.moveTo(x, openedY);
        else ctx.lineTo(x, openedY);
      }
      ctx.closePath();
      if (lift) {
        ctx.fillStyle = "#fff8ee";
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 8;
        ctx.lineJoin = "round";
        ctx.stroke();
      }
      ctx.clip();
      ctx.fillStyle = eyes === "blink" ? `rgb(${kwReg.skin.join(",")})` : "#fff8ee";
      ctx.fillRect(l, t - h * lift, w + 1, h * (1 + lift) + 1);
      ctx.fillStyle = ink;
      if (eyes !== "blink") {
        ctx.beginPath();
        ctx.ellipse(
          l + w * (0.23 + lift * 0.36),
          t + h * (0.28 - lift * 0.3),
          w * 0.165,
          h * (0.30 + lift * 0.16),
          0, 0, Math.PI * 2
        );
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(l - 2, t + h * 0.48);
        ctx.quadraticCurveTo(l + w * 0.5, t + h * 0.71, r + 2, t + h * 0.56);
        ctx.lineWidth = 8;
        ctx.strokeStyle = ink;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  async function loadImage(src) {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error("Cannot load " + src));
      img.src = src;
    });
    return img;
  }

  async function load(THREE, encoding) {
    const [timing, registration, grooveProfile, keyWordsData] = await Promise.all([
      fetch("dill/performance.json").then(r => {
        if (!r.ok) throw new Error("Dill performance is missing performance.json");
        return r.json();
      }),
      fetch("dill/contact-registration.json").then(r => {
        if (!r.ok) throw new Error("Dill performance is missing contact-registration.json");
        return r.json();
      }),
      fetch("dill/groove/groove-profile.json").then(r => (r.ok ? r.json() : null)).catch(() => null),
      fetch("dill/key-word-tracks.json").then(r => (r.ok ? r.json() : null)).catch(() => null),
    ]);

    const keyWordClips = {};
    if (keyWordsData?.clips) {
      for (const c of keyWordsData.clips) {
        const clipName = c.file.split("/").pop();
        keyWordClips[`audio/coach/${clipName}`] = c;
      }
    }
    const kwRegs = keyWordsData?.registrations || {};

    const baseImages = {};
    const entries = await Promise.all(Object.entries(registration).map(async ([id, profile]) => {
      const pose = id.slice(5);
      const body = await loadImage("dill/" + profile.file);
      baseImages[pose] = body;
      const canvas = document.createElement("canvas");
      canvas.width = body.naturalWidth;
      canvas.height = body.naturalHeight;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(body, 0, 0);
      if (pose === "dink-demo") {
        paintMouth(ctx, pose, "rest", null);
      }
      const restTex = new THREE.CanvasTexture(canvas);
      restTex.encoding = encoding;
      return [pose, {profile, baseCanvas: body, textures: {rest: restTex}}];
    }));
    const poses = Object.fromEntries(entries);

    // Build pixel-locked Rest Groove cels (down, rebound, gather) using listen.png's shoes
    if (grooveProfile && baseImages.listen) {
      const listenImg = baseImages.listen;
      const base = grooveProfile.poses.listen;
      const sockBlend = {start: 1060, end: 1106};
      for (const gPose of ["down", "rebound", "gather"]) {
        const gProfile = grooveProfile.poses[gPose];
        if (!gProfile) continue;
        const art = await loadImage(`dill/groove/${gPose}.png`);
        const frame = document.createElement("canvas");
        frame.width = listenImg.naturalWidth;
        frame.height = listenImg.naturalHeight;
        const ctx = frame.getContext("2d");
        const xScale = (base.feet[1] - base.feet[0]) / (gProfile.feet[1] - gProfile.feet[0]);
        const desiredHeight = base.sole - base.top - gProfile.drop;
        const yScale = desiredHeight / (gProfile.sole - gProfile.top);
        ctx.drawImage(
          art,
          base.feet[0] - gProfile.feet[0] * xScale,
          base.sole - gProfile.sole * yScale,
          art.width * xScale,
          art.height * yScale
        );
        const fade = (layer, a, b) => {
          const g = layer.createLinearGradient(0, sockBlend.start, 0, sockBlend.end);
          g.addColorStop(0, `rgba(0,0,0,${a})`);
          g.addColorStop(1, `rgba(0,0,0,${b})`);
          layer.globalCompositeOperation = "destination-in";
          layer.fillStyle = g;
          layer.fillRect(0, 0, frame.width, frame.height);
          layer.globalCompositeOperation = "source-over";
        };
        fade(ctx, 1, 0);
        const planted = document.createElement("canvas");
        planted.width = frame.width;
        planted.height = frame.height;
        const lower = planted.getContext("2d");
        lower.drawImage(listenImg, 0, 0);
        fade(lower, 0, 1);
        ctx.drawImage(planted, 0, 0);
        const restTex = new THREE.CanvasTexture(frame);
        restTex.encoding = encoding;
        poses[`groove-${gPose}`] = {
          profile: poses.listen.profile,
          baseCanvas: frame,
          kwKey: gPose,
          textures: {rest: restTex},
        };
      }
    }

    function textureFor(pose, mouth = "rest", eyes = "rest") {
      const entry = poses[pose];
      if (!entry) return null;
      const cacheKey = `${mouth}|${eyes}`;
      if (entry.textures[cacheKey]) return entry.textures[cacheKey];
      const kwKey = entry.kwKey || (pose === "listen" ? "listen" : null);
      const kwReg = kwKey ? kwRegs[kwKey] : null;
      if (!kwReg && !mouthRegistration[pose]) return entry.textures.rest;

      const src = entry.baseCanvas;
      const w = src.naturalWidth || src.width;
      const h = src.naturalHeight || src.height;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(src, 0, 0);
      if (kwReg) {
        paintEyes(ctx, kwReg, eyes);
        if (mouth !== "rest") paintMouth(ctx, pose, mouth, kwReg);
      } else if (mouthRegistration[pose] && (mouth !== "rest" || pose === "dink-demo")) {
        paintMouth(ctx, pose, mouth, null);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.encoding = encoding;
      entry.textures[cacheKey] = tex;
      return tex;
    }

    function groovePoseAt(beatPhase) {
      if (!grooveProfile) return "listen";
      const phase = ((beatPhase % 1) + 1) % 1;
      const match = grooveProfile.exposures.find(({until}) => phase < until);
      const g = match ? match.pose : "listen";
      return g === "listen" ? "listen" : (poses[`groove-${g}`] ? `groove-${g}` : "listen");
    }

    function frameAt(clip, elapsed, reaction, beatPhase = 0) {
      const normalizedClip = clip === "audio/coach/call_p05.wav"
        ? "audio/coach/call_p02.wav"
        : (clip === "audio/coach/call_p06.wav" ? "audio/coach/call_p01.wav" : clip);
      const kwTrack = keyWordClips[normalizedClip] || null;
      const track = normalizedClip === timing.step?.clip
        ? timing.step
        : normalizedClip === timing.clip ? timing
          : [timing.swing, timing.drive].find(candidate => candidate.clip === normalizedClip);

      if (elapsed >= 0) {
        const eyes = kwTrack ? valueAt(kwTrack.eyes, elapsed, "rest") : "rest";
        if (track) {
          let pose = valueAt(track.body, elapsed, "listen");
          if (!poses[pose]) pose = "listen";
          const mouth = valueAt(track.mouth, elapsed, "rest");
          return {pose, mouth, eyes};
        }
        if (kwTrack) {
          const pose = groovePoseAt(beatPhase);
          const mouth = valueAt(kwTrack.mouth, elapsed, "rest");
          return {pose, mouth, eyes};
        }
      }
      if (reaction && reaction.weight > 0.38) {
        return {pose: reaction.name === "acknowledge" ? "acknowledge" : "retry", mouth: "rest", eyes: "rest"};
      }
      return {pose: groovePoseAt(beatPhase), mouth: "rest", eyes: "rest"};
    }

    return {poses, frameAt, textureFor, demonstration: timing.demonstration, swing: timing.swing, drive: timing.drive};
  }

  return {load, valueAt};
})();
