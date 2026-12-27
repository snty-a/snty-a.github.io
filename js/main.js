/* ==========================================================================
   云栖屿 · SNTY — interactions
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  const $ = (s, ctx = document) => ctx.querySelector(s);
  const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- toast & copy ---------- */
  const toastEl = $('#toast');
  let toastTimer = 0;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg || '已复制';
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }
  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* noop */ }
    ta.remove();
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        legacyCopy(text);
      }
    } catch (e) {
      legacyCopy(text);
    }
  }

  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.getAttribute('data-copy') || '';
    if (!text) return;
    await copyText(text);
    showToast(btn.getAttribute('data-toast') || '已复制到剪贴板');
    btn.classList.add('is-copied');
    const label = btn.querySelector('.addr-copy span, .join-tab span');
    clearTimeout(btn._copyTimer);
    if (btn.classList.contains('addr-copy')) {
      const span = btn.querySelector('span');
      if (span) {
        span.textContent = '已复制';
        btn._copyTimer = setTimeout(() => { span.textContent = '复制地址'; }, 1800);
      }
    }
    btn._copyTimer2 = setTimeout(() => btn.classList.remove('is-copied'), 1500);
  });

  /* ---------- nav / mobile menu / scroll progress ---------- */
  const nav = $('#nav');
  const progress = $('#scrollProgress');
  let scrollTicking = false;
  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop || 0;
    if (nav) nav.classList.toggle('is-scrolled', y > 24);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    scrollTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) { scrollTicking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  const menuBtn = $('#menuBtn');
  const mobileMenu = $('#mobileMenu');
  function setMenu(open) {
    document.body.classList.toggle('nav-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (mobileMenu) mobileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', () => setMenu(!document.body.classList.contains('nav-open')));
  }
  if (mobileMenu) {
    mobileMenu.addEventListener('click', (e) => {
      if (e.target.closest('a') || e.target.closest('button')) setMenu(false);
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) setMenu(false);
  });

  /* active nav link */
  const navLinks = $$('.nav-links a');
  const sections = ['world', 'plates', 'gameplay', 'stack', 'join', 'rules', 'faq'].map((id) => document.getElementById(id)).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const navObs = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
    sections.forEach((s) => navObs.observe(s));
  }

  /* ---------- reveal on scroll ---------- */
  const revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const revealObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          obs.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- counters ---------- */
  const counters = $$('[data-count]');
  function animateCount(el) {
    if (el.dataset.done === '1') return;
    el.dataset.done = '1';
    const target = Number(el.dataset.count) || 0;
    if (reduceMotion) { el.textContent = target.toLocaleString('en-US'); return; }
    const dur = 1700;
    const start = performance.now();
    function frame(now) {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(target * eased).toLocaleString('en-US');
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window && counters.length) {
    const countObs = new IntersectionObserver((entries, obs) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { animateCount(en.target); obs.unobserve(en.target); }
      });
    }, { threshold: 0.4 });
    counters.forEach((el) => countObs.observe(el));
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- cursor glow, hero parallax, lens tilt, card spotlight ---------- */
  const glow = $('#cursorGlow');
  const hero = $('#hero');
  const heroBg = hero ? hero.querySelector('.hero-bg') : null;
  const lens = $('#lens');
  let glowRaf = null;
  let lastMouse = { x: 0, y: 0 };

  if (finePointer && !reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      lastMouse.x = e.clientX; lastMouse.y = e.clientY;
      if (glow) {
        if (!glowRaf) {
          glowRaf = requestAnimationFrame(() => {
            glow.style.transform = 'translate3d(' + lastMouse.x + 'px,' + lastMouse.y + 'px,0) translate(-50%,-50%)';
            glow.classList.add('on');
            glowRaf = null;
          });
        }
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { if (glow) glow.classList.remove('on'); });

    if (hero && heroBg) {
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        heroBg.style.setProperty('--mx', x.toFixed(3));
        heroBg.style.setProperty('--my', y.toFixed(3));
        if (lens) {
          lens.style.transform = 'perspective(1000px) translate3d(' + (-x * 14).toFixed(1) + 'px,' + (-y * 10).toFixed(1) + 'px,0) rotateX(' + (y * 6).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg)';
        }
      });
      hero.addEventListener('pointerleave', () => {
        heroBg.style.setProperty('--mx', '0');
        heroBg.style.setProperty('--my', '0');
        if (lens) lens.style.transform = '';
      });
    }

    const bento = $('.bento');
    if (bento) {
      bento.addEventListener('pointermove', (e) => {
        const card = e.target.closest('.card');
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
      }, { passive: true });
    }
  }

  /* ---------- hero motes canvas ---------- */
  (function initMotes() {
    const cv = $('#motes');
    if (!cv || reduceMotion) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, parts = [], raf = 0, visible = true, resizeTimer = 0;

    function resize() {
      const host = cv.parentElement;
      if (!host) return;
      const r = host.getBoundingClientRect();
      w = Math.max(1, r.width); h = Math.max(1, r.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(72, Math.max(26, w / 26)));
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.5 + Math.random() * 1.6,
        vx: (Math.random() - 0.5) * 0.10,
        vy: -(0.04 + Math.random() * 0.17),
        a: 0.12 + Math.random() * 0.5,
        ph: Math.random() * Math.PI * 2,
        sp: 0.4 + Math.random() * 1.4,
        gold: Math.random() < 0.16
      }));
    }
    function tick(t) {
      if (!visible || document.hidden) { raf = 0; return; }
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx; p.y += p.vy;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
        const tw = 0.55 + 0.45 * Math.sin(p.ph + t * 0.001 * p.sp);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? 'rgba(240,198,117,' + (p.a * tw).toFixed(3) + ')'
          : 'rgba(170,235,230,' + (p.a * tw).toFixed(3) + ')';
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    }
    function start() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    resize();
    start();
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 180);
    });
    if ('IntersectionObserver' in window && hero) {
      const obs = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          visible = en.isIntersecting;
          if (visible) start();
        });
      }, { threshold: 0.02 });
      obs.observe(hero);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  })();

  /* ---------- atlas map ---------- */
  const ATLAS = {
    size: 2096,
    center: { x: 48, z: -9, nx: 0.528, ny: 0.511 },
    locations: [
      {
        no: '01', id: 'city', name: '石英湖心主城', en: 'QUARTZ HEART · SPAWN',
        nx: 0.528, ny: 0.511, zoom: 2.5,
        desc: '出生点。平滑石英铺成的环岛广场，环形运河与放射街道把一圈房屋串在一起；主城已整体划为受保护领地，访客可以参观，不能乱动。',
        tags: ['主城', '领地保护', '出生点'], dist: '主城中心'
      },
      {
        no: '02', id: 'mesa', name: '赤色台地', en: 'RED MESA · BADLANDS',
        nx: 0.372, ny: 0.072, zoom: 1.7,
        desc: '主城北面的恶地与沙漠交界。赤红陶瓦一层层叠成台地，岩柱、峡谷和旁边没动过的沙丘、河湾连成一片。',
        tags: ['恶地', '沙漠', '取景地'], dist: '主城北面 · 约 980 格'
      },
      {
        no: '03', id: 'snow', name: '雪原林海', en: 'SNOWFIELD · TAIGA',
        nx: 0.835, ny: 0.865, zoom: 1.75,
        desc: '往东南远走是雪原与针叶林，雪线、云杉和灰色山脊连成一片；想安静盖间木屋，可以来这边找块地。',
        tags: ['雪原', '针叶林', '安静'], dist: '主城东南 · 约 980 格'
      },
      {
        no: '04', id: 'west', name: '西境橡林', en: 'WEST WOODS · WILD',
        nx: 0.205, ny: 0.215, zoom: 1.75,
        desc: '正西方向大片没开发的原版森林、山地和零星湖泊，适合自己圈一块地慢慢经营。',
        tags: ['森林', '山地', '未开发'], dist: '主城西北 · 约 920 格'
      }
    ]
  };

  const pad4 = (v) => String(Math.abs(Math.round(v))).padStart(4, '0');
  const signOf = (v) => (v < 0 ? '−' : '+');
  const worldX = (nx) => ATLAS.center.x + (nx - ATLAS.center.nx) * ATLAS.size;
  const worldZ = (ny) => ATLAS.center.z + (ny - ATLAS.center.ny) * ATLAS.size;
  const fmtX = (x) => 'X ' + signOf(x) + pad4(x);
  const fmtZ = (z) => 'Z ' + signOf(z) + pad4(z);

  (function initAtlas() {
    const view = $('#atlasView');
    const pan = $('#atlasPan');
    const markersEl = $('#atlasMarkers');
    const listEl = $('#atlasList');
    const readout = $('#coordReadout');
    if (!view || !pan || !markersEl || !listEl) return;

    const infoNo = $('#infoNo'), infoName = $('#infoName'), infoEn = $('#infoEn');
    const infoDesc = $('#infoDesc'), infoTags = $('#infoTags');
    const infoCoords = $('#infoCoords'), infoDist = $('#infoDist');

    let W = 0, H = 0, base = 0, scale = 1, tx = 0, ty = 0;
    let active = 0, dragging = false, moved = false;
    let startX = 0, startY = 0, startTx = 0, startTy = 0;
    let markerEls = [], itemEls = [], animTimer = 0;

    const clampNum = (v, a, b) => Math.min(b, Math.max(a, v));
    const maxScale = 3.2, minScale = 1;

    function build() {
      ATLAS.locations.forEach((loc, i) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'atlas-item';
        btn.innerHTML = '<span class="item-name">' + loc.name + '</span><span class="item-arrow">↗</span>';
        btn.addEventListener('click', () => focusLocation(i, true));
        li.appendChild(btn);
        listEl.appendChild(li);
        itemEls.push(btn);

        const mk = document.createElement('button');
        mk.type = 'button';
        mk.className = 'atlas-mark';
        mk.setAttribute('aria-label', '查看 ' + loc.name);
        mk.innerHTML = '<span class="mark-dot"></span><span class="mark-label">' + loc.name + '</span>';
        mk.addEventListener('click', (e) => { e.stopPropagation(); focusLocation(i, true); });
        markersEl.appendChild(mk);
        markerEls.push(mk);
      });
    }

    function clamp() {
      const mx = Math.max(0, (base * scale - W) / 2);
      const my = Math.max(0, (base * scale - H) / 2);
      tx = clampNum(tx, -mx, mx);
      ty = clampNum(ty, -my, my);
    }

    function updateMarkers() {
      markerEls.forEach((mk, i) => {
        const loc = ATLAS.locations[i];
        const sx = W / 2 + tx + (loc.nx - 0.5) * base * scale;
        const sy = H / 2 + ty + (loc.ny - 0.5) * base * scale;
        const off = sx < -30 || sx > W + 30 || sy < -30 || sy > H + 30;
        mk.style.left = sx.toFixed(1) + 'px';
        mk.style.top = sy.toFixed(1) + 'px';
        mk.classList.toggle('is-off', off);
        mk.classList.toggle('is-active', i === active);
      });
    }

    function apply(animate) {
      pan.style.transition = animate && !reduceMotion ? 'transform .85s cubic-bezier(.22,.61,.36,1)' : 'none';
      pan.style.transform = 'translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) scale(' + scale.toFixed(4) + ')';
      if (animate && !reduceMotion) {
        markersEl.classList.add('is-animating');
        clearTimeout(animTimer);
        animTimer = setTimeout(() => markersEl.classList.remove('is-animating'), 920);
      } else {
        markersEl.classList.remove('is-animating');
      }
      updateMarkers();
    }

    function measure() {
      W = view.clientWidth; H = view.clientHeight;
      if (!W || !H) return;
      base = Math.max(W, H);
      pan.style.width = base + 'px';
      pan.style.height = base + 'px';
      pan.style.left = ((W - base) / 2) + 'px';
      pan.style.top = ((H - base) / 2) + 'px';
      clamp();
      apply(false);
    }

    function updateInfo(i) {
      const loc = ATLAS.locations[i];
      active = i;
      if (infoNo) infoNo.textContent = loc.no;
      if (infoName) infoName.textContent = loc.name;
      if (infoEn) infoEn.textContent = loc.en;
      if (infoDesc) infoDesc.textContent = loc.desc;
      if (infoTags) infoTags.innerHTML = loc.tags.map((t) => '<span class="a-tag">' + t + '</span>').join('');
      const x = worldX(loc.nx), z = worldZ(loc.ny);
      if (infoCoords) infoCoords.textContent = fmtX(x) + ' · ' + fmtZ(z);
      if (infoDist) infoDist.textContent = loc.dist;
      if (readout) readout.textContent = fmtX(x) + ' · ' + fmtZ(z);
      itemEls.forEach((el, idx) => el.classList.toggle('is-active', idx === i));
      markerEls.forEach((el, idx) => el.classList.toggle('is-active', idx === i));
    }

    function focusLocation(i, animate) {
      const loc = ATLAS.locations[i];
      updateInfo(i);
      scale = clampNum(loc.zoom, minScale, maxScale);
      tx = -(loc.nx - 0.5) * base * scale;
      ty = -(loc.ny - 0.5) * base * scale;
      clamp();
      apply(animate !== false);
    }

    function zoomAt(factor, mx, my) {
      const ns = clampNum(scale * factor, minScale, maxScale);
      if (Math.abs(ns - scale) < 0.0005) return;
      if (typeof mx !== 'number') { mx = W / 2; my = H / 2; }
      const px = (mx - W / 2 - tx) / (base * scale);
      const py = (my - H / 2 - ty) / (base * scale);
      scale = ns;
      tx = mx - W / 2 - px * base * scale;
      ty = my - H / 2 - py * base * scale;
      clamp();
      apply(false);
    }

    function pointerPos(e) {
      const r = view.getBoundingClientRect();
      return { mx: e.clientX - r.left, my: e.clientY - r.top, r };
    }

    view.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.atlas-mark')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startY = e.clientY; startTx = tx; startTy = ty;
      view.classList.add('is-dragging');
      try { view.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      pan.style.transition = 'none';
    });

    view.addEventListener('pointermove', (e) => {
      if (dragging) {
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
        tx = startTx + dx; ty = startTy + dy;
        clamp();
        apply(false);
        return;
      }
      if (!readout) return;
      const p = pointerPos(e);
      const nx = (p.mx - W / 2 - tx) / (base * scale) + 0.5;
      const ny = (p.my - H / 2 - ty) / (base * scale) + 0.5;
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        readout.textContent = fmtX(worldX(nx)) + ' · ' + fmtZ(worldZ(ny));
      }
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      view.classList.remove('is-dragging');
      try { view.releasePointerCapture(e.pointerId); } catch (err) { /* noop */ }
      if (!moved) {
        const loc = ATLAS.locations[active];
        if (readout) readout.textContent = fmtX(worldX(loc.nx)) + ' · ' + fmtZ(worldZ(loc.ny));
      }
    }
    view.addEventListener('pointerup', endDrag);
    view.addEventListener('pointercancel', endDrag);

    view.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = pointerPos(e);
      const factor = Math.exp(-e.deltaY * 0.0016);
      zoomAt(factor, p.mx, p.my);
    }, { passive: false });

    view.addEventListener('dblclick', (e) => {
      if (e.target.closest('.atlas-mark')) return;
      const p = pointerPos(e);
      zoomAt(scale >= maxScale - 0.05 ? 0.45 : 1.55, p.mx, p.my);
    });

    view.addEventListener('pointerleave', () => {
      if (dragging) return;
      const loc = ATLAS.locations[active];
      if (readout) readout.textContent = fmtX(worldX(loc.nx)) + ' · ' + fmtZ(worldZ(loc.ny));
    });

    view.addEventListener('dragstart', (e) => e.preventDefault());

    const zoomInBtn = $('#mapIn'), zoomOutBtn = $('#mapOut'), resetBtn = $('#mapReset');
    if (zoomInBtn) zoomInBtn.addEventListener('click', () => zoomAt(1.38));
    if (zoomOutBtn) zoomOutBtn.addEventListener('click', () => zoomAt(1 / 1.38));
    if (resetBtn) resetBtn.addEventListener('click', () => {
      scale = 1; tx = 0; ty = 0; clamp();
      apply(true);
      const loc = ATLAS.locations[active];
      if (readout) readout.textContent = fmtX(worldX(loc.nx)) + ' · ' + fmtZ(worldZ(loc.ny));
    });

    build();
    updateInfo(0);
    measure();
    requestAnimationFrame(measure);
    window.addEventListener('resize', () => { measure(); });
    if ('ResizeObserver' in window) {
      let rTm = 0;
      const ro = new ResizeObserver(() => {
        clearTimeout(rTm);
        rTm = setTimeout(measure, 80);
      });
      ro.observe(view);
    }
  })();

  /* ---------- join tabs ---------- */
  (function initJoin() {
    const tabs = $$('.join-tab');
    const stepsEl = $('#joinSteps');
    if (!tabs.length || !stepsEl) return;

    const joinHost = $('#joinHost'), joinPort = $('#joinPort');
    const joinCopy = $('#joinCopy'), joinChips = $('#joinChips');
    const joinAddrLabel = $('#joinAddrLabel'), joinNote = $('#joinNote'), joinExtra = $('#joinExtra');

    const DATA = {
      java: {
        label: 'Java 版地址',
        host: 'k1.minekuai.com',
        port: '21176',
        copy: 'k1.minekuai.com:21176',
        chips: ['推荐 1.21.11', '旧版本经 ViaVersion 兼容', '和基岩版同服', '主城有领地保护'],
        note: '首次进服先注册，之后每次进服登录。忘记密码直接找管理员重置。',
        extra: '<a class="join-ext-link" href="https://minekuai.com/map/aw4wd3s10b" target="_blank" rel="noopener">在麦块联机查看实时地图 <svg class="ico"><use href="#i-ext"/></svg></a>',
        steps: [
          { t: '添加服务器', d: '地址填 <code>k1.minekuai.com</code>，端口 <code>21176</code>。推荐客户端 1.21.11，低版本会由 ViaVersion 自动兼容。' },
          { t: '注册账号', d: '首次进入服务器后，在聊天栏输入 <code>/register 密码 密码</code>，两次密码保持一致。' },
          { t: '登录开玩', d: '之后每次进服输入 <code>/login 密码</code>。出生点就在石英湖心主城，输入 <code>/sb</code> 可开关计分板。' }
        ]
      },
      bedrock: {
        label: '基岩版地址',
        host: 'hazelridge.wdn.gg',
        port: '443',
        copy: 'hazelridge.wdn.gg:443',
        chips: ['基岩版 26.50 以上', 'NetherNet · 经 Warden 信令', '和 Java 玩家同服', '不用 Java 账号'],
        note: '基岩版经 Warden 外部信令接入，与其他 Java 玩家在同一个主世界游玩。',
        extra: '<a class="join-ext-link" href="https://hazelridge.wdn.gg" target="_blank" rel="noopener">打开 Warden 加入页 <svg class="ico"><use href="#i-ext"/></svg></a><a class="join-ext-link" href="https://minekuai.com/map/aw4wd3s10b" target="_blank" rel="noopener">查看世界地图 <svg class="ico"><use href="#i-ext"/></svg></a>',
        steps: [
          { t: '准备客户端', d: '基岩版 26.40 以上可以连接，26.50 以上对 NetherNet 支持更完整；Warden 页面标注版本 26.51，Windows 端提示使用 Minecraft Preview。' },
          { t: '添加服务器', d: '地址填 <code>hazelridge.wdn.gg</code>，端口 <code>443</code>；或者打开 Warden 页面点 Add to server list 一键加入。' },
          { t: '注册并开玩', d: '进服后在聊天栏执行 <code>/register 密码 密码</code>，之后用 <code>/login 密码</code> 登录；基岩玩家名字会自动带 <code>.</code> 前缀（如 <code>.Steve</code>）。' }
        ]
      }
    };

    function render(tabKey) {
      const d = DATA[tabKey] || DATA.java;
      if (joinAddrLabel) joinAddrLabel.textContent = d.label;
      if (joinHost) joinHost.textContent = d.host;
      if (joinPort) joinPort.textContent = d.port;
      if (joinCopy) {
        joinCopy.setAttribute('data-copy', d.copy);
        joinCopy.setAttribute('data-toast', '地址已复制：' + d.copy);
        joinCopy.classList.remove('is-copied');
        const sp = joinCopy.querySelector('span');
        if (sp) sp.textContent = '复制地址';
      }
      if (joinChips) joinChips.innerHTML = d.chips.map((c, i) => '<span class="j-chip' + (i === 0 ? ' is-key' : '') + '">' + c + '</span>').join('');
      if (joinNote) joinNote.textContent = d.note;
      if (joinExtra) joinExtra.innerHTML = d.extra || '';
      stepsEl.innerHTML = d.steps.map((s, i) =>
        '<li class="j-step swap-in" style="--i:' + i + '">' +
          '<span class="j-step-no">' + ['一', '二', '三'][i] + '</span>' +
          '<div><h4>' + s.t + '</h4><p>' + s.d + '</p></div>' +
        '</li>'
      ).join('');
    }

    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-tab');
        if (!key || btn.classList.contains('is-active')) return;
        tabs.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        render(key);
      });
    });
    render('java');
  })();

  /* ---------- FAQ ---------- */
  (function initFaq() {
    const items = $$('.faq-item');
    if (!items.length) return;
    function openItem(item) {
      const body = item.querySelector('.faq-a');
      const btn = item.querySelector('.faq-q');
      item.classList.add('is-open');
      if (btn) btn.setAttribute('aria-expanded', 'true');
      if (body) body.style.maxHeight = body.scrollHeight + 'px';
    }
    function closeItem(item) {
      const body = item.querySelector('.faq-a');
      const btn = item.querySelector('.faq-q');
      item.classList.remove('is-open');
      if (btn) btn.setAttribute('aria-expanded', 'false');
      if (body) body.style.maxHeight = '0px';
    }
    items.forEach((item) => {
      const btn = item.querySelector('.faq-q');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const isOpen = item.classList.contains('is-open');
        items.forEach((it) => { if (it !== item) closeItem(it); });
        if (isOpen) closeItem(item); else openItem(item);
      });
    });
    requestAnimationFrame(() => {
      items.forEach((item) => { if (item.classList.contains('is-open')) openItem(item); });
    });
    window.addEventListener('resize', () => {
      items.forEach((item) => {
        if (item.classList.contains('is-open')) {
          const body = item.querySelector('.faq-a');
          if (body) body.style.maxHeight = body.scrollHeight + 'px';
        }
      });
    });
  })();

  /* ---------- live server status ---------- */
  (function initStatus() {
    const dot = $('#statusDot'), text = $('#statusText');
    if (!dot || !text) return;
    async function refresh() {
      try {
        const ctrl = new AbortController();
        const to = setTimeout(() => ctrl.abort(), 9000);
        const res = await fetch('https://api.mcsrvstat.us/3/k1.minekuai.com:21176', { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(to);
        if (!res.ok) throw new Error('status ' + res.status);
        const data = await res.json();
        if (data && data.online) {
          dot.classList.add('online');
          const online = data.players && typeof data.players.online === 'number' ? data.players.online : 0;
          const maxP = data.players && typeof data.players.max === 'number' ? data.players.max : 110;
          text.textContent = '在线 · ' + online + '/' + maxP;
        } else {
          dot.classList.remove('online');
          text.textContent = '离线';
        }
      } catch (e) {
        /* keep the calm static fallback: 在线 */
        dot.classList.add('online');
        text.textContent = '在线';
      }
    }
    refresh();
    setInterval(() => { if (!document.hidden) refresh(); }, 120000);
  })();
})();
