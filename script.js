(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const params = new URLSearchParams(location.search);
  const offline = location.protocol === 'file:';
  const localPreview = offline || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const email = 'unflesh.studio@proton.me';
  const languageKey = 'unflesh-language';
  const langButton = byId('lang');
  const phrases = all('[data-zh]').map(el => [el, el.textContent]);
  const labels = all('[data-aria-zh]').map(el => [el, el.getAttribute('aria-label') || el.title]);
  let zh = false;
  const tr = (en, cn) => zh ? cn : en;

  // Share only public demo selections. The visitor's brief stays in the form.
  const finishes = {
    silver: ['Silver', '银色'], graphite: ['Graphite', '石墨黑'],
    blue: ['Cobalt blue', '钴蓝'], champagne: ['Champagne gold', '香槟金']
  };
  function cleanConfig(value) {
    const finish = typeof value.finish === 'string' && Object.hasOwn(finishes, value.finish) ? value.finish : 'silver';
    const stand = value.stand === 1 || value.stand === '1' ? '1' : '0';
    const qty = /^([1-9]|1\d|2[0-4])$/.test(String(value.qty)) ? String(value.qty) : '1';
    return { finish, stand, qty };
  }
  let sonic = cleanConfig(params.get('work') === 'sonic' ? Object.fromEntries(params) : {});
  function sonicQuery(selection = sonic) {
    return new URLSearchParams({lang:tr('en','zh'), work:'sonic', ...selection});
  }
  function syncSonicLinks() {
    for (const entry of all('a[data-view="sonic"]')) entry.href = '?' + sonicQuery();
  }
  function describeConfig(selection) {
    const finish = tr(...finishes[selection.finish]);
    const stand = selection.stand === '1' ? tr('Raised stand', '升高底座') : tr('Standard feet', '标准矮脚');
    return 'Forma S1 · ' + tr('3D configurator', '3D 选配器') + ' · ' + finish + ' · ' + stand + ' × ' + selection.qty;
  }
  const form = byId('brief-form');
  const service = byId('service');
  const brief = byId('brief');
  const projectLink = byId('project-link');
  const timeline = byId('timeline');
  const budget = byId('budget');
  const status = byId('status');
  const defaultStatus = status.textContent;
  const prompts = {
    web: ['Which page needs work? Share a link and what visitors should be able to do.', '哪个页面需要改进？可以附上链接，告诉我们希望访客能完成什么操作。'],
    motion: ['Which product feature would you like to show? Where will people see it?', '你想演示产品的哪项功能？访客会在哪里看到它？'],
    tools: ['What do you do by hand today? Describe one example, from input to output.', '现在有什么工作需要反复手动处理？举个例子，说明从什么材料开始、要得到什么结果。'],
    other: ['What is getting in the way? A short example is enough.', '你遇到了什么问题？简单举一个例子就好。']
  };
  let referenceConfig;
  let manualCopy;
  let revision = 0;

  function resetFeedback() {
    revision++;
    manualCopy?.remove();
    brief.setCustomValidity('');
    status.textContent = tr(defaultStatus, status.dataset.zh || '请在邮件应用中确认发送，或复制需求自行发送。');
  }

  function updatePrompt() {
    brief.placeholder = referenceConfig && service.value === 'web'
      ? tr('What product should buyers configure? Which options affect the price?', '你希望买家选配什么产品？哪些选项会影响价格？')
      : tr(...(prompts[service.value] || prompts.other));
    resetFeedback();
  }

  function setService(value) {
    if (Object.hasOwn(prompts, value)) service.value = value;
    updatePrompt();
  }

  function language(chinese) {
    zh = chinese;
    const lang = tr('en', 'zh');
    document.documentElement.lang = tr('en', 'zh-CN');
    document.title = tr('Unflesh Studio — Independent Design & Technology', 'Unflesh Studio — 独立设计与技术工作室');
    for (const [el, en] of phrases) el.textContent = tr(en, el.dataset.zh);
    for (const [el, en] of labels) {
      const label = tr(en, el.dataset.ariaZh);
      el.setAttribute('aria-label', label);
      if (el.tagName === 'IFRAME') el.title = label;
    }
    langButton.querySelector('span').textContent = tr('中文', 'EN');
    langButton.setAttribute('aria-label', tr('切换中文', 'Switch to English'));
    byId('close').setAttribute('aria-label', tr('Close viewer', '关闭预览'));
    timeline.placeholder = tr('e.g. 2 weeks', '例如，两周内');
    budget.placeholder = tr('Range, currency', '金额与币种');
    updatePrompt();
    syncSonicLinks();
    for (const link of all('[data-service]')) {
      link.href = '?' + new URLSearchParams({lang, service:link.dataset.service}) + '#contact';
    }

    // Keep the Daybreak renderer and the full films behind explicit navigation.
    for (const link of all('[data-flight-link], [data-launch], [data-yard]')) {
      const launch = link.hasAttribute('data-launch');
      const yard = link.hasAttribute('data-yard');
      const mode = launch ? 'launch=1&' : yard ? 'inspect=1&' : '';
      const film = launch ? 'porcelain-launch' : yard ? 'inspection' : 'daybreak';
      link.href = offline || (yard && matchMedia('(prefers-reduced-motion: reduce)').matches)
        ? 'flight/' + film + '.mp4' : 'flight/?' + mode + 'lang=' + lang;
      const text = link.querySelector('.fly-text');
      if (text && offline) text.textContent = tr('Watch the film', '观看短片');
    }
    try { localStorage.setItem(languageKey, lang); } catch {}
    document.dispatchEvent(new CustomEvent('studio:lang', { detail: { zh } }));
  }

  setService(params.get('service'));
  let preferred;
  try { preferred = localStorage.getItem(languageKey); } catch {}
  language((params.get('lang') || preferred) === 'zh');
  langButton.addEventListener('click', () => {
    language(!zh);
    const url = new URL(location.href);
    url.searchParams.set('lang', tr('en', 'zh'));
    try { history.replaceState(history.state, '', url); } catch {}
  });

  const review = byId('review');
  const helper = byId('delivery-tip');
  const templates = {
    other: ['What we do\n\nWhat we want to change\n\nWhat a good result looks like\n', '我们的业务\n\n目前遇到的问题\n\n希望达到的效果\n'],
    web: ['Product or current URL\n\nWho visits the site\n\nWhat buyers should be able to do\n', '产品或现有网址\n\n目标客户\n\n希望访客在页面完成什么操作\n'],
    tools: ['Task we repeat\n\nWhat comes in\n\nWhat we need out\n\nA step that needs human review\n', '反复处理的任务\n\n原始材料\n\n期望输出\n\n需要人工复核的环节\n'],
    motion: ['Product and feature to explain\n\nWhere the demo will appear\n\nPhotos, models or references available\n', '产品与想展示的功能\n\n投放场景\n\n现有的照片、模型或参考链接\n'],
    sonic: ['Product to configure\n\nOptions and pricing rules\n\nWhat buyers should be able to save or send\n', '想做选配器的产品\n\n可选规格与计价方式\n\n希望买家保存或提交的内容\n']
  };
  const starter = byId('starter');
  const reference = byId('reference');
  const exampleNames = {camera:'Orbital Darkroom',film:'Orbital Darkroom · Film',orbit:'Orbit 06',proof:'Proof',launch:'UF–01 Daybreak',reel:'Unflesh Studio · Showreel',sonic:'Forma S1'};
  let referenceKey = '';
  function currentTemplate() {
    return tr(...templates[referenceConfig && service.value === 'web' ? 'sonic' : service.value]);
  }
  function referenceName() {
    return referenceConfig ? describeConfig(referenceConfig) : (exampleNames[referenceKey] || '');
  }
  function setReference(key) {
    referenceKey = Object.hasOwn(exampleNames,key) ? key : '';
    referenceConfig = referenceKey === 'sonic' ? {...sonic} : null;
    reference.hidden = !referenceKey;
    reference.toggleAttribute('data-sonic', !!referenceConfig);
    reference.querySelector('strong').textContent = referenceName();
  }
  reference.querySelector('button').onclick = () => {
    setReference('');
    if (templateOnly()) brief.value = currentTemplate();
    updatePrompt();
    brief.focus();
  };
  function updateTemplateVisibility() {
    starter.hidden = !!brief.value.trim();
  }
  function templateOnly() {
    return Object.values(templates).flat().some(t => t.trim() === brief.value.trim());
  }
  starter.onclick = () => {
    if (brief.value.trim()) return;
    brief.value = currentTemplate();
    brief.focus();
    const start = brief.value.indexOf('\n')+1;
    brief.setSelectionRange(start,start);
    brief.dispatchEvent(new Event('input'));
  };
  brief.addEventListener('input',updateTemplateVisibility);
  document.addEventListener('studio:lang', () => {
    if (templateOnly()) brief.value = currentTemplate();
    if (referenceConfig) reference.querySelector('strong').textContent = referenceName();
  });
  updateTemplateVisibility();
  function goToContact(type, key='') {
    if (templateOnly() && service.value!==type) brief.value='';
    setReference(key);
    setService(type);
    if (templateOnly()) brief.value = currentTemplate();
    updateTemplateVisibility();
    if (!offline) {
      const url = new URL(location.href);
      url.searchParams.set('lang', tr('en','zh'));
      url.searchParams.set('service', type);
      url.searchParams.delete('work');
      url.hash='contact';
      if (url.href!==location.href) history.pushState(null,'',url);
    }
    byId('contact').scrollIntoView({block:'start'});
    if (!matchMedia('(pointer:coarse)').matches) brief.focus({preventScroll:true});
  }
  for (const el of all('[data-service]')) {
    el.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      goToContact(el.dataset.service);
    });
  }
  service.addEventListener('change', () => {
    if (templateOnly()) brief.value = currentTemplate();
    updatePrompt();
  });
  for (const input of [brief, projectLink, timeline, budget]) input.addEventListener('input', resetFeedback);
  function draft() {
    const message = brief.value.trim();
    brief.setCustomValidity(message && !templateOnly() ? '' : tr('Add a few details about your project.', '请补充具体的项目需求。'));
    if (!form.reportValidity()) return;
    const type = service.selectedOptions[0].textContent.trim();
    const lines = [tr('Hi Stellar,', '你好，Stellar！'), '', tr('Project: ', '项目类型：') + type];
    if (referenceKey) lines.push(tr('Reference: ','参考作品：')+referenceName());
    if (referenceConfig && !localPreview) lines.push(sonicPermalink(referenceConfig));
    if (projectLink.value.trim()) lines.push(tr('Website/reference: ', '网站或参考链接：') + projectLink.value.trim());
    if (timeline.value.trim()) lines.push(tr('Target date: ', '期望交付时间：') + timeline.value.trim());
    if (budget.value.trim()) lines.push(tr('Budget: ', '预算：') + budget.value.trim());
    lines.push('', message);
    return { subject: 'Unflesh Studio / ' + type, body: lines.join('\n') };
  }
  function mailLink(text) {
    return 'mailto:' + email + '?subject=' + encodeURIComponent(text.subject) + '&body=' + encodeURIComponent(text.body.replace(/\r?\n/g, '\r\n'));
  }
  let current;
  form.noValidate=true;
  form.onsubmit = e => {
    e.preventDefault();
    current=draft(); if (!current) return;
    resetFeedback();
    byId('draft-subject').textContent=current.subject;
    byId('draft-body').textContent=current.body;
    const link = mailLink(current);
    byId('compose').href = link;
    helper.textContent = link.length > 1800
      ? tr('Long draft? Some mail apps may truncate it. Copy the message or download it instead.', '正文较长，部分邮件应用可能截断。建议复制正文或下载简述。')
      : tr('Choose where to open your draft. You’ll send it there.', '请选择打开草稿的方式，在邮件应用中确认发送。');
    review.showModal();
    review.scrollTop = 0;
  };
  byId('compose').onclick = () => {
    helper.textContent=tr('If the app didn’t open or cut off the text, copy the message or download your brief.', '邮件应用未打开或文字被截断时，可复制正文或下载简述。');
  };
  byId('open-gmail').onclick = () => {
    const url=new URL('https://mail.google.com/mail/');
    url.search=new URLSearchParams({view:'cm',fs:'1',to:email,su:current.subject,body:current.body});
    window.open(url.href,'_blank','noopener,noreferrer');
    helper.textContent=tr('Review the draft in Gmail. If it did not open, copy the message below.', '请在 Gmail 中确认发送。若没有打开，可复制正文自行发送。');
  };
  byId('save-draft').onclick = () => {
    const a = document.createElement('a');
    const body = [tr('To: ', '收件人：')+email, tr('Subject: ', '主题：')+current.subject, '', current.body].join('\n');
    a.href = URL.createObjectURL(new Blob(['\uFEFF',body], {type:'text/plain;charset=utf-8'}));
    a.download='Unflesh-'+service.value+'-brief.txt';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
    helper.textContent = tr('The file is for your records. No message has been sent by this site.', '简述已生成，网站不会代发邮件。');
  };
  byId('edit-close').onclick=()=>review.close();
  byId('edit-draft').onclick=()=>{review.close();brief.focus();};
  review.addEventListener('click',e=>{if(e.target===review)review.close()});
  async function copyValue(value,root) {
    try { await navigator.clipboard.writeText(value);return true; }
    catch {
      const el = document.createElement('textarea');
      el.value=value; el.readOnly=true;
      el.style.cssText='position:fixed;top:0;left:0;opacity:0';
      const before=document.activeElement;
      root.append(el);el.select();
      let ok=false;
      try { ok=document.execCommand('copy'); }catch {}
      el.remove();before?.focus({preventScroll:true});return ok;
    }
  }
  function highlight(el) {
    const sel=getSelection(), range = document.createRange();
    range.selectNodeContents(el); sel.removeAllRanges();sel.addRange(range);
  }
  byId('copy-address').onclick=async()=>{
    const ok=await copyValue(email,document.body);
    if (!ok) highlight(document.querySelector('.mail-row a'));
    const note=byId('address-note');
    note.textContent=ok?tr('Address copied','邮箱已复制'):tr('Select and copy the address','请选择并复制邮箱');
    setTimeout(()=>note.textContent='',3000);
  };
  byId('copy-draft').onclick=async()=>{
    const ok = await copyValue(current.body, review);
    if(!ok) highlight(byId('draft-body'));
    helper.textContent=ok?tr('Message copied. Paste it into an email to ','正文已复制，请粘贴到邮件中，发送至 ')+email:tr('Copy the selected message.','请手动复制选中的正文。');
  };

  byId('copy').addEventListener('click', async event => {
    event.preventDefault();
    const text = draft();
    if (!text) return;
    resetFeedback();
    const version = revision;
    try {
      await navigator.clipboard.writeText(text.body);
    } catch {
      if (version !== revision) return;
      // In an insecure context or with clipboard access denied, keep the draft selectable.
      manualCopy = document.createElement('textarea');
      manualCopy.readOnly = true;
      manualCopy.rows = 6;
      manualCopy.value = text.body;
      manualCopy.setAttribute('aria-label', tr('Project email draft', '项目邮件草稿'));
      status.after(manualCopy);
      manualCopy.focus({ preventScroll: true });
      manualCopy.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (!copied) {
        status.textContent = tr('Copy the selected draft below and send it to ', '请手动复制下方选中的草稿，发送至 ') + email;
        manualCopy.scrollIntoView({ block: 'nearest' });
        return;
      }
      manualCopy.remove();
      byId('copy').focus({ preventScroll: true });
    }
    if (version === revision) {
      status.textContent = tr('Brief copied. Paste it into your email to ', '需求已复制。请粘贴到邮件中并发给 ') + email;
    }
  });

  const viewer = byId('viewer');
  const media = byId('media');
  const alternate = byId('alternative');
  const close = byId('close');
  const clips = {
    film: ['media/camera.mp4', 'media/s01.jpg'],
    orbit: ['media/orbit.mp4', 'media/keys.jpg'],
    reel: ['media/studio-reel.mp4', 'media/s01.jpg'],
    launch: ['flight/porcelain-launch.mp4', 'flight/porcelain-launch.jpg']
  };
  const names = {
    camera: ['Orbital Darkroom', '轨道暗房'],
    film: ['Orbital Darkroom', '轨道暗房'],
    orbit: ['Orbit 06', 'Orbit 06 控制器'],
    reel: ['Studio showreel', '工作室作品集'],
    launch: ['Daybreak · Launch', '破晓号 · 起飞'],
    proof: ['Proof · Delivery review', 'Proof · 交付审核'],
    sonic: ['Forma S1', 'Forma S1']
  };
  let opener;
  let cameraStage = 0;

  // Browsers isolate the DOM of file: iframes, so they forward Escape explicitly.
  if (offline) window.addEventListener('message', event => {
    if (event.source !== media.querySelector('iframe:not([hidden])')?.contentWindow) return;
    if (event.origin !== 'null' && event.origin !== location.origin) return;
    if (event.data?.studioViewer === 'close') viewer.close();
  });

  const shareResult=byId('share-result');
  let shareTimeout, contactAfterClose;
  // file: pages cannot read another local frame's location. The embedded demo
  // sends the same three selections after each change for offline previews.
  window.addEventListener('message', event => {
    if (!event.data?.sonicConfig || event.source !== media.querySelector('iframe[data-sonic]')?.contentWindow) return;
    if (event.origin !== location.origin && !(offline && event.origin === 'null')) return;
    sonic = cleanConfig(event.data.sonicConfig);
    syncSonicLinks();
  });
  function readSonic() {
    const doc = media.querySelector('iframe[data-sonic]')?.contentDocument;
    if (!doc) return;
    const state = new URLSearchParams(doc.location.search);
    if (state.has('finish') && state.has('stand') && state.has('qty')) {
      sonic = cleanConfig(Object.fromEntries(state));
      syncSonicLinks();
    }
  }
  function sonicPermalink(selection) {
    const query = '?' + sonicQuery(selection);
    return offline ? 'index.html' + query : new URL(query, location.href).href;
  }
  function selectedStage() {
    const doc=media.querySelector('iframe:not([hidden])')?.contentDocument;
    if (!doc) return cameraStage;
    const n=Array.from(doc.querySelectorAll('nav button')).findIndex(el=>el.getAttribute('aria-pressed')==='true');
    return n>=0 ? n : cameraStage;
  }
  function permalink(key) {
    if (key === 'sonic') {
      readSonic();
      return sonicPermalink(sonic);
    }
    const url=offline ? new URL('https://sanchez-rgb.github.io/unflesh/') : new URL(location.pathname, location.origin);
    url.searchParams.set('lang',tr('en','zh'));
    url.searchParams.set('work',key);
    if (key==='camera') {
      const stage=selectedStage();
      if(stage) url.searchParams.set('stage',stage);
    }
    return url.href;
  }
  byId('quote-work').onclick=()=>{
    contactAfterClose=viewer.dataset.view;
    viewer.close();
  };
  byId('share-work').onclick=async()=>{
    const configLink = viewer.dataset.view === 'sonic';
    const url=permalink(viewer.dataset.view);
    const ok=await copyValue(url,viewer);
    const label = configLink ? (localPreview ? tr('Local preview path copied','已复制本地预览路径') : tr('Configuration link copied','已复制选配链接')) : tr('Link copied','作品链接已复制');
    shareResult.textContent=ok?label:url;
    shareResult.hidden=false;
    if (!ok) highlight(shareResult);
    clearTimeout(shareTimeout);
    shareTimeout=setTimeout(()=>shareResult.hidden=true,ok?2000:12000);
  };
  function clearMedia() {
    readSonic();
    shareResult.hidden=true;
    clearTimeout(shareTimeout);
    media.querySelector('video')?.pause();
    // Keep the review in memory only for the lifetime of this page.
    for (const child of [...media.children]) {
      if (child.dataset.proof && child.contentDocument) {
        child.contentDocument.querySelector('video')?.pause();
        child.hidden=true;
      } else child.remove();
    }
  }
  document.addEventListener('studio:lang',()=>{
    const doc=media.querySelector('[data-proof]')?.contentDocument;
    if (doc && doc.documentElement.lang.startsWith('zh')!==zh) doc.getElementById('lang')?.click();
  });

  function show(view) {
    if (!Object.hasOwn(names, view)) return;
    clearMedia();
    viewer.dataset.view = view;
    const title = tr(...names[view]);
    byId('viewer-title').textContent = title;
    const isSonic = view === 'sonic';
    byId('quote-work').querySelector('span').textContent = isSonic ? tr('Quote a similar build', '咨询同类开发') : tr('Get a quote', '询价');
    byId('share-work').setAttribute('aria-label', isSonic ? tr('Copy configuration link','复制选配链接') : tr('Copy link to this work','复制作品链接'));
    alternate.hidden = view !== 'camera' && view !== 'film';
    alternate.textContent = view === 'camera' ? tr('Watch film', '播放短片') : tr('Explore in 3D', '查看 3D');
    if (!viewer.open) viewer.showModal();
    if (Object.hasOwn(clips, view)) {
      const [path, poster] = clips[view];
      const video = document.createElement('video');
      video.setAttribute('aria-label', title);
      video.controls = video.playsInline = true;
      video.loop = (view === 'film' || view === 'orbit') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      video.muted = view !== 'launch';
      video.poster = poster;
      video.addEventListener('error', () => {
        if (!media.contains(video)) return;
        const link = document.createElement('a');
        link.href = path;
        link.className = 'direct';
        link.textContent = tr('Open the MP4 file', '打开 MP4 视频');
        media.replaceChildren(link);
      });
      video.src = path;
      media.append(video);
      video.play().catch(() => {});
    } else if (view==='proof' && media.querySelector('[data-proof]')) {
      const frame=media.querySelector('[data-proof]');
      frame.title=title;
      frame.hidden=false;
    } else {
      const frame = document.createElement('iframe');
      if (view==='proof') frame.dataset.proof='1';
      frame.title = title;
      frame.allowFullscreen = true;
      if (isSonic) {
        frame.dataset.sonic = '1';
        frame.allow = 'clipboard-write';
        frame.src = 'sonic/index.html?' + new URLSearchParams({lang:tr('en','zh'), embed:'1', ...sonic});
      } else {
        frame.src = (view === 'camera' ? 'orbital.html?v=client4' : 'proof/index.html?v=client5') + '&lang=' + tr('en', 'zh') + (view === 'camera' ? '&stage=' + cameraStage : '');
      }
      frame.addEventListener('load', () => {
        // The camera includes a film fallback for devices without WebGL.
        const doc = frame.contentDocument;
        if (!doc) return;
        doc.addEventListener('keydown', event => {
          if (event.key !== 'Escape' || event.defaultPrevented || doc.querySelector('dialog[open]') || doc.fullscreenElement) return;
          if (isSonic) event.preventDefault();
          viewer.close();
        }, {capture:isSonic});

      });
      media.append(frame);
    }
    close.focus({ preventScroll: true });
  }

  for (const el of all('[data-view]')) {
    el.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = el;
      const active = document.querySelector('[data-case="camera"] [data-stage][aria-pressed="true"]');
      cameraStage = el.hasAttribute('data-overview') ? 0 : Number(active?.dataset.stage) || 0;
      show(el.dataset.view);
    });
  }
  alternate.addEventListener('click', () => {
    const inScene=viewer.dataset.view==='camera';
    if (inScene) cameraStage=selectedStage();
    show(inScene ? 'film' : 'camera');
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    clearMedia();
    if (params.has('work') && !offline) {
      const url = new URL(location.href);
      url.searchParams.delete('work');
      url.searchParams.delete('stage');
      if (params.get('work') === 'sonic') for (const key of ['finish','stand','qty']) url.searchParams.delete(key);
      history.replaceState(null,'',url);
    }
    if (contactAfterClose) {
      goToContact(contactAfterClose==='proof'?'tools':contactAfterClose==='sonic'?'web':'motion',contactAfterClose);
      contactAfterClose=null;
    } else opener?.focus({preventScroll:true});
  });
  const deepWork=params.get('work');
  if (Object.hasOwn(names,deepWork) && !location.hash) {
    cameraStage=['1','2'].includes(params.get('stage'))?Number(params.get('stage')):0;
    opener=all('[data-view]').find(el=>el.dataset.view===deepWork && !el.closest('[hidden]'));
    show(deepWork);
  }
})();
