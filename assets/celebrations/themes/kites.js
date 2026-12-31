// Small colourful kites drifting upwards.
window.ziloofCelebration.registerTheme('kites', {
  palette: ['#E4572E', '#F4B21A', '#2E7D6B', '#3D6CB9', '#C2447A'], density: 0.14, size: [12, 22], speed: 55, motion: 'rise', upright: true,
  draw: function (ctx, s, p, t) {
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(s * 0.75, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.75, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,240,.85)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.moveTo(-s * 0.75, 0); ctx.quadraticCurveTo(0, -s * 0.45, s * 0.75, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(91,52,21,.45)';
    ctx.beginPath(); ctx.moveTo(0, s); ctx.quadraticCurveTo(Math.sin(t * 4 + p.phase) * s * 0.5, s * 1.6, 0, s * 2.2); ctx.stroke();
  }
});
