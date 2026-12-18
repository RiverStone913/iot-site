// 교사용 "학생별 분석"의 세특 초안 칸(학생별 활동 분석 4단계) [사용자 2026-12-18]. 세 과목 사이트가 같은 파일을 쓴다.
// 흐름: 교사 관찰 메모(필수) → AI 초안(문장마다 근거 번호) → 교사가 고쳐 확정(AI 초안과 같으면 확정 안 됨) → 확정본 CSV.
// 근거 A…: 이 화면이 요약에서 정리(차시별 풀이, 성취기준, 더 해 보기, 승인·공개된 피드백). 학번·이름 없이.
// 근거 R·C·P·M: 기록 서버가 붙인다(활동 기록 글, 심화 제출 글, 프로젝트 문제 문장, 교사 메모).
import { setukBytes, setukCheck, SETUK_LIMIT } from '../lib/setuk.js';
import { levelOf, leanedOn } from '../lib/feedback.js';

/**
 * ctx: { box, el, call(body, doing) → 응답|null, say(text, bad), students() → [학생], group() → 반 이름,
 *        analyze(s), extraOfStudent(s, ids), stdsOf(p), pages, feedback() → 불러온 피드백|null, loadFeedback(), seen(f), subject }
 */
export function initSetuk(ctx) {
  const { box, el } = ctx;
  const listBox = box.querySelector('[data-sk-list]');
  let rows = {}; // 학교|학번 → 서버의 세특 줄
  let loaded = false;

  const keyOf = (s) => `${s.school}|${s.sid}`;
  const mine = () => ctx.students().filter((s) => s.group === ctx.group());

  /** 화면이 정리하는 근거(A 번호). 숫자는 근거에만 두고 글에는 쓰지 않게 한다(지시문). */
  function evidence(s) {
    const a = ctx.analyze(s);
    const lines = [];
    const add = (t) => lines.push(`A${lines.length + 1}. ${t}`);
    const L = a.lessons;
    if (L.length) add(`기록이 있는 차시 ${L.length}개(${L[0].label} ~ ${L[L.length - 1].label})`);
    const name = (d) => `${d.label}(${d.title})${d.stds.length ? ` — 성취기준: ${d.stds.map((x) => x.brief || x.text).join(', ')}` : ''}`;
    const lv = L.map((d) => ({ ...d, lv: levelOf(d.n, d.first) }));
    lv.filter((d) => d.lv.key === 'good' && !leanedOn(d)).slice(0, 8).forEach((d) => add(`${name(d)}: 대부분의 문항을 처음 시도에서 해결함`));
    lv.filter((d) => d.lv.key === 'good' && leanedOn(d)).slice(0, 3).forEach((d) => add(`${name(d)}: 단계적 도움을 활용해 스스로 오류를 고쳐 해결함`));
    lv.filter((d) => d.lv.key === 'more' || d.lv.key === 'again').slice(0, 5).forEach((d) => add(`${name(d)}: 처음에는 어려워했으나 ${d.ok >= d.n ? '여러 번 고쳐 끝까지 해결함' : '아직 해결하지 못한 문항이 남음'}`));
    // 여러 번 고쳐 끝내 맞힌 문항(끈기·오류 수정의 근거)
    const fixed = [];
    ctx.pages.forEach((p) => (s.rows[p.id]?.watch || []).forEach(([, label, ok, tries, hints, first]) => { if (ok && !first && tries >= 2) fixed.push({ p, label, hints }); }));
    if (fixed.length) add(`여러 번 시도해 끝내 해결한 문항: ${fixed.slice(0, 5).map((x) => `${x.p.label} 「${String(x.label).replace(/\s+/g, ' ').slice(0, 30)}」${x.hints ? '(도움 활용)' : ''}`).join(' / ')}`);
    const chN = lv.filter((d) => d.ch).length, basicN = lv.filter((d) => d.basic).length;
    if (chN) add(`스스로 고른 심화 과제를 ${chN}개 차시에서 제출함(글은 C 근거)`);
    if (basicN) add(`어려운 문법을 ${basicN}개 차시에서 스스로 복습함(문법 카드와 짧은 연습)`);
    const fb = (ctx.feedback() || []).filter((f) => f.school === s.school && f.sid === s.sid && (f.state === '승인' || f.state === '공개'))
      .sort((x, y) => x.at - y.at).slice(-6);
    fb.forEach((f) => add(`교사가 승인한 피드백${f.scope ? `(${f.scope})` : ''}: ${String(f.text || f.draft).replace(/\s+/g, ' ').slice(0, 300)}`));
    if (!lines.length) add('(풀이 기록이 없음)');
    return lines.join('\n');
  }

  const STATE = { 메모: '메모만', 초안: 'AI 초안', 확정: '확정' };
  function chip(r) { const st = r?.state || ''; return el('span', { class: 'sk-chip', 'data-s': st || 'none', text: STATE[st] || '메모 없음' }); }

  function checksBox(text, s) {
    const names = ctx.students().map((x) => x.name).filter(Boolean);
    const list = setukCheck(text, { names, sid: s.sid });
    return list.length
      ? el('ul', { class: 'sk-checks' }, list.map((c) => el('li', { 'data-level': c.level }, c.msg, c.hit ? el('b', { text: ` ${c.hit}` }) : null)))
      : el('p', { class: 'sk-ok', text: '점검 후보 없음(그래도 기재요령 원문으로 확인해 주세요).' });
  }

  function drawOne(s, wrap) {
    const r = rows[keyOf(s)] || {};
    const memo = el('textarea', { rows: '3', class: 'sk-memo', placeholder: '수업에서 직접 본 것(활동, 질문, 산출물, 태도의 변화)을 짧게 적어요. 비어 있으면 AI 초안을 만들지 않아요.', 'aria-label': `${s.sid} 관찰 메모` });
    memo.value = r.memo || '';
    const memoMsg = el('small', {});
    const memoSave = el('button', { type: 'button', class: 'btn btn--ghost', onclick: async () => {
      const d = await ctx.call({ action: 'setuk-memo', items: [{ school: s.school, sid: s.sid, memo: memo.value }] }, '메모를 저장하는 중…');
      if (d) { rows[keyOf(s)] = { ...r, memo: memo.value, state: r.state || '메모' }; memoMsg.textContent = ' 저장했어요.'; ctx.say(`${s.sid} 메모를 저장했어요.`); }
    } }, '메모 저장');
    const evText = evidence(s);
    const ev = el('details', { class: 'sk-ev' }, el('summary', { text: '근거 보기(A: 풀이·피드백. 활동 기록 R, 심화 C, 프로젝트 P, 메모 M은 서버가 붙여요)' }), el('pre', { text: evText }));
    const draftBtn = el('button', { type: 'button', class: 'btn', onclick: () => makeDrafts([s]) }, r.draft ? 'AI 초안 다시 만들기' : 'AI 초안 만들기');

    const draftBox = el('div', { class: 'sk-draft' });
    if (r.draft) {
      const sents = r.basis?.sentences || [];
      draftBox.append(el('h4', {}, 'AI 초안 ', el('small', { text: `(${setukBytes(r.draft)}바이트 · 그대로 입력하지 않아요)` })),
        sents.length ? el('ol', { class: 'sk-sents' }, sents.map((x) => el('li', {}, x.s, ' ', ...x.basis.map((b) => el('span', { class: 'sk-basis', title: basisText(b, evText), text: b }))))) : el('p', { text: r.draft }),
        r.basis?.note ? el('p', { class: 'sk-note', text: `확인할 점: ${r.basis.note}` }) : null);
    }
    const fin = el('textarea', { rows: '7', class: 'sk-final', 'aria-label': `${s.sid} 세특 확정본` });
    fin.value = r.final || r.draft || '';
    const bytes = el('span', { class: 'sk-bytes' });
    const checks = el('div', {});
    const saveBtn = el('button', { type: 'button', class: 'btn', onclick: async () => {
      const d = await ctx.call({ action: 'setuk-save', school: s.school, sid: s.sid, text: fin.value }, '확정하는 중…');
      if (d) { rows[keyOf(s)] = { ...rows[keyOf(s)], final: fin.value.trim(), state: '확정', bytes: d.bytes }; ctx.say(`${s.sid} 세특을 확정했어요(${d.bytes}바이트).`); drawAll(); }
    } }, '확정');
    const undoBtn = el('button', { type: 'button', class: 'btn btn--ghost', hidden: r.state !== '확정', onclick: async () => {
      const d = await ctx.call({ action: 'setuk-save', school: s.school, sid: s.sid, state: '초안' }, '확정을 푸는 중…');
      if (d) { rows[keyOf(s)] = { ...rows[keyOf(s)], state: r.draft ? '초안' : '메모' }; drawAll(); }
    } }, '확정 풀기');
    const update = () => {
      const b = setukBytes(fin.value);
      bytes.textContent = `${b} / ${SETUK_LIMIT}바이트 · ${fin.value.replace(/\s/g, '').length}자`;
      bytes.dataset.over = b > SETUK_LIMIT ? '1' : '';
      checks.replaceChildren(checksBox(fin.value, s));
      const same = r.draft && fin.value.replace(/\s+/g, '') === r.draft.replace(/\s+/g, '');
      saveBtn.disabled = !fin.value.trim() || same || b > SETUK_LIMIT;
      saveBtn.title = same ? 'AI 초안을 그대로 확정할 수 없어요. 직접 관찰한 내용으로 고쳐 주세요.' : '';
    };
    fin.addEventListener('input', update);
    update();
    wrap.replaceChildren(
      el('header', {}, el('b', { text: `${s.sid}${s.name ? ` ${s.name}` : ''}` }), ' ', chip(r), r.state === '확정' && r.bytes ? el('small', { text: ` ${r.bytes}바이트` }) : null),
      el('label', { class: 'sk-lab', text: '① 교사 관찰 메모(필수)' }), memo, el('p', {}, memoSave, memoMsg),
      ev,
      el('p', {}, draftBtn),
      draftBox,
      el('label', { class: 'sk-lab', text: '② 확정본(직접 고쳐 쓰기)' }), fin,
      el('p', { class: 'sk-row' }, bytes, ' ', saveBtn, ' ', undoBtn),
      checks);
  }

  function basisText(b, evText) {
    if (b === 'M') return '교사 관찰 메모';
    const line = evText.split('\n').find((l) => l.startsWith(`${b}.`));
    return line || ({ R: '학생 활동 기록 글', C: '심화 제출 글', P: '프로젝트 문제 문장' }[b[0]] || b);
  }

  function drawAll() {
    if (!loaded) return;
    const list = mine();
    const done = list.filter((s) => rows[keyOf(s)]?.state === '확정').length;
    const memoN = list.filter((s) => (rows[keyOf(s)]?.memo || '').trim().length >= 10).length;
    box.querySelector('[data-sk-sum]').textContent = `${ctx.group()} ${list.length}명 · 메모 ${memoN}명 · 확정 ${done}명`;
    listBox.replaceChildren(...list.map((s) => { const w = el('article', { class: 'sk-item' }); drawOne(s, w); return w; }));
  }

  async function load() {
    const d = await ctx.call({ action: 'setuk-list' }, '세특을 불러오는 중…');
    if (!d) return;
    if (!ctx.feedback()) await ctx.loadFeedback();
    rows = Object.fromEntries((d.rows || []).map((r) => [`${r.school}|${r.sid}`, r]));
    loaded = true;
    box.querySelector('[data-sk-ai]').hidden = !d.ai;
    drawAll();
    ctx.say(`세특 ${d.rows.length}건을 불러왔어요.${d.ai ? '' : ' (CLAUDE_API_KEY 가 없어 AI 초안은 만들 수 없어요)'}`);
  }

  async function makeDrafts(list) {
    const items = list.filter((s) => (rows[keyOf(s)]?.memo || '').trim().length >= 10);
    const skipped = list.length - items.length;
    if (!items.length) { ctx.say('관찰 메모(10자 이상)를 먼저 저장해 주세요. 메모가 없으면 초안을 만들지 않아요.', true); return; }
    let ok = 0, inTok = 0, outTok = 0;
    const fail = [];
    for (let i = 0; i < items.length; i += 3) {
      const part = items.slice(i, i + 3);
      const d = await ctx.call({ action: 'setuk-draft', subject: ctx.subject, items: part.map((s) => ({ school: s.school, sid: s.sid, facts: evidence(s) })) },
        `AI 초안을 만드는 중… ${Math.min(i + 3, items.length)} / ${items.length}명 (한 명에 20~40초)`);
      if (!d) { fail.push(...part.map((s) => s.sid)); continue; }
      inTok += d.tokens?.input || 0; outTok += d.tokens?.output || 0;
      (d.results || []).forEach((x) => {
        const s = part.find((y) => y.sid === x.sid);
        if (!s) return;
        if (x.error) { fail.push(`${x.sid}(${x.error === 'no-memo' ? '메모 없음' : x.error})`); return; }
        ok += 1;
        const old = rows[keyOf(s)] || {};
        rows[keyOf(s)] = { ...old, draft: x.draft, basis: { sentences: x.sentences, note: x.note }, bytes: x.bytes, state: old.state === '확정' ? '확정' : '초안' };
      });
    }
    drawAll();
    const won = Math.round((inTok * 2 + outTok * 10) / 1e6 * 1450);
    ctx.say(`AI 초안 ${ok}건${fail.length ? `, 만들지 못함: ${fail.join(', ')}` : ''}${skipped ? `, 메모가 없어 뺀 학생 ${skipped}명` : ''}. 사용량 약 ${won.toLocaleString()}원. 초안은 그대로 입력하지 말고 직접 고쳐 확정해 주세요.`, !!fail.length);
  }

  function csv() {
    const list = mine().filter((s) => rows[keyOf(s)]?.state === '확정');
    if (!list.length) { ctx.say('이 반에 확정한 세특이 없어요.', true); return; }
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const text = '\ufeff' + [['학번', '이름', '세부능력 및 특기사항', '바이트'].map(q).join(','), ...list.map((s) => { const r = rows[keyOf(s)]; return [s.sid, s.name, r.final, setukBytes(r.final)].map(q).join(','); })].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = `세특 확정본 ${ctx.group()}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    ctx.say(`확정본 ${list.length}건을 CSV로 내려받았어요.`);
  }

  box.querySelector('[data-sk-load]').addEventListener('click', load);
  box.querySelector('[data-sk-ai]').addEventListener('click', () => {
    const list = mine().filter((s) => (rows[keyOf(s)]?.memo || '').trim().length >= 10 && rows[keyOf(s)]?.state !== '확정');
    if (!list.length) { ctx.say('메모가 있고 아직 확정하지 않은 학생이 없어요.', true); return; }
    if (!window.confirm(`${ctx.group()} 학생 ${list.length}명의 세특 AI 초안을 만들까요?\n학번·이름·학교는 보내지 않아요. 한 명에 20~40초, 약 30~50원이 들어요.`)) return;
    makeDrafts(list);
  });
  box.querySelector('[data-sk-csv]').addEventListener('click', csv);
  return { redraw: drawAll };
}
