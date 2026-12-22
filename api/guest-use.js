/**
 * /api/guest-use  —  게스트가 분석을 시작할 때 하루 횟수를 하나 쓴다
 *
 * 횟수가 남아 있으면 댓글을 받을 수 있는 세션(run)으로 바꿔 준다. /api/yt는 이 표시가 없는 게스트를 거절한다.
 * 응답: { used, max }  ·  다 썼으면 429 { quota: true, used, max }
 */
import { encrypt } from './_crypto.js';
import { blocked, limited, readSession, setSession } from './_guard.js';
import { GUEST_MAX, guestSpend } from './_guest.js';

export default async function handler(req, res) {
  if (blocked(req, res) || limited(req, res, 'guest-use', 60)) return;
  const s = readSession(req);
  if (!s?.guest) return res.status(401).json({ error: '세션이 만료되었습니다.' });
  const { ok, used } = await guestSpend(req, res);
  if (!ok) return res.status(429).json({ quota: true, used, max: GUEST_MAX });
  setSession(res, encrypt(s.key, { guest: true, run: true }));
  return res.status(200).json({ used, max: GUEST_MAX });
}
