(() => {
  'use strict';
  function init() {
    const panel = document.getElementById('selection');
    if (!panel) return;
    const find = selector => panel.querySelector(selector);
    const all = selector => [...panel.querySelectorAll(selector)];
    const qty = find('#s1-qty');
    const less = find('#s1-less');
    const more = find('#s1-more');
    const save = find('#s1-save');
    const copy = find('#s1-copy');
    const link = find('#s1-link');
    const phrases = all('[data-s1-cn]').map(el => [el, el.textContent]);
    const finishes = {
      silver: ['Silver', '银色', 'SLV'],
      graphite: ['Graphite', '石墨黑', 'GRA'],
      blue: ['Cobalt blue', '钴蓝', 'BLU'],
      champagne: ['Champagne gold', '香槟金', 'CHP']
    };
    const standard = 349, upgrade = 50;
    const defaults = () => ({ finish: 'silver', stand: false, qty: 1 });
    let state, lang, copyVersion = 0, copyTimer;
    const text = (en, cn) => lang === 'zh' ? cn : en;
    const money = n => '$' + n.toLocaleString('en-US');
    const unitPrice = () => standard + (state.stand ? upgrade : 0);
    const get = () => ({ ...state });
    const tell = () => document.dispatchEvent(new CustomEvent('s1:change', { detail: get() }));

    function configURL() {
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      url.searchParams.set('finish', state.finish);
      url.searchParams.set('stand', state.stand ? '1' : '0');
      url.searchParams.set('qty', state.qty);
      return url.href;
    }

    function resetCopy() {
      clearTimeout(copyTimer);
      copyVersion++;
      link.hidden = true;
      link.value = '';
      copy.querySelector('span').textContent = text('Copy configuration link', '复制配置链接');
    }

    function localize() {
      for (const [el, en] of phrases) el.textContent = text(en, el.dataset.s1Cn);
      for (const radio of all('[name=s1-finish]')) {
        const name = text(...finishes[radio.value]);
        radio.parentElement.title = name;
        radio.setAttribute('aria-label', name);
      }
      panel.setAttribute('aria-label', text('Speaker configuration', '音箱选配'));
      less.setAttribute('aria-label', text('Decrease quantity', '减少数量'));
      more.setAttribute('aria-label', text('Increase quantity', '增加数量'));
      link.setAttribute('aria-label', text('Configuration link', '配置链接'));
      find('#s1-upgrade').textContent = text('+' + money(upgrade) + ' each', '每支 +' + money(upgrade));
    }

    function pricing(valid) {
      const price = unitPrice();
      qty.setAttribute('aria-invalid', String(!valid));
      find('.s1-units').classList.toggle('s1-invalid', !valid);
      find('#s1-limit').textContent = valid ? text('1–24 speakers', '1 至 24 支') : text('Enter 1–24', '请输入 1 至 24');
      find('#s1-breakdown').textContent = valid ? state.qty + ' × ' + money(price) : '—';
      find('#s1-total').textContent = valid ? money(price * state.qty) : '—';
      save.disabled = copy.disabled = !valid;
      less.disabled = valid && state.qty <= 1;
      more.disabled = valid && state.qty >= 24;
    }

    function render(notify = true) {
      resetCopy();
      for (const radio of all('[name=s1-finish]')) radio.checked = radio.value === state.finish;
      for (const radio of all('[name=s1-stand]')) radio.checked = Boolean(Number(radio.value)) === state.stand;
      find('#s1-finish-value').textContent = text(...finishes[state.finish]);
      if (qty.valueAsNumber !== state.qty) qty.value = state.qty;
      pricing(true);
      const href = configURL();
      if (href !== location.href) {
        try { history.replaceState(history.state, '', href); } catch {}
      }
      if (notify) tell();
    }

    function readURL() {
      const query = new URLSearchParams(location.search);
      const finish = query.get('finish');
      const count = query.get('qty') || '';
      const locale = query.get('lang') || document.documentElement.lang;
      lang = /^zh\b/i.test(locale) ? 'zh' : 'en';
      state = defaults();
      if (Object.hasOwn(finishes, finish)) state.finish = finish;
      state.stand = query.get('stand') === '1';
      if (/^\d+$/.test(count) && +count >= 1 && +count <= 24) state.qty = +count;
      localize();
      render();
    }

    function setLang(next) {
      if ((next !== 'zh' && next !== 'en') || next === lang) return;
      lang = next;
      localize();
      render();
    }
    function reset() {
      state = defaults();
      render();
    }
    for (const radio of all('input[type=radio]')) {
      radio.addEventListener('change', () => {
        if (radio.name === 's1-finish') state.finish = radio.value;
        else state.stand = radio.value === '1';
        render();
      });
    }
    function setQuantity(count) {
      const next = Math.max(1, Math.min(24, count));
      const changed = state.qty !== next;
      state.qty = next;
      render(changed);
    }
    qty.addEventListener('input', () => {
      if (qty.validity.valid && /^\d+$/.test(qty.value)) setQuantity(qty.valueAsNumber);
      else { resetCopy(); pricing(false); }
    });
    qty.addEventListener('blur', () => {
      if (/^-?\d+$/.test(qty.value)) setQuantity(qty.valueAsNumber);
      qty.value = state.qty;
      pricing(true);
    });
    qty.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        if (e.key === 'Escape') qty.value = state.qty;
        qty.blur();
      }
    });
    less.addEventListener('click', () => setQuantity(state.qty - 1));
    more.addEventListener('click', () => setQuantity(state.qty + 1));

    save.addEventListener('click', () => {
      const finish = finishes[state.finish];
      const sku = 'FS1-' + finish[2] + (state.stand ? '-RSD' : '-STD');
      const base = state.stand ? text('Raised stand', '升高底座') : text('Standard feet', '标准矮脚');
      const rows = [
        'UNFLESH STUDIO',
        'Forma S1  /  ' + text('Desktop speaker', '桌面音箱'),
        '',
        'SKU\t' + sku,
        text('Finish', '饰面') + '\t' + text(...finish),
        text('Base', '底座') + '\t' + base,
        text('Quantity', '数量') + '\t' + state.qty + text(state.qty === 1 ? ' speaker' : ' speakers', ' 支'),
        '',
        text('Unit price', '示例单价') + '\tUS' + money(unitPrice()),
        text('Sample total', '示例总价') + '\tUS' + money(unitPrice() * state.qty),
        '',
        text('Illustrative prices in USD. No orders or payments.', '以上为美元示例价。概念演示，不接受下单或付款。')
      ];
      const file = new Blob(['\ufeff', rows.join('\r\n')], { type: 'text/plain;charset=utf-8' });
      const a = document.createElement('a');
      const url = URL.createObjectURL(file);
      a.download = 'Forma-S1-' + sku + '-x' + state.qty + '.txt';
      a.href = url;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    });

    copy.addEventListener('click', async () => {
      resetCopy();
      const safe = new URL(location.pathname,location.href);
      safe.search = new URLSearchParams({lang,finish:state.finish,stand:Number(state.stand),qty:state.qty});
      const href = location.protocol==='file:' ? 'index.html'+safe.search : safe.href;
      const version = copyVersion;
      let copied = false;
      try {
        await navigator.clipboard.writeText(href);
        copied = true;
      } catch {
        if (version !== copyVersion) return;
        link.value = href;
        link.hidden = false;
        link.focus({ preventScroll: true });
        link.select();
        try { copied = document.execCommand('copy'); } catch {}
        if (copied) { link.hidden = true; copy.focus({ preventScroll: true }); }
      }
      if (version !== copyVersion) return;
      const label = copy.querySelector('span');
      if (!copied) {
        label.textContent = text('Copy the selected link below', '请手动复制下方链接');
        link.scrollIntoView({ block: 'nearest' });
        return;
      }
      label.textContent = location.protocol === 'file:' || ['127.0.0.1','localhost','[::1]'].includes(location.hostname)
        ? text('Local preview path copied', '已复制本地预览路径')
        : text('Configuration link copied', '已复制配置链接');
      copyTimer = setTimeout(resetCopy, 2500);
    });

    window.S1Panel = { get, setLang, reset };
    window.addEventListener('popstate', readURL);
    readURL();
  }
  if (document.getElementById('selection')) init();
  else document.addEventListener('DOMContentLoaded', init, { once: true });
})();
