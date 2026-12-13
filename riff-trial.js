// Chart-independent fills. Song time is always in seconds, including seeks.
window.RiffTrial = function () {
  const words = { TRIANGLE:'step', CROSS:'dink', SQUARE:'drive', CIRCLE:'swing' };
  const fills = new Map();
  const beat = 60/96, slots = [1,3];
  let mode = '';
  function reset(value='') { mode=value; fills.clear(); }
  function unlocked(bar, hits) {
    return (mode==='B'||mode==='demo') && (bar===16||bar===18) && hits.has(bar===16?'5_0':'6_0');
  }
  function accept(bar, time, btn, hits) {
    if (!unlocked(bar,hits) || !words[btn]) return null;
    const local=time-(bar-1)*4*beat;
    const slot=slots.find(n=>Math.abs(local-n*beat)<=.175);
    const id=bar+'-'+slot;
    if (!slot || fills.has(id)) return null;
    const fill={bar,slot,word:words[btn],time,btn};
    fills.set(id,fill);
    return fill;
  }
  function answer(time) {
    for (const bar of [16,18]) {
      const last=fills.get(bar+'-3');
      if (!last || !fills.has(bar+'-1')) continue;
      const age=time-last.time;
      if(age>=0 && age<.44) return ['listen-lower','listen-rise','listen-lower','listen-ear'][Math.floor(age/.11)];
    }
    return null;
  }
  return {reset,accept,unlocked,answer,slots,fills,get mode(){return mode}};
};
