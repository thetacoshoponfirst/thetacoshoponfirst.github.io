/* Holiday snow for the hero: flakes fall over the cover photo and pile up along its bottom edge.
   Runs only in the holiday season (Dec 1 – Jan 7). Add ?snow=1 to the URL to preview it any day, or ?snow=0 to hide it.
   With "reduce motion" on, it shows a still snow bank and no falling flakes. */
(function () {
  var q = location.search;
  var now = new Date(), m = now.getMonth(), d = now.getDate();
  var inSeason = m === 11 || (m === 0 && d <= 7);
  if (/[?&]snow=0/.test(q) || (!inSeason && !/[?&]snow=1/.test(q))) return;

  var hero = document.querySelector('section');
  if (!hero) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:1';
  hero.appendChild(cv);
  var ctx = cv.getContext('2d');

  var W = 0, H = 0, dpr = 1, flakes = [], pile = [], COLS = 0, STEP = 6;
  var BASE = 14, MAX = 70;                 // snow bank: starting height and cap (px)

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function flake(top) {
    var r = Math.random() < 0.2 ? rnd(2.8, 4.6) : rnd(1.1, 2.6);
    return { x: rnd(0, W), y: top ? rnd(-H, 0) : rnd(0, H), r: r, vy: 0.35 + r * 0.38,
             sw: rnd(0.4, 1.4), ph: rnd(0, Math.PI * 2), a: rnd(0.55, 0.95) };
  }
  function size() {
    var oldCols = COLS, old = pile.slice();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    COLS = Math.ceil(W / STEP) + 2;
    pile = [];
    for (var i = 0; i < COLS; i++) {
      var keep = oldCols ? old[Math.min(oldCols - 1, Math.round(i * oldCols / COLS))] : 0;
      pile.push(Math.max(keep || 0, BASE + Math.sin(i * 0.09) * 3 + Math.sin(i * 0.031) * 5));
    }
    var n = Math.round(Math.min(300, Math.max(90, W * H / 6500)));
    while (flakes.length < n) flakes.push(flake(false));
    flakes.length = n;
  }
  function heightAt(x) { var i = Math.max(0, Math.min(COLS - 1, Math.round(x / STEP))); return pile[i]; }
  function settle(x, r) {
    var c = Math.round(x / STEP), add = r * r * 0.55;
    for (var k = -5; k <= 5; k++) {
      var i = c + k; if (i < 0 || i >= COLS) continue;
      pile[i] = Math.min(MAX, pile[i] + add * (1 - Math.abs(k) / 6));
    }
  }
  function soften() {                      // snow slides off steep spots, so the bank stays rounded
    for (var pass = 0; pass < 2; pass++)
      for (var j = 1; j < COLS; j++) { var mv = (pile[j] - pile[j - 1]) * 0.12; pile[j] -= mv; pile[j - 1] += mv; }
  }
  function drawPile() {
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - pile[0]);
    for (var i = 1; i < COLS; i++) {
      var x0 = (i - 1) * STEP, x1 = i * STEP;
      ctx.quadraticCurveTo(x0, H - pile[i - 1], (x0 + x1) / 2, H - (pile[i - 1] + pile[i]) / 2);
    }
    ctx.lineTo(W, H - pile[COLS - 1]);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.30)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = -2;
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.restore();
    // soft blue-grey shading along the top of the bank
    var g = ctx.createLinearGradient(0, H - MAX, 0, H);
    g.addColorStop(0, 'rgba(214,226,238,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fill();
  }
  var visible = true, t = 0;
  function frame() {
    if (!visible) { raf = 0; return; }
    t += 1;
    if (t % 4 === 0) soften();
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i];
      f.y += f.vy; f.x += Math.sin(t * 0.012 * f.sw + f.ph) * 0.45 + 0.12;
      if (f.x > W + 5) f.x = -5; if (f.x < -5) f.x = W + 5;
      if (f.y >= H - heightAt(f.x) + f.r * 0.5) {
        settle(f.x, f.r);
        var nf = flake(true); nf.y = rnd(-40, -5); flakes[i] = nf; continue;
      }
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    ctx.globalAlpha = 1;
    drawPile();
    raf = requestAnimationFrame(frame);
  }
  var raf = 0;
  size();
  if (reduce) {                              // still picture: a fuller bank, no motion
    for (var i = 0; i < COLS; i++) pile[i] = Math.min(MAX, pile[i] + 18 + Math.sin(i * 0.13) * 6);
    drawPile();
    window.addEventListener('resize', function () { size(); for (var i = 0; i < COLS; i++) pile[i] = Math.min(MAX, pile[i] + 18); ctx.clearRect(0, 0, W, H); drawPile(); });
    return;
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(frame);
    }).observe(hero);
  }
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
  raf = requestAnimationFrame(frame);
})();
