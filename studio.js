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

  const navItems = all('#menu a');
  let pendingNav = false;
  function navState() {
    pendingNav=false;
    const current=navItems.filter(link => $(link.hash).getBoundingClientRect().top<=window.innerHeight*.3).at(-1);
    for (const link of navItems) {
      if (link===current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll',()=>{ if(!pendingNav){pendingNav=true;requestAnimationFrame(navState);} },{passive:true});
  navState();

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
  const deep = new URLSearchParams(location.search).get('work');
  const instrument = $('.instrument');
  const loadModel = () => { if (!loader.isConnected) document.head.append(loader); };
  instrument.addEventListener('pointerdown', loadModel, {once:true});
  instrument.addEventListener('focusin', loadModel, {once:true});
  if (!navigator.connection?.saveData && !deep) {
    if ('IntersectionObserver' in window) {
      const visibility = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { visibility.disconnect(); loadModel(); }
      }, {rootMargin:'160px'});
      visibility.observe(instrument);
    } else loadModel();
  }
  $('#to-orbit').addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    $('#orbit').scrollIntoView({block:'center'});
    (unit ? canvas : split).focus({preventScroll:true});
  });

  // Only sample selections and language are shared with the demo.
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
  rfq.src = 'requests/index.html?v=4&lang=' + (zh() ? 'zh' : 'en');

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
      if (!manualService && $('#reference').hidden && !$('#brief').value.trim() && !$('#budget').value.trim() && !$('#timeline').value.trim()) {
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
    if (tab !== $('#tools-tab')) $('#from-config').hidden=true;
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
  window.addEventListener('popstate',()=>{
    const key = new URL(location.href).searchParams.get('service');
    const tab = tabs.find(t=>t.getAttribute('aria-controls')===key);
    if (tab) select(tab,false,true);
  });
  const config = $('#config-form');
  const switches = $('#switches'), quantity = $('#qty'), date = $('#needed'), city = $('#destination');
  const localDay = days => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  };
  date.min = localDay(1);
  date.defaultValue = localDay(30);
  const finishes = {
    graphite:['media/orbit-hero-closed.webp?v=blue','G'],
    silver:['media/orbit-silver.webp','S'],
    white:['media/orbit-white.webp','W']
  };
  function renderConfig(report=false) {
    const finish = config.elements.finish.value;
    const [src, code] = finishes[finish];
    const img = $('#variant-img');
    if (img.getAttribute('src') !== src) img.src = src;
    img.alt = 'Orbit 06 · ' + config.querySelector('input:checked + span').textContent;
    const number = quantity.valueAsNumber;
    const issue = !Number.isInteger(number) || number < 1 || number > 9999 ? quantity :
      (!date.validity.valid || date.value.length !== 10 || date.value < localDay(1)) ? date : null;
    const error = $('#config-error');
    error.hidden = !issue || !report;
    for (const el of [quantity,date]) {
      el.setAttribute('aria-invalid', String(!error.hidden && issue===el));
      el.setAttribute('aria-describedby','config-error');
    }
    if (issue && report) {
      error.textContent = issue===quantity
        ? (zh()?'数量须为 1 至 9,999 的整数。':'Enter a whole quantity from 1 to 9,999.')
        : (zh()?'请选今天以后的日期。':'Choose a delivery date after today.');
      issue.focus();
    }
    $('#spec').textContent = 'ORB–06–' + code + '–' + switches.value + ' × ' +
      (issue===quantity?'—':number.toLocaleString('en-US'));
    $('#less').disabled = number<=1;
    $('#more').disabled = number>=9999;
    return !issue;
  }
  function configure(e){
    e.preventDefault();
    select($('#web-tab'), false);
    $('#from-config').hidden=true;
    $('#services').scrollIntoView({block:'start'});
    $('#web-tab').focus({preventScroll:true});
  }
  $('#configure').onclick=configure;
  $('#revise-config').onclick=configure;
  config.addEventListener('submit', e=>{
    e.preventDefault();
    if (!renderConfig(true)) return;
    queuedSpec = {switches:switches.value,quantity:quantity.valueAsNumber,finish:config.elements.finish.value,
      destination:city.value,date:date.value};
    select($('#tools-tab'), false);
    $('#from-config').hidden=false;
    rfq.loading='eager';
    sendSpec();
    $('#revise-config').focus({preventScroll:true});
    // The sales panel changes height when its fields are measured after the tab switch.
    // Keep the tab row or the edit control aligned just below the fixed header.
    (compact.matches ? $('.intake') : $('#services')).scrollIntoView({block:'start'});
  });
  for(const type of ['change','input']) config.addEventListener(type,()=>renderConfig());
  config.onreset=()=>requestAnimationFrame(()=>renderConfig());
  $('#less').onclick=()=>{quantity.stepDown();renderConfig()};
  $('#more').onclick=()=>{quantity.stepUp();renderConfig()};
  document.addEventListener('studio:lang',()=>renderConfig(!$('#config-error').hidden));
  renderConfig();

  all('[data-stage]').forEach(stage => {
    stage.addEventListener('click', () => {
      all('[data-stage]').forEach(el => el.setAttribute('aria-pressed', String(el === stage)));
      $('.enlarge img').src = 'media/' + stage.dataset.file + '.jpg';
    });
  });
})();
