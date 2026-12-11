(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header ---------- */
  var header = $('.site-header');
  var onScroll = function () { header && header.classList.toggle('scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var toggle = $('.nav-toggle');
  var nav = $('#site-nav');
  function setNav(open) {
    if (!nav) return;
    if (open) nav.style.top = header.getBoundingClientRect().bottom + 'px';
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  toggle && toggle.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });

  $$('.submenu-toggle').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var item = btn.closest('.nav-item');
      var open = !item.classList.contains('open');
      $$('.nav-item.open').forEach(function (i) { if (i !== item) { i.classList.remove('open'); $('.submenu-toggle', i).setAttribute('aria-expanded', 'false'); } });
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-item')) $$('.nav-item.open').forEach(function (i) { i.classList.remove('open'); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $$('.nav-item.open').forEach(function (i) { i.classList.remove('open'); }); setNav(false); }
  });

  /* ---------- reveal on scroll ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- count-up stats ---------- */
  var counters = $$('[data-count]');
  if (counters.length && 'IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        co.unobserve(en.target);
        var el = en.target, end = +el.dataset.count, t0 = null;
        var step = function (t) {
          if (!t0) t0 = t;
          var p = Math.min((t - t0) / 1400, 1);
          el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        };
        el.textContent = '0';
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  }

  /* ---------- "What are you building?" chooser ---------- */
  var chooser = $('.chooser');
  if (chooser) {
    var chips = $$('.chip', chooser);
    var apply = function (chip) {
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
      var keys = chip.dataset.svcs.split(' ');
      $$('.chooser-results li', chooser).forEach(function (li) {
        var on = keys.indexOf(li.dataset.svc) > -1;
        li.classList.toggle('dim', !on);
        li.style.order = on ? keys.indexOf(li.dataset.svc) : 10;
      });
      var count = $('.wo-count', chooser); if (count) count.textContent = keys.length + ' of 4 services';
      var cta = $('.wo-cta', chooser); if (cta) cta.href = cta.dataset.base + '?service=' + keys.join(',');
    };
    $('.chooser-results', chooser).style.display = 'flex';
    $('.chooser-results', chooser).style.flexDirection = 'column';
    chips.forEach(function (c) { c.addEventListener('click', function () { apply(c); }); });
    apply(chips[0]);
  }

  /* ---------- journey road progress ---------- */
  var journey = $('[data-journey]');
  if (journey) {
    var bar = $('.journey-progress', journey);
    var stops = $$('.journey-stop', journey);
    var update = function () {
      var r = journey.getBoundingClientRect();
      var vh = window.innerHeight;
      var p = Math.min(Math.max((vh * 0.62 - r.top) / r.height, 0), 1);
      bar.style.height = (p * 100) + '%';
      stops.forEach(function (s) {
        var mid = s.offsetTop + s.offsetHeight / 2;
        s.classList.toggle('passed', p * r.height >= mid - 10);
      });
    };
    if (reduce) { bar.style.height = '100%'; stops.forEach(function (s) { s.classList.add('passed'); }); }
    else { window.addEventListener('scroll', update, { passive: true }); window.addEventListener('resize', update); update(); }
  }

  /* ---------- Florida office map ---------- */
  $$('.map-wrap').forEach(function (wrap) {
    var pins = $$('.map-pin', wrap), tabs = $$('.office-tabs button', wrap), panels = $$('.office-panel', wrap);
    var select = function (key) {
      pins.forEach(function (p) { p.classList.toggle('active', p.dataset.office === key); });
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.office === key)); });
      panels.forEach(function (p) { p.classList.toggle('active', p.dataset.office === key); });
    };
    pins.forEach(function (p) {
      p.addEventListener('click', function () { select(p.dataset.office); });
      p.addEventListener('mouseenter', function () { select(p.dataset.office); });
      p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(p.dataset.office); } });
    });
    tabs.forEach(function (t) { t.addEventListener('click', function () { select(t.dataset.office); }); });
    if (pins[0]) select(pins[0].dataset.office);
  });

  /* ---------- project filters ---------- */
  var grid = $('[data-filter-target]');
  if (grid) {
    var groups = $$('[data-filter-group]');
    var state = {};
    var count = $('.result-count');
    var empty = $('.empty-state');
    var run = function () {
      var shown = 0;
      $$('.project-card', grid).forEach(function (card) {
        var ok = (!state.service || state.service === 'all' || card.dataset.services.split(' ').indexOf(state.service) > -1) &&
                 (!state.region || state.region === 'all' || card.dataset.region === state.region);
        card.classList.toggle('hide', !ok);
        if (ok) { shown++; card.classList.add('in'); }
      });
      if (count) count.textContent = 'Showing ' + shown + ' project' + (shown === 1 ? '' : 's');
      if (empty) empty.hidden = shown > 0;
    };
    groups.forEach(function (g) {
      var name = g.dataset.filterGroup;
      $$('.chip', g).forEach(function (chip) {
        chip.addEventListener('click', function () {
          $$('.chip', g).forEach(function (c) { c.setAttribute('aria-pressed', String(c === chip)); });
          state[name] = chip.dataset.filter;
          run();
        });
      });
    });
    var reset = $('[data-reset]');
    reset && reset.addEventListener('click', function () {
      groups.forEach(function (g) { var first = $('.chip', g); first && first.click(); });
    });
    run();
  }

  /* ---------- tabs (CMT testing menu, CEI phases) ---------- */
  $$('[data-tabs]').forEach(function (box) {
    var btns = $$('[role=tab]', box), panels = $$('.tab-panel', box);
    var show = function (i) {
      btns.forEach(function (b, j) { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
      panels.forEach(function (p, j) { p.classList.toggle('active', i === j); });
    };
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { show(i); });
      b.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (n === null) return;
        n = (n + btns.length) % btns.length; show(n); btns[n].focus();
      });
    });
  });

  /* ---------- soil boring ---------- */
  var boring = $('[data-boring]');
  if (boring) {
    var layers = $$('.layer', boring), infos = $$('.layer-info', boring);
    layers.forEach(function (l) {
      var pick = function () {
        layers.forEach(function (x) { x.classList.toggle('active', x === l); });
        infos.forEach(function (x) { x.classList.toggle('active', x.dataset.i === l.dataset.i); });
      };
      l.addEventListener('click', pick);
      l.addEventListener('mouseenter', function () { if (window.matchMedia('(hover: hover)').matches) pick(); });
    });
  }

  /* ---------- contact form (opens email app) ---------- */
  var form = $('[data-contact]');
  if (form) {
    var params = new URLSearchParams(location.search);
    var pre = params.get('service');
    if (pre) { var pk = pre.split(','); $$('input[name=service]', form).forEach(function (c) { if (pk.indexOf(c.dataset.key) > -1) c.checked = true; }); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('.form-error', form);
      var req = $$('[required]', form), ok = true;
      req.forEach(function (f) {
        var bad = !f.value.trim() || (f.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.value));
        f.classList.toggle('invalid', bad);
        if (bad) ok = false;
      });
      err.hidden = ok;
      if (!ok) { $('.invalid', form).focus(); return; }
      var v = function (n) { var f = form.elements[n]; return f ? f.value.trim() : ''; };
      var svcs = $$('input[name=service]:checked', form).map(function (c) { return c.value; });
      var body = [
        'Name: ' + v('name'), 'Company: ' + v('company'), 'Email: ' + v('email'), 'Phone: ' + v('phone'),
        'Services: ' + (svcs.join(', ') || 'Not specified'), 'Project location: ' + v('location'), 'Nearest office: ' + v('office'), '', v('message')
      ].join('\n');
      var subject = 'Proposal request' + (svcs.length ? ': ' + svcs.join(', ') : '') + (v('company') ? ' · ' + v('company') : '');
      location.href = 'mailto:info@cgmengineers.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }

  // Depth gauge: page scroll shown as drilling depth through Florida soil layers.
  var gauge = $('.depth-gauge');
  if (gauge) {
    var ft = $('.depth-ft', gauge), layer = $('.depth-layer', gauge), bit = $('.depth-bit', gauge), fill = $('.depth-fill', gauge);
    var layers = [[0.04, 'Topsoil'], [0.30, 'Fine sand · SP'], [0.52, 'Silty sand · SM'], [0.76, 'Clayey sand · SC'], [1.01, 'Limestone']];
    var tick = false;
    var draw = function () {
      tick = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      var r = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      gauge.classList.toggle('on', scrollY > 200);
      ft.textContent = Math.round(r * 60);
      for (var i = 0; i < layers.length; i++) { if (r < layers[i][0]) { layer.textContent = r < 0.005 ? 'Surface' : layers[i][1]; break; } }
      bit.style.top = 'calc(' + (r * 100) + '% - ' + (r * 4) + 'px)';
      fill.style.height = (r * 100) + '%';
    };
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(draw); } }, { passive: true });
    draw();
  }
})();
