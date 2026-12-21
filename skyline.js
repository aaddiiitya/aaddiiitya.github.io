/* Isometric "data city": towers behave like the bars of a chart. Pure canvas, no assets. */
(() => {
  const canvas = document.getElementById('skyline');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const N = 7;
  // [top, lit side, shaded side]: neutrals with a single navy accent
  const PALETTES = {
    white:  ['#ffffff', '#eaecf0', '#d9dde4'],
    mist:   ['#e6e9ee', '#d3d9e2', '#bfc7d3'],
    slate:  ['#aab5c6', '#94a1b5', '#7e8ca3'],
    navy:   ['#38577f', '#294870', '#1e3a5f'],
    ground: ['#eef0f2', '#e2e5ea', '#d3d7de'],
  };

  const rand = (a, b) => {
    const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return v - Math.floor(v);
  };

  const towers = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = i - (N - 1) / 2;
      const z = j - (N - 1) / 2;
      const r = rand(i, j);
      const trend = (i + (N - 1 - j)) / (2 * (N - 1)); // rises toward the right: growth
      const h = 0.25 + trend * trend * 3.4 + r * 0.9;
      const pick = rand(j + 3, i + 9);
      const color = pick > 0.9 ? 'navy' : pick > 0.72 ? 'slate' : pick > 0.42 ? 'mist' : 'white';
      towers.push({ x, z, h, color, delay: (i + j) * 55 + r * 120, cur: reduced ? h : 0, vel: 0 });
    }
  }
  towers.forEach(t => { if (t.x === 3 && t.z === -3) { t.h = 5.2; t.color = 'navy'; if (reduced) t.cur = t.h; } });

  let w = 0, h = 0, unit = 40;
  const pointer = { x: -1e4, y: -1e4, nx: 0 };
  let theta = Math.PI / 4, start = 0, visible = true, raf = 0, last = 0;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    unit = Math.min(w / (N * 1.55), h / 9.1);
    if (reduced) draw();
  }

  const project = (x, y, z, c, s) => {
    const rx = x * c - z * s;
    const rz = x * s + z * c;
    return [w / 2 + rx * unit, h - unit * 3.35 + rz * unit * 0.52 - y * unit * 0.92];
  };

  function poly(points, fill) {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function box(cx, cz, half, y0, y1, color, c, s, windows) {
    const [top, light, dark] = PALETTES[color];
    const corners = [[-half, -half], [half, -half], [half, half], [-half, half]].map(([dx, dz]) => [cx + dx, cz + dz]);
    const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    normals.forEach(([nx, nz], k) => {
      if (nx * s + nz * c <= 0.001) return; // face points away
      const [ax, az] = corners[k];
      const [bx, bz] = corners[(k + 1) % 4];
      const screenRight = nx * c - nz * s > 0;
      poly([project(ax, y0, az, c, s), project(bx, y0, bz, c, s), project(bx, y1, bz, c, s), project(ax, y1, az, c, s)], screenRight ? dark : light);
      if (windows && y1 - y0 > 1) {
        const mix = t => [ax + (bx - ax) * t, az + (bz - az) * t];
        const [p, q] = [mix(0.22), mix(0.78)];
        ctx.beginPath();
        for (let y = y0 + 0.3; y < y1 - 0.25; y += 0.34) {
          const a = project(p[0], y, p[1], c, s);
          const b = project(q[0], y, q[1], c, s);
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
        }
        ctx.lineWidth = Math.max(0.75, unit * 0.03);
        ctx.strokeStyle = color === 'navy' ? 'rgb(255 255 255 / .28)' : 'rgb(30 58 95 / .14)';
        ctx.stroke();
      }
    });
    poly(corners.map(([x, z]) => project(x, y1, z, c, s)), top);
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const c = Math.cos(theta), s = Math.sin(theta);
    box(0, 0, N / 2 + 0.25, -0.45, 0, 'ground', c, s, false);
    towers
      .map(t => [t, t.x * s + t.z * c])
      .sort((a, b) => a[1] - b[1])
      .forEach(([t]) => box(t.x, t.z, 0.36, 0, Math.max(0.04, t.cur), t.color, c, s, true));
  }

  function frame(now) {
    raf = visible ? requestAnimationFrame(frame) : 0;
    if (!start) { start = now; last = now; }
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    const elapsed = now - start;
    const target = Math.PI / 4 + pointer.nx * 0.12 + Math.sin(now / 6500) * 0.03;
    theta += (target - theta) * Math.min(1, dt * 3);
    const c = Math.cos(theta), s = Math.sin(theta);
    for (const t of towers) {
      if (elapsed < t.delay) continue;
      const [sx, sy] = project(t.x, t.h * 0.6, t.z, c, s);
      const near = Math.max(0, 1 - Math.hypot(sx - pointer.x, sy - pointer.y) / (unit * 2.4));
      const goal = t.h + near * 0.65;
      // damped spring
      t.vel += ((goal - t.cur) * 90 - t.vel * 17) * dt;
      t.cur += t.vel * dt;
    }
    draw();
  }

  addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    pointer.x = e.clientX - r.left;
    pointer.y = e.clientY - r.top;
    pointer.nx = (e.clientX / innerWidth) * 2 - 1;
  }, { passive: true });

  new ResizeObserver(resize).observe(canvas);
  resize();

  if (!reduced) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }).observe(canvas);
  }
})();
