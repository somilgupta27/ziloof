// Delicate stylised peacock feathers.
window.ziloofCelebration.registerTheme('peacock_feathers', {
  palette: ['#1F7A6D', '#2C6FAF', '#3E8E5A'], density: 0.18, size: [20, 34], speed: 42, upright: true,
  draw: function (ctx, s, p) {
    function oval(y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, y, rx, ry, 0, 0, 6.3); ctx.fill(); }
    ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -s * 0.2); ctx.quadraticCurveTo(s * 0.15, s * 0.6, 0, s * 1.3); ctx.stroke();
    for (var i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(0, s * 0.15); ctx.lineTo(i * s * 0.11, -s * 0.75 + Math.abs(i) * s * 0.1); ctx.stroke(); }
    oval(-s * 0.3, s * 0.34, s * 0.46, p.color); oval(-s * 0.27, s * 0.23, s * 0.3, '#C9A227'); oval(-s * 0.24, s * 0.13, s * 0.18, '#153B6B');
  }
});
