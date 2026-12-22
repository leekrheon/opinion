/**
 * _guest.js  —  게스트 하루 무료 횟수를 서버에서 센다
 *
 * 브라우저 저장소만 쓰면 시크릿 모드로 횟수가 새로 생기므로, 세 곳에 적고 가장 큰 값을 믿는다.
 *  - Vercel Runtime Cache: 서버 인스턴스와 배포가 바뀌어도 이어진다(따로 설정할 것 없음)
 *  - 서버 메모리: 캐시가 잠시 안 될 때
 *  - 서명된 쿠키: IP가 바뀌어도(와이파이 → LTE) 같은 브라우저면 이어진다
 *
 * 같은 IP + 같은 브라우저 종류는 하루 GUEST_MAX번. 시크릿 모드도 브라우저 종류가 같아 함께 센다.
 * 회사·통신사처럼 IP를 여럿이 나눠 쓰는 곳이 있어, IP 전체로는 IP_MAX번까지 둔다.
 * IP와 브라우저 정보는 그대로 저장하지 않고 날짜와 섞어 되돌릴 수 없는 값으로 바꾸며, 자정(KST)에 만료된다.
 */

import crypto from 'crypto';
import { getCache } from '@vercel/functions';
import { addCookie, ipOf, ATTR } from './_guard.js';

export const GUEST_MAX = 5;
const IP_MAX = 20;
const COOKIE = '__Host-opinion-guest';
const DAY = 864e5, KST = 9 * 36e5;

const mac = v => crypto.createHmac('sha256', `guest|${process.env.SESSION_SECRET}`).update(v).digest('hex');
const today = () => Math.floor((Date.now() + KST) / DAY);
const secondsLeft = () => Math.max(1, Math.ceil(((today() + 1) * DAY - KST - Date.now()) / 1000));

/** IPv6는 한 집에서도 뒷자리가 계속 바뀌므로 앞 64비트만 쓴다 */
function netOf(ip) {
  if (!ip.includes(':') || /^::ffff:\d+\./i.test(ip)) return ip.replace(/^::ffff:/i, '');
  const [a, b] = ip.toLowerCase().split('%')[0].split('::');
  const head = a ? a.split(':') : [], tail = b ? b.split(':') : [];
  const full = b === undefined ? head : [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail];
  return full.slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':');
}

const mem = new Map();
async function read(key) {
  const m = mem.get(key) || 0;
  try { return Math.max(m, Number(await getCache({ namespace: 'guest' }).get(key)) || 0); }
  catch (e) { console.error('[guest] cache get:', e.message); return m; }
}
async function write(key, n) {
  if (mem.size > 20000) mem.clear();
  mem.set(key, Math.max(n, mem.get(key) || 0));
  try { await getCache({ namespace: 'guest' }).set(key, n, { ttl: secondsLeft(), name: 'guest-count' }); }
  catch (e) { console.error('[guest] cache set:', e.message); }
}

function cookieCount(req) {
  const m = String(req.headers.cookie || '').match(/(?:^|;\s*)__Host-opinion-guest=((\d{1,6})\.(\d{1,3}))\.([0-9a-f]{64})(?:;|$)/);
  if (!m || +m[2] !== today()) return 0;
  return crypto.timingSafeEqual(Buffer.from(mac(m[1])), Buffer.from(m[4])) ? +m[3] : 0;
}

async function state(req) {
  const day = today(), net = netOf(ipOf(req));
  const own = mac(`${day}|${net}|${String(req.headers['user-agent'] || '').slice(0, 400)}`), ip = mac(`${day}|${net}`);
  const [a, all] = await Promise.all([read(own), read(ip)]);
  return { own, ip, all, n: Math.max(a, cookieCount(req)) };
}
const shown = s => s.all >= IP_MAX ? GUEST_MAX : Math.min(s.n, GUEST_MAX);

/** 오늘 쓴 횟수 */
export async function guestUsed(req) {
  return shown(await state(req));
}

/* 동시에 여러 번 누르거나 여러 창에서 시작해도 한 번씩 차례로 센다 */
let queue = Promise.resolve();
/** 한 번 쓴다. 남은 횟수가 없으면 ok:false */
export function guestSpend(req, res) {
  const job = queue.then(async () => {
    const s = await state(req);
    if (shown(s) >= GUEST_MAX) return { ok: false, used: GUEST_MAX };
    const n = s.n + 1, v = `${today()}.${n}`;
    await Promise.all([write(s.own, n), write(s.ip, s.all + 1)]);
    addCookie(res, `${COOKIE}=${v}.${mac(v)}; Max-Age=${secondsLeft()}; ${ATTR}`);
    return { ok: true, used: n };
  });
  queue = job.catch(() => {});
  return job;
}
