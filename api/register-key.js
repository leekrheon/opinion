/**
 * /api/register-key  —  개인 키 2개(YouTube + OpenRouter) 등록 & 세션 토큰 발급
 *
 * 두 키를 서버에서 확인한 뒤, 둘을 함께 암호화한 세션 토큰을 HttpOnly 쿠키로 보냅니다.
 * 키는 어디에도 저장하지 않으며(DB 없음), 토큰은 페이지의 코드가 읽을 수 없습니다.
 *
 * POST body: { key, aiKey }
 * 오류 응답: { errors: { key?: string, aiKey?: string } } — 어느 칸이 문제인지 구분
 *
 * Vercel 환경변수:
 *   SESSION_SECRET    — 암호화 비밀키 (필수)
 *   OPENROUTER_MODEL  — 선택, 분석에 쓰는 모델
 */

import { encrypt } from './_crypto.js';
import { blocked, limited, setSession } from './_guard.js';
import { AI_URL, AI_MODEL, ownKeyError } from './_ai.js';

const TIMEOUT = 12000;

async function checkYoutube(key) {
  if (!/^AIzaSy[A-Za-z0-9_-]{33}$/.test(key)) return 'AIzaSy로 시작하는 39자리 키인지 확인해 주세요.';
  try {
    const r = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=${encodeURIComponent(key)}`,
      { signal: AbortSignal.timeout(TIMEOUT) }
    );
    const d = await r.json();
    if (!d.error) return null;
    const reason = d.error.errors?.[0]?.reason || '';
    if (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded') return '이 키의 오늘 할당량을 다 썼어요. 내일 다시 시도해 주세요.';
    if (d.error.code === 403) return '이 키로 YouTube Data API v3를 쓸 수 없어요. API가 켜져 있는지, 키 제한에 포함됐는지 확인해 주세요.';
    return '사용할 수 없는 YouTube 키예요. 다시 복사해 주세요.';
  } catch (e) {
    console.error('[/api/register-key] youtube:', e.name);
    return 'YouTube 키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

/* 분석에 쓸 모델로 아주 짧은 요청을 보내 키와 크레딧을 함께 확인한다 */
async function checkAi(aiKey) {
  if (!/^sk-or-v1-[A-Za-z0-9]{20,200}$/.test(aiKey)) return 'sk-or-v1- 로 시작하는 OpenRouter 키인지 확인해 주세요.';
  try {
    const r = await fetch(AI_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUT),
      headers: { Authorization: `Bearer ${aiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Opinion' },
      body: JSON.stringify({
        model: AI_MODEL(), max_tokens: 16, reasoning: { enabled: false },
        messages: [{ role: 'user', content: 'ok' }],
      }),
    });
    const d = await r.json();
    if (r.ok && !d.error) return null;
    const status = r.ok ? d.error?.code : r.status;
    return ownKeyError(status)?.error || 'AI 키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.';
  } catch (e) {
    console.error('[/api/register-key] openrouter:', e.name);
    return 'AI 키를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
}

export default async function handler(req, res) {
  if (blocked(req, res) || limited(req, res, 'register', 20)) return;

  const body = req.body ?? {};
  const key   = typeof body.key   === 'string' ? body.key.trim()   : '';
  const aiKey = typeof body.aiKey === 'string' ? body.aiKey.trim() : '';

  const errors = {};
  if (!key)   errors.key   = 'YouTube 키를 입력해 주세요.';
  if (!aiKey) errors.aiKey = 'AI 키를 입력해 주세요.';

  if (key && aiKey) {
    const [yt, ai] = await Promise.all([checkYoutube(key), checkAi(aiKey)]);
    if (yt) errors.key = yt;
    if (ai) errors.aiKey = ai;
  }
  if (Object.keys(errors).length) {
    return res.status(400).json({ error: errors.key || errors.aiKey, errors });
  }

  try {
    setSession(res, encrypt(key, { own: true, ai: aiKey }));
    return res.status(200).json({ session: true });
  } catch (e) {
    console.error('[/api/register-key] error:', e.message);
    return res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
}
