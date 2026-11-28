// Hearth charts: plain-canvas donut and income-vs-spending bars.
// No libraries, no network — everything is drawn from the numbers passed in.

export function drawDonut(canvas, slices) {
  const dpr = window.devicePixelRatio || 1;
  const size = 190;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  canvas.style.width = `${size}px`;
  canvas.style.height = `${size}px`;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, size, size);

  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size / 2 - 6;
  const inner = outer - 30;

  if (total <= 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, outer, 0, Math.PI * 2);
    ctx.fillStyle = '#efe8d6';
    ctx.fill();
  } else {
    let angle = -Math.PI / 2;
    for (const slice of slices) {
      const sweep = (slice.value / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx, cy, outer, angle, angle + sweep);
      ctx.arc(cx, cy, inner, angle + sweep, angle, true);
      ctx.closePath();
      ctx.fillStyle = slice.color;
      ctx.fill();
      angle += sweep;
    }
  }

  ctx.beginPath();
  ctx.arc(cx, cy, inner, 0, Math.PI * 2);
  ctx.fillStyle = '#fffdf8';
  ctx.fill();

  ctx.fillStyle = '#6b7a72';
  ctx.font = '600 11px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SPENT', cx, cy - 14);
  ctx.fillStyle = '#22302a';
  ctx.font = '800 19px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`$${Math.round(total).toLocaleString('en-US')}`, cx, cy + 8);
  ctx.fillStyle = '#6b7a72';
  ctx.font = '600 11px -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('this month', cx, cy + 26);
}

export function monthBarHeight(value, maxValue, maxPx) {
  if (maxValue <= 0) return 2;
  return Math.max(2, Math.round((value / maxValue) * maxPx));
}
