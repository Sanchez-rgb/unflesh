'use strict';

const el = id => document.getElementById(id);
const film = document.querySelector('video');
const modal = el('modal');
const embedded = window.self !== window.top;
const phrases = Array.from(document.querySelectorAll('[data-zh]'), node => [node, node.textContent]);
let zh = new URLSearchParams(location.search).get('lang') === 'zh';
const t = (en, cn) => zh ? cn : en;
const cuts = {
  camera: {
    src:'../media/camera.mp4', seconds:12,
    title:['Original', '原版'],
    request:['Restore the studio scene', '恢复摄影棚片段'],
    detail:['12s with the lighting setup and lens sequence.', '12 秒，保留布光现场和镜头分解。']
  },
  lens: {
    src:'lens.mp4', seconds:6,
    title:['Lens first', '镜头开场'],
    request:['Open on the lens parts', '先展示镜头结构'],
    detail:['6s from separate elements to the finished camera.', '6 秒，从零件分解画面过渡到完整相机。']
  },
  product: {
    src:'product.mp4', seconds:8,
    title:['Product cut', '产品版'],
    request:['Hold the final shot', '延长成品定格'],
    detail:['8s without the studio scene. Hold the camera for one extra second.', '8 秒，去掉摄影棚片段，成品画面多停 1 秒。']
  }
};
let role = 'buyer', stage = 'review', versions = [{cut:'camera'}], current = 0;
let comparing = false, frame = 1, intent = '';
const latest = () => versions.length - 1;
const preview = () => stage === 'revise' && role === 'maker';
const target = () => latest() + Number(preview());
const cutAt = i => i === versions.length ? versions[latest()].request.cut : versions[i].cut;
const v = i => i === versions.length ? t('Draft', '预览') : 'V' + (i + 1);
const label = i => v(i) + ' · ' + t(...cuts[cutAt(i)].title);
const seconds = n => t(n + 's', n + ' 秒');

if (embedded && location.protocol === 'file:') {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.open && !event.defaultPrevented && !document.fullscreenElement) {
      parent.postMessage({studioViewer:'close'}, '*');
    }
  });
}
modal.addEventListener('keydown', event => {
  if (event.key === 'Escape') event.stopPropagation();
});

function language() {
  document.documentElement.lang = t('en', 'zh-CN');
  document.title = t('Proof — Film review by Unflesh Studio', 'Proof — Unflesh Studio 交付审核演示');
  phrases.forEach(([node, en]) => {node.textContent = t(en, node.dataset.zh)});
  document.querySelector('.toggle').ariaLabel = t('View as', '切换身份');
  el('lang').textContent = t('中文', 'EN');
  el('lang').lang = t('zh-CN', 'en');
  el('lang').ariaLabel = t('切换中文', 'Switch to English');
  el('feedback').placeholder = t('What should the creator keep in mind?', '还有什么需要创作者留意？');
  if (embedded) el('home').removeAttribute('href');
  else el('home').href = '../index.html?lang=' + t('en', 'zh');
  render();
}

