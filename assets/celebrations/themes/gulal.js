// Soft puffs of coloured powder.
window.ziloofCelebration.registerTheme('gulal', {
  palette: ['#E0478B', '#F08A24', '#3BAE7E', '#7C5CC4', '#2F9BD6', '#F4C20D'], density: 0.3, size: [14, 34], speed: 30, motion: 'rise',
  draw: function (ctx, s, p) {
    ctx.globalAlpha *= 0.16;
    [[0, 0, 1], [0.6, 0.2, 0.65], [-0.5, 0.4, 0.55]].forEach(function (b) {
      ctx.beginPath(); ctx.arc(b[0] * s, b[1] * s, b[2] * s, 0, 6.3); ctx.fill();
    });
    ctx.globalAlpha *= 4;
    ctx.beginPath(); ctx.arc(s * 0.9, -s * 0.5, 1.8, 0, 6.3); ctx.arc(-s * 0.8, -s * 0.7, 1.3, 0, 6.3); ctx.fill();
  }
});
