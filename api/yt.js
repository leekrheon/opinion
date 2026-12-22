/**
 * /api/yt  —  YouTube API 프록시
 *
 * 세션 토큰을 복호화해 API 키를 얻고, YouTube API를 서버에서 호출합니다.
 * 키는 URL/네트워크 탭/로그 어디에도 노출되지 않습니다.
 * 서버 메모리 스토어 불필요 → Vercel 서버리스 인스턴스 간 문제 없음.
 *
 * (세션 쿠키 필요) POST body: { action, vid?, maxResults?, order?, pageToken? }
 */

import { blocked, limited, readSession } from './_guard.js';

const YT_BASE = 'https://www.googleapis.com/youtube/v3';
const YT_TIMEOUT = 8000; // 유튜브가 응답하지 않을 때 함수 제한 시간까지 기다리지 않도록

/* 오류 종류만 로그에 남김 (키·URL은 남기지 않음) → Vercel Logs에서 원인 확인용 */
function logYtError(action, err) {
  console.error('[/api/yt] youtube:', action, err.code, err.errors?.[0]?.reason || err.status || '');
}

/* 화면에 필요한 것만 돌려줌 (구글 오류 문구에는 프로젝트 번호 등이 들어 있을 수 있음) */
function safeError(err) {
  const reason = String(err.errors?.[0]?.reason || err.status || '').slice(0, 60);
  return { code: err.code, message: reason, errors: [{ reason }] };
}

export default async function handler(req, res) {
  if (blocked(req, res)) return;

  const { action, vid, maxResults, order, pageToken } = req.body ?? {};

  const s = readSession(req);
  if (!s) {
    return res.status(401).json({ error: { code: 401, message: '세션이 만료되었습니다. 다시 로그인해주세요.' } });
  }
  if (s.guest && !s.run) { // 하루 횟수를 쓰지 않은 게스트(/api/guest-use를 거치지 않음)
    return res.status(401).json({ error: { code: 401, message: '세션이 만료되었습니다. 다시 로그인해주세요.' } });
  }
  if (typeof vid !== 'string' || !/^[\w-]{11}$/.test(vid)) {
    return res.status(400).json({ error: { code: 400, message: '영상 주소가 올바르지 않습니다.' } });
  }
  if (!s.own && limited(req, res, 'yt', 900)) return; // 운영자 키의 할당량 보호
  const key = s.key;

  try {
    if (action === 'videoInfo') {
      const url = `${YT_BASE}/videos?part=snippet,statistics&id=${encodeURIComponent(vid)}&key=${key}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(YT_TIMEOUT) });
      const d = await r.json();

      if (d.error) {
        logYtError(action, d.error);
        return res.status(200).json({ error: safeError(d.error) });
      }
      if (!d.items?.length) return res.status(200).json({ title: '—', channel: '—' });

      const s = d.items[0].snippet;
      return res.status(200).json({ title: s.title, channel: s.channelTitle, publishedAt: s.publishedAt || '',
        channelId: s.channelId || '', commentCount: parseInt(d.items[0].statistics?.commentCount) || 0 });
    }

    if (action === 'comments') {
      const params = new URLSearchParams({
        part:       'snippet,replies',
        videoId:    vid,
        maxResults: String(Math.min(100, parseInt(maxResults) || 100)),
        textFormat: 'plainText',
        order:      order === 'time' ? 'time' : 'relevance',
        key,
      });
      if (typeof pageToken === 'string' && pageToken.length < 2000) params.set('pageToken', pageToken);

      const url = `${YT_BASE}/commentThreads?${params.toString()}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(YT_TIMEOUT) });
      const d = await r.json();

      if (d.error) {
        logYtError(action, d.error);
        return res.status(200).json({ error: safeError(d.error) });
      }
      return res.status(200).json({ items: d.items, nextPageToken: d.nextPageToken });
    }

    return res.status(400).json({ error: { code: 400, message: 'Unknown action' } });

  } catch (e) {
    console.error('[/api/yt] error:', e.name, String(e.message || '').replace(/key=[^&\s]+/gi, 'key=REDACTED'));
    return res.status(500).json({ error: { code: 500, message: '서버 오류가 발생했습니다.' } });
  }
}
