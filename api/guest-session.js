/**
 * /api/guest-session  —  게스트 세션 토큰 발급
 *
 * API 키를 AES-256-GCM으로 암호화한 토큰을 반환합니다.
 * 토큰은 HttpOnly 쿠키로만 전달되어 페이지의 코드가 읽을 수 없습니다.
 *
 * Vercel 환경변수:
 *   API_KEY1  — 게스트 키
 *   API_KEY2  — 게스트 키(비상용)
 *   SESSION_SECRET    — 비밀키 (필수, openssl rand -hex 32)
 */

import { encrypt } from './_crypto.js';
import { blocked, limited, setSession } from './_guard.js';
import { GUEST_MAX, guestUsed } from './_guest.js';

async function pickValidKey() {
  const candidates = [
    process.env.API_KEY1,
    process.env.API_KEY2,
  ].filter(Boolean);

  for (const key of candidates) {
    try {
      const r = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=id&id=dQw4w9WgXcQ&key=${key}`
      );
      const d = await r.json();
      if (!d.error) return key;
    } catch (e) {
      // 에러 로그에서 API 키가 노출되지 않도록 마스킹
      const safeMsg = (e.message || '').replace(/key=[^&\s]+/gi, 'key=REDACTED');
      console.error('[pickValidKey] candidate failed:', safeMsg);
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (blocked(req, res) || limited(req, res, 'guest', 30)) return;

  const [key, used] = await Promise.all([pickValidKey(), guestUsed(req)]);
  if (!key) {
    return res.status(503).json({ error: '일시적인 오류입니다. 잠시 후 시도해주세요.' });
  }

  setSession(res, encrypt(key, { guest: true }));
  return res.status(200).json({ session: true, used, max: GUEST_MAX });
}
