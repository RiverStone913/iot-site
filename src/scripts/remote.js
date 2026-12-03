// 웹 리모컨: 브라우저의 웹 블루투스로 오렌지 BLE 보드에 글자를 보내고 받는다.
// 보드의 BLE 모듈은 "무선 UART" 서비스(Nordic UART)를 쓴다. 10일차 3교시의 앱 인벤터와 같은 번호다.
const SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const WRITE = '6e400002-b5a3-f393-e0a9-e50e24dcca9e'; // 스마트폰 → 보드
const NOTIFY = '6e400003-b5a3-f393-e0a9-e50e24dcca9e'; // 보드 → 스마트폰
const KEY = 'iot:remote';
const DEFAULTS = [
  { label: '켜기', text: '1' },
  { label: '끄기', text: '0' },
  { label: '소리', text: 'P' },
];
const MAX_BUTTONS = 12;
const MAX_LOG = 60;

const root = document.querySelector('[data-remote]');
if (root) {
  const $ = (name) => root.querySelector(`[data-rm-${name}]`);
  const status = $('status');
  const pad = $('pad');
  const rows = $('rows');
  const logBox = $('log');
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  let buttons = load();
  let device = null;
  let writer = null;
  let practice = false;
  let lines = [];
  let partial = ''; // 줄바꿈이 오기 전까지 모아 두는 받은 글

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (Array.isArray(saved) && saved.length) {
        return saved.slice(0, MAX_BUTTONS).map((b) => ({ label: String(b.label || '').slice(0, 12), text: String(b.text || '').slice(0, 20) }));
      }
    } catch { /* 저장된 것이 깨졌으면 기본값 */ }
    return DEFAULTS.map((b) => ({ ...b }));
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(buttons)); } catch { /* 무시 */ } };

  const say = (text, bad = false) => { status.textContent = text; status.dataset.state = bad ? 'no' : 'ok'; };
  const linked = () => practice || Boolean(writer);

  function log(dir, text) {
    const t = new Date().toTimeString().slice(0, 8);
    lines.push(`${t}  ${dir}  ${text}`);
    if (lines.length > MAX_LOG) lines = lines.slice(-MAX_LOG);
    logBox.textContent = lines.join('\n');
    logBox.scrollTop = logBox.scrollHeight;
  }

  function el(tag, props = {}, text = '') {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => { if (k === 'class') node.className = v; else node.setAttribute(k, v); });
    if (text) node.textContent = text;
    return node;
  }

  function renderPad() {
    pad.replaceChildren();
    buttons.forEach((b, i) => {
      const btn = el('button', { type: 'button', class: 'rm-key', 'data-rm-key': String(i) });
      btn.append(el('b', {}, b.label || '(이름 없음)'), el('span', {}, b.text ? `보내는 글자: ${b.text}` : '보낼 글자가 없어요'));
      btn.disabled = !linked() || !b.text;
      pad.append(btn);
    });
  }

  function renderRows() {
    rows.replaceChildren();
    buttons.forEach((b, i) => {
      const tr = el('tr');
      const name = el('input', { type: 'text', maxlength: '12', 'aria-label': `${i + 1}번 버튼의 이름`, 'data-rm-field': 'label', 'data-i': String(i) });
      name.value = b.label;
      const text = el('input', { type: 'text', maxlength: '20', size: '6', 'aria-label': `${i + 1}번 버튼이 보내는 글자`, 'data-rm-field': 'text', 'data-i': String(i) });
      text.value = b.text;
      const del = el('button', { type: 'button', class: 'btn btn--ghost', 'data-rm-del': String(i), 'aria-label': `${i + 1}번 버튼 지우기` }, '지우기');
      const td = (child) => { const c = el('td'); c.append(child); return c; };
      tr.append(td(name), td(text), td(del));
      rows.append(tr);
    });
    $('add').disabled = buttons.length >= MAX_BUTTONS;
  }

  function refresh() {
    $('connect').hidden = linked();
    $('practice').hidden = linked();
    $('disconnect').hidden = !linked();
    $('send').disabled = !linked();
    renderPad();
  }

  async function send(text) {
    if (!text) return;
    if (practice) { log('보냄', `${text}   (연습: 실제로 보내지는 않았어요)`); return; }
    if (!writer) { say('먼저 보드에 연결해요.', true); return; }
    try {
      const data = enc.encode(text);
      // BLE는 한 번에 20바이트까지 보낸다. 긴 글은 나눠 보낸다.
      for (let i = 0; i < data.length; i += 20) {
        const part = data.slice(i, i + 20);
        if (writer.properties.writeWithoutResponse && writer.writeValueWithoutResponse) await writer.writeValueWithoutResponse(part);
        else if (writer.writeValueWithResponse) await writer.writeValueWithResponse(part);
        else await writer.writeValue(part);
      }
      log('보냄', text);
    } catch (e) {
      log('오류', `보내지 못했어요 (${e.message})`);
      say('보내지 못했어요. 연결이 끊겼는지 확인해요.', true);
    }
  }

  function received(event) {
    partial += dec.decode(event.target.value);
    const parts = partial.split(/\r?\n/);
    partial = parts.pop();
    parts.filter((p) => p !== '').forEach((p) => log('받음', p));
    if (partial.length > 60) { log('받음', partial); partial = ''; }
  }

  function dropped() {
    if (!writer) return;
    writer = null; device = null;
    say('연결이 끊겼어요. 다시 연결하려면 "보드 찾아 연결하기"를 눌러요.', true);
    log('알림', '연결이 끊겼어요');
    refresh();
  }

  async function connect() {
    if (!navigator.bluetooth) return;
    const prefix = $('prefix').value.trim();
    const options = prefix && !$('all').checked
      ? { filters: [{ namePrefix: prefix }], optionalServices: [SERVICE] }
      : { acceptAllDevices: true, optionalServices: [SERVICE] };
    try {
      say('목록에서 내 보드의 이름을 골라요…');
      const picked = await navigator.bluetooth.requestDevice(options);
      say(`${picked.name || '이름 없는 기기'}에 연결하는 중…`);
      picked.addEventListener('gattserverdisconnected', dropped);
      const server = await picked.gatt.connect();
      const service = await server.getPrimaryService(SERVICE);
      const w = await service.getCharacteristic(WRITE);
      let canReceive = false;
      try {
        const n = await service.getCharacteristic(NOTIFY);
        await n.startNotifications();
        n.addEventListener('characteristicvaluechanged', received);
        canReceive = true;
      } catch { /* 받는 쪽이 없어도 보내기는 할 수 있다 */ }
      device = picked; writer = w;
      say(`${picked.name || '보드'}에 연결됐어요.${canReceive ? '' : ' (이 보드에서는 값을 받는 기능을 쓸 수 없어요. 보내기는 돼요.)'}`);
      log('알림', `${picked.name || '보드'}에 연결됐어요`);
    } catch (e) {
      if (e.name === 'NotFoundError') say('기기를 고르지 않았어요. 목록에 내 보드가 없으면 BLE 스위치와 이름의 앞 글자를 확인해요.', true);
      else if (e.name === 'SecurityError' || e.name === 'NotAllowedError') say('블루투스 사용이 허용되지 않았어요. 브라우저의 권한을 확인해요.', true);
      else say(`연결하지 못했어요. 보드의 BLE 스위치가 켜져 있는지, 다른 스마트폰이 이미 연결해 있지 않은지 확인해요. (${e.message})`, true);
    }
    refresh();
  }

  function disconnect() {
    if (practice) { practice = false; say('연습을 끝냈어요.'); refresh(); return; }
    const d = device;
    writer = null; device = null;
    try { d?.gatt?.disconnect(); } catch { /* 무시 */ }
    say('연결을 끊었어요.');
    log('알림', '연결을 끊었어요');
    refresh();
  }

  $('connect').addEventListener('click', connect);
  $('disconnect').addEventListener('click', disconnect);
  $('practice').addEventListener('click', () => {
    practice = true;
    say('연습 중이에요. 보드 없이 버튼을 눌러 어떤 글자가 가는지만 봐요.');
    refresh();
  });
  pad.addEventListener('click', (e) => {
    const key = e.target.closest('[data-rm-key]');
    if (key) send(buttons[Number(key.dataset.rmKey)].text);
  });
  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const box = $('text');
    send(box.value);
    box.select();
  });
  rows.addEventListener('input', (e) => {
    const f = e.target.dataset.rmField;
    if (!f) return;
    buttons[Number(e.target.dataset.i)][f] = e.target.value;
    save(); renderPad();
  });
  rows.addEventListener('click', (e) => {
    const del = e.target.closest('[data-rm-del]');
    if (!del) return;
    buttons.splice(Number(del.dataset.rmDel), 1);
    save(); renderRows(); renderPad();
  });
  $('add').addEventListener('click', () => {
    if (buttons.length >= MAX_BUTTONS) return;
    buttons.push({ label: '새 버튼', text: '' });
    save(); renderRows(); renderPad();
    rows.querySelector('tr:last-child input')?.focus();
  });
  $('reset').addEventListener('click', () => {
    buttons = DEFAULTS.map((b) => ({ ...b }));
    save(); renderRows(); renderPad();
  });
  $('clear').addEventListener('click', () => { lines = []; logBox.textContent = '아직 주고받은 글자가 없어요.'; });

  if (!navigator.bluetooth) {
    $('nosupport').hidden = false;
    $('connect').disabled = true;
    say('이 브라우저에서는 보드에 연결할 수 없어요. 아래 안내를 봐요. 연습은 할 수 있어요.', true);
  }
  renderRows();
  refresh();
}
