/* ==========================================================================
   BAYREUTH AI ASSOCIATION e.V.: FULL-BLEED KINETIC POSTER SCRIPT
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initKineticPosterGraph();
  initNavScrollSpy();
  initHomeMobileMenu();
  initSmoothAnchors();
});

// Calmer in-page scrolling for #links (Home / About our meetings / Contact).
// The browser's own smooth scroll is fast and its speed cannot be set.
function initSmoothAnchors() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let frame = null;

  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // easeInOutCubic

  function stop() {
    if (frame !== null) cancelAnimationFrame(frame);
    frame = null;
    root.style.scrollBehavior = '';
  }

  function scrollToY(targetY) {
    stop();
    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) return;
    // Longer distance -> a bit longer, but always between 0.4s and 0.8s
    const duration = Math.min(800, Math.max(400, Math.abs(distance) * 0.35));
    const start = performance.now();
    root.style.scrollBehavior = 'auto'; // avoid CSS smooth scroll fighting each step

    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      window.scrollTo(0, startY + distance * ease(t));
      if (t < 1) frame = requestAnimationFrame(step);
      else stop();
    };
    frame = requestAnimationFrame(step);
  }

  // Let the visitor take over by scrolling themselves
  ['wheel', 'touchstart', 'keydown'].forEach((type) => {
    window.addEventListener(type, () => { if (frame !== null) stop(); }, { passive: true });
  });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const id = link.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target || reduceMotion.matches) return;

    e.preventDefault();
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const maxY = root.scrollHeight - window.innerHeight;
    const y = Math.min(maxY, Math.max(0, target.getBoundingClientRect().top + window.scrollY - margin));
    scrollToY(y);
    history.pushState(null, '', '#' + id);
  });
}

// Mobile menu drawer on the homepage (matches subpage-nav.js)
function initHomeMobileMenu() {
  const header = document.getElementById('homeHeader');
  const btn = document.getElementById('homeMenuBtn');
  const nav = document.getElementById('mainNav');
  if (!header || !btn || !nav) return;

  const setOpen = (open) => {
    if (open) {
      // Right below the sticky top bar (same as on the subpages)
      document.documentElement.style.setProperty('--home-menu-top', header.getBoundingClientRect().bottom + 'px');
    }
    nav.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Close' : 'Menu';
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    setOpen(!nav.classList.contains('is-open'));
  });

  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) setOpen(false);
  });

  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target) && !header.contains(e.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      btn.focus();
    }
  });
}

// Highlight the nav entry of the section currently in view (Home / Meetings / Contact)
function initNavScrollSpy() {
  const nav = document.getElementById('mainNav');
  if (!nav) return;
  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const targets = links
    .map((a) => ({ a, el: document.querySelector(a.getAttribute('href')) }))
    .filter((t) => t.el);
  if (targets.length === 0) return;

  function update() {
    const line = window.innerHeight * 0.35;
    let current = targets[0];
    targets.forEach((t) => {
      if (t.el.getBoundingClientRect().top <= line) current = t;
    });
    // At the very bottom, the last section is the current one
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = targets[targets.length - 1];
    }
    links.forEach((a) => {
      const on = a === current.a;
      a.classList.toggle('is-current', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

function initKineticPosterGraph() {
  const hero = document.querySelector('.poster-hero');
  const stage = document.getElementById('graphStage');
  const canvas = document.getElementById('kineticGraph');
  if (!hero || !stage || !canvas) return;

  const ctx = canvas.getContext('2d');
  // Pixel ratio changes when the visitor zooms: read it again on every resize
  let dpr = 1;
  // Upper bound for the canvas backing store. Zooming out makes the canvas large in
  // CSS pixels; without a cap it would redraw tens of millions of pixels per frame
  const MAX_CANVAS_PIXELS = 4000000;

  let width = 0;
  let height = 0;
  let nodes = [];
  let edges = [];
  let pulses = [];
  let mouse = { x: 0, y: 0, nx: 0, ny: 0, active: false };
  let scrollProgress = 0;

  // Logo geometry, measured from the original Bayreuth AI Association logo
  // (pixel coords of the 494×406 source; hub at 230/236, mirrored around x = 230).
  const LOGO_CENTER_X = 230;
  const LOGO_BOX = { w: 402, h: 367, cy: 209.5 };
  let unit = 1;

  const BLEED_X = 48;
  const BLEED_Y = 64;

  function resize() {
    const rect = stage.getBoundingClientRect();
    const fullW = rect.width + BLEED_X * 2;
    const fullH = rect.height + BLEED_Y * 2;
    let ratio = Math.min(window.devicePixelRatio || 1, 2);
    ratio = Math.min(ratio, Math.sqrt(MAX_CANVAS_PIXELS / Math.max(fullW * fullH, 1)));
    // Nothing changed (e.g. a resize event while scrolling on mobile): keep the canvas
    if (rect.width === width && rect.height === height && ratio === dpr) return;

    width = rect.width;
    height = rect.height;
    dpr = ratio;
    canvas.width = Math.round(fullW * dpr);
    canvas.height = Math.round(fullH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, BLEED_X * dpr, BLEED_Y * dpr);
    buildRadialStructure();
  }

  // Zooming fires many resize events in a row: rebuild at most once per frame
  let resizeFrame = null;
  function scheduleResize() {
    if (resizeFrame !== null) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null;
      resize();
      wake();
    });
  }

  function buildRadialStructure() {
    nodes = [];
    edges = [];

    // Fit the logo's bounding box into the stage with enough breathing room for motion
    const narrow = window.innerWidth <= 820;
    const fitW = narrow ? 0.76 : 0.82;
    const fitH = narrow ? 0.74 : 0.78;
    // On wide screens the nav list sits left and the dates sidebar sits right:
    // keep the logo centred and clear of both
    const nav = document.getElementById('mainNav');
    const sidebar = document.getElementById('datesSidebar');
    const sideW = !narrow
      ? Math.max(nav ? nav.offsetWidth : 0, sidebar ? sidebar.offsetWidth : 0) + 32
      : 0;
    const availW = Math.max(width - 2 * sideW, width * 0.4);
    unit = Math.min((availW * fitW) / LOGO_BOX.w, (height * fitH) / LOGO_BOX.h);
    const cx = width * 0.5;
    const cy = height * 0.5;
    const map = (lx, ly) => ({
      x: cx + (lx - LOGO_CENTER_X) * unit,
      y: cy + (ly - LOGO_BOX.cy) * unit
    });

    const ids = {};
    function addNode(key, lx, ly, lr, type) {
      const p = map(lx, ly);
      ids[key] = nodes.length;
      nodes.push({ id: nodes.length, baseX: p.x, baseY: p.y, x: p.x, y: p.y, r: lr * unit, type });
    }
    function addEdge(a, b, extra = {}) {
      edges.push({ from: ids[a], to: ids[b], ...extra });
    }

    // Spine (shared by both halves)
    addNode('hub', 230, 236, 33, 'hub');
    addNode('J', 230, 143, 10.5, 'mid');
    addNode('T', 230, 46, 19.5, 'outer');
    addNode('B', 230, 373, 19.5, 'outer');
    addEdge('hub', 'J');
    addEdge('J', 'T');
    addEdge('hub', 'B');

    // One half of the logo (right side); the left side is its mirror image
    const HALF = {
      nodes: [
        ['Y', 281, 76, 15.7, 'outer'],
        ['apex', 313, 114, 9.3, 'mid'],
        ['bl', 298, 156, 9.3, 'mid'],
        ['br', 341, 161, 9.3, 'mid'],
        ['jt', 327, 137, 0, 'joint'],
        ['O1', 371, 99, 18.7, 'outer'],
        ['c', 351, 194, 10.3, 'mid'],
        ['O2', 400, 170, 18.7, 'outer'],
        ['O3', 417, 232, 14.7, 'outer'],
        ['d', 303, 207, 10, 'mid'],
        ['e', 303, 234, 10.3, 'mid'],
        ['f', 360, 234, 10, 'mid'],
        ['g', 340, 269, 10, 'mid'],
        ['h', 301, 270, 9.3, 'mid'],
        ['k', 323, 291, 10, 'mid'],
        ['O4', 409, 305, 19.5, 'outer'],
        ['O5', 293, 318, 16, 'outer'],
        ['A1', 384, 260, 0, 'arrow'],
        ['A2', 362, 316, 0, 'arrow']
      ],
      edges: [
        ['J', 'Y'],
        ['hub', 'bl'], ['bl', 'apex'], ['bl', 'br'], ['apex', 'jt'], ['jt', 'br'], ['jt', 'O1'],
        ['br', 'c'], ['c', 'O2'], ['c', 'O3'],
        ['hub', 'd'], ['d', 'c'], ['c', 'f'],
        ['hub', 'e'], ['e', 'f'], ['f', 'O3'],
        ['f', 'g'], ['g', 'A1', true], ['g', 'O4'],
        ['hub', 'h'], ['h', 'g'], ['h', 'k'], ['k', 'A2', true],
        ['hub', 'O5']
      ]
    };

    const shared = new Set(['hub', 'J', 'T', 'B']);
    [1, -1].forEach((side) => {
      const key = (k) => (shared.has(k) ? k : `${k}${side > 0 ? 'R' : 'L'}`);
      HALF.nodes.forEach(([k, lx, ly, lr, type]) => {
        addNode(key(k), LOGO_CENTER_X + side * (lx - LOGO_CENTER_X), ly, lr, type);
      });
      HALF.edges.forEach(([a, b, arrow]) => addEdge(key(a), key(b), arrow ? { arrow: true } : {}));
    });
  }

  function triggerPulse(all = false) {
    const hubEdges = edges.filter((e) => e.from === 0);
    const startEdges = all
      ? hubEdges
      : hubEdges.length > 0 ? [hubEdges[Math.floor(Math.random() * hubEdges.length)]] : [];

    startEdges.forEach((e) => {
      pulses.push({
        from: e.from,
        to: e.to,
        t: 0,
        speed: 0.015 + Math.random() * 0.008,
        stage: 0
      });
    });
  }

  // Respect "reduce motion": no ambient pulses, no idle floating
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let isVisible = true;

  setInterval(() => {
    if (!document.hidden && isVisible && !reduceMotion.matches) triggerPulse(false);
  }, 1500);

  // Only a real mouse makes the logo lean towards the cursor. Touch screens also
  // report a "mouse" position after every tap; the logo would keep leaning there
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const rect = stage.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.nx = (mouse.x / (width || 1) - 0.5) * 2;
    mouse.ny = (mouse.y / (height || 1) - 0.5) * 2;
    mouse.active = true;
  });

  hero.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse') mouse.active = false;
  });

  hero.addEventListener('click', (e) => {
    if (e.target.closest('a, button')) return;
    if (drag.moved) {
      drag.moved = false;
      return;
    }
    triggerPulse(true);
  });

  window.addEventListener('scroll', () => {
    scrollProgress = Math.min(Math.max(window.scrollY / (height || 1), 0), 1);
  }, { passive: true });

  let time = 0;
  let frame = null;
  let smoothNx = 0;
  let smoothNy = 0;

  // Elastic drag state (rubber-band pull + spring return)
  const drag = {
    active: false,
    moved: false,
    touch: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0
  };

  function isOverLogo(px, py) {
    const cx = width * 0.5 + drag.x;
    const cy = height * 0.5 + drag.y;
    const rx = LOGO_BOX.w * 0.52 * unit;
    const ry = LOGO_BOX.h * 0.52 * unit;
    if (rx <= 0 || ry <= 0) return false;
    const nx = (px - cx) / rx;
    const ny = (py - cy) / ry;
    return nx * nx + ny * ny <= 1.15;
  }

  hero.addEventListener('pointerdown', (e) => {
    if (e.target.closest('a, button, nav, aside')) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (!isOverLogo(px, py)) return;

    drag.active = true;
    drag.moved = false;
    drag.touch = e.pointerType !== 'mouse';
    drag.pointerId = e.pointerId;
    drag.startX = px;
    drag.startY = py;
    if (e.pointerType === 'mouse') {
      e.preventDefault();
    }
    document.body.classList.add('is-dragging-logo');
    if (hero.setPointerCapture) {
      try { hero.setPointerCapture(e.pointerId); } catch (_) {}
    }
  });

  hero.addEventListener('pointermove', (e) => {
    if (!drag.active || e.pointerId !== drag.pointerId) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const rawX = px - drag.startX;
    const rawY = py - drag.startY;
    if (Math.hypot(rawX, rawY) > 5) drag.moved = true;

    // Gentle rubber-band pull; with a finger only about half as far
    const reach = drag.touch ? 0.5 : 1;
    const maxPullX = Math.min(width * 0.06, 34) * reach;
    const maxPullY = Math.min(height * 0.06, 30) * reach;
    drag.targetX = maxPullX * Math.tanh(rawX / (maxPullX * 2.2));
    drag.targetY = maxPullY * Math.tanh(rawY / (maxPullY * 2.2));
  });

  function releaseDrag(e) {
    if (!drag.active) return;
    if (e && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
    const wasMoved = drag.moved;
    drag.active = false;
    drag.pointerId = null;
    drag.targetX = 0;
    drag.targetY = 0;
    document.body.classList.remove('is-dragging-logo');
    if (wasMoved) {
      triggerPulse(true);
    }
  }

  hero.addEventListener('pointerup', releaseDrag);
  // Cancelled = the browser took over, e.g. a finger swiping up to scroll the page:
  // let the logo spring back, but without the pulse a real drag gets
  hero.addEventListener('pointercancel', (e) => {
    drag.moved = false;
    releaseDrag(e);
  });

  // One physics step = 1/60 s, whatever the screen's refresh rate.
  // Returns how far the nodes still moved, so the loop can stop once all is still.
  function step() {
    const still = reduceMotion.matches;
    if (!still) time += 0.009;

    const mouseOn = mouse.active && !still;
    smoothNx += ((mouseOn ? mouse.nx : 0) - smoothNx) * 0.05;
    smoothNy += ((mouseOn ? mouse.ny : 0) - smoothNy) * 0.05;

    // Subtle spring physics for logo drag & calm snap-back
    const stiffness = drag.active ? 0.2 : 0.12;
    const damping = drag.active ? 0.65 : 0.72;
    drag.vx = (drag.vx + (drag.targetX - drag.x) * stiffness) * damping;
    drag.vy = (drag.vy + (drag.targetY - drag.y) * stiffness) * damping;
    drag.x += drag.vx;
    drag.y += drag.vy;

    const cx = width * 0.5;
    const cy = height * 0.5;
    const scrollScale = 1 + scrollProgress * 0.22;
    let moved = Math.abs(drag.vx) + Math.abs(drag.vy) + Math.abs(smoothNx) + Math.abs(smoothNy);

    // Update node positions with gentle breathing, parallax, drag & cursor attraction
    nodes.forEach((n) => {
      const dx0 = (n.baseX - cx) * scrollScale;
      const dy0 = (n.baseY - cy) * scrollScale;

      const rot = Math.sin(time * 0.45) * 0.015 + drag.x * 0.0004;
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const dragWeight = n.type === 'hub' ? 1 : n.type === 'mid' ? 0.94 : 0.88;
      let tx = cx + drag.x * dragWeight + dx0 * cosR - dy0 * sinR;
      let ty = cy + drag.y * dragWeight + dx0 * sinR + dy0 * cosR;

      // Subtle parallax: outer nodes move slightly more, a hint of depth
      const depth = n.type === 'hub' ? 7 : n.type === 'mid' ? 10 : 14;
      tx += smoothNx * depth;
      ty += smoothNy * depth;

      // Organic micro-float
      if (n.type !== 'hub' && !still) {
        tx += Math.cos(time * 1.4 + n.id) * 2.2;
        ty += Math.sin(time * 1.1 + n.id * 0.7) * 2.2;
      }

      // Magnetic cursor pull (paused while dragging so pull feels crisp)
      if (mouseOn && !drag.active && n.type !== 'hub') {
        const mdx = mouse.x - tx;
        const mdy = mouse.y - ty;
        const dist = Math.hypot(mdx, mdy);
        if (dist < 150) {
          const force = (1 - dist / 150) * 11;
          tx += (mdx / (dist || 1)) * force;
          ty += (mdy / (dist || 1)) * force;
        }
      }

      const ease = n.type === 'hub' ? 0.22 : n.type === 'mid' ? 0.15 : 0.11;
      const ddx = (tx - n.x) * ease;
      const ddy = (ty - n.y) * ease;
      n.x += ddx;
      n.y += ddy;
      moved = Math.max(moved, Math.abs(ddx) + Math.abs(ddy));
    });

    // Advance pulses; a pulse reaching a node spawns pulses along its outgoing edges
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.t += p.speed;
      if (p.t < 1) continue;
      if (p.stage === 0) {
        edges
          .filter((e) => e.from === p.to)
          .forEach((nextEdge) => {
            pulses.push({
              from: nextEdge.from,
              to: nextEdge.to,
              t: 0,
              speed: 0.018 + Math.random() * 0.01,
              stage: 1
            });
          });
      }
      pulses.splice(i, 1);
    }

    return moved;
  }

  function draw() {
    ctx.clearRect(-BLEED_X, -BLEED_Y, width + BLEED_X * 2, height + BLEED_Y * 2);
    const scrollScale = 1 + scrollProgress * 0.22;

    ctx.save();

    // Draw edges as solid strokes like the logo
    const stroke = Math.max(5.6 * unit * scrollScale, 2);
    ctx.strokeStyle = '#00875A';
    ctx.fillStyle = '#00875A';
    ctx.lineWidth = stroke;
    ctx.lineCap = 'round';
    edges.forEach((edge) => {
      const a = nodes[edge.from];
      const b = nodes[edge.to];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const head = edge.arrow ? 13 * unit * scrollScale : 0;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x - Math.cos(ang) * head * 0.8, b.y - Math.sin(ang) * head * 0.8);
      ctx.stroke();

      if (edge.arrow) {
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x - head * Math.cos(ang - 0.45), b.y - head * Math.sin(ang - 0.45));
        ctx.lineTo(b.x - head * Math.cos(ang + 0.45), b.y - head * Math.sin(ang + 0.45));
        ctx.closePath();
        ctx.fill();
      }
    });

    // Draw pulses
    ctx.fillStyle = '#F4F2EC';
    pulses.forEach((p) => {
      const a = nodes[p.from];
      const b = nodes[p.to];
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t, Math.max(stroke * 0.32, 1.5), 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw nodes
    ctx.fillStyle = '#00875A';
    nodes.forEach((n) => {
      if (n.type === 'arrow' || n.type === 'joint') return;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * scrollScale, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  // Frame pacing. Physics always runs in 1/60 s steps (so 120 Hz screens do not
  // run the animation twice as fast and twice as expensive). The logo is redrawn
  // at most 60 times a second while the visitor interacts with it, and 30 times
  // a second while it just floats on its own. With "reduce motion" the loop
  // stops as soon as everything has settled.
  const STEP_MS = 1000 / 60;
  let lastTime = 0;
  let pending = 0;

  function animate(now) {
    frame = null;
    // First frame after a pause: draw right away
    const firstFrame = !lastTime;
    if (firstFrame) {
      lastTime = now;
      pending = STEP_MS;
    }
    pending += Math.min(now - lastTime, 100); // after a pause, do not catch up for seconds
    lastTime = now;

    const interacting = mouse.active || drag.active;
    const minGap = interacting ? STEP_MS : STEP_MS * 2;
    let keepGoing = true;

    if (firstFrame || pending >= minGap - 1) {
      const steps = Math.max(1, Math.floor((pending + 1) / STEP_MS));
      pending = Math.max(0, pending - steps * STEP_MS);
      let moved = 0;
      for (let i = 0; i < steps; i++) moved = step();
      draw();
      if (reduceMotion.matches && !drag.active && pulses.length === 0 && moved < 0.05) {
        keepGoing = false;
      }
    }

    if (keepGoing && isVisible) frame = requestAnimationFrame(animate);
    else lastTime = 0;
  }

  // Start the loop again (after it stopped for "reduce motion" or off screen)
  function wake() {
    if (frame === null && isVisible) frame = requestAnimationFrame(animate);
  }

  ['pointerdown', 'pointermove', 'click'].forEach((type) => {
    hero.addEventListener(type, wake, { passive: true });
  });
  window.addEventListener('scroll', wake, { passive: true });
  reduceMotion.addEventListener('change', wake);

  // Only draw while the graph is on screen. Saves CPU/battery further down the page
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      isVisible = entries[0].isIntersecting;
      wake();
    }).observe(stage);
  }

  window.addEventListener('resize', scheduleResize);
  resize();
  if (!reduceMotion.matches) triggerPulse(true);
  wake();
}
