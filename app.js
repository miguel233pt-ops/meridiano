/* Meridiano — front-end (sem dependências). Carregado com "defer". */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var CFG = window.SITE_CONFIG || {};

  /* ---------- Ícones (Lucide) ---------- */
  function icons(scope) {
    (scope || doc).querySelectorAll('i[data-i]').forEach(function (el) {
      if (!el.firstChild) { el.innerHTML = (window.ICONS || {})[el.dataset.i] || ''; el.setAttribute('aria-hidden', 'true'); }
    });
  }
  icons();

  /* ---------- Gráficos SVG ilustrativos ----------
     Séries ILUSTRATIVAS (passeio aleatório determinístico). Não são cotações.
     Para dados reais: ver docs/DADOS-DE-MERCADO.md (TradingView Lightweight Charts + fornecedor licenciado). */
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function walk(n, seed, drift) {
    var r = rng(seed), pts = [], v = 50, i;
    for (i = 0; i < n; i++) { v += (r() - 0.5 + drift) * 6; pts.push(v); }
    var mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts);
    return pts.map(function (p) { return 12 + (p - mn) / ((mx - mn) || 1) * 76; });
  }
  var NS = 'http://www.w3.org/2000/svg';
  function draw(svg) {
    var d = svg.dataset, W = 1000, H = 400, n = +d.n || 80, seed = +d.seed || 7, drift = d.drift ? +d.drift : 0.04;
    var type = d.chart, stroke = d.stroke || 'currentColor', html = '';
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('preserveAspectRatio', 'none');
    if (!svg.hasAttribute('role')) { svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); }
    if (d.grid) for (var g = 1; g < 5; g++) html += '<line x1="0" x2="' + W + '" y1="' + g * H / 5 + '" y2="' + g * H / 5 + '" stroke="' + d.grid + '" vector-effect="non-scaling-stroke"/>';
    var pts = walk(n, seed, drift), x = function (i) { return i * W / (n - 1); }, y = function (v) { return H - v / 100 * H; };
    svg._pts = pts;
    if (type === 'candles') {
      var r = rng(seed + 3), w = W / n * 0.55;
      pts.forEach(function (c, i) {
        var o = i ? pts[i - 1] : c, hi = Math.max(o, c) + r() * 4, lo = Math.min(o, c) - r() * 4, col = c >= o ? (d.up || '#22c55e') : (d.down || '#ef4444');
        var delay = reduce ? 0 : (i * 12);
        html += '<line x1="' + x(i) + '" x2="' + x(i) + '" y1="' + y(hi) + '" y2="' + y(lo) + '" stroke="' + col + '" vector-effect="non-scaling-stroke"/>';
        html += '<rect class="cb" style="animation-delay:' + delay + 'ms" x="' + (x(i) - w / 2) + '" y="' + y(Math.max(o, c)) + '" width="' + w + '" height="' + Math.max(2, Math.abs(y(o) - y(c))) + '" fill="' + col + '"/>';
      });
      if (d.animate !== 'false') svg.classList.add('grow');
    } else if (type === 'bars') {
      var bw = W / n * 0.6;
      pts.forEach(function (v, i) { html += '<rect x="' + (x(i) - bw / 2) + '" y="' + y(v) + '" width="' + bw + '" height="' + (H - y(v)) + '" fill="' + stroke + '" opacity="' + (0.35 + 0.65 * i / n) + '"/>'; });
    } else {
      var path = pts.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join('');
      if (type === 'area') {
        var gid = 'g' + seed + '_' + Math.floor(Math.random() * 1e6);
        html += '<defs><linearGradient id="' + gid + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + (d.fill || stroke) + '" stop-opacity=".35"/><stop offset="1" stop-color="' + (d.fill || stroke) + '" stop-opacity="0"/></linearGradient></defs>';
        html += '<path d="' + path + 'L' + W + ',' + H + 'L0,' + H + 'Z" fill="url(#' + gid + ')"/>';
      }
      html += '<path class="ln" pathLength="1000" style="--len:1000" d="' + path + '" fill="none" stroke="' + stroke + '" stroke-width="' + (d.width || 2) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>';
      if (d.animate === 'true' && !reduce) svg.classList.add('draw');
    }
    svg.innerHTML = html;
  }
  var idle = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  doc.querySelectorAll('svg[data-chart]').forEach(function (s) { if (s.dataset.defer) idle(function () { draw(s); }); else draw(s); });

  /* Tooltip: índice ilustrativo (0–100), nunca um preço */
  doc.querySelectorAll('.chart-wrap').forEach(function (wrap) {
    var svg = wrap.querySelector('svg[data-chart]'), tip = wrap.querySelector('.chart-tip');
    if (!svg || !tip) return;
    svg.addEventListener('pointermove', function (e) {
      var b = svg.getBoundingClientRect(), pts = svg._pts || [], i = Math.round((e.clientX - b.left) / b.width * (pts.length - 1));
      if (i < 0 || i >= pts.length) return;
      tip.textContent = 'Índice ilustrativo · ' + pts[i].toFixed(1);
      tip.style.left = Math.min(e.clientX - b.left + 12, b.width - 160) + 'px'; tip.style.top = (e.clientY - b.top - 30) + 'px'; tip.style.opacity = 1;
    });
    svg.addEventListener('pointerleave', function () { tip.style.opacity = 0; });
  });

  /* Separadores dos gráficos (par / período): regeneram a série ilustrativa */
  doc.querySelectorAll('[data-tabs]').forEach(function (group) {
    var target = doc.getElementById(group.dataset.tabs), label = doc.getElementById(group.dataset.label || '');
    var btns = group.querySelectorAll('button');
    btns.forEach(function (b, idx) {
      b.addEventListener('click', function () {
        btns.forEach(function (o) { o.setAttribute('aria-selected', 'false'); }); b.setAttribute('aria-selected', 'true');
        if (b.dataset.seed) target.dataset.seed = b.dataset.seed;
        if (b.dataset.n) target.dataset.n = b.dataset.n;
        if (label && b.dataset.label) label.textContent = b.dataset.label;
        draw(target);
      });
      b.addEventListener('keydown', function (e) {
        var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!k) return;
        var nb = btns[(idx + k + btns.length) % btns.length]; nb.focus(); nb.click();
      });
    });
  });

  /* ---------- Animações de entrada (IntersectionObserver) ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    doc.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  } else doc.querySelectorAll('.rv').forEach(function (el) { el.classList.add('is-in'); });

  /* ---------- Navegação ---------- */
  var burger = doc.querySelector('.burger'), mnav = doc.getElementById('mobile-nav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', String(open)); mnav.classList.toggle('open', open); mnav.hidden = !open;
      burger.querySelector('i').innerHTML = ''; burger.querySelector('i').dataset.i = open ? 'x' : 'menu'; icons(burger);
      doc.body.style.overflow = open ? 'hidden' : '';
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { burger.click(); burger.focus(); } });
  }
  doc.querySelectorAll('.has-sub > button').forEach(function (b) {
    b.addEventListener('click', function () { var li = b.parentElement, o = !li.classList.contains('open'); li.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); });
    b.parentElement.addEventListener('keydown', function (e) { if (e.key === 'Escape') { b.parentElement.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); b.focus(); } });
  });
  doc.addEventListener('click', function (e) { doc.querySelectorAll('.has-sub.open').forEach(function (li) { if (!li.contains(e.target)) { li.classList.remove('open'); li.querySelector('button').setAttribute('aria-expanded', 'false'); } }); });

  /* ---------- Consentimento de cookies e analytics ---------- */
  var CK = 'mrd_consent';
  function getConsent() { try { return JSON.parse(localStorage.getItem(CK) || 'null'); } catch (e) { return null; } }
  function setConsent(c) { c.date = new Date().toISOString(); c.v = 1; try { localStorage.setItem(CK, JSON.stringify(c)); } catch (e) {} applyConsent(c); }
  window.dataLayer = window.dataLayer || [];
  function track(ev, params) { var c = getConsent(); if (c && c.analytics) window.dataLayer.push(Object.assign({ event: ev }, params || {})); }
  window.mrdTrack = track;
  var loaded = false;
  function applyConsent(c) {
    if (!c || !c.analytics || loaded) return;
    loaded = true;
    if (CFG.gtmId) {
      window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      var s = doc.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(CFG.gtmId); doc.head.appendChild(s);
    } else if (CFG.ga4Id) {
      var g = doc.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.ga4Id); doc.head.appendChild(g);
      window.gtag = function () { window.dataLayer.push(arguments); }; window.gtag('js', new Date()); window.gtag('config', CFG.ga4Id, { anonymize_ip: true });
    }
  }
  var banner = doc.getElementById('cookie');
  function showBanner() { if (banner) { banner.classList.add('show'); banner.hidden = false; } }
  function hideBanner() { if (banner) { banner.classList.remove('show'); banner.hidden = true; } }
  if (banner) {
    var c0 = getConsent();
    if (!c0) showBanner(); else applyConsent(c0);
    banner.addEventListener('click', function (e) {
      var a = e.target.closest('[data-ck]'); if (!a) return;
      var act = a.dataset.ck;
      if (act === 'all') { setConsent({ necessary: true, analytics: true }); hideBanner(); }
      else if (act === 'none') { setConsent({ necessary: true, analytics: false }); hideBanner(); }
      else if (act === 'prefs') { banner.classList.toggle('expanded'); }
      else if (act === 'save') { setConsent({ necessary: true, analytics: !!doc.getElementById('ck-analytics').checked }); hideBanner(); }
    });
  }
  doc.querySelectorAll('[data-open-cookies]').forEach(function (b) {
    b.addEventListener('click', function () { var c = getConsent(); var cb = doc.getElementById('ck-analytics'); if (cb) cb.checked = !!(c && c.analytics); banner.classList.add('expanded'); showBanner(); });
  });
  doc.addEventListener('click', function (e) { var t = e.target.closest('[data-track]'); if (t) track('cta_click', { cta: t.dataset.track, page: location.pathname }); });

  /* ---------- Formulário de captação ---------- */
  function validate(f) {
    var errs = {}, v = function (n) { return (f.elements[n] && f.elements[n].value || '').trim(); };
    if (v('name').length < 2) errs.name = 'Indique o seu nome.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('email'))) errs.email = 'Indique um email válido.';
    var ph = v('phone').replace(/[\s().-]/g, '');
    if (!/^(\+351|00351)?[29]\d{8}$/.test(ph) && !/^(\+|00)(?!351)\d{8,15}$/.test(ph)) errs.phone = 'Indique um número válido (ex.: 912 345 678).';
    if (f.elements.region && !v('region')) errs.region = 'Selecione a região.';
    if (f.querySelectorAll('input[name=markets]:checked').length === 0) errs.markets = 'Escolha pelo menos um mercado.';
    if (f.elements.experience && !v('experience')) errs.experience = 'Indique a sua experiência.';
    if (!f.elements.consent.checked) errs.consent = 'É necessário o seu consentimento para o contactarmos.';
    return errs;
  }
  function showErrs(f, errs) {
    f.querySelectorAll('[data-err]').forEach(function (el) { el.textContent = errs[el.dataset.err] || ''; });
    ['name', 'email', 'phone', 'region', 'experience'].forEach(function (n) { var el = f.elements[n]; if (el) el.setAttribute('aria-invalid', errs[n] ? 'true' : 'false'); });
  }
  doc.querySelectorAll('form[data-lead]').forEach(function (f) {
    var status = f.querySelector('.form-status'), btn = f.querySelector('button[type=submit]');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var errs = validate(f); showErrs(f, errs);
      var first = Object.keys(errs)[0];
      if (first) { var el = f.elements[first]; (el && el.focus ? el : f.querySelector('[name=' + first + ']')).focus(); return; }
      var data = {
        name: f.elements.name.value.trim(), email: f.elements.email.value.trim(), phone: f.elements.phone.value.trim(),
        region: f.elements.region ? f.elements.region.value : '', experience: f.elements.experience ? f.elements.experience.value : '',
        markets: Array.prototype.map.call(f.querySelectorAll('input[name=markets]:checked'), function (c) { return c.value; }),
        message: f.elements.message ? f.elements.message.value.trim() : '', consent: true, website: f.elements.website.value,
        source: f.dataset.lead, page: location.pathname
      };
      if (CFG.formMode === 'demo') { status.className = 'form-status full show ok'; status.innerHTML = '<i data-i="info"></i><span>Versão de demonstração: o formulário está validado, mas o pedido não é enviado.</span>'; icons(status); status.focus(); return; }
      btn.disabled = true; var old = btn.innerHTML; btn.textContent = 'A enviar…';
      fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (res.ok) {
            status.className = 'form-status full show ok'; status.innerHTML = '<i data-i="check"></i><span>Pedido enviado. Obrigado — respondemos em até 1 dia útil.</span>';
            f.reset(); track('generate_lead', { source: data.source, markets: data.markets.join(',') });
          } else {
            if (res.j && res.j.errors) showErrs(f, res.j.errors);
            status.className = 'form-status full show bad'; status.innerHTML = '<i data-i="alert"></i><span>' + ((res.j && res.j.message) || 'Não foi possível enviar. Verifique os campos.') + '</span>';
          }
        })
        .catch(function () { status.className = 'form-status full show bad'; status.innerHTML = '<i data-i="alert"></i><span>Sem ligação ao servidor. Tente novamente dentro de instantes.</span>'; })
        .then(function () { icons(status); btn.disabled = false; btn.innerHTML = old; status.focus(); });
    });
  });

  /* ---------- Glossário: pesquisa ---------- */
  var gq = doc.getElementById('gq');
  if (gq) {
    var terms = doc.querySelectorAll('.term'), empty = doc.getElementById('gempty'), count = doc.getElementById('gcount');
    var norm = function (s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); };
    gq.addEventListener('input', function () {
      var q = norm(gq.value.trim()), shown = 0;
      terms.forEach(function (t) { var hit = !q || norm(t.textContent).indexOf(q) > -1; t.hidden = !hit; if (hit) shown++; });
      empty.style.display = shown ? 'none' : 'block'; count.textContent = shown + (shown === 1 ? ' termo' : ' termos');
    });
  }

  /* ---------- Análises: filtro por categoria ---------- */
  var filt = doc.querySelector('[data-filter]');
  if (filt) {
    filt.addEventListener('change', function () {
      var v = (filt.querySelector('input:checked') || {}).value || 'todas';
      doc.querySelectorAll('[data-cat]').forEach(function (p) { p.hidden = !(v === 'todas' || p.dataset.cat === v); });
    });
  }
})();
