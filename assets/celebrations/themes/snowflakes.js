// Soft snowflakes and champagne stars.
window.ziloofCelebration.registerTheme('snowflakes', {
  palette: ['#FFFFFF', '#DCC078', '#B9D3E6'], density: 0.6, size: [6, 13], speed: 45,
  draw: function (ctx, s, p) {
    ctx.shadowColor = 'rgba(21,18,13,.3)'; ctx.shadowBlur = 3; ctx.lineWidth = 1.4;
    if (p.n % 3 === 1) {
      ctx.beginPath();
      for (var j = 0; j < 8; j++) ctx.lineTo(Math.cos(j * Math.PI / 4) * s * (j % 2 ? 0.2 : 0.65), Math.sin(j * Math.PI / 4) * s * (j % 2 ? 0.2 : 0.65));
      ctx.fill(); return;
    }
    ctx.beginPath();
    for (var i = 0; i < 6; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * Math.PI / 3) * s * 0.55, Math.sin(i * Math.PI / 3) * s * 0.55); }
    ctx.stroke();
  }
});
