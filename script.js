(() => {
  'use strict';

  const byId = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const params = new URLSearchParams(location.search);
  const offline = location.protocol === 'file:';
  const email = 'unflesh.studio@proton.me';
  const languageKey = 'unflesh-language';
  const langButton = byId('lang');
  const phrases = all('[data-zh]').map(el => [el, el.textContent]);
  const labels = all('[data-aria-zh]').map(el => [el, el.getAttribute('aria-label') || el.title]);
  let zh = false;
  const tr = (en, cn) => zh ? cn : en;

  // Only language and service type belong in a URL. The brief stays in the form.
  const form = byId('brief-form');
  const service = byId('service');
  const brief = byId('brief');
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
  let manualCopy;
  let revision = 0;

  function resetFeedback() {
    revision++;
    manualCopy?.remove();
    brief.setCustomValidity('');
    status.textContent = tr(defaultStatus, status.dataset.zh || '请在邮件应用中确认发送，或复制需求自行发送。');
  }

  function updatePrompt() {
    brief.placeholder = tr(...(prompts[service.value] || prompts.other));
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
    document.title = tr('Unflesh Studio — B2B Websites & Automation', 'Unflesh Studio — 企业网站与流程自动化');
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

  for (const el of all('[data-service]')) {
    el.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setService(el.dataset.service);
      byId('contact').scrollIntoView({ block: 'start' });
      brief.focus({ preventScroll: true });
    });
  }
  service.addEventListener('change', updatePrompt);
  for (const input of [brief, timeline, budget]) input.addEventListener('input', resetFeedback);

  function draft() {
    const message = brief.value.trim();
    brief.setCustomValidity(message ? '' : tr('Describe your project in a few words.', '请简单描述一下你的需求。'));
    if (!form.reportValidity()) return;
    const type = service.selectedOptions[0].textContent.trim();
    const lines = [tr('Hi Stellar,', '你好，Stellar！'), '', tr('Project: ', '项目类型：') + type];
    if (timeline.value.trim()) lines.push(tr('Target date: ', '期望交付时间：') + timeline.value.trim());
    if (budget.value.trim()) lines.push(tr('Budget: ', '预算：') + budget.value.trim());
    lines.push('', message);
    return { subject: 'Unflesh Studio / ' + type, body: lines.join('\n') };
  }

  form.noValidate = true;
  form.addEventListener('submit', event => {
    event.preventDefault();
    const text = draft();
    if (!text) return;
    resetFeedback();
    status.textContent = tr('Send the draft in your mail app. If it does not open, copy the brief and email ', '请在邮件应用中确认发送。若没有打开，请复制需求发到 ') + email;
    const body = text.body.replace(/\r?\n/g, '\r\n');
    location.href = 'mailto:' + email + '?subject=' + encodeURIComponent(text.subject) + '&body=' + encodeURIComponent(body);
  });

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
    proof: ['Proof · Delivery review', 'Proof · 交付审核']
  };
  let opener;
  let cameraStage = 0;

  // Browsers isolate the DOM of file: iframes, so they forward Escape explicitly.
  if (offline) window.addEventListener('message', event => {
    if (event.source !== media.querySelector('iframe')?.contentWindow) return;
    if (event.origin !== 'null' && event.origin !== location.origin) return;
    if (event.data?.studioViewer === 'close') viewer.close();
  });

  function clearMedia() {
    media.querySelector('video')?.pause();
    media.replaceChildren();
  }

  function show(view) {
    if (!Object.hasOwn(names, view)) return;
    clearMedia();
    viewer.dataset.view = view;
    const title = tr(...names[view]);
    byId('viewer-title').textContent = title;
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
    } else {
      const frame = document.createElement('iframe');
      frame.title = title;
      frame.allowFullscreen = true;
      frame.src = (view === 'camera' ? 'orbital.html' : 'proof/index.html') + '?lang=' + tr('en', 'zh') + (view === 'camera' ? '&stage=' + cameraStage : '');
      frame.addEventListener('load', () => {
        // The camera includes a film fallback for devices without WebGL.
        const doc = frame.contentDocument;
        if (!doc) return;
        doc.addEventListener('keydown', event => {
          if (event.key === 'Escape' && !event.defaultPrevented && !doc.querySelector('dialog[open]') && !doc.fullscreenElement) viewer.close();
        });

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
  alternate.addEventListener('click', () => show(viewer.dataset.view === 'camera' ? 'film' : 'camera'));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    clearMedia();
    opener?.focus({ preventScroll: true });
  });
})();
