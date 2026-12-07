/* P05, P06, and the Lesson 2 invitation. Marks follow the current coach clips. */
window.LessonBridge = (() => {
  const setupClip = "audio/coach/setup2_19_20.wav";
  const tracks = {
    "audio/coach/call_p05.wav": {
      body: [[0,"listen"],[830,"gather"],[1080,"listen"],[1570,"gather"],
        [1740,"unwind"],[1920,"dink-demo"],[2040,"gather"],[2280,"listen"]],
      mouth: [[0,"narrow"],[115,"open"],[280,"narrow"],[490,"rest"],[830,"round"],
        [940,"wide"],[1110,"rest"],[1880,"narrow"],[1920,"wide"],[2010,"rest"]],
      demonstration: {kind:"dink", at:1920, rate:1.38}
    },
    "audio/coach/call_p06.wav": {
      body: [[0,"listen"],[400,"gather"],[850,"step-load"],[1045,"step-release"],
        [1210,"step-plant"],[1380,"step-load"],[1620,"gather"],[1830,"listen"]],
      mouth: [[0,"narrow"],[65,"open"],[220,"narrow"],[410,"open"],[685,"narrow"],
        [850,"rest"],[960,"narrow"],[1210,"open"],[1310,"closed"],[1400,"rest"]]
    },
    [setupClip]: {
      body: [[0,"listen"],[210,"acknowledge"],[460,"listen"],[1170,"gather"],
        [1980,"listen"],[2480,"gather"],[3230,"listen"],[3680,"gather"],[4410,"listen"]],
      mouth: [[0,"open"],[270,"narrow"],[400,"rest"],[500,"open"],[740,"narrow"],[910,"rest"],
        [1110,"narrow"],[1320,"wide"],[1610,"open"],[1910,"narrow"],[2160,"rest"],
        [2500,"round"],[2630,"wide"],[2820,"narrow"],[2990,"open"],[3200,"rest"],
        [3650,"narrow"],[3740,"open"],[3970,"rest"],[4240,"narrow"],[4340,"wide"],[4530,"rest"]]
    }
  };

  function select(exposures, time, base) {
    let value = base;
    for (const [start, item] of exposures) {
      if (time < start) break;
      value = item;
    }
    return value;
  }

  function frame(track, time) {
    return {
      pose: select(track.body, time, "listen"),
      mouth: select(track.mouth, time, "rest"),
      eyes: "rest"
    };
  }

  return {setupClip, tracks, frame};
})();
