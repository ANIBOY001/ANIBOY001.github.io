/* ==========================================================================
   MAIN · interactions, motion and micro-details
   ========================================================================== */
(function () {
  'use strict';

  var body = document.body;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ------------------------------------------------------------------
     Preloader
  ------------------------------------------------------------------ */
  var preloader = document.getElementById('preloader');
  var preloaderBar = document.getElementById('preloader-bar');
  var preloaderCount = document.getElementById('preloader-count');

  function finishLoading() {
    if (!preloader || preloader.classList.contains('is-done')) return;
    preloader.classList.add('is-done');
    preloader.setAttribute('aria-hidden', 'true');
    body.classList.add('is-loaded');
  }

  if (preloader) {
    var start = null;
    var duration = reducedMotion ? 200 : 950;

    var stepLoader = function (now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var value = Math.round(eased * 100);
      if (preloaderCount) preloaderCount.textContent = value < 10 ? '0' + value : String(value);
      if (preloaderBar) preloaderBar.style.width = value + '%';
      if (p < 1) requestAnimationFrame(stepLoader);
      else setTimeout(finishLoading, 160);
    };

    requestAnimationFrame(stepLoader);
    // safety net: never trap the page behind the loader
    setTimeout(finishLoading, 2600);
  } else {
    body.classList.add('is-loaded');
  }

  /* ------------------------------------------------------------------
     Custom cursor
  ------------------------------------------------------------------ */
  if (canHover && !reducedMotion) {
    var dot = document.querySelector('.cursor-dot');
    var ring = document.querySelector('.cursor-ring');

    if (dot && ring) {
      body.classList.add('has-cursor');
      var mouseX = window.innerWidth / 2;
      var mouseY = window.innerHeight / 2;
      var ringX = mouseX;
      var ringY = mouseY;

      window.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        mouseX = e.clientX;
        mouseY = e.clientY;
        dot.style.transform = 'translate3d(' + mouseX + 'px,' + mouseY + 'px,0) translate(-50%,-50%)';
      }, { passive: true });

      var loopCursor = function () {
        ringX += (mouseX - ringX) * 0.14;
        ringY += (mouseY - ringY) * 0.14;
        ring.style.transform = 'translate3d(' + ringX + 'px,' + ringY + 'px,0) translate(-50%,-50%)';
        requestAnimationFrame(loopCursor);
      };
      requestAnimationFrame(loopCursor);

      var hoverSelector = 'a, button, .tilt, .strengths__list li, .copy-btn';
      document.addEventListener('pointerover', function (e) {
        if (e.target.closest(hoverSelector)) {
          ring.classList.add('is-hover');
          dot.classList.add('is-hover');
        }
      });
      document.addEventListener('pointerout', function (e) {
        if (e.target.closest(hoverSelector)) {
          ring.classList.remove('is-hover');
          dot.classList.remove('is-hover');
        }
      });
    }
  }

  /* ------------------------------------------------------------------
     Scroll progress + sticky nav
  ------------------------------------------------------------------ */
  var nav = document.getElementById('nav');
  var progress = document.getElementById('scroll-progress');
  var scrollQueued = false;

  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (progress) progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
      if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 24);
      scrollQueued = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ------------------------------------------------------------------
     Active nav link
  ------------------------------------------------------------------ */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav__links a'));
  var linkMap = {};
  navLinks.forEach(function (link) {
    linkMap[link.getAttribute('href').replace('#', '')] = link;
  });

  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (l) { l.classList.remove('is-active'); });
        var active = linkMap[entry.target.id];
        if (active) active.classList.add('is-active');
      });
    }, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });

    document.querySelectorAll('main section[id]').forEach(function (section) {
      sectionObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------
     Mobile menu
  ------------------------------------------------------------------ */
  var burger = document.getElementById('nav-burger');
  var mobileMenu = document.getElementById('mobile-menu');

  function setMenu(open) {
    body.classList.toggle('menu-open', open);
    if (burger) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }
    if (mobileMenu) mobileMenu.setAttribute('aria-hidden', String(!open));
  }

  if (burger) {
    burger.addEventListener('click', function () {
      setMenu(!body.classList.contains('menu-open'));
    });
  }

  if (mobileMenu) {
    mobileMenu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && body.classList.contains('menu-open')) setMenu(false);
  });

  /* ------------------------------------------------------------------
     Reveal on scroll
  ------------------------------------------------------------------ */
  var revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && !reducedMotion) {
    var revealObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });

    revealEls.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ------------------------------------------------------------------
     Role rotator
  ------------------------------------------------------------------ */
  var roleEl = document.getElementById('role-rotator');
  var roles = [
    'Community Manager',
    'Digital Operations',
    'Technology Enthusiast',
    'AI-Assisted Workflows',
    'Platform Moderator'
  ];

  if (roleEl && !reducedMotion) {
    var roleIndex = 0;
    var charIndex = roles[0].length;
    var erasing = false;

    var tickRole = function () {
      var word = roles[roleIndex];
      if (erasing) {
        charIndex--;
        roleEl.textContent = word.slice(0, Math.max(0, charIndex));
        if (charIndex <= 0) {
          erasing = false;
          roleIndex = (roleIndex + 1) % roles.length;
          setTimeout(tickRole, 360);
          return;
        }
        setTimeout(tickRole, 30);
      } else {
        charIndex++;
        roleEl.textContent = word.slice(0, charIndex);
        if (charIndex >= word.length) {
          erasing = true;
          setTimeout(tickRole, 2000);
          return;
        }
        setTimeout(tickRole, 55 + Math.random() * 45);
      }
    };

    setTimeout(function () { erasing = true; tickRole(); }, 2600);
  }

  /* ------------------------------------------------------------------
     3D tilt + spotlight
  ------------------------------------------------------------------ */
  if (canHover && !reducedMotion) {
    document.querySelectorAll('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var rect = el.getBoundingClientRect();
        var px = (e.clientX - rect.left) / rect.width;
        var py = (e.clientY - rect.top) / rect.height;

        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');

        var rx = (0.5 - py) * 5;
        var ry = (px - 0.5) * 6;
        el.style.transition = 'transform .16s ease-out';
        el.style.transform =
          'perspective(1000px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) +
          'deg) translateY(-3px)';
      });

      el.addEventListener('pointerleave', function () {
        el.style.transition = 'transform .7s cubic-bezier(.19,1,.22,1)';
        el.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------
     Magnetic buttons
  ------------------------------------------------------------------ */
  if (canHover && !reducedMotion) {
    document.querySelectorAll('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var rect = el.getBoundingClientRect();
        var x = (e.clientX - rect.left - rect.width / 2) * 0.16;
        var y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------
     Animated counters
  ------------------------------------------------------------------ */
  var counters = document.querySelectorAll('[data-count]');

  function runCounter(el) {
    var end = parseInt(el.getAttribute('data-count'), 10) || 0;
    var pad = parseInt(el.getAttribute('data-pad'), 10) || 0;

    if (reducedMotion) {
      el.textContent = pad ? String(end).padStart(pad, '0') : String(end);
      return;
    }

    var started = null;
    var dur = 1500;

    var step = function (now) {
      if (started === null) started = now;
      var p = Math.min(1, (now - started) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var value = Math.round(end * eased);
      var text = String(value);
      if (pad) text = text.padStart(pad, '0');
      el.textContent = text;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  if ('IntersectionObserver' in window) {
    var counterObserver = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        runCounter(entry.target);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { counterObserver.observe(c); });
  } else {
    counters.forEach(runCounter);
  }

  /* ------------------------------------------------------------------
     Copy email
  ------------------------------------------------------------------ */
  var copyBtn = document.getElementById('copy-email');
  var toast = document.getElementById('toast');
  var toastTimer = null;

  function showToast() {
    if (!toast) return;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 2200);
  }

  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email') || '';
      var label = copyBtn.querySelector('.copy-btn__label');

      var done = function () {
        copyBtn.classList.add('is-copied');
        if (label) label.textContent = 'Copied';
        showToast();
        setTimeout(function () {
          copyBtn.classList.remove('is-copied');
          if (label) label.textContent = 'Copy';
        }, 2200);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done).catch(function () { fallbackCopy(email, done); });
      } else {
        fallbackCopy(email, done);
      }
    });
  }

  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (err) { /* no-op */ }
    document.body.removeChild(ta);
    done();
  }

  /* ------------------------------------------------------------------
     Footer year
  ------------------------------------------------------------------ */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
