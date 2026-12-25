/* The route is anchored to the artwork's original 1536 × 1024 frame.
   The globe and the canvas share the same frame on both pages. */
(() => {
  const hero = document.querySelector(".hero-premium, .aire-flight");
  if (!hero) return;
  const canvas = hero.querySelector("#flight");
  const control = hero.querySelector(".cinema-control");
  if (!canvas || !control) return;
  const contact = document.querySelector(".floating-contact");
  const ctx = canvas.getContext("2d");
  let visible = true;
  let paused = false;
  let elapsed = 0;
  let frame = 0;
  let previous = 0;

  // Avoid covering the primary links, the pause control or the contact form.
  if ("IntersectionObserver" in window) {
    const blocked = new Set([hero]);
    const watch = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) blocked.add(entry.target);
        else blocked.delete(entry.target);
      }
      if (contact) contact.hidden = blocked.size > 0;
      visible = blocked.has(hero);
      if (ctx) refresh();
    });
    // Keep the service scenes in motion only while the visitor can see them.
    const photos = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        target.toggleAttribute("data-motion-away", !isIntersecting);
      }
    });
    document.querySelectorAll(".service-art img").forEach(img => photos.observe(img));
    if (contact) contact.hidden = true;
    for (const section of [hero, document.querySelector("#servicos-italianos"), document.querySelector("#contato"), document.querySelector(".site-footer")]) {
      if (section) watch.observe(section);
    }
  }
  if (!ctx) return;

  const tau = Math.PI * 2;
  const from = [597, 836];
  const to = [1153, 608];
  const bend = [829, 380];
  const route = new Path2D();
  route.moveTo(...from);
  route.quadraticCurveTo(...bend, ...to);
  const point = (a, b, c, t) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c;

  function beacon(x, y, pulse) {
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 31);
    glow.addColorStop(0, "#fffad8");
    glow.addColorStop(.32, "#ffc451a1");
    glow.addColorStop(1, "#ffb62d00");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 32, y - 32, 64, 64);
    ctx.strokeStyle = "#fff3ca";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, 11 + 2 * pulse, 0, tau);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, tau);
    ctx.fillStyle = "#fffefa";
    ctx.fill();
  }

  // Project a small aircraft with banked wings, fin and stabilizers into
  // the tangent frame of its flight path. Coordinates are forward, span, up.
  function aircraft(t) {
    const [x, y] = from.map((value, axis) => point(value, bend[axis], to[axis], t));
    const [dx, dy] = from.map((value, axis) => (1 - t) * (bend[axis] - value) + t * (to[axis] - bend[axis]));
    const altitude = Math.sin(Math.PI * t);
    const bank = .48 + .42 * Math.sin(tau * t);
    const size = .58 + altitude * .72;
    const project = ([u, v, w]) => {
      const z = v * Math.sin(bank) + w * Math.cos(bank);
      const scale = 270 / (270 - z);
      return [u * scale, (v * Math.cos(bank) - w * Math.sin(bank)) * scale];
    };
    function surface(points, color) {
      ctx.beginPath();
      points.forEach((p, i) => {
        const [a, b] = project(p);
        if (i) ctx.lineTo(a, b);
        else ctx.moveTo(a, b);
      });
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = "#6d421e";
      ctx.lineWidth = .65;
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.scale(size, size);
    ctx.globalAlpha = Math.min(1, t * 12, (1 - t) * 12);
    ctx.shadowColor = "#2b180f99";
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 4;
    for (const side of [-1, 1]) {
      surface([[12, 0, 0], [-11, side * 34, 4], [-16, side * 35, 5], [-6, side * 8, 1], [-9, 0, 0]],
        side < 0 ? "#fff4cd" : "#cf9545");
      surface([[-22, 0, 0], [-32, side * 13, 2], [-36, side * 13, 3], [-32, 0, 0]], "#e3b269");
    }
    ctx.shadowOffsetY = ctx.shadowBlur = 0;
    const metal = ctx.createLinearGradient(0, -5, 0, 5);
    metal.addColorStop(0, "#ffc877");
    metal.addColorStop(.38, "#fffff6");
    metal.addColorStop(1, "#b67b38");
    ctx.fillStyle = metal;
    ctx.beginPath();
    ctx.moveTo(-35, 0);
    ctx.bezierCurveTo(-27, -5, 14, -6, 25, -4);
    ctx.bezierCurveTo(41, 0, 41, 1, 25, 4);
    ctx.bezierCurveTo(6, 6, -27, 5, -35, 0);
    ctx.fill();
    ctx.stroke();
    surface([[-20, 0, 3], [-34, 0, 16], [-37, 0, 16], [-33, 0, 2]], "#bf873f");
    ctx.restore();
  }

  function draw() {
    const t = (.32 + elapsed / 12500) % 1;
    ctx.clearRect(540, 440, 670, 455);
    ctx.save();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#ffeabecc";
    ctx.shadowColor = "#ffe39b";
    ctx.shadowBlur = 6;
    ctx.setLineDash([5, 8]);
    ctx.stroke(route);
    ctx.restore();
    const pulse = Math.sin(elapsed / 520);
    beacon(...from, pulse);
    beacon(...to, -pulse);
    aircraft(t);
  }

  function tick(now) {
    if (now - previous >= 1000 / 30) {
      elapsed += Math.min(now - previous, 80);
      previous = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    control.hidden = false;
    const running = visible && !document.hidden && !paused;
    hero.classList.toggle("flight-running", running);
    if (running) {
      previous = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function resize() {
    const width = Math.min(1536, Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)));
    if (!width) return;
    canvas.width = width;
    canvas.height = Math.round(width * 2 / 3);
    ctx.setTransform(width / 1536, 0, 0, canvas.height / 1024, 0, 0);
    draw();
  }

  control.addEventListener("click", () => {
    paused = !paused;
    document.documentElement.toggleAttribute("data-motion-paused", paused);
    control.classList.toggle("paused", paused);
    control.setAttribute("aria-label", paused ? "Retomar animação" : "Pausar animação");
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  canvas.hidden = false;
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener("resize", resize);
  refresh();
})();
