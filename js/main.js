// Kinetic 3D Portfolio Motion Engine:
// 1. Interactive Fluid Silk Ribbon Canvas (Hero + Dark Contact Finale)
// 2. Freestanding Cutout Avatar Sub-Pixel Eye-Tracking + Multi-Plane 3D Parallax
// 3. Scroll-Velocity-Boosted Seamless 3D Brand Identity Marquee
// 4. Live Scroll-Drawn Process Beam & Experience Timeline Spine + Scroll Scrub Depth
// 5. Magnetic Floating Cursor Pill ("VIEW CASE STUDY" / "INSPECT") + 3D Specular Card Tilt
(() => {
  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;

  /* ---------- 0. Circular View-Transition Light / Dark Theme Controller ---------- */
  function initThemeToggle() {
    const root = document.documentElement;
    const toggles = $$('[data-theme-toggle]');
    const mqlDark = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    let activeTransition = null;
    let transitionSeq = 0;

    function getTheme() {
      return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    }

    function syncUI(theme) {
      const isDark = theme === 'dark';
      toggles.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(isDark));
        btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
        btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      });
    }

    function applyTheme(theme, persist) {
      root.setAttribute('data-theme', theme);
      syncUI(theme);
      if (persist) {
        try { localStorage.setItem('ra-theme', theme); } catch {}
      }
    }

    syncUI(getTheme());

    function toggleWithReveal(btn) {
      const next = getTheme() === 'dark' ? 'light' : 'dark';
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      // Unsupported browser or reduced motion: switch immediately
      if (prefersReduced || typeof document.startViewTransition !== 'function') {
        applyTheme(next, true);
        return;
      }

      // Compute exact center of clicked button (works across all sizes & scroll positions)
      const rect = btn.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      // Rapid-click guard: finish any in-flight transition cleanly before starting the next
      if (activeTransition) {
        try { activeTransition.skipTransition(); } catch {}
        activeTransition = null;
      }

      const seq = ++transitionSeq;
      root.classList.add('theme-transitioning');

      let transition;
      try {
        transition = document.startViewTransition(() => {
          applyTheme(next, true);
        });
      } catch {
        root.classList.remove('theme-transitioning');
        applyTheme(next, true);
        return;
      }

      activeTransition = transition;

      transition.ready
        .then(() => {
          if (seq !== transitionSeq) return;
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 700,
              easing: 'ease-in-out',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {});

      transition.finished
        .finally(() => {
          if (seq === transitionSeq) {
            root.classList.remove('theme-transitioning');
            activeTransition = null;
          }
        });
    }

    toggles.forEach((btn) => {
      btn.addEventListener('click', () => toggleWithReveal(btn));
    });

    // Follow OS theme changes only if user has not saved a manual choice
    if (mqlDark && typeof mqlDark.addEventListener === 'function') {
      mqlDark.addEventListener('change', (e) => {
        try {
          const saved = localStorage.getItem('ra-theme');
          if (saved !== 'dark' && saved !== 'light') {
            applyTheme(e.matches ? 'dark' : 'light', false);
          }
        } catch {}
      });
    }

    // Keep theme synchronized across tabs/pages if changed in another tab
    window.addEventListener('storage', (e) => {
      if (e.key === 'ra-theme' && (e.newValue === 'dark' || e.newValue === 'light')) {
        applyTheme(e.newValue, false);
      }
    });
  }
  initThemeToggle();

  /* ---------- 0B. Lazy Intro Video Facade (loads youtube-nocookie iframe only on click) ---------- */
  function initIntroVideo() {
    $$('[data-yt-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const shell = btn.closest('[data-yt-id]');
        if (!shell) return;
        const vid = shell.getAttribute('data-yt-id');
        const title = shell.getAttribute('data-yt-title') || 'Introduction Video';
        const iframe = document.createElement('iframe');
        iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(vid)}?autoplay=1&rel=0`;
        iframe.title = title;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allowFullscreen = true;
        shell.innerHTML = '';
        shell.appendChild(iframe);
      }, { once: true });
    });
  }
  initIntroVideo();

  /* ---------- 1. Interactive Fluid Silk Ribbon Canvas (Hero & Contact) ---------- */
  function initFluidRibbon(canvasId, sectionId, alwaysDark) {
    const cv = $(canvasId);
    const sec = $(sectionId);
    if (!cv || !sec || reducedMotion) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    function resize() {
      const r = sec.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const pts = [];
    let head = null;
    let tgt = null;
    let lastMove = -1e9;
    let phase = alwaysDark ? 2.4 : 0.4;

    if (!isTouch) {
      sec.addEventListener('pointermove', (e) => {
        const r = sec.getBoundingClientRect();
        tgt = [e.clientX - r.left, e.clientY - r.top];
        lastMove = performance.now();
      }, { passive: true });
    }

    function step(now) {
      requestAnimationFrame(step);
      if (document.hidden) return;
      const r = sec.getBoundingClientRect();
      if (r.bottom < -80 || r.top > window.innerHeight + 80 || r.width < 10) return;

      const isDark = alwaysDark || document.documentElement.getAttribute('data-theme') === 'dark';

      let goal = tgt;
      if (!goal || now - lastMove > 2600) {
        phase += 0.014;
        goal = [
          W * (0.52 + 0.30 * Math.sin(phase * 0.72) + 0.08 * Math.cos(phase * 1.6)),
          H * (0.48 + 0.16 * Math.sin(phase * 1.1 + 1.1)),
        ];
      }
      if (!head) head = goal.slice();
      head[0] = lerp(head[0], goal[0], 0.14);
      head[1] = lerp(head[1], goal[1], 0.14);

      const last = pts[pts.length - 1];
      if (!last || Math.hypot(head[0] - last.x, head[1] - last.y) > 4) {
        pts.push({ x: head[0], y: head[1], t: now });
      }
      while (pts.length > 36) pts.shift();
      while (pts.length > 1 && now - pts[0].t > 1400) pts.shift();

      ctx.clearRect(0, 0, W, H);
      if (pts.length < 2) return;

      const baseR = Math.min(W, H) * (isDark ? 0.16 : 0.14);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft multi-pass pearlescent silk trail
      for (let i = 1; i < pts.length; i++) {
        const u = i / pts.length;
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const age = clamp(1 - (now - p1.t) / 1400, 0, 1);
        const radius = baseR * (0.28 + 0.72 * u) * age;
        if (radius < 2) continue;

        const hueShift = (now * 0.015 + u * 85) % 360;
        const grad = ctx.createRadialGradient(p1.x, p1.y, 0, p1.x, p1.y, radius);
        if (isDark) {
          grad.addColorStop(0, `hsla(${(265 + hueShift * 0.25) % 360}, 85%, 64%, ${(0.18 * u * age).toFixed(3)})`);
          grad.addColorStop(0.55, `hsla(${(335 + hueShift * 0.2) % 360}, 82%, 58%, ${(0.08 * u * age).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(13, 13, 16, 0)');
        } else {
          grad.addColorStop(0, `hsla(${(252 + Math.sin(now * 0.0005 + u * 3) * 45) % 360}, 82%, 66%, ${(0.14 * u * age).toFixed(3)})`);
          grad.addColorStop(0.5, `hsla(${(322 + Math.cos(now * 0.0004 + u * 2) * 35) % 360}, 80%, 68%, ${(0.07 * u * age).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(246, 245, 241, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    requestAnimationFrame(step);
  }
  initFluidRibbon('#hero-fluid', '#top', false);
  initFluidRibbon('#contact-fluid', '#contact', true);

  /* ---------- 2. Freestanding Avatar Eye-Tracking + Multi-Plane Parallax ---------- */
  function initAvatarEyeTracking() {
    const img = $('#hero-avatar-img');
    const canvas = $('#avatar-eyes-canvas');
    const figure = $('#avatar-freestanding');
    const watermark = $('#hero-watermark');
    if (!img || !canvas || reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Exact sub-pixel verified eye geometry on waving avatar-hero-cutout.png (1199 x 1312)
    // Gentle, natural, warm gaze range + organic periodic blinking
    const NAT_W = 1199;
    const NAT_H = 1312;
    const EYES = [
      { cx: 602.0, cy: 138.0, irisR: 12.5, sclRx: 18.0, sclRy: 10.5, angle: 0.32, maxX: 3.2, maxY: 1.6 },
      { cx: 667.0, cy: 162.5, irisR: 13.0, sclRx: 18.5, sclRy: 10.8, angle: 0.35, maxX: 3.4, maxY: 1.7 },
    ];
    const rimGlow = $('#hero-rim-glow');

    // Natural hand-wave trigger: waves hi once after landing, and again on hover or tap
    let waveTimer = null;
    function triggerWave() {
      if (!figure || figure.classList.contains('is-waving')) return;
      figure.classList.add('is-waving');
      clearTimeout(waveTimer);
      waveTimer = setTimeout(() => figure.classList.remove('is-waving'), 1620);
    }
    if (figure) {
      setTimeout(triggerWave, 650);
      figure.addEventListener('pointerenter', triggerWave);
      figure.addEventListener('click', triggerWave);
    }

    let sprites = null;
    function buildIrisSprites() {
      if (!img.complete || !img.naturalWidth) return;
      const tmp = document.createElement('canvas');
      tmp.width = NAT_W;
      tmp.height = NAT_H;
      const tctx = tmp.getContext('2d');
      tctx.drawImage(img, 0, 0, NAT_W, NAT_H);

      sprites = EYES.map((e) => {
        const size = Math.ceil(e.irisR * 2 + 6);
        const half = size / 2;
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const cctx = c.getContext('2d');
        cctx.drawImage(tmp, e.cx - half, e.cy - half, size, size, 0, 0, size, size);
        cctx.globalCompositeOperation = 'destination-in';
        const g = cctx.createRadialGradient(half, half, e.irisR * 0.72, half, half, e.irisR + 1.5);
        g.addColorStop(0, 'rgba(0,0,0,1)');
        g.addColorStop(0.86, 'rgba(0,0,0,0.98)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        cctx.fillStyle = g;
        cctx.fillRect(0, 0, size, size);
        cctx.globalCompositeOperation = 'source-over';
        return { canvas: c, half };
      });
    }

    let cw = 0;
    let ch = 0;
    function syncCanvasSize() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      cw = w;
      ch = h;
    }

    let tgtNX = 0;
    let tgtNY = 0;
    let curNX = 0;
    let curNY = 0;
    let active = false;
    let figRX = 0;
    let figRY = 0;
    let tgtFigRX = 0;
    let tgtFigRY = 0;
    let wmX = 0;
    let tgtWmX = 0;

    if (!isTouch) {
      window.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height || r.bottom < -40 || r.top > window.innerHeight + 40) return;

        const faceX = r.left + r.width * 0.530;
        const faceY = r.top + r.height * 0.114;
        const dx = e.clientX - faceX;
        const dy = e.clientY - faceY;
        const dist = Math.hypot(dx, dy);
        const reach = Math.max(200, Math.min(window.innerWidth * 0.34, 400));
        const mag = clamp(dist / reach, 0, 1);
        const ang = Math.atan2(dy, dx);
        tgtNX = Math.cos(ang) * mag;
        tgtNY = Math.sin(ang) * mag;
        active = true;

        const nx = (e.clientX / window.innerWidth - 0.5) * 2;
        const ny = (e.clientY / window.innerHeight - 0.5) * 2;
        tgtFigRY = nx * 10.5;
        tgtFigRX = -ny * 6.0;
        tgtWmX = -nx * 44;
      }, { passive: true });

      document.addEventListener('pointerleave', () => {
        tgtNX = 0;
        tgtNY = 0;
        tgtFigRX = 0;
        tgtFigRY = 0;
        tgtWmX = 0;
        active = false;
      });
    }

    function renderEyes(now) {
      requestAnimationFrame(renderEyes);
      if (document.hidden) return;
      if (!sprites) {
        buildIrisSprites();
        if (!sprites) return;
      }
      const r = canvas.getBoundingClientRect();
      if (!r.width || r.bottom < -60 || r.top > window.innerHeight + 60) return;

      syncCanvasSize();

      if (isTouch) {
        const t = now * 0.0009;
        tgtNX = Math.sin(t) * 0.55;
        tgtNY = Math.cos(t * 0.72) * 0.3;
      }

      curNX = lerp(curNX, tgtNX, active ? 0.19 : 0.1);
      curNY = lerp(curNY, tgtNY, active ? 0.19 : 0.1);
      figRX = lerp(figRX, tgtFigRX, 0.1);
      figRY = lerp(figRY, tgtFigRY, 0.1);
      wmX = lerp(wmX, tgtWmX, 0.08);

      // Sculptural 3D float + strong perspective tilt + dynamic rim backlight
      const breatheY = Math.sin(now * 0.0018) * 6;
      if (figure) {
        figure.style.transform = `perspective(1000px) translate3d(0, ${breatheY.toFixed(1)}px, 20px) rotateX(${figRX.toFixed(2)}deg) rotateY(${figRY.toFixed(2)}deg)`;
      }
      if (rimGlow) {
        rimGlow.style.transform = `translate3d(calc(-50% + ${(figRY * 2.2).toFixed(1)}px), calc(-50% + ${(-figRX * 2.2).toFixed(1)}px), 0)`;
      }
      if (watermark) {
        const sy = clamp(window.scrollY * 0.22, 0, 140);
        watermark.style.transform = `translate3d(calc(-50% + ${wmX.toFixed(1)}px), calc(-50% + ${sy.toFixed(1)}px), 0)`;
      }

      ctx.clearRect(0, 0, cw, ch);

      // Subtle organic blink every ~4.8s (160ms soft eyelid close/open)
      const blinkCycle = (now % 4800);
      const blinkAmt = blinkCycle < 160 ? Math.sin((blinkCycle / 160) * Math.PI) : 0;

      const mag = Math.hypot(curNX, curNY);
      if (mag < 0.025 && blinkAmt < 0.02) return;

      // Keep opacity soft & natural so eyelids and eye warmth stay 100% authentic
      const alpha = Math.max(clamp(mag / 0.22, 0, 0.88), blinkAmt);
      const sx = cw / NAT_W;
      const sy = ch / NAT_H;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.scale(sx, sy);

      EYES.forEach((e, idx) => {
        const sp = sprites[idx];
        const cos = Math.cos(e.angle);
        const sin = Math.sin(e.angle);
        const localX = clamp(curNX * cos + curNY * sin, -1, 1) * e.maxX;
        const localY = clamp(-curNX * sin + curNY * cos, -1, 1) * e.maxY;
        const offX = localX * cos - localY * sin;
        const offY = localX * sin + localY * cos;

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(e.cx, e.cy + 0.8, e.sclRx, e.sclRy, e.angle, 0, Math.PI * 2);
        ctx.clip();

        if (mag >= 0.025) {
          // Warm natural eye-white tone (never stark bright white)
          const sg = ctx.createRadialGradient(e.cx, e.cy + 2, 3, e.cx, e.cy + 1, e.sclRx * 1.1);
          sg.addColorStop(0, '#F7F1EC');
          sg.addColorStop(0.65, '#E9DDD5');
          sg.addColorStop(1, '#D4C1B6');
          ctx.fillStyle = sg;
          ctx.fillRect(e.cx - e.sclRx - 6, e.cy - e.sclRy - 6, (e.sclRx + 6) * 2, (e.sclRy + 6) * 2);

          ctx.drawImage(sp.canvas, e.cx + offX - sp.half, e.cy + offY - sp.half);

          // Generous natural upper-eyelid shadow so eyes stay warm and soft
          ctx.save();
          ctx.translate(e.cx, e.cy);
          ctx.rotate(e.angle);
          const lidGrad = ctx.createLinearGradient(0, -e.sclRy - 1, 0, -e.sclRy + 10);
          lidGrad.addColorStop(0, 'rgba(36, 20, 12, 0.42)');
          lidGrad.addColorStop(0.55, 'rgba(36, 20, 12, 0.14)');
          lidGrad.addColorStop(1, 'rgba(36, 20, 12, 0)');
          ctx.fillStyle = lidGrad;
          ctx.fillRect(-e.sclRx - 4, -e.sclRy - 2, (e.sclRx + 4) * 2, 13);
          ctx.restore();
        }

        // Smooth natural skin-toned upper eyelid blink sweep
        if (blinkAmt > 0.02) {
          ctx.save();
          ctx.translate(e.cx, e.cy);
          ctx.rotate(e.angle);
          const lidDrop = (e.sclRy * 2 + 4) * blinkAmt;
          ctx.fillStyle = '#EBB99A';
          ctx.fillRect(-e.sclRx - 4, -e.sclRy - 3, (e.sclRx + 4) * 2, lidDrop);
          ctx.fillStyle = '#2B1B14';
          ctx.fillRect(-e.sclRx - 4, -e.sclRy - 3 + lidDrop - 2.2, (e.sclRx + 4) * 2, 2.4);
          ctx.restore();
        }

        ctx.restore();
      });

      ctx.restore();
    }

    if (img.complete) buildIrisSprites();
    else img.addEventListener('load', buildIrisSprites, { once: true });
    requestAnimationFrame(renderEyes);
  }
  initAvatarEyeTracking();

  /* ---------- 2a. Interactive Process Workflow Companion ---------- */
  function initProcessCompanion() {
    const procStage = $('#process-stage');
    if (!procStage) return;
    const procTitle = $('#process-stage-title');
    const procDesc = $('#process-stage-desc');
    const PHASE_META = {
      discover: {
        title: 'Discover & Frame the Problem',
        desc: 'Understanding real user constraints, mapping journeys, and clarifying information architecture before sketching screens.',
      },
      design: {
        title: 'Craft Interfaces & Design Systems',
        desc: 'Translating user flows into scalable Figma components, responsive layouts, and interactive prototypes.',
      },
      ship: {
        title: 'Test, Refine & Hand Off Cleanly',
        desc: 'Validating usability edge cases and partnering closely with engineers so shipped products match design intent.',
      },
    };
    let userLockedPhase = false;
    function setProcessPhase(phase, fromUser = false) {
      if (!PHASE_META[phase]) return;
      if (fromUser) userLockedPhase = true;
      procStage.setAttribute('data-phase', phase);
      $$('.process-pose', procStage).forEach((el) => {
        el.classList.toggle('is-active', el.classList.contains(`p-${phase}`));
      });
      $$('[data-phase-btn]', procStage).forEach((btn) => {
        const active = btn.getAttribute('data-phase-btn') === phase;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', String(active));
      });
      $$('.process-card[data-process-phase]').forEach((card) => {
        card.classList.toggle('is-phase-active', card.getAttribute('data-process-phase') === phase);
      });
      if (procTitle) procTitle.textContent = PHASE_META[phase].title;
      if (procDesc) procDesc.textContent = PHASE_META[phase].desc;
    }
    $$('[data-phase-btn]', procStage).forEach((btn) => {
      btn.addEventListener('click', () => setProcessPhase(btn.getAttribute('data-phase-btn'), true));
    });
    $$('.process-card[data-process-phase]').forEach((card) => {
      const phase = card.getAttribute('data-process-phase');
      card.addEventListener('pointerenter', () => setProcessPhase(phase, true));
      card.addEventListener('focus', () => setProcessPhase(phase, true));
    });
    const procSec = $('#process');
    if (procSec) {
      window.addEventListener('scroll', () => {
        if (userLockedPhase) return;
        const r = procSec.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const progress = clamp((window.innerHeight * 0.55 - r.top) / Math.max(r.height, 300), 0, 1);
        if (progress < 0.36) setProcessPhase('discover');
        else if (progress < 0.72) setProcessPhase('design');
        else setProcessPhase('ship');
      }, { passive: true });
    }
  }
  initProcessCompanion();

  /* ---------- 2b. Cycling Hero Watermark (RUCHIKA <-> DESIGNER) ---------- */
  const wmWords = $$('#hero-watermark .wm-word');
  if (wmWords.length > 1 && !reducedMotion) {
    let wmIdx = 0;
    setInterval(() => {
      const prev = wmWords[wmIdx];
      wmIdx = (wmIdx + 1) % wmWords.length;
      const next = wmWords[wmIdx];
      prev.classList.remove('active');
      prev.classList.add('exit');
      next.classList.remove('exit');
      next.classList.add('active');
      setTimeout(() => prev.classList.remove('exit'), 900);
    }, 3200);
  }

  /* ---------- 3. Scroll-Velocity-Boosted Seamless Brand Identity Marquee ---------- */
  let scrollVel = 0;
  let lastSY = window.scrollY;
  const marqueeTrack = $('#brand-marquee-track');
  const marqueeView = $('#brand-marquee-viewport');
  if (marqueeTrack && marqueeView && !reducedMotion) {
    let offset = 0;
    let paused = false;
    marqueeView.addEventListener('pointerenter', () => { paused = true; });
    marqueeView.addEventListener('pointerleave', () => { paused = false; });

    function tickMarquee() {
      requestAnimationFrame(tickMarquee);
      if (document.hidden) return;
      const group = marqueeTrack.firstElementChild;
      if (!group) return;
      const halfW = group.offsetWidth;
      if (!halfW) return;
      if (!paused) {
        const boost = clamp(Math.abs(scrollVel) * 0.12, 0, 5.5);
        offset += 0.85 + boost;
        if (offset >= halfW) offset -= halfW;
        marqueeTrack.style.transform = `translate3d(${-offset.toFixed(2)}px, 0, 0)`;
      }
    }
    requestAnimationFrame(tickMarquee);
  }

  /* ---------- 4. Scroll Progress + Live Timelines + Continuous Parallax ---------- */
  const progressBar = $('#scroll-progress-bar');
  const processSec = $('#process');
  const processFill = $('#process-rail-fill');
  const expSec = $('#experience');
  const expFill = $('#exp-spine-fill');
  const parallaxItems = $$('[data-scroll-depth]');

  function tickScroll() {
    requestAnimationFrame(tickScroll);
    if (document.hidden) return;
    const sy = window.scrollY;
    scrollVel = lerp(scrollVel, sy - lastSY, 0.25);
    lastSY = sy;

    const maxH = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) {
      progressBar.style.transform = `scaleX(${maxH > 0 ? clamp(sy / maxH, 0, 1) : 0})`;
    }
    if (reducedMotion) return;

    const vh = window.innerHeight;

    // Live scroll-drawn horizontal progress beam in Design Process
    if (processSec && processFill) {
      const r = processSec.getBoundingClientRect();
      const p = clamp((vh * 0.78 - r.top) / Math.max(r.height * 0.75, 240), 0, 1);
      processFill.style.transform = `scaleX(${p.toFixed(3)})`;
    }

    // Live scroll-drawn vertical career spine in Experience
    if (expSec && expFill) {
      const r = expSec.getBoundingClientRect();
      const p = clamp((vh * 0.72 - r.top) / Math.max(r.height * 0.82, 300), 0, 1);
      expFill.style.transform = `scaleY(${p.toFixed(3)})`;
    }

    // Continuous smooth parallax drift on marked visual containers
    for (const el of parallaxItems) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) continue;
      const depth = Number(el.dataset.scrollDepth) || 22;
      const centerOffset = (r.top + r.height * 0.5 - vh * 0.5) / vh;
      const y = clamp(centerOffset * depth, -depth, depth);
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
    }

    // Subtle scroll-scrubbed editorial parallax on project card imagery
    for (const media of $$('.project-media')) {
      const r = media.getBoundingClientRect();
      if (r.bottom < -80 || r.top > vh + 80) continue;
      const imgEl = media.querySelector('img');
      if (!imgEl || media.closest('.project-card')?.classList.contains('is-tilting')) continue;
      const offset = clamp((r.top + r.height * 0.5 - vh * 0.5) / vh, -1, 1);
      imgEl.style.transform = `scale(1.06) translate3d(0, ${(offset * -12).toFixed(1)}px, 0)`;
    }
  }
  requestAnimationFrame(tickScroll);

  /* ---------- 5. Floating Magnetic Cursor Pill + 3D Tilt Cards ---------- */
  const cursorPill = $('#cursor-pill');
  if (cursorPill && !isTouch && !reducedMotion) {
    let px = -100;
    let py = -100;
    let tpx = -100;
    let tpy = -100;
    let visible = false;

    window.addEventListener('pointermove', (e) => {
      tpx = e.clientX + 18;
      tpy = e.clientY - 14;
      const target = e.target.closest('[data-cursor]');
      if (target) {
        cursorPill.textContent = target.getAttribute('data-cursor');
        if (!visible) {
          visible = true;
          cursorPill.classList.add('show');
        }
      } else if (visible) {
        visible = false;
        cursorPill.classList.remove('show');
      }
    }, { passive: true });

    (function tickPill() {
      px = lerp(px, tpx, 0.22);
      py = lerp(py, tpy, 0.22);
      cursorPill.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${visible ? 1 : 0.75})`;
      requestAnimationFrame(tickPill);
    })();
  }

  if (!isTouch && !reducedMotion) {
    $$('[data-tilt]').forEach((card) => {
      const maxDeg = Number(card.getAttribute('data-tilt')) || 5.5;
      let raf = null;
      let tx = 0;
      let ty = 0;
      let cx = 0;
      let cy = 0;
      let hovered = false;

      const animate = () => {
        cx = lerp(cx, tx, 0.15);
        cy = lerp(cy, ty, 0.15);
        const lift = hovered ? -7 : 0;
        card.style.transform = `perspective(1100px) translateY(${lift}px) rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg)`;
        if (Math.abs(cx - tx) > 0.03 || Math.abs(cy - ty) > 0.03 || hovered) {
          raf = requestAnimationFrame(animate);
        } else {
          card.style.transform = '';
          raf = null;
        }
      };

      card.addEventListener('pointerenter', () => {
        hovered = true;
        card.classList.add('is-tilting');
        if (!raf) raf = requestAnimationFrame(animate);
      });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const px = clamp((e.clientX - r.left) / r.width, 0, 1);
        const py = clamp((e.clientY - r.top) / r.height, 0, 1);
        ty = (px - 0.5) * maxDeg * 2;
        tx = (0.5 - py) * maxDeg * 2;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        hovered = false;
        tx = 0;
        ty = 0;
        card.classList.remove('is-tilting');
        if (!raf) raf = requestAnimationFrame(animate);
      });
    });

    $$('.btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.16;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.2;
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${(dy - 2.5).toFixed(1)}px, 0)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- 6. Kinetic Scroll-Triggered 3D Reveals ---------- */
  const reveals = $$('.reveal');
  if (reducedMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(
      (entries) => {
        let delay = 0;
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.transitionDelay = `${Math.min(delay, 260)}ms`;
            entry.target.classList.add('in');
            delay += 70;
          } else if (entry.boundingClientRect.top > window.innerHeight * 0.96) {
            entry.target.style.transitionDelay = '0ms';
            entry.target.classList.remove('in');
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -28px 0px' }
    );
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- 7. Toast, Quick View, Mobile Nav, Lightbox, Active Nav, Full-Card Click ---------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2400);
  }
  $$('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email');
      try {
        await navigator.clipboard.writeText(email);
        showToast(`Email copied: ${email}`);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  });

  const qvBtn = $('#qv-toggle');
  const qvDrawer = $('#qv-drawer');
  const qvClose = $('#qv-close');
  function setQuickView(open) {
    if (!qvDrawer || !qvBtn) return;
    qvDrawer.classList.toggle('open', open);
    qvDrawer.setAttribute('aria-hidden', String(!open));
    qvBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open && qvClose) qvClose.focus();
  }
  if (qvBtn && qvDrawer) {
    qvBtn.addEventListener('click', () => setQuickView(!qvDrawer.classList.contains('open')));
    if (qvClose) qvClose.addEventListener('click', () => setQuickView(false));
    qvDrawer.addEventListener('click', (e) => { if (e.target === qvDrawer) setQuickView(false); });
    $$('a', qvDrawer).forEach((a) => a.addEventListener('click', () => setQuickView(false)));
  }

  const menuBtn = $('#menu-toggle');
  const mobileNav = $('#mobile-nav');
  const menuClose = $('#mobile-nav-close');
  function setMobileNav(open) {
    if (!mobileNav || !menuBtn) return;
    mobileNav.classList.toggle('open', open);
    mobileNav.setAttribute('aria-hidden', String(!open));
    menuBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', () => setMobileNav(true));
    if (menuClose) menuClose.addEventListener('click', () => setMobileNav(false));
    mobileNav.addEventListener('click', (e) => { if (e.target === mobileNav) setMobileNav(false); });
    $$('a', mobileNav).forEach((a) => a.addEventListener('click', () => setMobileNav(false)));
  }

  const lightbox = $('#lightbox');
  const lbImg = $('#lightbox-img');
  const lbCap = $('#lightbox-caption');
  const lbClose = $('#lightbox-close');
  function openLightbox(src, alt, caption) {
    if (!lightbox || !lbImg) return;
    lbImg.removeAttribute('width');
    lbImg.removeAttribute('height');
    lbImg.src = src;
    lbImg.alt = alt || '';
    if (lbCap) lbCap.textContent = caption || alt || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-zoom]');
    if (!el) return;
    const img = el.tagName === 'IMG' ? el : $('img', el);
    if (!img) return;
    openLightbox(img.currentSrc || img.src, img.alt, el.getAttribute('data-caption') || img.alt);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const el = document.activeElement?.closest?.('[data-zoom]');
      if (el && el.tagName !== 'A' && el.tagName !== 'BUTTON') {
        e.preventDefault();
        el.click();
      }
    }
    if (e.key === 'Escape') {
      if (lightbox?.classList.contains('open')) closeLightbox();
      if (qvDrawer?.classList.contains('open')) setQuickView(false);
      if (mobileNav?.classList.contains('open')) setMobileNav(false);
    }
  });
  if (lightbox) {
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) closeLightbox(); });
  }

  const navLinks = $$('.nav-links a[data-section]');
  if (navLinks.length) {
    const sections = navLinks.map((a) => document.getElementById(a.dataset.section)).filter(Boolean);
    const updateActive = () => {
      const y = window.scrollY + window.innerHeight * 0.35;
      let current = '';
      for (const sec of sections) {
        if (sec.offsetTop <= y) current = sec.id;
      }
      navLinks.forEach((a) => a.classList.toggle('active', a.dataset.section === current));
    };
    window.addEventListener('scroll', updateActive, { passive: true });
    updateActive();
  }

  document.addEventListener('click', (e) => {
    const card = e.target.closest('.project-card');
    if (!card || e.target.closest('a, button')) return;
    const link = card.querySelector('a.project-cta');
    if (!link) return;
    const href = link.getAttribute('href');
    if (href && !href.startsWith('#')) window.location.href = href;
  });
})();
