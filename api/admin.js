/**
 * /api/admin  —  관리자 대시보드 자료 (관리자로 로그인한 멤버스 세션만)
 *
 * POST body: { days: 1|7|30|90 } → 비교를 위해 앞 기간까지 두 배로 돌려준다(보관 기간 안에서)
 * 응답: { ready, days, runs, errs, health }
 */
import { blocked, limited, readSession } from './_guard.js';
import { KEEP_DAYS, readStats, statsReady } from './_stats.js';

/* 키가 지금 되는지. 키 자체와 구글·OpenRouter의 원문 응답은 내보내지 않는다 */
async function ytState(key) {
  if (!key) return 'none';
  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=${key}`, { signal: AbortSignal.timeout(6000) });
    const d = await r.json();
    if (!d.error) return 'ok';
    return /quota|dailyLimit/i.test(d.error.errors?.[0]?.reason || '') ? 'quota' : 'bad';
  } catch { return 'unknown'; }
}
async function aiState() {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return { state: 'none' };
  try {
    const r = await fetch('https://openrouter.ai/api/v1/key', { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(6000) });
    if (r.status === 401) return { state: 'bad' };
    const d = (await r.json()).data;
    if (!r.ok || !d) return { state: 'unknown' };
    const n = v => typeof v === 'number' ? v : null, left = n(d.limit_remaining);
    return { state: left !== null && left <= 0 ? 'quota' : 'ok', left, day: n(d.usage_daily), month: n(d.usage_monthly) };
  } catch { return { state: 'unknown' }; }
}

export default async function handler(req, res) {
  if (blocked(req, res)) return;
  if (!readSession(req)?.admin) return res.status(403).json({ error: '관리자로 다시 로그인해 주세요.' });
  if (limited(req, res, 'admin', 120)) return;

  const n = [1, 7, 30, 90].includes(req.body?.days) ? req.body.days : 7;
  const [g1, g2, mem, ai, st] = await Promise.all([
    ytState(process.env.API_KEY1), ytState(process.env.API_KEY2), ytState(process.env.API_KEY_IMBY), aiState(),
    statsReady() ? readStats(Math.min(n * 2, KEEP_DAYS)).catch(e => { console.error('[/api/admin]', e.message); return { failed: true }; }) : null,
  ]);
  return res.status(200).json({ ready: !!st, now: Date.now(), n, days: [], runs: [], errs: [], ...st, health: { g1, g2, mem, ai } });
}
