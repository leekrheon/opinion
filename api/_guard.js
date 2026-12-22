/**
 * _guard.js  —  모든 API가 공통으로 거치는 보안 검사
 *
 * - 세션 토큰은 HttpOnly 쿠키로만 주고받는다 → 페이지에 악성 코드가 섞여도 읽어 갈 수 없음
 * - 다른 사이트에서 보낸 요청은 거부한다
 * - 요청 횟수 제한은 서버 인스턴스 메모리 기준이다. 여러 인스턴스에 나눠 보내는 공격까지
 *   막으려면 Vercel Firewall의 Rate Limit 규칙을 함께 써야 한다
 */

import crypto from 'crypto';
import { openSession, TTL_MS } from './_crypto.js';

const COOKIE = '__Host-opinion'; // __Host- : HTTPS 전용, 이 도메인 전용으로 브라우저가 강제
export const ATTR = 'Path=/; HttpOnly; Secure; SameSite=Strict';

export function setSession(res, token) {
  addCookie(res, `${COOKIE}=${token}; Max-Age=${Math.floor(TTL_MS / 1000)}; ${ATTR}`);
}
export function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; Max-Age=0; ${ATTR}`);
}
export function readSession(req) {
  const m = String(req.headers.cookie || '').match(/(?:^|;\s*)__Host-opinion=([0-9a-f]{58,4000})(?:;|$)/);
  return m ? openSession(m[1]) : null;
}

/** POST + 같은 사이트에서 온 요청만 통과. 거부했으면 true */
export function blocked(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.status(405).json({ error: { code: 405, message: 'Method Not Allowed' } });
    return true;
  }
  const origin = req.headers.origin;
  const site = req.headers['sec-fetch-site'];
  let ok = !site || site === 'same-origin';
  if (origin) {
    try { ok = ok && new URL(origin).host === req.headers.host; } catch { ok = false; }
  }
  if (!ok) res.status(403).json({ error: { code: 403, message: 'Forbidden' } });
  return !ok;
}

const hits = new Map();
export const ipOf = req => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();

function bucket(req, name, windowMs) {
  const now = Date.now(), id = `${name}|${ipOf(req)}`;
  let b = hits.get(id);
  if (!b || b.until <= now) {
    if (hits.size > 5000) for (const [k, v] of hits) if (v.until <= now) hits.delete(k);
    if (hits.size > 20000) hits.clear();
    hits.set(id, b = { n: 0, until: now + windowMs });
  }
  return b;
}

/** 같은 IP가 windowMs 동안 max번을 넘기면 429를 보내고 true */
export function limited(req, res, name, max, windowMs = 10 * 60 * 1000) {
  const b = bucket(req, name, windowMs);
  if (++b.n <= max) return false;
  res.setHeader('Retry-After', String(Math.ceil((b.until - Date.now()) / 1000)));
  res.status(429).json({ error: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' });
  return true;
}
/* 멤버스 코드 잠금: max번 연속 틀리면 LOCK_MS 동안 막는다.
   서버 메모리(IP 기준)와 서명된 쿠키(브라우저 기준)에 함께 남겨, 서버가 재시작돼도 같은 브라우저는 풀리지 않는다 */
const PIN_COOKIE = '__Host-opinion-pin', LOCK_MS = 60 * 60 * 1000;
const sign = v => crypto.createHmac('sha256', `pin|${process.env.SESSION_SECRET}`).update(v).digest('hex');
export function addCookie(res, c) {
  res.setHeader('Set-Cookie', [].concat(res.getHeader('Set-Cookie') || [], c));
}
/** 지금까지 연속으로 틀린 횟수와 기록이 끝나는 시각 */
function pinState(req) {
  const now = Date.now(), b = hits.get(`pin|${ipOf(req)}`);
  let n = b && b.until > now ? b.n : 0, until = n ? b.until : 0;
  const m = String(req.headers.cookie || '').match(/(?:^|;\s*)__Host-opinion-pin=((\d{1,3})\.(\d{13}))\.([0-9a-f]{64})(?:;|$)/);
  if (m && +m[3] > now && crypto.timingSafeEqual(Buffer.from(sign(m[1])), Buffer.from(m[4])) && +m[2] >= n) {
    n = +m[2]; until = Math.max(until, +m[3]);
  }
  return { n, until };
}
function sendLocked(res, until) {
  const s = Math.max(1, Math.ceil((until - Date.now()) / 1000));
  res.setHeader('Retry-After', String(s));
  res.status(429).json({ error: `코드를 여러 번 잘못 입력해 로그인이 잠겼어요. ${Math.ceil(s / 60)}분 뒤에 다시 시도해 주세요.`, locked: true });
}
/** 잠겨 있으면 429를 보내고 true */
export function pinLocked(req, res, max) {
  const { n, until } = pinState(req);
  if (n < max) return false;
  sendLocked(res, until);
  return true;
}
/** 틀린 횟수를 하나 올린다. 이번에 잠겼으면 429를 보내고 true, 아니면 남은 횟수 */
export function pinFail(req, res, max) {
  const n = pinState(req).n + 1, until = Date.now() + LOCK_MS;
  Object.assign(bucket(req, 'pin', LOCK_MS), { n, until });
  const v = `${n}.${until}`;
  addCookie(res, `${PIN_COOKIE}=${v}.${sign(v)}; Max-Age=${LOCK_MS / 1000}; ${ATTR}`);
  if (n < max) return max - n;
  sendLocked(res, until);
  return true;
}
/** 맞게 입력하면 기록을 지운다 */
export function pinReset(req, res) {
  hits.delete(`pin|${ipOf(req)}`);
  addCookie(res, `${PIN_COOKIE}=; Max-Age=0; ${ATTR}`);
}
