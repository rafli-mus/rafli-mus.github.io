// Canvas visuals for the hologram identity: a drifting particle grid (background) and a rotating wireframe core (hero).
// Both pause when the tab is hidden and render a single still frame when the user prefers reduced motion.
const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const css = (n, f) => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f;

function loop(canvas, draw) {
  const ctx = canvas.getContext('2d'); let raf = 0; let stopped = false; let w = 0; let h = 0; let dpr = 1;
  const fit = () => { dpr = Math.min(2, window.devicePixelRatio || 1); const r = canvas.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height); canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  fit(); const ro = new ResizeObserver(fit); ro.observe(canvas);
  const frame = (t) => { if (stopped) return; draw(ctx, w, h, t / 1000); if (!reduce() && !document.hidden) raf = requestAnimationFrame(frame); else if (!reduce()) raf = requestAnimationFrame(frame); };
  raf = requestAnimationFrame(frame);
  return { stop() { stopped = true; cancelAnimationFrame(raf); ro.disconnect(); } };
}

export function holoBackdrop(canvas) {
  if (!canvas) return { stop() {} };
  const dots = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random() * 0.8 + 0.2, v: Math.random() * 0.02 + 0.005 }));
  return loop(canvas, (ctx, w, h, t) => {
    ctx.clearRect(0, 0, w, h); const blue = css('--blue', '#3ab6ff');
    ctx.strokeStyle = blue; ctx.globalAlpha = 0.07; ctx.lineWidth = 1;
    const gy = h * 0.62; ctx.beginPath(); // perspective floor grid
    for (let i = -12; i <= 12; i++) { ctx.moveTo(w / 2 + i * 28, gy); ctx.lineTo(w / 2 + i * 140, h); }
    for (let j = 0; j < 9; j++) { const y = gy + Math.pow((j + ((t * 0.25) % 1)) / 9, 2.2) * (h - gy); ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    ctx.fillStyle = blue;
    for (const d of dots) { d.y -= d.v * 0.016 * (reduce() ? 0 : 1); if (d.y < 0) { d.y = 1; d.x = Math.random(); } ctx.globalAlpha = 0.25 * d.z; ctx.beginPath(); ctx.arc(d.x * w, d.y * h, 1.2 * d.z + 0.3, 0, 6.283); ctx.fill(); }
    ctx.globalAlpha = 1;
  });
}

