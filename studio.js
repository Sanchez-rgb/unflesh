(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const zh = () => document.documentElement.lang.startsWith('zh');
  const file = location.protocol === 'file:';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 920px)');
  const menu = $('#menu');
  const toggle = $('#toggle');
  function setMenu(open) {
    menu.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => {
    setMenu(!menu.hasAttribute('data-open'));
    if (menu.hasAttribute('data-open') && !matchMedia('(pointer: coarse)').matches) menu.querySelector('a').focus();
  });
  document.addEventListener('click', e => {
    if (!toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.hasAttribute('data-open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('header')) setMenu(false);
  });
  compact.addEventListener('change', () => setMenu(false));

  // A local Three.js renderer with a three-state photographic fallback.
  const canvas = $('#pad');
  const model = $('.model');
  const poster = $('#poster');
  const split = $('#split');
  const hint = $('#spinHint');
  const origin = 65;
  let unit, animation = 0;
  function update(value) {
    const amount = Math.max(0, Math.min(100, Math.round(value)));
    split.value = amount;
    split.style.setProperty('--fill', amount + '%');
    if (unit) {
      if (amount !== origin) model.classList.add('engaged');
      unit.setProgress(amount / 100);
    } else {
      const fileName = amount < 33 ? '-closed' : amount > 82 ? '-open' : '';
      const url = 'media/orbit-hero' + fileName + '.webp?v=blue';
      if (poster.getAttribute('src') !== url) poster.src = url;
    }
  }
  function shift(to) {
    cancelAnimationFrame(animation);
    if (!unit || reduced.matches) return update(to);
    const start = performance.now();
    const from = Number(split.value);
    function frame(now) {
      const elapsed = Math.min(1, (now - start) / 590);
      const ease = elapsed < .5 ? 4 * elapsed ** 3 : 1 - ((-2 * elapsed + 2) ** 3) / 2;
      update(from + ease * (to - from));
      if (elapsed < 1) animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }
  function fallback() {
    unit?.destroy();
    unit = null;
    hint.hidden = true;
    model.classList.remove('live', 'engaged');
    canvas.tabIndex = -1;
    update(Number(split.value));
  }
  function mount() {
    try {
      unit = window.OrbitHero.mount(canvas, { progress: origin / 100 });
      update(Number(split.value));
      canvas.tabIndex = 0;
      model.classList.add('live');
      hint.hidden = false;
    } catch { fallback(); }
  }
  split.addEventListener('input', () => {
    cancelAnimationFrame(animation);
    update(Number(split.value));
  });
  all('[data-split]').forEach(btn => btn.addEventListener('click', () => shift(Number(btn.dataset.split))));
  $('#restore').addEventListener('click', () => {
    cancelAnimationFrame(animation);
    unit?.reset();
    model.classList.remove('engaged');
    update(origin);
  });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  canvas.addEventListener('webglcontextrestored', mount);
  canvas.addEventListener('pointerdown', () => { if (unit) model.classList.add('engaged'); });
  canvas.addEventListener('keydown', e => {
    if (!unit) return;
    if (['ArrowLeft', 'ArrowRight', 'Home'].includes(e.key)) {
      e.preventDefault();
      if (e.key === 'Home') $('#restore').click();
      else {
        model.classList.add('engaged');
        unit.setAngle(unit.angle + (e.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 12);
      }
    }
  });
  const loader = document.createElement('script');
  loader.src = 'media/orbit-hero.js?v=blue';
  loader.onload = mount;
  loader.onerror = fallback;
  loader.fetchPriority = 'low';
  if (navigator.connection?.saveData) {
    $('.instrument').addEventListener('pointerdown', () => document.head.append(loader), {once:true});
    canvas.addEventListener('focus', () => { if (!loader.isConnected) document.head.append(loader); }, {once:true});
  } else document.head.append(loader);
  $('#to-orbit').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    $('#orbit').scrollIntoView({block:'center'});
    (unit ? canvas : split).focus({preventScroll:true});
  });

  // The live demo receives the language only. Keep draft inquiries in their own frame.
  const rfq = $('#rfq');
  function localizeFrame() {
    rfq.contentWindow?.postMessage({zh:zh()}, file ? '*' : location.origin);
  }
  let queuedSpec;
  function sendSpec() {
    if (queuedSpec) rfq.contentWindow?.postMessage({quoteExample:queuedSpec}, file ? '*' : location.origin);
  }
  rfq.addEventListener('load', () => { localizeFrame(); sendSpec(); });
  window.addEventListener('message', e => {
    if (e.source !== rfq.contentWindow || (e.origin !== location.origin && !(file && e.origin === 'null'))) return;
    const height = e.data?.requestDemoHeight;
    if (Number.isFinite(height) && height > 150 && height < 1600) rfq.style.height = Math.ceil(height) + 'px';
  });
  document.addEventListener('studio:lang', localizeFrame);
  rfq.src = 'requests/index.html?lang=' + (zh() ? 'zh' : 'en');

  const tabs = all('[role=tab]');
  const service = $('#service');
  let manualService = false;
  service.addEventListener('change', e => { if (e.isTrusted) manualService = true; });
  function select(tab,focus,initial = false) {
    tabs.forEach(item => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    });
    if (!initial) {
      const key = tab.getAttribute('aria-controls');
      document.getElementById(key).classList.add('reveal');
      if (!manualService && !$('#brief').value.trim() && !$('#budget').value.trim() && !$('#timeline').value.trim()) {
        service.value = key;
        service.dispatchEvent(new Event('change'));
      }
      if (!file) {
        const url = new URL(location.href);
        url.searchParams.set('service',key);
        url.hash='services';
        history.replaceState(history.state, '', url);
      }
    }
    if (focus) tab.focus({preventScroll:true});
  }
  tabs.forEach((tab,index) => {
    tab.addEventListener('click', () => {
      select(tab, false);
      $('#services').scrollIntoView({block:'start'});
    });
    tab.addEventListener('keydown', e => {
      const next = {ArrowRight:(index + 1) % tabs.length, ArrowLeft:(index + tabs.length - 1) % tabs.length, Home:0, End:tabs.length - 1}[e.key];
      if (Number.isInteger(next)) {
        e.preventDefault();
        select(tabs[next], true);
      }
    });
  });
  const params = new URLSearchParams(location.search);
  const fromLink = tabs.find(t => t.getAttribute('aria-controls') === params.get('service'));
  if (fromLink) select(fromLink, false, true);
  const switches = $('#switches'), quantity = $('#qty');
  $('#handoff').addEventListener('click', () => {
    setQuantity(true);
    queuedSpec = {switches:switches.value, quantity:Number(quantity.value)};
    select($('#tools-tab'), false);
    rfq.loading = 'eager';
    sendSpec();
    rfq.focus({preventScroll:true});
    rfq.scrollIntoView({block:'center'});
  });
  function setQuantity(force) {
    if (force) quantity.value = Math.min(9999, Math.max(1, Math.round(Number(quantity.value) || 1)));
    $('#spec').textContent = quantity.value && quantity.validity.valid
      ? 'ORB–06–' + switches.value + ' × ' + Number(quantity.value).toLocaleString('en-US')
      : '1 – 9,999';
    $('#less').disabled = +quantity.value <= 1;
    $('#more').disabled = +quantity.value >= 9999;
  }
  switches.onchange = () => setQuantity(true);
  quantity.oninput = () => setQuantity(false);
  quantity.onchange = () => setQuantity(true);
  $('#less').onclick = () => { quantity.stepDown(); setQuantity(true); };
  $('#more').onclick = () => { quantity.stepUp(); setQuantity(true); };
  all('[data-stage]').forEach(stage => {
    stage.addEventListener('click', () => {
      all('[data-stage]').forEach(el => el.setAttribute('aria-pressed', String(el === stage)));
      $('.enlarge img').src = 'media/' + stage.dataset.file + '.jpg';
    });
  });
})();
