/** /api/logout  —  로그인 쿠키 삭제 */
import { blocked, clearSession } from './_guard.js';

export default function handler(req, res) {
  if (blocked(req, res)) return;
  clearSession(res);
  return res.status(200).json({ ok: true });
}
