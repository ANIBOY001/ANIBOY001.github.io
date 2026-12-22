/* ==========================================================================
   ORB · a hand-rolled 3D particle sphere with orbit rings and mouse parallax
   Rendered on a 2D canvas with perspective projection.
   ========================================================================== */
(function () {
  'use strict';

  var canvas = document.getElementById('orb-canvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var parent = canvas.parentElement;

  var W = 0, H = 0, DPR = 1, CX = 0, CY = 0, R = 0;
  var N = window.innerWidth < 720 ? 240 : 440;

  var LIGHT = [166, 255, 197];
  var GREEN = [92, 240, 143];
  var WHITE = [234, 255, 241];
  var MINT = [125, 255, 181];

  var points = [];
  var links = [];
  var golden = Math.PI * (3 - Math.sqrt(5));

  /* ---- build the sphere -------------------------------------------------- */
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2;
    var rad = Math.sqrt(Math.max(0, 1 - y * y));
    var theta = golden * i;
    var wobble = 0.93 + Math.random() * 0.13;
    var roll = Math.random();
    var color = roll > 0.94 ? WHITE : roll > 0.82 ? MINT : (roll > 0.41 ? GREEN : LIGHT);

    points.push({
      x: Math.cos(theta) * rad * wobble,
      y: y * wobble,
      z: Math.sin(theta) * rad * wobble,
      seed: Math.random() * Math.PI * 2,
      color: color,
      inner: false
    });
  }

  /* inner shell — gives the orb depth */
  var innerCount = N > 300 ? 72 : 40;
  for (var k = 0; k < innerCount; k++) {
    var iy = 1 - (k / (innerCount - 1)) * 2;
    var irad = Math.sqrt(Math.max(0, 1 - iy * iy));
    var ith = golden * k * 1.7;
    points.push({
      x: Math.cos(ith) * irad * 0.48,
      y: iy * 0.48,
      z: Math.sin(ith) * irad * 0.48,
      seed: Math.random() * Math.PI * 2,
      color: k % 3 === 0 ? GREEN : LIGHT,
      inner: true
    });
  }

  /* ---- precompute short links between outer points ----------------------- */
  (function buildLinks() {
    var candidates = [];
    for (var a = 0; a < N; a++) {
      for (var b = a + 1; b < N; b++) {
        var dx = points[a].x - points[b].x;
        var dy = points[a].y - points[b].y;
        var dz = points[a].z - points[b].z;
        var d = dx * dx + dy * dy + dz * dz;
        if (d < 0.028) candidates.push([a, b, d]);
      }
    }
    candidates.sort(function (p, q) { return p[2] - q[2]; });
    var max = window.innerWidth < 720 ? 120 : 230;
    links = candidates.slice(0, max);
  })();

  /* ---- orbit rings ------------------------------------------------------- */
  var rings = [
    { r: 1.2,  ax: 0.55, ay: 0.25, speed: 0.00016, color: LIGHT,   phase: 0 },
    { r: 1.38, ax: -0.4, ay: 0.75, speed: -0.00012, color: GREEN, phase: 2.1 },
    { r: 1.05, ax: 0.2,  ay: -0.85, speed: 0.0002, color: WHITE,   phase: 4.2 }
  ];

  /* ---- sizing ------------------------------------------------------------ */
  function resize() {
    var rect = parent.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    CX = W / 2;
    CY = H / 2;
    R = Math.min(W, H) * 0.335;
  }

  if (window.ResizeObserver) {
    new ResizeObserver(resize).observe(parent);
  } else {
    window.addEventListener('resize', resize);
  }
  resize();

  /* ---- mouse ------------------------------------------------------------- */
  var targetX = 0, targetY = 0, mx = 0, my = 0;

  if (!reducedMotion) {
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var rect = canvas.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, (e.clientX - rect.left - rect.width / 2) / (rect.width / 2)));
      targetY = Math.max(-1, Math.min(1, (e.clientY - rect.top - rect.height / 2) / (rect.height / 2)));
    }, { passive: true });
  }

  /* ---- projection -------------------------------------------------------- */
  var cosX = 1, sinX = 0, cosY = 1, sinY = 0;

  function project(x, y, z) {
    // rotate around Y
    var x1 = x * cosY - z * sinY;
    var z1 = x * sinY + z * cosY;
    // rotate around X
    var y1 = y * cosX - z1 * sinX;
    var z2 = y * sinX + z1 * cosX;

    var persp = 2.6 / (2.6 - z2);
    return {
      x: CX + x1 * R * persp,
      y: CY + y1 * R * persp,
      z: z2,
      depth: (z2 + 1) / 2,
      s: persp
    };
  }

  /* ---- render ------------------------------------------------------------ */
  function draw(t) {
    var time = t || 0;

    // smooth mouse
    mx += (targetX - mx) * 0.055;
    my += (targetY - my) * 0.055;

    var baseRot = reducedMotion ? 0.4 : time * 0.00013;
    var rotY = baseRot + mx * 0.55;
    var rotX = 0.16 + Math.sin(time * 0.00022) * 0.1 + my * 0.38;

    cosY = Math.cos(rotY); sinY = Math.sin(rotY);
    cosX = Math.cos(rotX); sinX = Math.sin(rotX);

    ctx.clearRect(0, 0, W, H);

    /* core glow */
    var glow = ctx.createRadialGradient(CX, CY, 0, CX, CY, R * 1.25);
    glow.addColorStop(0, 'rgba(92, 240, 143, .15)');
    glow.addColorStop(0.45, 'rgba(166, 255, 197, .05)');
    glow.addColorStop(1, 'rgba(166, 255, 197, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(CX, CY, R * 1.25, 0, Math.PI * 2);
    ctx.fill();

    /* orbit rings */
    for (var ri = 0; ri < rings.length; ri++) {
      var ring = rings[ri];
      var rot = reducedMotion ? 0 : time * ring.speed;
      var segments = 96;
      var first = null;
      var lead = null;

      ctx.beginPath();
      for (var s = 0; s <= segments; s++) {
        var a = (s / segments) * Math.PI * 2 + ring.phase + rot;
        var px = Math.cos(a) * ring.r;
        var py = Math.sin(a) * ring.r;
        var pz = 0;
        // ring-local tilt
        var ty = py * Math.cos(ring.ax) - pz * Math.sin(ring.ax);
        var tz = py * Math.sin(ring.ax) + pz * Math.cos(ring.ax);
        var tx = px * Math.cos(ring.ay) - tz * Math.sin(ring.ay);
        var tzz = px * Math.sin(ring.ay) + tz * Math.cos(ring.ay);
        var pr = project(tx, ty, tzz);
        if (s === 0) { ctx.moveTo(pr.x, pr.y); first = pr; }
        else ctx.lineTo(pr.x, pr.y);
        if (s === Math.round(segments * 0.82)) lead = pr;
      }
      var c = ring.color;
      ctx.strokeStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',.13)';
      ctx.lineWidth = 0.8;
      ctx.stroke();

      /* bright traveller on the ring */
      if (lead) {
        ctx.save();
        ctx.shadowBlur = 14;
        ctx.shadowColor = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',.9)';
        ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',.95)';
        ctx.beginPath();
        ctx.arc(lead.x, lead.y, Math.max(1.2, R * 0.012), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    /* projected outer points cached for links */
    var projected = new Array(points.length);
    for (var p = 0; p < points.length; p++) {
      var pt = points[p];
      projected[p] = project(pt.x, pt.y, pt.z);
    }

    /* constellation links */
    ctx.lineWidth = 0.6;
    for (var l = 0; l < links.length; l++) {
      var A = projected[links[l][0]];
      var B = projected[links[l][1]];
      if (A.z < -0.25 && B.z < -0.25) continue;
      var alpha = 0.045 + ((A.depth + B.depth) / 2) * 0.11;
      ctx.strokeStyle = 'rgba(140, 255, 180,' + alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
    }

    /* points */
    ctx.globalCompositeOperation = 'lighter';
    for (var q = 0; q < points.length; q++) {
      var point = points[q];
      var pr2 = projected[q];
      var twinkle = reducedMotion ? 1 : 0.82 + Math.sin(time * 0.0018 + point.seed) * 0.18;
      var depth = pr2.depth;
      var size = (point.inner ? 0.7 : 1.15) + depth * (point.inner ? 1.1 : 2.1);
      var alpha2 = (point.inner ? 0.18 : 0.3) + depth * 0.62;
      var col = point.color;

      ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (alpha2 * twinkle).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(pr2.x, pr2.y, Math.max(0.4, size * (R / 190)), 0, Math.PI * 2);
      ctx.fill();
    }

    /* a handful of glowing hero points */
    for (var h = 0; h < 7; h++) {
      var hp = projected[(h * 61 + 13) % N];
      if (hp.depth < 0.55) continue;
      ctx.save();
      ctx.shadowBlur = 16;
      ctx.shadowColor = 'rgba(166, 255, 197, .9)';
      ctx.fillStyle = 'rgba(230, 255, 238, ' + ((hp.depth - 0.4) * 0.8).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, Math.max(1, R * 0.011), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---- loop -------------------------------------------------------------- */
  var raf = null;
  var last = 0;
  var visible = true;

  function tick(t) {
    if (!visible || document.hidden) {
      raf = requestAnimationFrame(tick);
      return;
    }
    // time-based motion is already frame-rate independent
    draw(t);
    last = t;
    raf = requestAnimationFrame(tick);
  }

  if (reducedMotion) {
    draw(0);
    window.addEventListener('resize', function () { resize(); draw(0); });
  } else {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        last = 0;
      }, { rootMargin: '120px' }).observe(canvas);
    }
    raf = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', function () { last = 0; });

  window.addEventListener('pagehide', function () {
    if (raf) cancelAnimationFrame(raf);
  });
})();