function events() {
  const items = [];
  versions.forEach(({cut, request}, i) => {
    const edit = cuts[cut];
    items.push({version:v(i), title:t(edit.title[0] + ' delivered', '创作者交付了' + edit.title[1]) + ' · ' + seconds(edit.seconds)});
    if (request) {
      const direction = t(...cuts[request.cut].request);
      items.push({version:v(i), title:t('Buyer requested “' + direction + '”', '买方要求「' + direction + '」'), note:request.note});
    }
  });
  if (stage === 'done') items.push({version:v(latest()), title:t('Buyer approved the film', '买方已验收成片')});
  return items;
}
function showLog() {
  const list = el('log');
  list.replaceChildren();
  for (const item of events().reverse()) {
    const li = document.createElement('li');
    const badge = document.createElement('b');
    badge.textContent = item.version;
    const text = document.createElement('div');
    text.textContent = item.title;
    if (item.note) {
      const note = document.createElement('small');
      note.dir = 'auto';
      note.textContent = item.note;
      text.append(note);
    }
    li.append(badge, text);
    list.append(li);
  }
}
function exportLog() {
  const lines = ['Proof / Orbital Camera', t('Demo review log · Unflesh Studio', '审核演示记录 · Unflesh Studio'),
    t('Status at export — ', '导出时状态 — ') + el('pill').textContent,
    t('Pre-edited versions. Written notes are recorded separately.', '演示使用预剪版本。文字意见仅作记录。'), ''];
  for (const item of events()) {
    lines.push(item.version + ' · ' + item.title);
    if (item.note) lines.push('   ' + t('Note — ', '备注 — ') + item.note.replaceAll('\n', '\n   '));
  }
  const url = URL.createObjectURL(new Blob(['\uFEFF' + lines.join('\r\n')], {type:'text/plain;charset=utf-8'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Proof-Orbital-Camera-' + v(latest()) + '.txt';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

let frameRequest = 0;
const stills = new Map();
function prepareStills(before, after) {
  if (navigator.connection?.saveData) return;
  for (const moment of [1,0,2]) {
    for (const cut of [before, after]) {
      const src = cut + '-' + moment + '.webp';
      if (stills.has(src)) continue;
      const img = new Image();
      img.fetchPriority = 'low';
      img.onerror = () => stills.delete(src);
      stills.set(src, img);
      img.src = src;
    }
  }
}
async function showFrame() {
  const request = ++frameRequest;
  const status = el('frame-status');
  status.textContent = t('Loading both frames…', '正在加载两版画面…');
  status.hidden = false;
  const right = current || target(), left = current ? current - 1 : 0;
  for (const [id, n] of [['before', left], ['after', right]]) {
    const edit = cutAt(n);
    el(id + 'Label').textContent = label(n);
    el(id).src = edit + '-' + frame + '.webp';
    el(id).alt = label(n) + ' · 00:0' + [0,3,5][frame];
  }
  document.querySelectorAll('[data-frame]').forEach(button => button.setAttribute('aria-pressed', String(frame) === button.dataset.frame));
  // A late image from an earlier timecode must never appear next to the new cut.
  try {
    await Promise.all([el('before').decode(),el('after').decode()]);
    if (request === frameRequest) status.hidden = true;
  } catch {
    if (request === frameRequest) status.textContent = t('Couldn’t load both frames. Select a time to retry.', '画面未加载完整，请点时间重试。');
  }
}
function player() {
  const id = cutAt(current), edit = cuts[id];
  if (film.getAttribute('src') !== edit.src) {
    film.pause();
    film.poster = id + '-0.webp';
    film.src = edit.src;
  }
  film.ariaLabel = 'Orbital Camera · ' + label(current) + ' · ' + seconds(edit.seconds) + t(' · Silent', ' · 无声');
  el('name').textContent = comparing ? t('Frame comparison', '同一时刻对比') : label(current);
  el('metadata').textContent = comparing ?
    v(current - 1) + ' · ' + seconds(cuts[cutAt(current - 1)].seconds) + '  /  ' + v(current) + ' · ' + seconds(edit.seconds) :
    '1280 × 800 · ' + seconds(edit.seconds) + t(' · Silent', ' · 无声');
  el('versions').hidden = target() === 0;
  el('version').replaceChildren();
  for (let n = target(); n >= 0; n--) el('version').add(new Option(label(n), String(n)));
  el('version').value = String(current);
  el('compare').textContent = comparing ? t('Back to film', '返回短片') : t('Compare', '对比画面');
  el('compare').setAttribute('aria-pressed', comparing);
  film.hidden = comparing;
  el('side').hidden = !comparing;
  if (comparing) {
    film.pause();
    showFrame();
  }
}

function render() {
  const buyer = role === 'buyer', done = stage === 'done', revising = stage === 'revise';
  const previous = current !== target();
  const version = v(latest());
  const request = versions[latest()].request;
  const feedback = request || versions[latest() - 1]?.request;
  for (const id of ['buyer','maker']) el(id).setAttribute('aria-pressed', role === id);
  el('pill').textContent = version + ' · ' + (done ? t('Approved', '已验收') : revising ? t('Changes requested', '待修改') : t('In review', '待审核'));
  el('pill').dataset.stage = stage;
  const progress = done ? 3 : revising || latest() > 0 ? 2 : 1;
  el('progress').classList.toggle('complete', done);
  el('progress').querySelectorAll('i').forEach((node, i) => node.classList.toggle('lit', i < progress));
  player();
  let title, hint, action;
  if (previous) {
    title = t('Viewing ' + v(current), '正在查看 ' + v(current));
    hint = t('Return to the latest cut to continue the review.', '请回到最新版本继续审核。');
    action = t('Back to ', '返回 ') + v(target());
  } else if (done) {
    title = t('Review complete', '验收完成');
    hint = t(version + ' is approved. Export your review log below to keep a copy.', version + ' 已通过验收。导出下方审核记录即可留存。');
    action = t('Start over', '重新演示');
  } else if (revising && buyer) {
    title = t('Changes requested', '已提出修改');
    hint = t('Switch roles to preview the revised cut and deliver it as the creator.', '切换到创作者视角，预览改版并重新交付。');
    action = t('View as creator', '切换到创作者');
  } else if (revising) {
    title = t('Preview the revision', '预览修订版');
    hint = t(...cuts[request.cut].detail) + t(' Compare the frames before delivery.', '交付前可对比同一时刻的画面。');
    action = t('Deliver V', '交付 V') + (versions.length + 1);
  } else if (buyer) {
    title = latest() ? t('Review ' + version, '审核 ' + version) : t('Review the film', '审核成片');
    hint = latest() ? t('Compare both cuts at the same timecode. Approve ' + version + ' or request another edit.', '对比同一时刻的画面，验收 ' + version + ' 或再次提出修改。') :
      t('Watch the 12-second film. Request a change, then switch to the creator’s view to deliver a new cut.', '观看 12 秒短片。试着要求修改，再切换到创作者视角交付新版。');
    action = t('Approve ', '验收 ') + version;
  } else {
    title = t(version + ' delivered', version + ' 已交付');
    hint = t('Switch to the buyer to review the film and decide whether to approve it.', '切换到买方视角，审核成片并决定是否验收。');
    action = t('View as buyer', '切换到买方');
  }
  el('title').textContent = title;
  el('hint').textContent = hint;
  el('note').hidden = !feedback || previous || done;
  if (feedback) {
    el('memoTitle').textContent = t(...cuts[feedback.cut].request);
    el('memo').textContent = feedback.note;
  }
  el('change').hidden = previous || !buyer || stage !== 'review';
  el('change').classList.toggle('primary', latest() === 0);
  el('go').classList.toggle('primary', el('change').hidden || latest() > 0);
  el('go').textContent = action;
  showLog();
}

function navigate(newRole) {
  film.pause();
  role = newRole;
  current = target();
  comparing = false;
  frame = 1;
  render();
}
function reset() {
  versions = [{cut:'camera'}];
  stage = 'review';
  el('feedback').value = '';
  el('memo').textContent = '';
  navigate('buyer');
  film.currentTime = 0;
  window.scrollTo(0,0);
  el('buyer').focus({preventScroll:true});
}
function choices() {
  el('choices').replaceChildren();
  for (const id of ['lens','product','camera']) {
    if (id === cutAt(latest())) continue;
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'edit';
    input.value = id;
    input.checked = !el('choices').childElementCount;
    const img = document.createElement('img');
    img.alt = '';
    img.src = id + (id === 'camera' ? '-1.webp' : '-0.webp');
    const words = document.createElement('span');
    const title = document.createElement('strong');
    title.textContent = t(...cuts[id].request);
    const detail = document.createElement('small');
    detail.textContent = t(...cuts[id].detail);
    words.append(title, detail);
    label.append(input, img, words);
    el('choices').append(label);
  }
}
function ask(mode) {
  intent = mode;
  film.pause();
  const version = v(latest());
  el('entry').hidden = mode !== 'change';
  if (mode === 'change') {
    choices();
    el('heading').textContent = t('Choose a revision', '选择修改方向');
    el('explain').textContent = t('Pick the cut you want the creator to deliver.', '选择希望创作者交付的版本。');
    el('ok').textContent = t('Save request', '保存修改意见');
  } else if (mode === 'approve') {
    el('heading').textContent = t('Approve ' + version + '?', '验收 ' + version + '？');
    el('explain').textContent = t('This marks ' + label(latest()) + ' as the final cut in your local log.', '这将把「' + label(latest()) + '」记为本次演示的最终版本。');
    el('ok').textContent = t('Confirm approval', '确认验收');
  } else {
    el('heading').textContent = t('Reset this demo?', '重置演示？');
    el('explain').textContent = t('Your review log will be cleared. Cancel to export it first.', '重置将清空审核记录。如需留存，请先取消并导出。');
    el('ok').textContent = t('Reset demo', '重置演示');
  }
  modal.showModal();
  if (mode === 'change') el('choices').querySelector('input:checked').focus();
  else el('cancel').focus();
}
el('buyer').onclick = () => navigate('buyer');
el('maker').onclick = () => navigate('maker');
el('lang').onclick = () => {
  zh = !zh;
  language();
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.set('lang', t('en','zh'));
    try {history.replaceState(null, '', url)} catch {}
  }
};
el('version').onchange = () => {
  current = Number(el('version').value);
  comparing = false;
  render();
};
el('compare').onclick = () => {
  comparing = !comparing;
  if (comparing && current === 0) current = target();
  render();
};
document.querySelectorAll('[data-frame]').forEach(button => button.onclick = () => {
  frame = Number(button.dataset.frame);
  showFrame();
});
el('export').onclick = exportLog;
el('reset').onclick = () => stage === 'review' && !latest() ? reset() : ask('reset');
el('change').onclick = () => ask('change');
el('cancel').onclick = () => modal.close();
el('go').onclick = () => {
  if (current !== target()) return navigate(role);
  if (stage === 'done') return ask('reset');
  if (stage === 'review' && role === 'buyer') return ask('approve');
  if (preview()) {
    versions.push({cut:versions[latest()].request.cut});
    stage = 'review';
    navigate('maker');
    film.currentTime = 0;
  } else navigate(role === 'buyer' ? 'maker' : 'buyer');
};
el('ok').onclick = () => {
  modal.close();
  if (intent === 'reset') return reset();
  if (intent === 'change') {
    versions[latest()].request = {cut:el('choices').querySelector('input:checked').value, note:el('feedback').value.trim()};
    prepareStills(versions[latest()].cut, versions[latest()].request.cut);
    el('feedback').value = '';
    stage = 'revise';
  } else stage = 'done';
  navigate('buyer');
  el('go').focus({preventScroll:true});
};
language();
