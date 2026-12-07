/* P02-only review decisions. Times are seconds on the game audio clock. */
window.DillExchange = (() => {
  const clip = "audio/coach/call_p02.wav";
  function reactionAt(result, elapsed) {
    if (!result || elapsed < 0 || elapsed >= 0.50) return {name: "listen", weight: 0};
    const attack = result === "acknowledge" ? 0.13 : 0.18;
    const phase = elapsed < attack ? elapsed / attack : (0.50 - elapsed) / (0.50 - attack);
    const weight = phase * phase * (3 - 2 * phase);
    return {name: result, weight};
  }
  return {clip, reactionAt};
})();
