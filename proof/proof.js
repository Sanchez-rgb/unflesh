'use strict';

const el = id => document.getElementById(id);
const film = document.querySelector('video');
const modal = el('modal');
const translations = Array.from(document.querySelectorAll('[data-zh]'), node => [node, node.textContent]);
const embedded = window.self !== window.top;
if (embedded && location.protocol === 'file:') {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.open && !event.defaultPrevented && !document.fullscreenElement) {
      parent.postMessage({ studioViewer: 'close' }, '*');
    }
  });
}
let zh = new URLSearchParams(location.search).get('lang') === 'zh';
let role = 'buyer', stage = 'review', version = 1, feedback = null;

const t = (en, cn) => zh ? cn : en;
const versionLabel = n => t('Version ' + n, '第 ' + n + ' 版');

function setLanguage() {
  document.documentElement.lang = t('en', 'zh-CN');
  document.title = t('Proof — Delivery review demo by Unflesh Studio', 'Proof — Unflesh Studio 交付审核演示');
  translations.forEach(([node, en]) => {node.textContent = t(en, node.dataset.zh)});
  document.querySelector('.toggle').ariaLabel = t('View as', '切换身份');
  el('lang').textContent = t('中文', 'EN');
  el('lang').lang = t('zh-CN', 'en');
  el('lang').ariaLabel = t('切换中文', 'Switch to English');
  film.ariaLabel = t('Orbital Camera, a silent 12-second film of a camera and its components', 'Orbital Camera，展示相机与内部结构的 12 秒无声短片');
  el('feedback').placeholder = t('For example, hold the final shot a little longer.', '例如，最后一个镜头请多停留一秒。');
  if (embedded) el('home').removeAttribute('href');
  else el('home').href = '../index.html?lang=' + t('en', 'zh');
  render();
}

function step(state, title, detail) {
  const li = document.createElement('li');
  li.className = state;
  if (state === 'now') li.setAttribute('aria-current', 'step');
  const marker = document.createElement('i');
  marker.textContent = state === 'done' ? '✓' : el('steps').childElementCount + 1;
  const words = document.createElement('div');
  const heading = document.createElement('b'), text = document.createElement('small');
  heading.textContent = title;
  text.textContent = detail;
  words.append(heading, text);
  li.append(marker, words);
  el('steps').append(li);
}

function render() {
  const buyer = role === 'buyer', done = stage === 'done', revising = stage === 'revise';
  const status = done ? t('Approved', '已验收') : revising ? t('Changes requested', '待修改') : t('Ready for review', '待审核');
  for (const id of ['buyer', 'maker']) el(id).setAttribute('aria-pressed', role === id);
  el('pill').textContent = status;
  el('pill').dataset.stage = stage;
  el('ver').textContent = versionLabel(version);
  el('name').textContent = 'orbital_v' + String(version).padStart(2, '0') + '.mp4';
  el('title').textContent = done ? t('Review complete', '验收完成') : revising ? t('Revision requested', '买方已提出修改') : buyer ? t('Review delivery', '审核成片') : t('Delivery submitted', '成片已提交');
  el('steps').replaceChildren();
  step('done', t('Milestone funded', '项目款已托管'), t('Sample funds are on hold.', '这里使用模拟资金。'));
  step('done', t('Version ' + version + ' delivered', versionLabel(version) + '已交付'), t('12-second product film submitted.', '已提交 12 秒产品短片。'));
  step(done ? 'done' : 'now',
    done ? t('Delivery approved', '买方已验收') : revising ? status : t('Buyer review', '买方审核'),
    done ? t('The buyer accepted the film.', '买方已确认成片。') :
    revising ? t('The creator can now submit a revision.', '创作者可按意见重新交付。') :
    buyer ? t('Review the film before approving.', '查看成片后，确认验收或提出修改意见。') : t('Waiting for the buyer’s decision.', '等待买方验收或提出修改意见。'));
  step(done ? 'done' : '',
    done ? t('Release simulated', '已模拟付款') : t('Simulate payment', '模拟付款'),
    done ? t('No real payment was processed.', '未发生实际交易。') : t('Only after buyer approval.', '仅在买方验收后模拟付款。'));

  el('note').hidden = !feedback;
  if (feedback) {
    el('note').classList.toggle('previous', !revising);
    el('memoTitle').textContent = t('Buyer feedback on version ' + feedback.version, '买方对第 ' + feedback.version + ' 版的意见');
    el('memo').textContent = feedback.text;
  }
  el('change').hidden = !(stage === 'review' && buyer);
  let action, hint;
  if (done) {
    action = t('Start over', '重新演示');
    hint = t('Demo complete. No money or messages were sent.', '演示完成。未收付款或发送消息。');
  } else if (revising && buyer) {
    action = t('View as creator', '切换到创作者');
    hint = t('See how the creator handles your feedback.', '切换视角，看看创作者如何处理反馈。');
  } else if (revising) {
    action = t('Simulate revised delivery', '模拟重新交付');
    hint = t('The next version uses the same sample clip.', '模拟新版本会沿用同一条示例短片。');
  } else if (buyer) {
    action = t('Approve delivery', '确认验收');
    hint = version === 1 ? t('Approval simulates a $90 release. No money moves.', '验收后将模拟支付 90 美元，不会实际扣款。') :
      t('This revision reuses the sample clip. Approval simulates payment.', '此版本沿用原示例短片，验收后仅模拟付款。');
  } else {
    action = t('View as buyer', '切换到买方');
    hint = t('Switch to the buyer to review this version.', '切换到买方视角，审核当前版本。');
  }
  el('go').textContent = action;
  el('hint').textContent = hint;
}

