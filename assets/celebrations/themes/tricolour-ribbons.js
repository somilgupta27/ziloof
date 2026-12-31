// Saffron, white and green ribbons (no flag or chakra).
window.ziloofCelebration.registerTheme('tricolour_ribbons', {
  palette: ['#FF9933', '#FFFFFF', '#138808'], density: 0.5, size: [16, 30], speed: 75,
  draw: function (ctx, s, p, t) {
    var bend = Math.sin(t * 3 + p.phase) * s * 0.35;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(21,18,13,.35)'; ctx.shadowBlur = 3;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-s / 2, 0); ctx.bezierCurveTo(-s / 6, bend, s / 6, -bend, s / 2, 0); ctx.stroke();
  }
});
