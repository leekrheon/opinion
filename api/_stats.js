/**
 * _stats.js  —  이용 통계 저장소(Upstash Redis REST)
 *
 * Vercel Storage에서 Upstash Redis를 연결하면 아래 환경변수가 저절로 들어온다. 없으면 기록하지 않고 조용히 넘어간다.
 *   KV_REST_API_URL / KV_REST_API_TOKEN  (또는 UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN)
 *
 * 개인정보: IP·쿠키·영상 주소·댓글·키는 저장하지 않는다. 하루 방문자 수는 HyperLogLog로만 세는데,
 * 날짜를 섞은 일회용 값을 넣어 "몇 명"만 남고 누구인지는 꺼낼 수 없다. 모든 기록은 KEEP_DAYS일 뒤 지워진다.
 *
 * 무료 한도(월 50만 요청)를 아끼려고, 여러 값을 스크립트 한 번으로 묶어 쓰고 읽는다.
 */
import crypto from 'crypto';

export const KEEP_DAYS = 90;
const LOG_MAX = 1000; // 목록은 하루에, 그리고 한 번 읽을 때 이만큼까지
const KST = 9 * 36e5, DAY = 864e5;
const conf = () => ({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN,
});
export const statsReady = () => { const c = conf(); return !!(c.url && c.token); };

async function redis(cmd) {
  const { url, token } = conf();
  const r = await fetch(url, {
    method: 'POST', signal: AbortSignal.timeout(5000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const d = await r.json();
  if (!r.ok || d.error) throw new Error(`redis ${r.status}`);
  return d.result;
}

/** 한국 시간 기준 며칠 전의 날짜(YYYYMMDD) */
export const dayKey = (ago = 0) => new Date(Date.now() + KST - ago * DAY).toISOString().slice(0, 10).replace(/-/g, '');
export const hourKST = () => new Date(Date.now() + KST).getUTCHours();

/** 그날만 쓰는 값. 날짜가 바뀌면 같은 사람도 다른 값이 된다 */
export const visitorOf = (ip, ua) =>
  crypto.createHmac('sha256', `visit|${process.env.SESSION_SECRET}`).update(`${dayKey()}|${ip}|${ua}`).digest('hex').slice(0, 24);

const WRITE = `
local ttl=tonumber(ARGV[1])
if ARGV[2]~='' then redis.call('PFADD',KEYS[2],ARGV[2]) redis.call('EXPIRE',KEYS[2],ttl) end
local n=tonumber(ARGV[3]) local i=4
for _=1,n do redis.call('HINCRBY',KEYS[1],ARGV[i],ARGV[i+1]) i=i+2 end
if n>0 then redis.call('EXPIRE',KEYS[1],ttl) end
for k=3,4 do
  local m=tonumber(ARGV[i]) i=i+1
  for _=1,m do redis.call('LPUSH',KEYS[k],ARGV[i]) i=i+1 end
  if m>0 then redis.call('LTRIM',KEYS[k],0,${LOG_MAX - 1}) redis.call('EXPIRE',KEYS[k],ttl) end
end
return 1`;

/** inc: {항목: 더할 값}, runs·errs: 목록에 쌓을 기록 */
export function writeStats({ uid = '', inc = {}, runs = [], errs = [] }) {
  const d = dayKey(), f = Object.entries(inc), s = a => [a.length, ...a.map(x => JSON.stringify(x))];
  return redis(['EVAL', WRITE, 4, `op:d:${d}`, `op:u:${d}`, `op:r:${d}`, `op:e:${d}`,
    KEEP_DAYS * 86400, uid, f.length, ...f.flat(), ...s(runs), ...s(errs)]);
}

const READ = `
local n=#KEYS/4 local o={} local l={{},{}}
for i=1,n do
  o[i]={redis.call('HGETALL',KEYS[i]),redis.call('PFCOUNT',KEYS[n+i])}
  for j=1,2 do
    local left=${LOG_MAX}-#l[j]
    if left>0 then for _,x in ipairs(redis.call('LRANGE',KEYS[(j+1)*n+i],0,left-1)) do l[j][#l[j]+1]=x end end
  end
end
return {o,l[1],l[2]}`;

/** 최근 n일. 최신 날짜가 앞에 온다 */
export async function readStats(n) {
  const ds = Array.from({ length: n }, (_, i) => dayKey(i));
  const [days, runs, errs] = await redis(['EVAL', READ, n * 4, ...['d', 'u', 'r', 'e'].flatMap(k => ds.map(d => `op:${k}:${d}`))]);
  const logs = l => l.map(x => { try { return JSON.parse(x); } catch { return null; } }).filter(Boolean);
  return {
    days: days.map(([h, u], i) => {
      const c = {};
      for (let k = 0; k < h.length; k += 2) c[h[k]] = +h[k + 1];
      return { d: ds[i], u, c };
    }),
    runs: logs(runs), errs: logs(errs),
  };
}
