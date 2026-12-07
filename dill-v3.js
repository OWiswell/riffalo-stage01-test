(() => {
  "use strict";

  const SAMPLE_RATE = 48000;
  const FPS = 24;

  async function load(THREE, outputEncoding) {
    const [regResp, cuesResp, failResp, turnResp, atlasResp] = await Promise.all([
      fetch("dill/v6/pose-registration.json"),
      fetch("dill/v6/full-song-cues.json"),
      fetch("dill/v6/failure-outro-cues.json"),
      fetch("dill/v6/turn-profile.json"),
      fetch("dill/v6/viseme-atlas.json"),
    ]);
    if (!regResp.ok || !cuesResp.ok) {
      throw new Error("Could not load Dill V6 pose registration or cues");
    }
    const registration = await regResp.json();
    const cues = await cuesResp.json();
    const failCues = failResp.ok ? await failResp.json() : {};
    const turnProfile = turnResp.ok ? await turnResp.json() : { poses: {} };
    const visemeAtlas = atlasResp.ok ? await atlasResp.json() : {};

    // Add front & quarter turn poses used in V6 choreography
    for (const turnPose of ["front", "quarter"]) {
      const tp = turnProfile.poses?.[turnPose];
      if (tp && !registration[turnPose]) {
        registration[turnPose] = {
          file: tp.file,
          anchor: tp.support,
          sole: tp.sole,
          standingHeight: tp.sole - tp.top,
        };
      }
    }

    const bodyByBar = cues.bodyByBar || {};
    const voiceTracks = cues.voiceTracks || {};
    const failBodyByBar = failCues.bodyByBar || {};
    const failVoiceTracks = failCues.voiceTracks || {};

    const texLoader = new THREE.TextureLoader();
    const poses = {};
    await Promise.all(
      Object.entries(registration).map(([name, reg]) => new Promise((resolve) => {
        const tex = texLoader.load(
          `dill/v6/${reg.file}`,
          (loaded) => {
            loaded.encoding = outputEncoding;
            const img = loaded.image || {};
            poses[name] = {
              reg,
              texture: loaded,
              width: img.naturalWidth || img.width || 1329,
              height: img.naturalHeight || img.height || 1329,
            };
            resolve();
          },
          undefined,
          () => resolve()
        );
        tex.encoding = outputEncoding;
      }))
    );

    const barKeys = Object.keys(bodyByBar).map(Number).sort((a, b) => a - b);
    const failBarKeys = Object.keys(failBodyByBar).map(Number).sort((a, b) => a - b);

    function poseAt(barNum, songTimeSec, isFailRoute = false) {
      const useFail = Boolean(isFailRoute && barNum >= 61 && failBarKeys.length);
      const keys = useFail ? failBarKeys : barKeys;
      const map = useFail ? failBodyByBar : bodyByBar;

      let chosenBar = null;
      for (let i = keys.length - 1; i >= 0; i--) {
        if (keys[i] <= barNum) {
          chosenBar = keys[i];
          break;
        }
      }
      if (chosenBar === null) return null;
      const localSec = songTimeSec - (chosenBar - 1) * 2.5;
      const entries = map[String(chosenBar)];
      if (!entries || !entries.length || localSec < 0) return null;
      let pose = entries[0][1];
      for (let i = 0; i < entries.length; i++) {
        if (localSec >= entries[i][0]) pose = entries[i][1];
        else break;
      }
      return pose;
    }

    function mouthAt(barNum, songTimeSec, isFailRoute = false) {
      const useFail = Boolean(isFailRoute && barNum >= 61);
      const tracks = useFail ? failVoiceTracks : voiceTracks;
      const songSample = songTimeSec * SAMPLE_RATE;

      for (const owner of [barNum, barNum - 1]) {
        const take = tracks[String(owner)];
        if (!take) continue;
        const clipSample = songSample - take.stageSample;
        if (clipSample >= 0 && clipSample < take.durationSamples) {
          const localSec = clipSample / SAMPLE_RATE;
          if (take.mouthMethod && take.mouthMethod.startsWith("existing")) {
            let shape = "rest";
            const localMs = localSec * 1000;
            for (const [atMs, s] of take.mouth || []) {
              if (localMs >= atMs) shape = s;
              else break;
            }
            return shape;
          }
          const arr = take.mouth || [];
          if (!arr.length) return "rest";
          const idx = Math.min(arr.length - 1, Math.floor(localSec * FPS));
          return arr[idx] || "rest";
        }
      }
      return "rest";
    }

    const visemeCache = {};
    function getViseme(poseName, shape) {
      if (!shape || shape === "rest") return null;
      const entry = visemeAtlas[poseName]?.visemes?.[shape];
      if (!entry) return null;
      const cacheKey = `${poseName}:${shape}`;
      if (visemeCache[cacheKey]) {
        return visemeCache[cacheKey].ready ? visemeCache[cacheKey] : null;
      }
      const record = { ready: false, texture: null, origin: entry.origin, width: 0, height: 0 };
      visemeCache[cacheKey] = record;
      const tex = texLoader.load(
        `dill/v6/${entry.file}`,
        (loaded) => {
          loaded.encoding = outputEncoding;
          const img = loaded.image || {};
          record.width = img.naturalWidth || img.width || 80;
          record.height = img.naturalHeight || img.height || 114;
          record.texture = loaded;
          record.ready = true;
        }
      );
      tex.encoding = outputEncoding;
      return null;
    }

    return { poses, registration, bodyByBar, poseAt, mouthAt, getViseme };
  }

  window.DillV3 = { load };
})();
