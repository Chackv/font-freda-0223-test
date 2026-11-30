// Limit each virtual drivetrain to six evenly spaced progressive gears.
(() => {
  const MAX = 6, WHEEL = 2.105, patched = new WeakSet();
  function six(gs) {
    if (!Array.isArray(gs) || gs.length <= MAX || gs.some(g => !Number.isFinite(g?.ratio) || g.ratio <= 0)) return gs;
    const lo = Math.log(gs[0].ratio), hi = Math.log(gs[gs.length - 1].ratio), out = [];
    let prev = -1;
    for (let s = 0; s < MAX; s++) {
      const target = lo + (hi - lo) * s / (MAX - 1), min = prev + 1, max = gs.length - (MAX - s);
      let best = min;
      for (let i = min + 1; i <= max; i++) if (Math.abs(Math.log(gs[i].ratio) - target) < Math.abs(Math.log(gs[best].ratio) - target)) best = i;
      out.push(gs[best]); prev = best;
    }
    return out;
  }
  function apply(session) {
    if (!session || typeof session !== 'object' || patched.has(session)) return;
    const old = session.gears, gs = six(old);
    if (!Array.isArray(gs) || gs === old) { patched.add(session); return; }
    const n = session.state?.gear ?? null, ratio = n === null ? null : old[n - 1]?.ratio;
    let idx = 0;
    if (Number.isFinite(ratio) && ratio > 0) gs.forEach((g, i) => { if (Math.abs(Math.log(g.ratio) - Math.log(ratio)) < Math.abs(Math.log(gs[idx].ratio) - Math.log(ratio))) idx = i; });
    session.gears = gs;
    if (session.state && n !== null) {
      session.state.gear = idx + 1;
      const wheel = session.drivetrain?.wheelCircumference ?? WHEEL;
      session.hub?.setGearRatio?.(gs[idx].ratio * wheel / WHEEL);
    }
    patched.add(session); session.emit?.();
  }
  window.setInterval(() => apply(window.__session), 100);
})();
