(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const hdr = $('#hdr');
  let scrollQueued = false;
  const headerState = () => {
    hdr.classList.toggle('solid', window.scrollY > 40);
    scrollQueued = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollQueued) {
      scrollQueued = true;
      requestAnimationFrame(headerState);
    }
  }, { passive: true });
  headerState();

  const menuBtn = $('#menuBtn');
  const closeMenu = () => {
    document.body.classList.remove('nav-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open navigation menu');
  };
  menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  });
  $$('.nav a').forEach(a => a.addEventListener('click', closeMenu));

  const revealItems = $$('.reveal, .slide-left');
  if ('IntersectionObserver' in window && !reduce) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    revealItems.forEach(el => revealObserver.observe(el));
  } else {
    revealItems.forEach(el => el.classList.add('in'));
  }

  const navLinks = $$('.nav a');
  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    ['about', 'work', 'experience', 'contact'].forEach(id => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  const typeEl = $('#typeText');
  const phrases = [
    'Building bridges between people and pixels.',
    'Designing routes through the noise.',
    'UI/UX for worlds worth crossing.',
    'Signal found. Delivering clarity.'
  ];
  if (typeEl && !reduce) {
    let phrase = 0;
    let chars = 0;
    let deleting = false;
    const tick = () => {
      const text = phrases[phrase];
      chars += deleting ? -1 : 1;
      typeEl.textContent = text.slice(0, chars);
      let delay = deleting ? 26 : 48;
      if (!deleting && chars === text.length) {
        delay = 1600;
        deleting = true;
      } else if (deleting && chars === 0) {
        deleting = false;
        phrase = (phrase + 1) % phrases.length;
        delay = 340;
      }
      window.setTimeout(tick, delay);
    };
    window.setTimeout(tick, 700);
  }

  const canvas = $('#net');
  if (canvas && !reduce && window.innerWidth >= 900) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let nodes = [];
      let frame = 0;
      let running = false;
      let inView = false;
      const linkDistance = 132;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const count = Math.min(54, Math.max(24, Math.round(width * height / 26000)));
        nodes = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.5) * 0.24,
          r: Math.random() * 1.3 + 0.6
        }));
      };

      const render = () => {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          a.x += a.vx;
          a.y += a.vy;
          if (a.x < 0 || a.x > width) a.vx *= -1;
          if (a.y < 0 || a.y > height) a.vy *= -1;
          ctx.beginPath();
          ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255,107,26,.55)';
          ctx.fill();
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dist2 = dx * dx + dy * dy;
            if (dist2 < linkDistance * linkDistance) {
              const alpha = 0.14 * (1 - dist2 / (linkDistance * linkDistance));
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = 'rgba(84,214,199,' + alpha + ')';
              ctx.lineWidth = 0.6;
              ctx.stroke();
            }
          }
        }
        frame = requestAnimationFrame(render);
      };

      const update = () => {
        if (inView && !document.hidden && !running) {
          running = true;
          render();
        } else if ((!inView || document.hidden) && running) {
          running = false;
          cancelAnimationFrame(frame);
        }
      };

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(entries => {
          inView = entries[0].isIntersecting;
          update();
        }, { threshold: 0 }).observe(canvas);
      } else {
        inView = true;
      }

      document.addEventListener('visibilitychange', update);
      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 200);
      }, { passive: true });
      resize();
    }
  }

  const shots = $$('.shot');
  shots.forEach((shot, index) => shot.style.setProperty('--d', (index % 4) * 65 + 'ms'));
  const lightbox = $('#lb');
  const lbImage = $('#lbImg');
  const lbTitle = $('#lbTitle');
  const lbCount = $('#lbCount');
  const lbCloseBtn = $('#lbClose');
  let current = 0;
  let lastFocused = null;

  const showImage = index => {
    current = (index + shots.length) % shots.length;
    const shot = shots[current];
    lbImage.src = shot.dataset.full;
    lbImage.alt = shot.querySelector('img').alt;
    lbTitle.textContent = shot.dataset.title;
    lbCount.textContent = String(current + 1).padStart(2, '0') + ' / ' + String(shots.length).padStart(2, '0');
  };

  const openLightbox = index => {
    if (!shots.length) return;
    lastFocused = document.activeElement;
    showImage(index);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lbCloseBtn.focus();
  };

  const closeLightbox = () => {
    if (lightbox.hidden) return;
    lightbox.hidden = true;
    lbImage.src = '';
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  };

  shots.forEach((shot, index) => shot.addEventListener('click', () => openLightbox(index)));
  lbCloseBtn.addEventListener('click', closeLightbox);
  $('#lbPrev').addEventListener('click', () => showImage(current - 1));
  $('#lbNext').addEventListener('click', () => showImage(current + 1));
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeMenu();
      closeLightbox();
    }
    if (lightbox.hidden) return;
    if (event.key === 'ArrowLeft') showImage(current - 1);
    if (event.key === 'ArrowRight') showImage(current + 1);
  });

  const copyButton = $('#copyEmail');
  const email = 'sanstrk66999@gmail.com';
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const field = document.createElement('textarea');
      field.value = email;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      try { document.execCommand('copy'); } catch {}
      field.remove();
    }
    const label = copyButton.querySelector('b');
    const original = label.textContent;
    label.textContent = 'COPIED TO CLIPBOARD ✓';
    window.setTimeout(() => { label.textContent = original; }, 2200);
  });
})();
