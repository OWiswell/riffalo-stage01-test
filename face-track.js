/* Independent voice-clock face tracks over registered body exposures. */
window.RiffaloFaceTrack = (() => {
  function visemeAt(track, elapsedMs) {
    if (!track || elapsedMs < 0) return "rest";
    let viseme = "rest";
    for (const cue of track.cues) {
      if (cue.ms > elapsedMs) break;
      viseme = cue.viseme;
    }
    return viseme;
  }

  async function load(THREE, baseUrl, bodyUrlFor, encoding = THREE.sRGBEncoding) {
    const manifest = await fetch(new URL("manifest.json", baseUrl)).then(response => {
      if (!response.ok) throw new Error("Face-track manifest unavailable");
      return response.json();
    });
    async function image(url) {
      const bitmap = new Image();
      bitmap.src = url;
      await bitmap.decode();
      return bitmap;
    }

    const shapes = Object.fromEntries(await Promise.all(Object.entries(manifest.visemes).map(
      async ([name, file]) => [name, await image(new URL(file, baseUrl))]
    )));
    const cache = new Map();
    await Promise.all(Object.entries(manifest.poses).map(async ([pose, {origin, patch}]) => {
      const [body, muzzle] = await Promise.all([image(bodyUrlFor(pose)), image(new URL(patch, baseUrl))]);
      for (const [viseme, mouth] of Object.entries(shapes)) {
        const canvas = document.createElement("canvas");
        canvas.width = body.naturalWidth;
        canvas.height = body.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(body, 0, 0);
        const scale = body.naturalWidth / 236;
        for (const layer of [muzzle, mouth]) {
          ctx.drawImage(layer, origin[0] * scale, origin[1] * scale,
            layer.naturalWidth * scale, layer.naturalHeight * scale);
        }
        const texture = new THREE.CanvasTexture(canvas);
        texture.encoding = encoding;
        texture.name = `${pose}/${viseme}`;
        cache.set(texture.name, texture);
      }
    }));

    return {
      textureFor(pose, cueId, elapsedMs) {
        const viseme = visemeAt(manifest.tracks[cueId], elapsedMs);
        return cache.get(`${pose}/${viseme}`);
      },
    };
  }

  return {load, visemeAt};
})();
