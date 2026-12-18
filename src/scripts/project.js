// 학기말 프로젝트 진행판의 저장(이 기기 + 기록 서버). ProjectBar(12~16일차 띠)와 /project/ 쪽이 함께 쓴다.
// 이 기기: localStorage 'iot:project' = { step, checks: { '1': [true, false, …], … }, sentence, at }
// 기록 서버: 학번으로 접속해 있으면 바뀔 때마다(1.5초 모아서) project-save 로 보낸다. 교사용 기기에서는 보내지 않는다.
import { post, whoAmI } from './sitedata.js';

const KEY = 'iot:project';

export function loadProject() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (p && typeof p === 'object') return { step: Number(p.step) || 1, checks: p.checks || {}, sentence: String(p.sentence || ''), at: Number(p.at) || 0 };
  } catch { /* 무시 */ }
  return { step: 1, checks: {}, sentence: '', at: 0 };
}

export function storeProject(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* 저장이 막힌 환경 */ }
}

const isTeacher = () => { try { return localStorage.getItem('iot:teacher') === '1'; } catch { return false; } };

let timer = 0;
/** 고친 진행판을 저장하고, 잠시 뒤 기록 서버로 보낸다. 돌려주는 값: 'local'(이 기기만) | 'queued' */
export function saveProject(p, onSent) {
  p.at = Date.now();
  storeProject(p);
  const who = whoAmI();
  if (!who || isTeacher()) return 'local';
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      const d = await post({ action: 'project-save', school: who.school, sid: who.sid, step: p.step, checks: p.checks, sentence: p.sentence });
      onSent?.(!!(d && d.ok));
    } catch { onSent?.(false); }
  }, 1500);
  return 'queued';
}

/** 서버에서 받은 진행판이 이 기기의 것보다 새것이면 바꾼다 */
export function mergeProject(server) {
  const local = loadProject();
  if (server && server.at && server.at > local.at) {
    const p = { step: Number(server.step) || 1, checks: server.checks || {}, sentence: String(server.sentence || ''), at: server.at };
    storeProject(p);
    return p;
  }
  return local;
}

export const countChecks = (p, n, total) => (p.checks[String(n)] || []).slice(0, total).filter(Boolean).length;
