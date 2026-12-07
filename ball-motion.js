/* Clip-clock ball animation. Each cue starts independently at its own paddle. */
window.StageBallMotion = (() => {
  const profiles = {
    dink:  { feed: .11, rise: .46, flight: .60, landing: 2.15, bounce: .22, hop: .22, spin: 6 },
    swing: { feed: .15, rise: .30, flight: .46, landing: 3.15, bounce: .20, hop: .19, spin: 11 },
    drive: { feed: .14, rise: .06, flight: .38, landing: 3.65, bounce: .12, hop: .16, spin: 16 }
  };
  const ground = .18;

  function sample(kind, elapsed, contact, direction, feedSeconds) {
    const {feed, rise, flight, landing, bounce, hop, spin} = profiles[kind];
    const feedTime = Math.min(feed, feedSeconds ?? feed);
    if (elapsed < -feedTime) return null;
    if (elapsed < 0) {
      const remaining = -elapsed / feedTime;
      return {
        phase: "feed",
        x: contact.x + direction * .42 * remaining,
        y: contact.y + .21 * remaining,
        z: contact.z - .10 * remaining,
        angle: direction * -1.6 * (1 - remaining),
        opacity: Math.min(1, (1 - remaining) * 4)
      };
    }

    const landingX = direction * landing;
    const landingZ = contact.z - .85;
    if (elapsed <= flight) {
      const u = elapsed / flight;
      return {
        phase: "flight",
        x: contact.x + (landingX - contact.x) * u,
        y: contact.y + (ground - contact.y) * u + 4 * rise * u * (1 - u),
        z: contact.z + (landingZ - contact.z) * u,
        angle: -direction * spin * elapsed,
        opacity: 1
      };
    }

    const bounceTime = elapsed - flight;
    const hopProgress = Math.min(1, bounceTime / hop);
    const rollProgress = Math.max(0, (bounceTime - hop) / .34);
    if (rollProgress >= 1) return null;
    return {
      phase: hopProgress < 1 ? "bounce" : "roll",
      x: landingX + direction * (.64 * hopProgress + 1.1 * rollProgress),
      y: ground + 4 * bounce * hopProgress * (1 - hopProgress),
      z: landingZ - .18 * hopProgress - .34 * rollProgress,
      angle: -direction * spin * elapsed,
      opacity: 1 - Math.max(0, (rollProgress - .55) / .45)
    };
  }

  return {sample};
})();
