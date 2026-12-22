/**
 * _stats.js  —  이용 통계 저장소 (IMBY Supabase의 opinion_* 표)
 *
 * 표는 바깥에서 직접 읽거나 쓸 수 없고 opinion_write / opinion_read 함수로만 다룬다.
 * 함수는 SESSION_SECRET에서 만든 값이 등록된 값과 같을 때만 일한다. 아래 주소와 publishable 키는 공개해도 되는 값이다.
 * SESSION_SECRET을 바꾸면 다시 등록해야 한다: update opinion_auth set hash = null, open = true; 한 뒤 사이트를 한 번 연다.
 *
 * 개인정보: IP·쿠키·영상 주소·댓글·키는 저장하지 않는다. 방문자 수를 셀 때만 날짜를 섞은 되돌릴 수 없는 값을 쓰고,
 * 그 값은 날이 바뀌면 지운다. 나머지 기록은 KEEP_DAYS일 뒤 지운다(지우는 일은 opinion_write가 한다).
 */
import crypto from 'crypto';

export const KEEP_DAYS = 90;
const URL_ = process.env.STATS_SUPABASE_URL || 'https://hvscpwbzarweufskeupt.supabase.co';
const KEY = process.env.STATS_SUPABASE_KEY || 'sb_publishable_PxVBw6gzMBrLVhimS3_5MQ_eTWGsIoB';
const KST = 9 * 36e5, DAY = 864e5;

export const statsReady = () => !!process.env.SESSION_SECRET;
const secret = () => crypto.createHmac('sha256', process.env.SESSION_SECRET).update('opinion-stats-v1').digest('hex');

async function rpc(name, args) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: 'POST', signal: AbortSignal.timeout(6000),
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_secret: secret(), ...args }),
  });
  if (!r.ok) throw new Error(`${name} ${r.status}`);
  return r.json();
}

/** 한국 시간 기준 며칠 전의 날짜(YYYYMMDD) */
export const dayKey = (ago = 0) => new Date(Date.now() + KST - ago * DAY).toISOString().slice(0, 10).replace(/-/g, '');
export const hourKST = () => new Date(Date.now() + KST).getUTCHours();

/** 그날만 쓰는 값. 날짜가 바뀌면 같은 사람도 다른 값이 된다 */
export const visitorOf = (ip, ua) =>
  crypto.createHmac('sha256', `visit|${process.env.SESSION_SECRET}`).update(`${dayKey()}|${ip}|${ua}`).digest('hex').slice(0, 24);

/** inc: {항목: 더할 값}, runs·errs: 목록에 쌓을 기록 */
export const writeStats = ({ uid = '', inc = {}, runs = [], errs = [] }) =>
  rpc('opinion_write', { p_uid: uid, p_inc: inc, p_runs: runs, p_errs: errs });

/** 최근 n일. 최신 날짜가 앞에 온다 */
export async function readStats(n) {
  const { days, runs, errs } = await rpc('opinion_read', { p_days: n });
  return {
    days: Array.from({ length: n }, (_, i) => { const d = dayKey(i), { uv = 0, ...c } = days[d] || {}; return { d, u: uv, c }; }),
    runs, errs,
  };
}
