/* Stage 01 P07–P08. Teacher cues are provisional landmarks on their source clips. */
window.StageOneCombos = (() => {
  const tracks = {
    7: {
      body: [[0,"listen"],[1010,"step-load"],[1210,"step-release"],[1350,"step-plant"],
        [1510,"gather"],[1750,"unwind"],[1950,"dink-demo"],[2080,"gather"],[2280,"listen"]],
      mouth: [[0,"narrow"],[65,"open"],[315,"rest"],[500,"narrow"],[700,"wide"],[835,"rest"],
        [1160,"narrow"],[1350,"open"],[1500,"narrow"],[1570,"rest"],[1900,"narrow"],[1950,"wide"],[2070,"rest"]],
      shots: [{kind:"dink", at:1950, rate:1.3}],
      ready: "listen-rest",
      recover: "dink-recover"
    },
    8: {
      body: [[0,"listen"],[820,"swing-load"],[1120,"swing-strike"],[1230,"swing-arc"],
        [1360,"drive-load"],[1720,"drive-strike"],[1830,"drive-finish"],[2110,"gather"],[2280,"listen"]],
      mouth: [[0,"narrow"],[75,"open"],[240,"rest"],[350,"narrow"],[415,"open"],[600,"rest"],
        [850,"round"],[1120,"wide"],[1350,"rest"],[1600,"narrow"],[1720,"open"],[1930,"teeth"],[2050,"rest"]],
      shots: [{kind:"swing", at:1120, rate:1.18}, {kind:"drive", at:1720}],
      ready: "swing-ready",
      recover: "drive-recover"
    }
  };
  const get = id => tracks[id] || null;
  function valueAt(track, time, fallback) {
    let value = fallback;
    for (const [at, item] of track) {
      if (time < at) break;
      value = item;
    }
    return value;
  }
  function coachFrame(track, time) {
    return {
      pose: valueAt(track.body,time,"listen"),
      mouth: valueAt(track.mouth,time,"rest"),
      eyes: "rest"
    };
  }
  function teacherShot(track, time) {
    const next = track.shots.findIndex(shot => time < shot.at - 150);
    const index = next === -1 ? track.shots.length - 1 : next - 1;
    if (index < 0) return null;
    const shot = track.shots[index];
    const following = track.shots[index + 1];
    const opacity = following ? Math.max(0, Math.min(1, (following.at - 150 - time) / 55)) : 1;
    return {...shot, opacity};
  }
  function replyPose(track, phrase, time, sampleRate, judged, correct) {
    const [first, second] = phrase.cues;
    const firstKey = phrase.phrase_id + "_0";
    const secondKey = phrase.phrase_id + "_1";
    const toSecond = second.target_sample / sampleRate - time;
    if (judged.has(secondKey)) return track.recover;
    if (first.cue_id === "voc_step") {
      if (toSecond <= .29) return "dink-ready";
      if (toSecond <= .52) return "handoff-prepare";
      if (judged.has(firstKey)) return correct.has(firstKey) ? "handoff-settle" : "listen-rest";
      return track.ready;
    }
    if (toSecond <= .24) return "drive-coil";
    if (toSecond <= .51) return "drive-recover";
    return judged.has(firstKey) ? "swing-recover" : track.ready;
  }
  return {get, coachFrame, teacherShot, replyPose};
})();
