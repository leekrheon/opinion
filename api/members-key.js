/**
 * /api/members-key  —  멤버스 PIN 인증 & 세션 토큰 발급
 *
 * Vercel 환경변수:
 *   MEMBERS_PIN          — 4자리 코드
 *   ADMIN_PIN            — 선택. 정하면 이 코드로 들어온 사람만 관리자 화면을 본다(없으면 멤버스 코드가 관리자 코드를 겸함)
 *   API_KEY_IMBY  — 멤버스 전용 YouTube API 키
 *   SESSION_SECRET       — 암호화 비밀키 (필수)
 */

import crypto from 'crypto';
import { encrypt } from './_crypto.js';
import { blocked, pinLocked, pinFail, pinReset, setSession } from './_guard.js';

const MAX_FAIL = 3; // 연속으로 이만큼 틀리면 1시간 잠금

export default async function handler(req, res) {
  if (blocked(req, res)) return;
  if (pinLocked(req, res, MAX_FAIL)) return; // 잠긴 동안에는 맞는 코드도 받지 않는다

  const { code } = req.body ?? {};

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: '코드를 입력해주세요.' });
  }

  const validPin   = process.env.MEMBERS_PIN;
  const membersKey = process.env.API_KEY_IMBY;

  if (!validPin || !membersKey) {
    return res.status(503).json({ error: '죄송합니다. 관리자에게 문의해주세요.' });
  }

  // SHA-256으로 해시해 길이를 고정한 뒤 상수 시간 비교
  // → 입력 길이가 달라도 타이밍 정보가 새지 않음
  const hash = v => crypto.createHash('sha256').update(v).digest();
  const same = v => crypto.timingSafeEqual(hash(code), hash(v));
  const adminPin = process.env.ADMIN_PIN;
  const isMember = same(validPin), isAdmin = adminPin ? same(adminPin) : isMember;
  const isValid  = isMember || isAdmin;

  if (!isValid) {
    const left = pinFail(req, res, MAX_FAIL);
    if (left === true) return;
    await new Promise(r => setTimeout(r, 700)); // 연속 대입을 느리게
    return res.status(401).json({ error: `코드가 올바르지 않습니다. ${left}번 더 틀리면 1시간 동안 로그인할 수 없어요.` });
  }

  setSession(res, encrypt(membersKey, { admin: isAdmin }));
  pinReset(req, res);
  return res.status(200).json({ session: true, admin: isAdmin });
}
