/* Riffalo's review-only continuity cels. Playback actions still own input. */
window.RiffHandoff = (() => {
  const prepareStart = 19.20;
  const readyStart = 19.375;

  function poseAt({songTime, stepSettleElapsed, dinkCallElapsed, dillContactMs, noDinkYet, dinkHandoff}) {
    if (songTime >= prepareStart && songTime < readyStart) return "handoff-prepare";
    if (dinkHandoff && noDinkYet &&
        dinkCallElapsed * 1000 >= dillContactMs && dinkCallElapsed * 1000 < dillContactMs + 360) {
      return "handoff-track";
    }
    if (stepSettleElapsed >= 0 && stepSettleElapsed < .22) return "handoff-settle";
    return null;
  }

  async function image(src) {
    const art = new Image();
    art.src = src;
    try {
        await art.decode();
      } catch (error) {
        throw new Error("Cannot decode " + art.src, {cause: error});
      }
    return art;
  }

  async function load(THREE, encoding, heroArt) {
    const response = await fetch("handoff/registration.json");
    if (!response.ok) throw Error("Missing handoff registration");
    const registrations = await response.json();
    const results = await Promise.all(Object.entries(registrations).map(async ([name, spec]) => {
      const [src, base] = await Promise.all([image("handoff/" + spec.file), image(heroArt(spec.base))]);
      const canvas = document.createElement("canvas");
      canvas.width = 472;
      canvas.height = 494;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(base, 0, 0, 472, 494);
      const [dx, dy, scale] = spec.transform;
      const [y, height] = spec.cut;
      ctx.clearRect(0, y, 472, height);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y, 472, height);
      ctx.clip();
      ctx.drawImage(src, dx, dy, src.width * scale, src.height * scale);
      ctx.restore();
      const texture = new THREE.CanvasTexture(canvas);
      texture.encoding = encoding;
      return [name, {texture, contact: spec.contact}];
    }));
    return Object.fromEntries(results);
  }

  return {poseAt, load};
})();
