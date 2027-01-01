(() => {
  'use strict';
  const id = key => document.getElementById(key);
  const main = document.querySelector('main');
  const message = id('message');
  const controls = [...document.querySelectorAll('.samples button')];
  const translations = [...document.querySelectorAll('[data-zh]')].map(el => [el, el.textContent]);
  const fields = ['model', 'quantity', 'finish', 'destination', 'date'];
  const examples = [
    [
      'Hi, could you quote 48 Orbit 06 controllers in graphite? We need them shipped to Rotterdam by 15 Sep 2027.',
      '你好，想订 48 台石墨黑的 Orbit 06 桌面控制器，麻烦报个价。请在 2027 年 9 月 15 日前送到鹿特丹。'
    ],
    [
      'We’re fitting out a new office. Can you quote 120 white Orbit 06 units, including delivery to Seattle?',
      '新办公室准备采购白色 Orbit 06，共 120 台。请问送到西雅图，含运费一共多少钱？'
    ],
    [
      'Please quote the silver Orbit 06 for 24 or 48 units. Ship to Lisbon by October 2, 2027.',
      '银色 Orbit 06，想比较一下订 24 台和 48 台的价格。送至里斯本，要求 2027-10-02 前到货。'
    ]
  ];
  const custom = examples.length;
  const switches = {
    LN: ['Linear', '线性轴', /\b(?:linear|LN)\b|线性轴/i],
    TC: ['Tactile', '段落轴', /\b(?:tactile|TC)\b|段落轴/i],
    SL: ['Silent', '静音轴', /\b(?:silent|SL)\b|静音轴/i]
  };
  const finishes = [
    [/\bgraphite\b|石墨黑|石墨灰/i, 'Graphite', '石墨黑', '#46484b'],
    [/\bwhite\b|白色|瓷白/i, 'White', '白色', '#faf9f4'],
    [/\bsilver\b|银色|银灰/i, 'Silver', '银色', '#c5c6ca'],
    [/\bblack\b|(?<!石墨)黑色/i, 'Black', '黑色', '#141518'],
    [/\bblue\b|蓝色/i, 'Blue', '蓝色', '#4263a0'],
    [/\bred\b|红色/i, 'Red', '红色', '#bb392f']
  ];
  const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  const edits = new Map();
  let zh = new URLSearchParams(location.search).get('lang') === 'zh';
  let active = 0;
  let record;
  const tr = (en, cn) => zh ? cn : en;
  const example = () => tr(...examples[active]);

  function receiveConfiguration({ switches: code, quantity }) {
    if (typeof code !== 'string' || !Object.hasOwn(switches, code)) return;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) return;
    const [en, cn] = switches[code];
    examples[custom] = [
      'Please quote ' + quantity + ' graphite Orbit 06 controller' + (quantity === 1 ? '' : 's') + ' with ' + en + ' switches. Ship to Berlin by 12 May 2027.',
      '想订 ' + quantity + ' 台石墨黑 Orbit 06（' + cn + '），麻烦报个价。请在 2027 年 5 月 12 日前送到柏林。'
    ];
    if (!controls[custom]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '04';
      button.addEventListener('click', () => select(custom));
      controls[0].parentElement.append(button);
      controls.push(button);
      document.querySelector('header').classList.add('configured');
    }
    edits.delete(custom);
    select(custom);
  }

  // Multiple distinct matches need a person to choose. Never guess between variants.
  function resolve(values) {
    const unique = [...new Set(values)];
    if (unique.length === 1 && unique[0]) return { value: unique[0] };
    return { issue: unique.length ? tr('Check', '待确认') : tr('Missing', '缺失') };
  }

  function parseDates(text) {
    const dates = [];
    function add(year, month, day) {
      const d = new Date(Date.UTC(+year, +month - 1, +day));
      const valid = d.getUTCMonth() + 1 === +month && d.getUTCDate() === +day;
      dates.push(valid ? d.toISOString().slice(0, 10) : '');
    }
    for (const [, y, m, d] of text.matchAll(/(20\d\d)\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})(?!\d)/g)) add(y, m, d);
    for (const [, d, name, y] of text.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})[.,]?\s+(20\d\d)\b/gi)) {
      add(y, months.indexOf(name.toLowerCase().slice(0, 3)) + 1, d);
    }
    for (const [, name, d, y] of text.matchAll(/\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d\d)\b/gi)) {
      add(y, months.indexOf(name.toLowerCase().slice(0, 3)) + 1, d);
    }
    return resolve(dates);
  }

  function parse(text) {
    text = text.normalize('NFKC').replace(/(\d),(?=\d{3}\b)/g, '$1');
    const model = /\borbit[\s-]*0?6(?!\d)/i;
    const product = resolve(model.test(text) ? ['Orbit 06'] : []);
    if (active === custom && product.value) {
      const found = Object.values(switches).filter(([, , pattern]) => pattern.test(text));
      if (found.length === 1) product.value += ' · ' + tr(found[0][0], found[0][1]);
      else product.issue = found.length ? tr('Check switch', '请核对轴体') : tr('Missing switch', '缺少轴体');
    }
    const colors = finishes.filter(([pattern]) => pattern.test(text));
    const finish = resolve(colors.map(([, en, cn]) => tr(en, cn)));
    if (finish.value) finish.swatch = colors[0][3];
    const quantities = [];
    const stripped = text.replace(model, ' units ').replace(/\b(graphite|silver|black|white|blue|red)\b/gi, ' ');
    for (const [, n] of stripped.matchAll(/(?<![\d./-])(\d{1,8})\s*(?=(?:(?:or|and|或)\s*\d+\s*)?(?:units?\b|pcs?\b|pieces?\b|controllers?\b|[x×台件个套]))/gi)) quantities.push(+n);
    for (const [, n] of text.matchAll(/(?:\b(?:qty|quantity)\b|数量)\s*[:=]?\s*(\d{1,8})/gi)) quantities.push(+n);
    const destinations = [];
    const to = /\b(?:(?:ship(?:ped|ping)?|deliver(?:ed|y)?|send)\b[^.!?;\n]{0,80}?\bto|destination)\s*:?\s+([\p{L}'’ -]+)/giu;
    for (const [, place] of text.matchAll(to)) {
      destinations.push(place.split(/\s+(?:by|before|on|in|for|and|no later|with|around|please|due)\b/i)[0].trim());
    }
    for (const [, place] of text.matchAll(/(?:送到|送达|送往|发往|送至|寄到|寄往|发至|收货地(?:址)?|目的地)\s*:?\s*([\p{L} -]+)/gu)) {
      destinations.push(place.split(/(?:需|希望|请|并|预计|要求|交货|到货)/)[0].trim());
    }
    return {
      model: product,
      quantity: resolve(quantities),
      finish,
      destination: resolve(destinations),
      date: parseDates(text)
    };
  }

  function fitText() {
    message.style.height = '0';
    message.style.height = Math.min(330, Math.max(88, message.scrollHeight + 1)) + 'px';
  }

  function render() {
    record = parse(message.value);
    const issues = fields.filter(key => record[key].issue);
    for (const key of fields) {
      const cell = id(key);
      const { value, issue, swatch } = record[key];
      const formatted = key === 'quantity' ? value + tr(value === 1 ? ' unit' : ' units', ' 台') : value;
      cell.textContent = issue && value ? value + ' · ' + issue : issue || formatted;
      cell.classList.toggle('issue', !!issue);
      cell.toggleAttribute('data-swatch', !!swatch);
      if (swatch) cell.style.setProperty('--swatch', swatch);
    }
    id('count').textContent = (fields.length - issues.length) + ' / ' + fields.length;
    id('state').parentElement.classList.toggle('issue', !!issues.length);
    id('state-icon').setAttribute('d', issues.length ? 'M10 6v5m0 3h.01' : 'm6 10 3 3 5-6');
    let state = tr('Ready for review', '规格单已整理，请核对');
    if (issues.length > 1) state = tr(issues.length + ' fields need review', issues.length + ' 项信息待确认');
    if (issues.length === 1) {
      const label = id(issues[0]).previousElementSibling.textContent;
      const field = { destination: 'destination', date: 'delivery date' }[issues[0]] || label.toLowerCase();
      state = issues[0] === 'model' && record.model.value
        ? tr('Confirm the switch type', '请确认轴体')
        : tr('Confirm the ' + field, '请确认' + label);
    }
    id('state').textContent = state;
    id('reset').disabled = message.value === example();
    id('export').disabled = !message.value.trim();
    fitText();
  }

  function select(index) {
    active = index;
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    message.value = edits.get(active) ?? example();
    render();
  }

  function localize(chinese) {
    zh = chinese;
    document.documentElement.lang = tr('en', 'zh-CN');
    document.title = tr('Quote intake', '询价整理') + ' · Unflesh Studio';
    translations.forEach(([el, en]) => el.textContent = tr(en, el.dataset.zh));
    message.placeholder = tr('Try “12 silver Orbit 06 units, ship to Paris by 2027-05-21”.', '例如，订 12 台银色 Orbit 06，2027-05-21 前送到巴黎。');
    select(active);
  }

  // Treat user-supplied text as text, even when a spreadsheet would read it as a formula.
  function csvCell(value) {
    const text = String(value);
    const prefix = /^\s*[=+\-@]/.test(text) ? "'" : '';
    return '"' + prefix + text.replace(/"/g, '""') + '"';
  }

  id('export').addEventListener('click', () => {
    const headers = fields.map(key => id(key).previousElementSibling.textContent);
    const row = fields.map(key => record[key].value ?? '');
    const issues = fields.flatMap((key, i) => record[key].issue ? [headers[i] + ' — ' + record[key].issue] : []);
    headers.push(tr('Check before quoting', '待核对'), tr('Buyer message', '买家询价'));
    row.push(issues.join(' / '), message.value);
    const csv = [headers, row].map(line => line.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'unflesh-inquiry-0' + (active + 1) + '.csv';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  });

  controls.forEach((button, i) => button.addEventListener('click', () => select(i)));
  message.addEventListener('input', () => {
    if (message.value === example()) edits.delete(active);
    else edits.set(active, message.value);
    render();
  });
  id('reset').addEventListener('click', () => {
    edits.delete(active);
    select(active);
    message.focus({ preventScroll: true });
  });
  const offline = location.protocol === 'file:';
  window.addEventListener('message', event => {
    if (event.source !== parent || (event.origin !== location.origin && !(offline && event.origin === 'null'))) return;
    if (typeof event.data?.zh === 'boolean') localize(event.data.zh);
    if (event.data?.quoteExample) receiveConfiguration(event.data.quoteExample);
  });
  localize(zh);
  document.fonts.ready.then(fitText);
  let width = 0;
  let height = 0;
  new ResizeObserver(() => {
    if (width !== main.clientWidth) {
      width = main.clientWidth;
      fitText();
    }
    const current = Math.ceil(main.getBoundingClientRect().height);
    if (height !== current && parent !== window) {
      height = current;
      parent.postMessage({ requestDemoHeight: height }, offline ? '*' : location.origin);
    }
  }).observe(main);
})();
