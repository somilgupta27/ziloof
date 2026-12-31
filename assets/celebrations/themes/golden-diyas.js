// Small glowing diyas with golden particles.
window.ziloofCelebration.registerTheme('golden_diyas', {
  palette: ['#B4531F', '#C98512', '#9C3F16'], density: 0.3, size: [11, 18], speed: 34, motion: 'rise', upright: true,
  draw: function (ctx, s, p, t) {
    if (p.n % 3) { ctx.fillStyle = '#E8B634'; ctx.beginPath(); ctx.arc(0, 0, s * 0.13, 0, 6.3); ctx.fill(); return; }
    var glow = ctx.createRadialGradient(0, -s * 0.45, 0, 0, -s * 0.45, s * 1.2);
    glow.addColorStop(0, 'rgba(255,196,60,.55)'); glow.addColorStop(1, 'rgba(255,196,60,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -s * 0.45, s * 1.2, 0, 6.3); ctx.fill();
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, s * 1.15, s, 0); ctx.closePath(); ctx.fill();
    var h = s * (0.8 + Math.sin(t * 9 + p.phase) * 0.08);
    ctx.fillStyle = '#FF9F1C'; ctx.beginPath(); ctx.moveTo(0, -h); ctx.quadraticCurveTo(s * 0.4, -s * 0.15, 0, -s * 0.05);
    ctx.quadraticCurveTo(-s * 0.4, -s * 0.15, 0, -h); ctx.fill();
  }
});
