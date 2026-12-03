// 센서 데이터 실험실: 보드가 시리얼로 보내는 숫자를 브라우저에서 받아
// 그래프로 보고, 라벨을 붙여 모으고, 기준값이 얼마나 잘 맞는지 시험한다.
// 데이터는 이 기기(localStorage)에만 저장하고 어디로도 보내지 않는다.

const root = document.querySelector('[data-lab]');
if (root) {
  const $ = (sel) => root.querySelector(sel);
  const KEY = 'iot:lab';
  const COLORS = ['#2b74c7', '#d97410']; // 라벨 A, 라벨 B (색각 이상 구분 검사 통과)
  const MAX_HISTORY = 120;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(Math.abs(n) < 10 ? 2 : 1));

  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const state = {
    names: Array.isArray(saved.names) && saved.names.length === 2 ? saved.names : ['밝다', '어둡다'],
    samples: Array.isArray(saved.samples) ? saved.samples : [], // { l: 0|1, v: [숫자...], t: 시각 }
    col: Number.isInteger(saved.col) ? saved.col : 0,
    thr: typeof saved.thr === 'number' ? saved.thr : null,
    dir: saved.dir === -1 ? -1 : 1, // 1: 기준값 이상이면 라벨 B, -1: 기준값 이상이면 라벨 A
    colNames: Array.isArray(saved.colNames) ? saved.colNames.map(String) : [],
    history: [], // 최근 값 줄들
    latest: null,
    lines: [],
    hover: -1,
    kx: Number.isInteger(saved.kx) ? saved.kx : 0, // 값 두 개로 판단하기: 가로축, 세로축, 이웃 수, 새 점
    ky: Number.isInteger(saved.ky) ? saved.ky : 1,
    k: [1, 3, 5, 7].includes(saved.k) ? saved.k : 3,
    q: Array.isArray(saved.q) && saved.q.length === 2 ? saved.q : [null, null],
  };
  const save = () => {
    const { names, samples, col, thr, dir, colNames, kx, ky, k, q } = state;
    try { localStorage.setItem(KEY, JSON.stringify({ names, samples, col, thr, dir, colNames, kx, ky, k, q })); } catch { /* 저장 공간 부족은 무시 */ }
  };
  const colName = (i) => state.colNames[i] || `값${i + 1}`;
  const predict = (v) => ((v >= state.thr) === (state.dir === 1) ? 1 : 0);

  // ---------- 데이터 들어오는 곳 ----------
  let pendingHeader = null;
  function onLine(raw) {
    const line = raw.trim();
    if (!line) return;
    state.lines.push(line);
    if (state.lines.length > 8) state.lines.shift();
    const nums = (line.match(/-?\d+(?:\.\d+)?/g) || []).map(Number).filter(Number.isFinite);
    if (!nums.length) {
      pendingHeader = line.split(/[,\t;]/).map((s) => s.trim()).filter(Boolean); // "light,temp" 같은 첫 줄
    } else {
      if (pendingHeader && pendingHeader.length === nums.length) state.colNames = pendingHeader.map((s) => s.slice(0, 16));
      pendingHeader = null;
      if (port && !state.latest) setStatus('보드에서 값을 받고 있어요.', 'ok');
      state.latest = nums;
      state.history.push(nums);
      if (state.history.length > MAX_HISTORY) state.history.shift();
      if (state.col >= nums.length) state.col = 0;
      remoteJudge(nums);
    }
    schedule();
  }

  // 판단을 보드로 보내기: 받은 값으로 여기(PC)에서 판단하고, 결과를 글자 하나('0' 또는 '1')로 보드에 돌려보낸다.
  const remote = { on: false, how: 'thr', last: -1, at: 0, count: 0 };
  function judge(nums) {
    if (remote.how === 'thr') {
      const v = nums[state.col];
      return typeof state.thr === 'number' && typeof v === 'number' ? predict(v) : null;
    }
    const pts = knnPoints();
    const qx = nums[state.kx], qy = nums[state.ky];
    if (!pts.length || typeof qx !== 'number' || typeof qy !== 'number') return null;
    return knnVote(pts, qx, qy, state.k, span(pts.map((p) => p.x)), span(pts.map((p) => p.y))).label;
  }
  async function sendChar(ch) {
    if (!port || !port.writable || port.writable.locked) return false;
    const w = port.writable.getWriter();
    try { await w.write(new TextEncoder().encode(ch)); return true; } catch { return false; } finally { w.releaseLock(); }
  }
  function remoteJudge(nums) {
    const out = $('[data-lab-remotenow]');
    if (!out || !remote.on) return;
    const l = judge(nums);
    if (l === null) {
      out.textContent = remote.how === 'thr' ? '먼저 "3. 기준값 시험하기"에서 기준값을 정해 주세요.' : '먼저 "4. 값 두 개로 판단하기"에 쓸 기록(값 두 개)을 모아 주세요.';
      return;
    }
    const now = Date.now();
    const due = l !== remote.last || now - remote.at > 1000; // 바뀌었을 때, 그리고 1초마다 한 번
    if (due) {
      remote.last = l; remote.at = now;
      sendChar(String(l)).then((ok) => { if (ok) { remote.count += 1; } });
    }
    out.textContent = `지금 판단: ${state.names[l]} → 보드로 '${l}' ${port ? `보냄 (지금까지 ${remote.count}번)` : '(보드가 연결되지 않아 화면에만 보여요)'}`;
    out.dataset.label = String(l);
  }

  // 보드 연결 (웹 시리얼)
  let port = null;
  let reader = null;
  const status = $('[data-lab-status]');
  const setStatus = (msg, kind = '') => { status.textContent = msg; status.dataset.state = kind; };

  async function connect() {
    if (!('serial' in navigator)) return;
    stopSim();
    try {
      port = await navigator.serial.requestPort();
      await port.open({ baudRate: Number($('[data-lab-baud]').value) });
    } catch (err) {
      port = null;
      if (err && err.name === 'NotFoundError') return; // 고르지 않고 창을 닫음
      setStatus('연결하지 못했어요. 아두이노 IDE의 시리얼 모니터가 열려 있으면 닫고 다시 해 보세요.', 'no');
      return;
    }
    state.latest = null; state.history = [];
    setStatus('보드와 연결됐어요. 값이 들어오기를 기다리는 중이에요.', 'ok');
    syncButtons();
    const decoder = new TextDecoderStream();
    const closed = port.readable.pipeTo(decoder.writable).catch(() => {});
    reader = decoder.readable.getReader();
    let buf = '';
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const parts = buf.split(/\r?\n/);
        buf = parts.pop();
        parts.forEach(onLine);
        if (buf.length > 2000) buf = '';
      }
    } catch { /* 선이 뽑힘 */ }
    try { reader.releaseLock(); } catch { /* 이미 풀림 */ }
    await closed;
    try { await port.close(); } catch { /* 이미 닫힘 */ }
    port = null; reader = null;
    setStatus('연결이 끊어졌어요.', '');
    syncButtons();
  }
  async function disconnect() {
    if (reader) { try { await reader.cancel(); } catch { /* 무시 */ } }
  }

  // 가상 센서: 보드가 없을 때 연습용. 조도 센서 값을 흉내 낸다.
  let simTimer = 0;
  function startSim() {
    if (simTimer) return;
    state.history = []; state.colNames = ['light'];
    setStatus('가상 센서로 연습하는 중이에요. 실제 측정값이 아니에요.', 'sim');
    simTimer = setInterval(() => {
      const dark = $('[data-lab-simenv]').value === '1';
      const base = dark ? 430 : 650;
      const noise = (Math.random() + Math.random() + Math.random() - 1.5) * 150;
      onLine(String(Math.max(0, Math.min(1023, Math.round(base + noise)))));
    }, 250);
    syncButtons();
  }
  function stopSim() {
    if (!simTimer) return;
    clearInterval(simTimer); simTimer = 0;
    setStatus('가상 센서를 멈췄어요.', '');
    syncButtons();
  }
  function syncButtons() {
    $('[data-lab-connect]').hidden = Boolean(port);
    $('[data-lab-disconnect]').hidden = !port;
    $('[data-lab-sim]').textContent = simTimer ? '가상 센서 멈추기' : '가상 센서로 연습하기';
    $('[data-lab-simbox]').hidden = !simTimer;
    $('[data-lab-sim]').disabled = Boolean(port);
  }

  // ---------- 그리기 ----------
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; renderLive(); });
  }

  function renderLive() {
    const n = state.latest ? state.latest.length : 0;
    const sel = $('[data-lab-col]');
    if (sel.options.length !== Math.max(n, 1) || [...sel.options].some((o, i) => o.textContent !== colName(i))) {
      sel.innerHTML = Array.from({ length: Math.max(n, 1) }, (_, i) => `<option value="${i}">${esc(colName(i))}</option>`).join('');
    }
    sel.value = String(state.col);
    $('[data-lab-colwrap]').hidden = n < 2;
    $('[data-lab-now]').textContent = state.latest ? fmt(state.latest[state.col] ?? 0) : '–';
    $('[data-lab-nowname]').textContent = `지금 ${colName(state.col)}`;
    $('[data-lab-log]').textContent = state.lines.length ? state.lines.join('\n') : '아직 받은 줄이 없어요.';

    const W = 640, H = 220, L = 46, R = 14, T = 12, B = 24;
    const ys = state.history.map((r) => r[state.col]).filter((v) => typeof v === 'number');
    const svg = $('[data-lab-live]');
    if (ys.length < 2) {
      svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="14" fill="#56676f">값이 들어오면 여기에 그래프가 그려져요</text>`;
      return;
    }
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (state.thr !== null) { lo = Math.min(lo, state.thr); hi = Math.max(hi, state.thr); }
    if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
    const x = (i) => L + (i / (MAX_HISTORY - 1)) * (W - L - R);
    const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
    let out = ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="#e3e9ec" /><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" font-size="12" fill="#56676f">${fmt(Math.round(t * 10) / 10)}</text>`).join('');
    out += `<text x="${W - R}" y="${H - 6}" text-anchor="end" font-size="12" fill="#56676f">최근 ${ys.length}개 → 지금</text>`;
    if (state.thr !== null) {
      out += `<line x1="${L}" x2="${W - R}" y1="${y(state.thr)}" y2="${y(state.thr)}" stroke="#1b2a31" stroke-width="1.5" stroke-dasharray="6 5" /><text x="${W - R - 4}" y="${y(state.thr) - 6}" text-anchor="end" font-size="12" font-weight="700" fill="#1b2a31" paint-order="stroke" stroke="#fff" stroke-width="4">기준값 ${fmt(state.thr)}</text>`;
    }
    out += `<polyline fill="none" stroke="#0b3c49" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${ys.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')}" />`;
    const last = ys.length - 1;
    const hi2 = state.hover >= 0 && state.hover <= last ? state.hover : -1;
    if (hi2 >= 0) {
      const tx = x(hi2), anchor = tx > W - 120 ? 'end' : 'start', dx = anchor === 'end' ? -8 : 8;
      out += `<line x1="${tx}" x2="${tx}" y1="${T}" y2="${H - B}" stroke="#8a9aa1" /><circle cx="${tx}" cy="${y(ys[hi2])}" r="5" fill="#0b3c49" stroke="#fff" stroke-width="2" /><text x="${tx + dx}" y="${T + 12}" text-anchor="${anchor}" font-size="13" font-weight="700" fill="#1b2a31" paint-order="stroke" stroke="#fff" stroke-width="4">${fmt(ys[hi2])}</text>`;
    } else {
      out += `<circle cx="${x(last)}" cy="${y(ys[last])}" r="5" fill="#0b3c49" stroke="#fff" stroke-width="2" />`;
    }
    svg.innerHTML = out;
    svg.dataset.n = String(ys.length);
  }

  function domain(vals) {
    let lo = Math.min(...vals), hi = Math.max(...vals);
    if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const pad = (hi - lo) * 0.08;
    return [lo - pad, hi + pad];
  }

  function renderData() {
    renderKnn();
    const [a, b] = state.names;
    $('[data-lab-add="0"]').textContent = `"${a}"로 기록 (1)`;
    $('[data-lab-add="1"]').textContent = `"${b}"로 기록 (2)`;
    const pts = state.samples.map((s, i) => ({ i, l: s.l, v: s.v[state.col] })).filter((p) => typeof p.v === 'number');
    const count = [0, 1].map((l) => pts.filter((p) => p.l === l).length);
    $('[data-lab-count]').innerHTML = `<span class="lab-key lab-key--a"></span>${esc(a)} ${count[0]}개 · <span class="lab-key lab-key--b"></span>${esc(b)} ${count[1]}개`;

    // 표
    const head = state.samples.length ? Array.from({ length: Math.max(...state.samples.map((s) => s.v.length)) }, (_, i) => colName(i)) : [colName(0)];
    $('[data-lab-table]').innerHTML = `<thead><tr><th>번호</th><th>라벨</th>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${
      state.samples.length
        ? state.samples.map((s, i) => `<tr><td>${i + 1}</td><td><span class="lab-key lab-key--${s.l ? 'b' : 'a'}"></span>${esc(state.names[s.l])}</td>${head.map((_, c) => `<td>${typeof s.v[c] === 'number' ? fmt(s.v[c]) : ''}</td>`).join('')}</tr>`).reverse().join('')
        : `<tr><td colspan="${head.length + 2}">아직 기록이 없어요.</td></tr>`
    }</tbody>`;

    const svg = $('[data-lab-strip]');
    const W = 640, H = 190, L = 16, R = 16;
    const ready = count[0] > 0 && count[1] > 0;
    $('[data-lab-thrbox]').hidden = !ready;
    if (!pts.length) {
      svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="14" fill="#56676f">라벨을 붙여 기록하면 점으로 나타나요</text>`;
      $('[data-lab-result]').innerHTML = '';
      return;
    }
    const vals = pts.map((p) => p.v);
    const ints = vals.every(Number.isInteger);
    if (ready && state.thr === null) {
      // 처음 기준값은 한가운데, 방향은 평균이 큰 라벨이 '이상' 쪽에 오게
      state.thr = ints ? Math.round((Math.min(...vals) + Math.max(...vals)) / 2) : (Math.min(...vals) + Math.max(...vals)) / 2;
      const mean = [0, 1].map((l) => pts.filter((p) => p.l === l).reduce((sum, p) => sum + p.v, 0) / count[l]);
      state.dir = mean[1] >= mean[0] ? 1 : -1;
    }
    const [lo, hi] = domain(state.thr !== null && ready ? [...vals, state.thr] : vals);
    const x = (v) => L + ((v - lo) / (hi - lo)) * (W - L - R);
    const rowY = [62, 122];
    let out = '';
    for (let k = 0; k <= 4; k += 1) {
      const t = lo + ((hi - lo) * k) / 4;
      out += `<line x1="${x(t)}" x2="${x(t)}" y1="30" y2="150" stroke="#eef2f4" /><text x="${x(t)}" y="170" text-anchor="middle" font-size="12" fill="#56676f">${fmt(ints ? Math.round(t) : Math.round(t * 10) / 10)}</text>`;
    }
    out += `<text x="${W / 2}" y="186" text-anchor="middle" font-size="12" fill="#56676f">${esc(colName(state.col))}</text>`;
    [0, 1].forEach((l) => { out += `<text x="${L}" y="${rowY[l] - 22}" font-size="12" font-weight="700" fill="#1b2a31">${esc(state.names[l])}</text>`; });
    if (ready) {
      const tx = x(state.thr);
      const right = state.dir === 1 ? 1 : 0;
      out += `<line x1="${tx}" x2="${tx}" y1="24" y2="152" stroke="#1b2a31" stroke-width="1.5" stroke-dasharray="6 5" />`;
      out += `<text x="${tx - 8}" y="20" text-anchor="end" font-size="12" fill="#1b2a31">← ${esc(state.names[1 - right])}(으)로 판단</text><text x="${tx + 8}" y="20" font-size="12" fill="#1b2a31">${esc(state.names[right])}(으)로 판단 →</text>`;
    }
    pts.forEach((p) => {
      const cy = rowY[p.l] + (((p.i * 7) % 5) - 2) * 6;
      const cx = x(p.v);
      const wrong = ready && predict(p.v) !== p.l;
      const c = COLORS[p.l];
      const paint = wrong ? `fill="#fff" stroke="${c}" stroke-width="2.5"` : `fill="${c}" stroke="#fff" stroke-width="2"`;
      const tip = `${p.i + 1}번 · ${state.names[p.l]} · ${fmt(p.v)}${wrong ? ' · 틀리게 판단' : ''}`;
      out += p.l === 0
        ? `<circle class="lab-dot" tabindex="0" cx="${cx}" cy="${cy}" r="6" ${paint} data-tip="${esc(tip)}" />`
        : `<rect class="lab-dot" tabindex="0" x="${cx - 5.5}" y="${cy - 5.5}" width="11" height="11" rx="2" ${paint} data-tip="${esc(tip)}" />`;
    });
    svg.innerHTML = out;

    // 결과
    const res = $('[data-lab-result]');
    if (!ready) { res.innerHTML = '<p class="lab-hint">두 라벨을 모두 한 개 이상 기록하면 기준값을 시험할 수 있어요.</p>'; return; }
    const slider = $('[data-lab-thr]');
    const num = $('[data-lab-thrnum]');
    slider.min = String(lo); slider.max = String(hi); slider.step = ints ? '1' : String((hi - lo) / 200);
    slider.value = String(state.thr);
    if (document.activeElement !== num) num.value = fmt(state.thr);
    const right = state.dir === 1 ? 1 : 0;
    $('[data-lab-dirtext]').textContent = `${fmt(state.thr)} 이상이면 "${state.names[right]}", 미만이면 "${state.names[1 - right]}"`;
    const miss = [0, 1].map((l) => pts.filter((p) => p.l === l && predict(p.v) !== l).length);
    const ok = pts.length - miss[0] - miss[1];
    res.innerHTML = `<ul class="mon-stats">
      <li><b>${ok} / ${pts.length}</b>맞게 판단 (${Math.round((ok / pts.length) * 100)}%)</li>
      <li><b>${miss[0]}</b>"${esc(a)}"인데 "${esc(b)}"(으)로 판단</li>
      <li><b>${miss[1]}</b>"${esc(b)}"인데 "${esc(a)}"(으)로 판단</li>
    </ul>
    <p class="lab-hint">속이 빈 점이 틀리게 판단한 기록이에요. 이 기준을 보드 코드로 옮기면:</p>
    <pre class="lab-code">if (value ${state.dir === 1 ? '>=' : '<'} ${fmt(state.thr)}) {
  // ${esc(b)}
} else {
  // ${esc(a)}
}</pre>`;
  }

  // ---------- 값 두 개로 판단하기 (k-최근접 이웃) ----------
  const knnPoints = () => state.samples
    .map((s, i) => ({ i, l: s.l, x: s.v[state.kx], y: s.v[state.ky] }))
    .filter((p) => typeof p.x === 'number' && typeof p.y === 'number');
  const span = (vals) => { const lo = Math.min(...vals), hi = Math.max(...vals); return { lo, r: hi - lo < 1e-9 ? 1 : hi - lo }; };
  // 두 값의 범위가 서로 달라도 공평하게 재도록, 각 값을 범위로 나눈 뒤 거리를 잰다
  function knnVote(pts, qx, qy, k, sx, sy) {
    const near = pts
      .map((p) => ({ p, d: Math.hypot((p.x - qx) / sx.r, (p.y - qy) / sy.r) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, Math.min(k, pts.length));
    const votes = [0, 1].map((l) => near.filter((n) => n.p.l === l).length);
    const label = votes[0] === votes[1] ? near[0].p.l : (votes[1] > votes[0] ? 1 : 0);
    return { near, votes, label };
  }

  function renderKnn() {
    const box = $('[data-lab-knn]');
    if (!box) return;
    const width = state.samples.length ? Math.max(...state.samples.map((s) => s.v.length)) : 0;
    const two = width >= 2;
    $('[data-lab-knnempty]').hidden = two;
    $('[data-lab-knnmain]').hidden = !two;
    if (!two) return;
    if (state.kx >= width) state.kx = 0;
    if (state.ky >= width || state.ky === state.kx) state.ky = state.kx === 0 ? 1 : 0;
    ['kx', 'ky'].forEach((key) => {
      const sel = $(`[data-lab-${key}]`);
      const html = Array.from({ length: width }, (_, i) => `<option value="${i}">${esc(colName(i))}</option>`).join('');
      if (sel.dataset.html !== html) { sel.innerHTML = html; sel.dataset.html = html; }
      sel.value = String(state[key]);
    });
    $('[data-lab-k]').value = String(state.k);

    const pts = knnPoints();
    const svg = $('[data-lab-scatter]');
    const res = $('[data-lab-knnresult]');
    const W = 640, H = 380, L = 56, R = 18, T = 16, B = 48;
    if (!pts.length) { svg.innerHTML = ''; res.innerHTML = ''; return; }
    const [qx, qy] = state.q;
    const hasQ = typeof qx === 'number' && typeof qy === 'number';
    const sx = span(pts.map((p) => p.x)), sy = span(pts.map((p) => p.y));
    const [x0, x1] = domain(hasQ ? [...pts.map((p) => p.x), qx] : pts.map((p) => p.x));
    const [y0, y1] = domain(hasQ ? [...pts.map((p) => p.y), qy] : pts.map((p) => p.y));
    const X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R);
    const Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B);
    const tick = (v) => fmt(Math.round(v * 10) / 10);
    let out = '';
    for (let i = 0; i <= 4; i += 1) {
      const tx = x0 + ((x1 - x0) * i) / 4, ty = y0 + ((y1 - y0) * i) / 4;
      out += `<line x1="${X(tx)}" x2="${X(tx)}" y1="${T}" y2="${H - B}" stroke="#eef2f4" /><text x="${X(tx)}" y="${H - B + 18}" text-anchor="middle" font-size="12" fill="#56676f">${tick(tx)}</text>`;
      out += `<line x1="${L}" x2="${W - R}" y1="${Y(ty)}" y2="${Y(ty)}" stroke="#eef2f4" /><text x="${L - 8}" y="${Y(ty) + 4}" text-anchor="end" font-size="12" fill="#56676f">${tick(ty)}</text>`;
    }
    out += `<text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle" font-size="12" fill="#56676f">${esc(colName(state.kx))} →</text>`;
    out += `<text x="14" y="${(T + H - B) / 2}" text-anchor="middle" font-size="12" fill="#56676f" transform="rotate(-90 14 ${(T + H - B) / 2})">${esc(colName(state.ky))} →</text>`;

    const vote = hasQ ? knnVote(pts, qx, qy, state.k, sx, sy) : null;
    const nearSet = new Set(vote ? vote.near.map((n) => n.p.i) : []);
    if (vote) vote.near.forEach((n) => { out += `<line x1="${X(qx)}" y1="${Y(qy)}" x2="${X(n.p.x)}" y2="${Y(n.p.y)}" stroke="#1b2a31" stroke-width="1.5" stroke-dasharray="5 4" />`; });
    pts.forEach((p) => {
      const cx = X(p.x), cy = Y(p.y), c = COLORS[p.l];
      const ring = nearSet.has(p.i) ? `stroke="#1b2a31" stroke-width="3"` : `stroke="#fff" stroke-width="2"`;
      const tip = `${p.i + 1}번 · ${state.names[p.l]} · ${colName(state.kx)} ${fmt(p.x)}, ${colName(state.ky)} ${fmt(p.y)}${nearSet.has(p.i) ? ' · 가까운 이웃' : ''}`;
      out += p.l === 0
        ? `<circle class="lab-dot" tabindex="0" cx="${cx}" cy="${cy}" r="6.5" fill="${c}" ${ring} data-tip="${esc(tip)}" />`
        : `<rect class="lab-dot" tabindex="0" x="${cx - 6}" y="${cy - 6}" width="12" height="12" rx="2" fill="${c}" ${ring} data-tip="${esc(tip)}" />`;
    });
    if (hasQ) {
      const cx = X(qx), cy = Y(qy);
      out += `<path class="lab-dot" tabindex="0" d="M${cx} ${cy - 11} L${cx + 11} ${cy} L${cx} ${cy + 11} L${cx - 11} ${cy} Z" fill="#1b2a31" stroke="#fff" stroke-width="2" data-tip="${esc(`새 점 · ${colName(state.kx)} ${fmt(qx)}, ${colName(state.ky)} ${fmt(qy)}`)}" />`;
    }
    svg.innerHTML = out;

    // 하나씩 빼고 시험: 점 하나를 빼고 나머지로 그 점을 맞혀 본다
    let html = '';
    const [a, b] = state.names;
    if (vote) {
      html += `<p class="lab-dir">새 점(◆)에서 가장 가까운 ${vote.near.length}개: <span class="lab-key lab-key--a"></span>${esc(a)} ${vote.votes[0]}개, <span class="lab-key lab-key--b"></span>${esc(b)} ${vote.votes[1]}개 → <strong>"${esc(state.names[vote.label])}"</strong>(으)로 판단</p>`;
    } else {
      html += '<p class="lab-hint">새 점의 값 두 개를 넣거나 "지금 값을 새 점으로"를 누르면, 가장 가까운 이웃을 찾아 판단해요.</p>';
    }
    if (pts.length >= 3) {
      const miss = [0, 0];
      pts.forEach((p) => {
        const others = pts.filter((o) => o.i !== p.i);
        if (knnVote(others, p.x, p.y, state.k, sx, sy).label !== p.l) miss[p.l] += 1;
      });
      const ok = pts.length - miss[0] - miss[1];
      html += `<ul class="mon-stats">
        <li><b>${ok} / ${pts.length}</b>하나씩 빼고 시험했을 때 맞게 판단 (${Math.round((ok / pts.length) * 100)}%)</li>
        <li><b>${miss[0]}</b>"${esc(a)}"인데 "${esc(b)}"(으)로 판단</li>
        <li><b>${miss[1]}</b>"${esc(b)}"인데 "${esc(a)}"(으)로 판단</li>
      </ul>`;
    }
    const use = pts.slice(0, 40);
    const arr = (f) => use.map(f).join(', ');
    html += `<details class="lab-details"><summary>보드 코드에 붙여 넣을 데이터 보기 (${use.length}개)</summary>
<pre class="lab-code">const int N = ${use.length};          // 데이터 개수
const int K = ${state.k};           // 이웃 수
// ${esc(colName(state.kx))}
float dataX[N] = {${arr((p) => fmt(p.x))}};
// ${esc(colName(state.ky))}
float dataY[N] = {${arr((p) => fmt(p.y))}};
// 라벨: 0 = ${esc(a)}, 1 = ${esc(b)}
byte label[N] = {${arr((p) => p.l)}};
const float RANGE_X = ${fmt(sx.r)};   // ${esc(colName(state.kx))}의 범위(최대 - 최소)
const float RANGE_Y = ${fmt(sy.r)};   // ${esc(colName(state.ky))}의 범위</pre>
${pts.length > 40 ? '<p class="lab-hint">보드의 기억 공간이 작아서 처음 40개만 옮겨요.</p>' : ''}</details>`;
    res.innerHTML = html;
  }

  // 예시 데이터: 여러 날의 교실 온도·습도와 "쾌적/불쾌" 라벨 (연습용으로 만든 값)
  function loadSample() {
    if (state.samples.length && !window.confirm(`지금 기록 ${state.samples.length}개를 지우고 예시 데이터를 불러올까요?`)) return;
    let seed = 20270414;
    const rnd = () => { // 늘 같은 값이 나오는 난수 (mulberry32)
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const list = [];
    for (let i = 0; i < 30; i += 1) {
      const t = Math.round((21 + rnd() * 11) * 2) / 2;
      const h = Math.round(30 + rnd() * 55);
      const di = 0.81 * t + 0.01 * h * (0.99 * t - 14.3) + 46.3 + (rnd() - 0.5) * 3; // 불쾌지수에 사람마다의 차이를 조금 섞음
      list.push({ l: di >= 75 ? 1 : 0, v: [t, h], t: Date.now() + i });
    }
    state.samples = list; state.names = ['쾌적', '불쾌']; state.colNames = ['temp', 'humi'];
    state.col = 0; state.thr = null; state.kx = 0; state.ky = 1; state.q = [null, null];
    root.querySelectorAll('[data-lab-name]').forEach((inp) => { inp.value = state.names[Number(inp.dataset.labName)]; });
    $('[data-lab-msg]').textContent = '예시 데이터 30개를 불러왔어요. 실제로 잰 값이 아니라 연습용으로 만든 값이에요.';
    save(); renderLive(); renderData();
  }

  function findBest() {
    const pts = state.samples.map((s) => ({ l: s.l, v: s.v[state.col] })).filter((p) => typeof p.v === 'number');
    const uniq = [...new Set(pts.map((p) => p.v))].sort((p, q) => p - q);
    if (uniq.length < 2) return;
    const ints = uniq.every(Number.isInteger);
    let best = null;
    for (let i = 1; i < uniq.length; i += 1) {
      const mid = (uniq[i - 1] + uniq[i]) / 2;
      const thr = ints ? Math.ceil(mid) : mid;
      [1, -1].forEach((dir) => {
        const ok = pts.filter((p) => ((p.v >= thr) === (dir === 1) ? 1 : 0) === p.l).length;
        if (!best || ok > best.ok) best = { thr, dir, ok };
      });
    }
    state.thr = best.thr; state.dir = best.dir;
    save(); renderData(); renderLive();
  }

  function addSample(l) {
    const msg = $('[data-lab-msg]');
    if (!state.latest) { msg.textContent = '아직 받은 값이 없어요. 보드를 연결하거나 가상 센서를 켜 주세요.'; return; }
    state.samples.push({ l, v: state.latest.slice(0, 8), t: Date.now() });
    msg.textContent = `${state.samples.length}번 기록: ${state.names[l]} · ${state.latest.map(fmt).join(', ')}`;
    save(); renderData();
  }

  function downloadCsv() {
    if (!state.samples.length) return;
    const width = Math.max(...state.samples.map((s) => s.v.length));
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const rows = [['번호', '라벨', ...Array.from({ length: width }, (_, i) => colName(i)), '시각'].map(q).join(',')];
    state.samples.forEach((s, i) => rows.push([i + 1, q(state.names[s.l]), ...Array.from({ length: width }, (_, c) => (typeof s.v[c] === 'number' ? s.v[c] : '')), q(new Date(s.t).toLocaleString('ko-KR'))].join(',')));
    const url = URL.createObjectURL(new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: '센서 데이터.csv' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- 조작 ----------
  if (!('serial' in navigator)) {
    $('[data-lab-connect]').disabled = true;
    $('[data-lab-nosupport]').hidden = false;
  } else {
    navigator.serial.addEventListener('disconnect', () => { disconnect(); });
  }
  $('[data-lab-connect]').addEventListener('click', connect);
  $('[data-lab-disconnect]').addEventListener('click', disconnect);
  $('[data-lab-sim]').addEventListener('click', () => (simTimer ? stopSim() : startSim()));
  $('[data-lab-col]').addEventListener('change', (e) => { state.col = Number(e.target.value); state.thr = null; state.hover = -1; save(); renderLive(); renderData(); renderLive(); });
  root.querySelectorAll('[data-lab-add]').forEach((b) => b.addEventListener('click', () => addSample(Number(b.dataset.labAdd))));
  root.querySelectorAll('[data-lab-name]').forEach((inp) => {
    inp.value = state.names[Number(inp.dataset.labName)];
    inp.addEventListener('input', () => { state.names[Number(inp.dataset.labName)] = inp.value.trim().slice(0, 12) || (inp.dataset.labName === '0' ? 'A' : 'B'); save(); renderData(); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === '1') addSample(0);
    if (e.key === '2') addSample(1);
  });
  $('[data-lab-undo]').addEventListener('click', () => { state.samples.pop(); $('[data-lab-msg]').textContent = '마지막 기록을 지웠어요.'; save(); renderData(); });
  $('[data-lab-clear]').addEventListener('click', () => {
    if (!state.samples.length || !window.confirm(`기록 ${state.samples.length}개를 모두 지울까요?`)) return;
    state.samples = []; state.thr = null; $('[data-lab-msg]').textContent = '기록을 모두 지웠어요.'; save(); renderData(); renderLive();
  });
  $('[data-lab-csv]').addEventListener('click', downloadCsv);
  $('[data-lab-thr]').addEventListener('input', (e) => { state.thr = Number(e.target.value); save(); renderData(); renderLive(); });
  $('[data-lab-thrnum]').addEventListener('input', (e) => { const v = Number(e.target.value); if (e.target.value !== '' && Number.isFinite(v)) { state.thr = v; save(); renderData(); renderLive(); } });
  $('[data-lab-flip]').addEventListener('click', () => { state.dir = -state.dir; save(); renderData(); });
  $('[data-lab-best]').addEventListener('click', findBest);

  // 실시간 그래프 위에 마우스를 올리면 그 순간의 값을 보여 준다
  const live = $('[data-lab-live]');
  live.addEventListener('pointermove', (e) => {
    const box = live.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * 640;
    const i = Math.round(((px - 46) / (640 - 46 - 14)) * (MAX_HISTORY - 1));
    state.hover = i >= 0 && i < Number(live.dataset.n || 0) ? i : -1;
    schedule();
  });
  live.addEventListener('pointerleave', () => { state.hover = -1; schedule(); });

  // 점 위에 마우스를 올리거나 초점을 주면 값 표시
  const bindTips = (svg, tip) => {
    const showTip = (el) => {
      const wrap = svg.parentElement.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      tip.textContent = el.dataset.tip;
      tip.hidden = false;
      const left = Math.max(4, Math.min(wrap.width - tip.offsetWidth - 4, box.left - wrap.left + box.width / 2 - tip.offsetWidth / 2));
      tip.style.left = `${left}px`;
      tip.style.top = `${Math.max(0, box.top - wrap.top - tip.offsetHeight - 8)}px`;
    };
    svg.addEventListener('pointerover', (e) => { if (e.target.dataset.tip) showTip(e.target); });
    svg.addEventListener('pointerout', () => { tip.hidden = true; });
    svg.addEventListener('focusin', (e) => { if (e.target.dataset.tip) showTip(e.target); });
    svg.addEventListener('focusout', () => { tip.hidden = true; });
  };
  bindTips($('[data-lab-strip]'), $('[data-lab-tip]'));
  bindTips($('[data-lab-scatter]'), $('[data-lab-knntip]'));

  // 값 두 개로 판단하기
  ['kx', 'ky'].forEach((key) => $(`[data-lab-${key}]`).addEventListener('change', (e) => {
    const v = Number(e.target.value), other = key === 'kx' ? 'ky' : 'kx';
    if (state[other] === v) state[other] = state[key]; // 같은 값을 고르면 두 축을 맞바꾼다
    state[key] = v; state.q = [null, null]; syncQ(); save(); renderKnn();
  }));
  $('[data-lab-k]').addEventListener('change', (e) => { state.k = Number(e.target.value); save(); renderKnn(); });
  const qInputs = [$('[data-lab-qx]'), $('[data-lab-qy]')];
  function syncQ() { qInputs.forEach((inp, i) => { if (document.activeElement !== inp) inp.value = typeof state.q[i] === 'number' ? fmt(state.q[i]) : ''; }); }
  qInputs.forEach((inp, i) => inp.addEventListener('input', () => {
    const v = Number(inp.value);
    state.q[i] = inp.value.trim() !== '' && Number.isFinite(v) ? v : null;
    save(); renderKnn();
  }));
  $('[data-lab-qnow]').addEventListener('click', () => {
    const msg = $('[data-lab-knnmsg]');
    if (!state.latest || typeof state.latest[state.kx] !== 'number' || typeof state.latest[state.ky] !== 'number') { msg.textContent = '지금 받고 있는 값이 두 개가 아니에요. 값을 직접 적어 넣어도 돼요.'; return; }
    state.q = [state.latest[state.kx], state.latest[state.ky]]; msg.textContent = '';
    syncQ(); save(); renderKnn();
  });
  root.querySelectorAll('[data-lab-sample]').forEach((b) => b.addEventListener('click', () => { loadSample(); syncQ(); }));
  syncQ();

  const remoteOn = $('[data-lab-remoteon]');
  if (remoteOn) {
    remoteOn.addEventListener('change', () => {
      remote.on = remoteOn.checked; remote.last = -1;
      if (!remote.on) $('[data-lab-remotenow]').textContent = '꺼져 있어요.';
    });
    $('[data-lab-remotehow]').addEventListener('change', (e) => { remote.how = e.target.value; remote.last = -1; });
  }

  window.addEventListener('pagehide', () => { disconnect(); });
  syncButtons();
  renderLive();
  renderData();
}
