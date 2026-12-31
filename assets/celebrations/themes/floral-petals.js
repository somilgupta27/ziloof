// Soft decorative flower petals.
window.ziloofCelebration.registerTheme('floral_petals', {
  palette: ['#F2A7B5', '#F6C6A8', '#E98AA0', '#FBE0C3'], density: 0.55, size: [8, 15], speed: 55,
  draw: function (ctx, s, p, t) {
    ctx.scale(Math.abs(Math.cos(t * 1.4 + p.phase)) * 0.6 + 0.4, 1);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.bezierCurveTo(s * 0.7, -s * 0.3, s * 0.45, s * 0.65, 0, s * 0.6);
    ctx.bezierCurveTo(-s * 0.45, s * 0.65, -s * 0.7, -s * 0.3, 0, -s * 0.7); ctx.fill();
  }
});
