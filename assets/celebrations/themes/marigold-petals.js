// Golden and orange marigold petals.
window.ziloofCelebration.registerTheme('marigold_petals', {
  palette: ['#F59E0B', '#EA6A0A', '#FFC233', '#D9540B'], density: 0.65, size: [7, 14], speed: 65,
  draw: function (ctx, s, p) {
    ctx.beginPath(); ctx.moveTo(0, s * 0.6);
    ctx.bezierCurveTo(-s * 0.75, s * 0.1, -s * 0.55, -s * 0.65, -s * 0.18, -s * 0.45);
    ctx.quadraticCurveTo(0, -s * 0.75, s * 0.18, -s * 0.45);
    ctx.bezierCurveTo(s * 0.55, -s * 0.65, s * 0.75, s * 0.1, 0, s * 0.6); ctx.fill();
  }
});
