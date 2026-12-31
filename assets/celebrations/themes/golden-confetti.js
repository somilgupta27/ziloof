// Gold and champagne particles.
window.ziloofCelebration.registerTheme('golden_confetti', {
  palette: ['#D4A437', '#E9D3A1', '#B8860B', '#F4E3B5'], density: 0.8, size: [6, 11], speed: 90,
  draw: function (ctx, s, p, t) {
    ctx.scale(1, Math.abs(Math.cos(t * 2 + p.phase)) * 0.8 + 0.2);
    if (p.n % 4) ctx.fillRect(-s / 2, -s / 4, s, s / 2);
    else { ctx.beginPath(); ctx.arc(0, 0, s * 0.3, 0, 6.3); ctx.fill(); }
  }
});
