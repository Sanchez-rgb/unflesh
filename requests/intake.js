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
  const destinations = { London: '伦敦', Berlin: '柏林', Singapore: '新加坡', Toronto: '多伦多', Shanghai: '上海', Sydney: '悉尼' };
  const finishOptions = { graphite: '石墨黑', white: '白色', silver: '银色' };
  const edits = new Map();
  const reviews = new Map();
  const editors = {};
  let zh = new URLSearchParams(location.search).get('lang') === 'zh';
  let active = 0;
  let record;
  let invalid;
  let copyRevision = 0;
  const tr = (en, cn) => zh ? cn : en;
  const example = () => tr(...examples[active]);
  const labelOf = key => id(key).previousElementSibling.textContent;
  const review = () => reviews.get(active);

  function validDate(value) {
    if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return false;
    const d = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
  }

  function receiveConfiguration({ switches: code, quantity, finish = 'graphite', destination = 'Berlin', date = '2027-05-12' }) {
    if (typeof code !== 'string' || !Object.hasOwn(switches, code)) return;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 9999) return;
    if (typeof finish !== 'string' || !Object.hasOwn(finishOptions, finish)) return;
    if (typeof destination !== 'string' || !Object.hasOwn(destinations, destination)) return;
    if (typeof date !== 'string' || !validDate(date)) return;
    const [en, cn] = switches[code];
    const pair = [
      'Please quote ' + quantity + ' ' + finish + ' Orbit 06 controller' + (quantity === 1 ? '' : 's') + ' with ' + en + ' switches. Ship to ' + destination + ' by ' + date + '.',
      '想订 ' + quantity + ' 台' + finishOptions[finish] + ' Orbit 06（' + cn + '），麻烦报个价。请在 ' + date + ' 前送到' + destinations[destination] + '。'
    ];
    if (examples[custom]?.[0] !== pair[0]) {
      edits.delete(custom);
      reviews.delete(custom);
      examples[custom] = pair;
    }
    if (!controls[custom]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = '04';
      button.addEventListener('click', () => select(custom));
      controls[0].parentElement.append(button);
      controls.push(button);
      document.querySelector('header').classList.add('configured');
    }
    select(custom);
  }

  // Multiple distinct matches need a person to choose. Never guess between variants.
  function resolve(values) {
    const unique = [...new Set(values)];
    if (unique.length === 1 && unique[0]) return { value: unique[0] };
    return { issue: unique.length ? tr('Check', '待确认') : tr('Missing', '缺失'), candidates: unique.filter(Boolean) };
  }

  function parseDates(text) {
    const dates = [];
    function add(year, month, day) {
      const d = new Date(Date.UTC(+year, +month - 1, +day));
      const valid = d.getUTCMonth() + 1 === +month && d.getUTCDate() === +day;
      dates.push(valid ? d.toISOString().slice(0, 10) : '');
    }
    for (const [, y, m, d] of text.matchAll(/(?<!\d)([1-9]\d{3})\s*[-/.年]\s*(\d{1,2})\s*[-/.月]\s*(\d{1,2})(?!\d)/g)) add(y, m, d);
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
    const places = [];
    const to = /\b(?:(?:ship(?:ped|ping)?|deliver(?:ed|y)?|send)\b[^.!?;\n]{0,80}?\bto|destination)\s*:?\s+([\p{L}'’ -]+)/giu;
    for (const [, place] of text.matchAll(to)) {
      places.push(place.split(/\s+(?:by|before|on|in|for|and|no later|with|around|please|due)\b/i)[0].trim());
    }
    for (const [, place] of text.matchAll(/(?:送到|送达|送往|发往|送至|寄到|寄往|发至|收货地(?:址)?|目的地)\s*:?\s*([\p{L} -]+)/gu)) {
      places.push(place.split(/(?:需|希望|请|并|预计|要求|交货|到货)/)[0].trim());
    }
    return {
      model: product,
      quantity: resolve(quantities),
      finish,
      destination: resolve(places),
      date: parseDates(text)
    };
  }

  function fitText() {
    message.style.height = '0';
    message.style.height = Math.min(330, Math.max(88, message.scrollHeight + 1)) + 'px';
  }

  // A correction lives with this example. It never rewrites the buyer's wording.
  function corrected(key, raw) {
    const value = raw.trim();
    if (!value) return resolve([]);
    const bad = error => ({ issue: tr('Check', '待确认'), error, raw: value });
    if (key === 'quantity') {
      if (!/^[1-9]\d{0,7}$/.test(value)) return bad(tr('Enter a positive whole number up to 8 digits.', '请输入不超过 8 位的正整数。'));
      return { value: Number(value) };
    }
    if (key === 'date' && !validDate(value)) return bad(tr('Use a valid date, e.g. 2027-09-15.', '请填写有效日期，例如 2027-09-15。'));
    if (key === 'model' && !/[\p{L}\d]/u.test(value)) return bad(tr('Enter a model name or code.', '请输入型号名称或编号。'));
    if (key === 'finish' && !/\p{L}/u.test(value)) return bad(tr('Enter a finish or color name.', '请填写表面工艺或颜色名称。'));
    if (key === 'destination' && !/\p{L}/u.test(value)) return bad(tr('Enter a city or delivery address.', '请填写城市或收货地址。'));
    if (key === 'finish') {
      const matches = finishes.filter(([pattern]) => pattern.test(value));
      if (matches.length === 1) return { value, swatch: matches[0][3] };
    }
    return { value };
  }

  function setupEditor(key) {
    const cell = id(key);
    const template = id('field-editor').content.cloneNode(true);
    cell.append(...template.children);
    const button = cell.querySelector('.value');
    const input = cell.querySelector('input');
    const revert = cell.querySelector('.revert');
    const error = document.createElement('span');
    cell.after(error);
    error.className = 'error';
    error.id = 'error-' + key;
    error.setAttribute('aria-live', 'polite');
    input.id = 'edit-' + key;
    input.setAttribute('aria-describedby', error.id);
    input.maxLength = key === 'destination' ? 160 : 80;
    if (key === 'quantity') input.inputMode = 'numeric';
    if (key === 'date') input.placeholder = 'YYYY-MM-DD';
    let previous;
    button.addEventListener('click', () => {
      previous = review().get(key);
      input.value = previous ?? record[key].value ?? '';
      button.hidden = true;
      input.hidden = false;
      input.focus({ preventScroll: true });
      input.select();
    });
    input.addEventListener('input', () => {
      review().set(key, input.value);
      render();
    });
    input.addEventListener('blur', () => {
      input.hidden = true;
      button.hidden = false;
    });
    input.addEventListener('keydown', event => {
      if (event.isComposing || !['Escape', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (event.key === 'Escape') {
        if (previous === undefined) review().delete(key);
        else review().set(key, previous);
        render();
      } else if (record[key].error) return;
      input.blur();
      button.focus({ preventScroll: true });
    });
    revert.addEventListener('click', () => {
      review().delete(key);
      render();
      button.focus({ preventScroll: true });
    });
    editors[key] = { button, input, revert, error };
  }

  function render() {
    hidePreview();
    record = parse(message.value);
    for (const [key, value] of review()) record[key] = corrected(key, value);
    const issues = fields.filter(key => record[key].issue);
    invalid = issues.some(key => record[key].error);
    for (const key of fields) {
      const cell = id(key);
      const { button, input, revert, error } = editors[key];
      const { value, issue, swatch, raw } = record[key];
      const formatted = key === 'quantity' ? value + tr(value === 1 ? ' unit' : ' units', ' 台') : value;
      const display = issue && value ? value + ' · ' + issue : raw || issue || formatted;
      const label = labelOf(key);
      button.querySelector('span').textContent = display;
      button.title = tr('Edit ', '修改') + label;
      button.setAttribute('aria-label', button.title + ' · ' + display);
      input.setAttribute('aria-label', label);
      input.setCustomValidity(record[key].error || '');
      input.setAttribute('aria-invalid', String(!!record[key].error));
      error.textContent = record[key].error || '';
      revert.hidden = !review().has(key);
      revert.title = tr('Restore extracted value for ' + label, '恢复自动提取的' + label);
      revert.setAttribute('aria-label', revert.title);
      cell.classList.toggle('corrected', review().has(key));
      cell.classList.toggle('issue', !!issue);
      cell.toggleAttribute('data-swatch', !!swatch);
      if (swatch) cell.style.setProperty('--swatch', swatch);
    }
    id('count').textContent = (fields.length - issues.length) + ' / ' + fields.length;
    id('state').parentElement.classList.toggle('issue', !!issues.length);
    id('state-icon').setAttribute('d', issues.length ? 'M10 6v5m0 3h.01' : 'm6 10 3 3 5-6');
    let state = review().size ? tr('Corrections applied', '已采用人工修改') : tr('Ready for review', '规格单已整理，请核对');
    if (issues.length > 1) state = tr(issues.length + ' fields need review', issues.length + ' 项信息待确认');
    if (issues.length === 1) {
      const label = labelOf(issues[0]);
      const field = { destination: 'destination', date: 'delivery date' }[issues[0]] || label.toLowerCase();
      state = issues[0] === 'model' && record.model.value
        ? tr('Confirm the switch type', '请确认轴体')
        : tr('Confirm the ' + field, '请确认' + label);
    }
    id('state').textContent = invalid ? tr('Check the edited fields', '请核对修改项') : state;
    id('hint').querySelector('span').textContent = review().size
      ? tr('Use ↶ to undo a correction', '手动修改优先，点 ↶ 还原')
      : tr('Edit to update the fields', '修改原文，规格单同步更新');
    id('reset').title = tr('Reset this message and its corrections', '重置此示例的原文和人工修改');
    id('reset').disabled = message.value === example() && !review().size;
    const empty = !message.value.trim() && !fields.some(key => record[key].value);
    id('export').disabled = empty || invalid;
    id('copy').disabled = empty;
    id('copy-label').textContent = issues.length ? tr('Copy follow-up', '复制追问') : tr('Copy summary', '复制摘要');
  }

  function select(index) {
    for (const { input } of Object.values(editors)) if (!input.hidden) input.blur();
    active = index;
    if (!reviews.has(active)) reviews.set(active, new Map());
    controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    message.value = edits.get(active) ?? example();
    render();
    fitText();
  }

  function localize(chinese) {
    zh = chinese;
    document.documentElement.lang = tr('en', 'zh-CN');
    document.title = tr('Quote intake', '询价整理') + ' · Unflesh Studio';
    translations.forEach(([el, en]) => el.textContent = tr(en, el.dataset.zh));
    message.placeholder = tr('Try “12 silver Orbit 06 units, ship to Paris by 2027-05-21”.', '例如，订 12 台银色 Orbit 06，2027-05-21 前送到巴黎。');
    select(active);
  }

  function handoffText() {
    const missing = fields.filter(key => record[key].issue);
    if (!missing.length) {
      const { model, quantity, finish, destination, date } = record;
      return [
        model.value + ' · ' + finish.value,
        tr('Quantity  ' + quantity.value + (quantity.value === 1 ? ' unit' : ' units'), '数量　' + quantity.value + ' 台'),
        tr('Ship to  ', '收货地　') + destination.value,
        tr('Needed by  ', '交货日期　') + date.value
      ].join('\n');
    }
    const alternatives = record.quantity.candidates;
    const questions = {
      model: record.model.value
        ? tr('Which switch type would you like?', '您需要哪种轴体？')
        : tr('Which model would you like us to quote?', '您希望我们为哪款产品报价？'),
      quantity: alternatives?.length === 2
        ? tr('Would you like a quote for ' + alternatives[0] + ' units, ' + alternatives[1] + ' units, or both quantities?', '您想了解 ' + alternatives[0] + ' 台、' + alternatives[1] + ' 台的价格，还是两种数量都需要报价？')
        : tr('How many units do you need?', '您需要多少台？'),
      finish: tr('Which color or finish do you prefer?', '您需要什么颜色或表面工艺？'),
      destination: tr('What city and country should we ship to?', '请问要送到哪个国家或地区、哪座城市？'),
      date: tr('When do you need the order to arrive?', '您希望最晚哪天收到货？')
    };
    const product = record.model.value;
    const greeting = product
      ? tr('Thanks for your inquiry about ' + product + '.', '您好，感谢您咨询 ' + product + '。')
      : tr('Thanks for your inquiry.', '您好，感谢您的询价。');
    const lines = [greeting, tr('To prepare your quote, could we check a few details?', '为便于报价，想和您确认以下信息。')];
    if (missing.length === 1) return greeting + ' ' + questions[missing[0]];
    return lines.concat(missing.map(key => '• ' + questions[key])).join('\n');
  }

  function hidePreview() {
    copyRevision++;
    id('preview').hidden = true;
    id('copy').setAttribute('aria-expanded', 'false');
    id('feedback').textContent = '';
    id('reply').value = '';
  }

  id('hide-preview').addEventListener('click', () => {
    hidePreview();
    id('copy').focus({ preventScroll: true });
  });
  id('copy').addEventListener('click', async () => {
    const revision = ++copyRevision;
    const reply = id('reply');
    const text = handoffText();
    id('preview').hidden = false;
    id('copy').setAttribute('aria-expanded', 'true');
    reply.value = text;
    reply.setAttribute('aria-label', tr('Text to copy', '待复制文本'));
    reply.style.height = '0';
    reply.style.height = Math.min(300, reply.scrollHeight + 2) + 'px';
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      if (revision !== copyRevision) return;
      reply.focus({ preventScroll: true });
      reply.select();
      try { copied = document.execCommand('copy'); } catch {}
    }
    if (revision !== copyRevision) return;
    id('feedback').textContent = copied
      ? tr('Copied. Nothing was sent.', '已复制，未发送。')
      : tr('Select and copy the draft below.', '请手动复制下方文本。');
  });

  // Treat user-supplied text as text, even when a spreadsheet would read it as a formula.
  function csvCell(value) {
    const text = String(value);
    const prefix = /^\s*[=+\-@]/.test(text) ? "'" : '';
    return '"' + prefix + text.replace(/"/g, '""') + '"';
  }

  id('export').addEventListener('click', () => {
    if (invalid) return;
    const headers = fields.map(labelOf);
    const row = fields.map(key => record[key].issue ? '' : record[key].value);
    const issues = fields.flatMap((key, i) => record[key].issue ? [headers[i] + ' — ' + record[key].issue] : []);
    const manual = fields.filter(key => review().has(key)).map(labelOf);
    headers.push(tr('Check before quoting', '待核对'), tr('Manual edits', '人工修改项'), tr('Buyer message', '买家询价'));
    row.push(issues.join(' / '), manual.join(' / '), message.value);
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

  fields.forEach(setupEditor);
  controls.forEach((button, i) => button.addEventListener('click', () => select(i)));
  message.addEventListener('input', () => {
    if (message.value === example()) edits.delete(active);
    else edits.set(active, message.value);
    render();
    fitText();
  });
  id('reset').addEventListener('click', () => {
    edits.delete(active);
    reviews.delete(active);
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
