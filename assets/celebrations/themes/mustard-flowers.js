// Yellow four-petal mustard flowers and loose petals.
window.ziloofCelebration.registerTheme('mustard_flowers', {
  palette: ['#F7C41F', '#FFD84D', '#E5AE0B'], density: 0.55, size: [8, 15], speed: 60,
  draw: function (ctx, s, p) {
    var petals = p.n % 3 ? 1 : 4;
    for (var i = 0; i < petals; i++) {
      ctx.beginPath(); ctx.ellipse(0, petals > 1 ? -s * 0.42 : 0, s * 0.3, s * 0.45, 0, 0, 6.3); ctx.fill(); ctx.rotate(Math.PI / 2);
    }
    if (petals > 1) { ctx.fillStyle = '#8A5707'; ctx.beginPath(); ctx.arc(0, 0, s * 0.16, 0, 6.3); ctx.fill(); }
  }
});
