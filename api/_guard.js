/**
 * _guard.js  —  모든 API가 공통으로 거치는 보안 검사
 *
 * - 세션 토큰은 HttpOnly 쿠키로만 주고받는다 → 페이지에 악성 코드가 섞여도 읽어 갈 수 없음
 * - 다른 사이트에서 보낸 요청은 거부한다
 * - 요청 횟수 제한은 서버 인스턴스 메모리 기준이다. 여러 인스턴스에 나눠 보내는 공격까지
 *   막으려면 Vercel Firewall의 Rate Limit 규칙을 함께 써야 한다
 */

import { openSession, TTL_MS } from './_crypto.js';

const COOKIE = '__Host-opinion'; // __Host- : HTTPS 전용, 이 도메인 전용으로 브라우저가 강제
const ATTR = 'Path=/; HttpOnly; Secure; SameSite=Strict';

export function setSession(res, token) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Max-Age=${Math.floor(TTL_MS / 1000)}; ${ATTR}`);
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
const ipOf = req => String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();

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
/** 성공한 시도는 횟수에서 뺀다 */
export function forgive(req, name) {
  const b = hits.get(`${name}|${ipOf(req)}`);
  if (b) b.n--;
}
