/* Registered, gripped Step cels with the existing P01 vocal landmarks. */
window.PaddleCarry = (() => {
  function stepPose(elapsed) {
    if (elapsed < 110) return "carry-load";
    if (elapsed < 240) return "carry-lift";
    if (elapsed < 415) return "carry-land";
    return "carry-load";
  }

  function heldPose(pose, groove) {
    if (pose === "handoff-settle") return "carry-load";
    if (pose === "handoff-prepare" || pose === "handoff-track") return pose;
    if (/^(?:carry|dink|swing|drive)-/.test(pose)) return pose;
    return groove === "compress" ? "carry-load" : "dink-ready";
  }

  function image(src) {
    return new Promise((resolve, reject) => {
      const art = new Image();
      art.onload = () => resolve(art);
      art.onerror = () => reject(new Error("Cannot load " + src));
      art.src = src;
    });
  }

  async function load(THREE, encoding) {
    const [raw, timing, narrow, open, closed] = await Promise.all([
      fetch("paddle-carry/registration.json").then(res => res.json()),
      fetch("audio/p01_face_timings.json").then(res => res.json()),
      image("face/prime-three-quarter-narrow.png"),
      image("face/prime-three-quarter-ih.png"),
      image("face/prime-three-quarter-close.png")
    ]);
    const poses = Object.fromEntries(await Promise.all(Object.entries(raw).map(async ([key, spec]) => {
      const art = await image("paddle-carry/" + spec.file);
      const [dx, dy, scale] = spec.transform;
      const [mx, my, mw, mh] = spec.mouth;
      const variants = {};
      for (const [name, shape] of Object.entries({rest:null, narrow, open, closed})) {
        const canvas = document.createElement("canvas");
        canvas.width = 472;
        canvas.height = 494;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(art, dx, dy, art.width * scale, art.height * scale);
        if (shape) {
          const x = dx + mx * scale;
          const y = dy + my * scale;
          const width = mw * scale;
          const height = mh * scale;
          const patch = ctx.createRadialGradient(x, y, width * .34, x, y, width * .67);
          patch.addColorStop(0, spec.muzzle);
          patch.addColorStop(.77, spec.muzzle);
          patch.addColorStop(1, spec.muzzle + "00");
          ctx.fillStyle = patch;
          ctx.beginPath();
          ctx.ellipse(x, y, width * .66, height * .73, 0, 0, 2 * Math.PI);
          ctx.fill();
          ctx.drawImage(shape, x - width / 2, y - height / 2, width, height);
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = encoding;
        variants[name] = texture;
      }
      return [key, {variants, contact:spec.contact}];
    })));
    const {stressed_vowel_eh: vowel, p_closure: close, return_to_rest: rest} = timing.markers_ms;
    function textureFor(pose, elapsed) {
      const variant = elapsed < 0 || elapsed >= rest ? "rest"
        : elapsed >= close ? "closed" : elapsed >= vowel ? "open" : "narrow";
      return poses[pose]?.variants[variant];
    }
    return {poses, textureFor};
  }

  return {stepPose, heldPose, load};
})();
