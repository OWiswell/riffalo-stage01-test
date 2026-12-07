/* Drawn listening groove. Exposures are fractions of a two-beat cycle. */
window.PaddleGroove = (() => {
  const exposures = [
    [.13, "carry-load"],
    [.34, "groove-rebound"],
    [.59, "groove-crest"],
    [.82, "dink-ready"],
    [1, "groove-gather"],
    [1.10, "carry-load"],
    [1.34, "groove-rebound"],
    [1.69, "dink-ready"],
    [2, "groove-gather"]
  ];

  function poseAt(songTime, bpm) {
    const phase = (songTime * bpm / 60) % 2;
    return exposures.find(([until]) => phase < until)?.[1] ?? "dink-ready";
  }

  function canGroove(pose, action, vocal, ball, nextCueTime) {
    return !action && !vocal && !ball && nextCueTime > .40 &&
      (pose === "dink-ready" || pose === "dink-recover" ||
        /^(?:listen|land|compress|rebound|tall)-rest$/.test(pose));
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
    const response = await fetch("paddle-groove/registration.json");
    if (!response.ok) throw new Error("Missing paddle groove registration");
    const manifest = await response.json();
    return Object.fromEntries(await Promise.all(Object.entries(manifest).map(async ([pose, spec]) => {
      const src = await image("paddle-groove/" + spec.file);
      const [x, y, scaleX, scaleY] = spec.transform;
      const canvas = document.createElement("canvas");
      canvas.width = 472;
      canvas.height = 494;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(src, x, y, src.width * scaleX, src.height * scaleY);
      const texture = new THREE.CanvasTexture(canvas);
      texture.encoding = encoding;
      return [pose, {texture, contact:spec.contact}];
    })));
  }

  return {load, poseAt, canGroove};
})();
