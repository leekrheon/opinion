/**
 * /api/sentiment  —  OpenRouter 배치 감성 분석
 *
 * 댓글을 1건씩 보내지 않고, 한 요청에 최대 MAX_ITEMS개를 번호 매겨 묶어 보냅니다.
 * 모델은 "1P 2N 3U ..." 처럼 번호+한 글자만 답하므로 출력 토큰이 극도로 적습니다.
 *
 * POST body: { session, items: string[] }
 *   - session: 기존 세션 토큰 (로그인한 사용자만 호출 가능 → 크레딧 도용 방지)
 * 응답: { labels: ('P'|'N'|'U'|null)[] }   null = 모델이 판정 못함 → 클라이언트가 로컬 분석으로 대체
 *
 * Vercel 환경변수:
 *   OPENROUTER_API_KEY  — 게스트·멤버스용 OpenRouter 키 (BYOK는 사용자 키만 사용)
 *   OPENROUTER_MODEL    — 선택, 기본 google/gemini-3.1-flash-lite
 *   SESSION_SECRET      — 기존과 동일
 */

import { openSession } from './_crypto.js';
import { AI_URL, AI_MODEL, aiKeyOf, ownKeyError } from './_ai.js';

const MAX_ITEMS = 200;     // 요청당 댓글 수
const MAX_CHARS = 600;     // 이 길이까지는 전문 그대로 전송
const HEAD = 380, TAIL = 200; // 더 긴 댓글은 앞+뒤를 보냄 (결론이 끝에 오는 경우가 많음)
function clip(t) {
  t = String(t ?? '').replace(/\s+/g, ' ').trim();
  return t.length <= MAX_CHARS ? t : t.slice(0, HEAD) + ' … ' + t.slice(-TAIL);
}

const SYSTEM = `너는 한국어 유튜브 댓글 감성 분류기다.
각 댓글을 영상/대상/주제에 대한 작성자의 태도로 분류한다.
P=긍정(칭찬,응원,공감,감사,호감) N=부정(비판,비난,조롱,분노,실망,반어적 비꼼) U=중립(질문,정보,단순 사실,타임스탬프,감정 불분명)
반어·비꼼은 겉말이 칭찬이어도 N. 예) "참 대단하시네요 ㅋㅋ 그 머리로"=N, "잘~한다 ㅋ"=N, "역시 믿고 거릅니다"=N, "와 진짜 대단하다 이걸 돈 받고 하네"=N
긴 댓글은 전체 맥락과 마지막 결론을 기준으로 판단. 칭찬 후 비판으로 끝나면 N, 비판 후 응원으로 끝나면 P.
"ㅋㅋ"는 단독으로는 감정 근거가 아니며 문맥을 따른다.
긍정/부정에는 강도를 붙인다: 2=강함(열광, 극찬, 격한 분노, 욕설, 강한 조롱), 1=약함(가벼운 호감·아쉬움·담담한 비판). 중립 U에는 강도 없음.
출력 형식: 번호+글자+강도, 공백으로 구분. 예) 1P2 2N1 3U 4N2
설명·다른 글자 금지.`;

export default async function handler(req, res) {
  const origin = req.headers['origin'] || '';
  const host = (req.headers['host'] || '').split(':')[0];
  if (origin) {
    let oh = '';
    try { oh = new URL(origin).hostname; } catch {}
    if (oh !== host) return res.status(403).json({ error: 'Forbidden' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const { session, items } = req.body ?? {};
  const s = session && openSession(session);
  if (!s) {
    return res.status(401).json({ error: '세션이 만료되었습니다. 다시 로그인해주세요.' });
  }
  if (!Array.isArray(items) || !items.length || items.length > MAX_ITEMS) {
    return res.status(400).json({ error: `items는 1~${MAX_ITEMS}개 배열이어야 합니다.` });
  }

  const apiKey = aiKeyOf(s);
  if (!apiKey) return res.status(503).json({ error: 'AI 분석이 설정되지 않았습니다.' });

  const lines = items.map((t, i) =>
    `${i + 1}. ${clip(t)}`
  ).join('\n');

  try {
    const r = await fetch(AI_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'Opinion',
      },
      body: JSON.stringify({
        model: AI_MODEL(),
        temperature: 0,
        reasoning: { enabled: false },   // 사고 토큰 끄기 → 비용·속도 절감
        max_tokens: items.length * 6 + 20,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: lines },
        ],
      }),
    });
    const d = await r.json();
    if (!r.ok || d.error) {
      console.error('[/api/sentiment] upstream:', d.error?.message || r.status);
      const own = s.own && ownKeyError(r.ok ? d.error?.code : r.status);
      if (own) return res.status(402).json(own);
      return res.status(502).json({ error: 'AI 분석 요청 실패' });
    }

    const out = d.choices?.[0]?.message?.content || '';
    const labels = new Array(items.length).fill(null);
    const strength = new Array(items.length).fill(0);
    for (const m of out.matchAll(/(\d+)\s*[.:)\-]?\s*([PNU])([12])?/gi)) {
      { const i2 = parseInt(m[1], 10) - 1; if (i2 >= 0 && i2 < items.length) strength[i2] = m[3] ? +m[3] : (m[2].toUpperCase() === 'U' ? 0 : 1); }
      const idx = parseInt(m[1], 10) - 1;
      if (idx >= 0 && idx < items.length) labels[idx] = m[2].toUpperCase();
    }
    return res.status(200).json({ labels, strength, usage: d.usage || null });
  } catch (e) {
    console.error('[/api/sentiment] error:', e.message);
    return res.status(500).json({ error: '서버 오류가 발생했습니다.' });
  }
}