function rewind() {
  film.pause();
  film.currentTime = 0;
}
function reset() {
  version = 1;
  stage = 'review';
  role = 'buyer';
  feedback = null;
  el('feedback').value = '';
  rewind();
  render();
  window.scrollTo(0, 0);
  el('buyer').focus({preventScroll:true});
}
function showDialog(change) {
  film.pause();
  el('entry').hidden = !change;
  el('heading').textContent = change ? t('What needs to change?', '哪里需要修改？') : t('Approve version ' + version + '?', '确认验收第 ' + version + ' 版？');
  el('explain').textContent = change ? t('Leave a note for the creator. It stays on this page.', '给创作者写下修改意见。内容仅留在当前页面。') :
    t('This simulates releasing $90 to Unflesh Studio. No payment will be made.', '此操作模拟向 Unflesh Studio 支付 90 美元，不会发生实际交易。');
  el('ok').textContent = change ? t('Save request', '保存修改意见') : t('Confirm demo release', '确认模拟付款');
  el('error').textContent = '';
  modal.showModal();
  el(change ? 'feedback' : 'cancel').focus();
}

el('buyer').onclick = () => {role = 'buyer'; render()};
el('maker').onclick = () => {role = 'maker'; render()};
el('reset').onclick = reset;
el('lang').onclick = () => {
  zh = !zh;
  setLanguage();
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.set('lang', t('en', 'zh'));
    history.replaceState(null, '', url);
  }
};
el('feedback').oninput = () => {el('error').textContent = ''};
el('change').onclick = () => showDialog(true);
el('cancel').onclick = () => modal.close();
modal.addEventListener('keydown', event => {
  if (event.key === 'Escape') event.stopPropagation();
});
el('go').onclick = () => {
  if (stage === 'done') return reset();
  if (stage === 'review' && role === 'buyer') return showDialog(false);
  if (stage === 'revise' && role === 'maker') {
    version++;
    stage = 'review';
    rewind();
  } else {
    role = role === 'buyer' ? 'maker' : 'buyer';
  }
  render();
};
el('ok').onclick = () => {
  if (!el('entry').hidden) {
    const text = el('feedback').value.trim();
    if (!text) {
      el('error').textContent = t('Add a revision note first.', '请先填写修改意见。');
      el('feedback').focus();
      return;
    }
    feedback = {text, version};
    el('feedback').value = '';
    stage = 'revise';
  } else {
    stage = 'done';
  }
  modal.close();
  render();
  el('go').focus();
};
setLanguage();
