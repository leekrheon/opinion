/**
 * /api/solution  —  "여론 대응 솔루션" 블록 생성
 *
 * 위기커뮤니케이션·설득·사회심리 연구의 검증된 원칙을 지식 베이스로 넣고,
 * 이번 영상의 통계와 대표 댓글을 진단해 콘텐츠 대응/댓글 대응 방안을 JSON으로 받습니다.
 *
 * POST body: { session, title, channel, stats, keywords, samples:[{t,s,l}] }
 * 응답: { solution: { situation, type, tone, actions:[{title,how,why,ref}], replies:[{target,text,why}], avoid:[{what,why}] } }
 */
import { decrypt } from './_crypto.js';

const KB = `[근거 지식 베이스 — 이 목록에 있는 이론만 근거로 인용한다]
위기 유형 진단
- SCCT 상황적 위기커뮤니케이션 이론 (Coombs, 2007): 책임 귀인이 클수록 수용적 전략 필요. 피해자형(책임 낮음)→정보·배려, 사고형(중간)→정당화+보상/개선, 예방가능형(높음)→사과·시정·보상. 과거 이력이 있으면 한 단계 더 수용적으로.
- 이미지 회복 이론 (Benoit, 1997): 부인·책임회피·공격성 축소·시정조치·사과(굴욕) 5전략. 사실일 때의 부인·축소는 역효과, 시정조치가 가장 일관되게 효과적.
사과와 신뢰 회복
- 효과적 사과의 요소 (Lewicki et al., 2016): 책임 인정과 재발 방지·보상 제안이 가장 효과 큼. 책임 인정 없는 "불편을 드렸다면" 식 조건부 사과는 효과 낮음.
- 역량 vs 진정성 위반 (Kim et al., 2004): 역량 문제는 사과가, 도덕성·진정성 문제는 해명·증거가 신뢰 회복에 더 효과적.
- 위기 정보 선공개 효과 (Arpan & Roskos-Ewoldsen, 2005): 스스로 먼저 밝히면 신뢰도 하락이 작다.
설득 원칙 (Cialdini, 『설득의 심리학』, 2001/2021)
- 상호성: 먼저 가치를 주면 호의가 돌아온다. 사회적 증거: 다수가 하는 행동을 따른다. 일관성: 작은 공개적 약속이 큰 행동으로 이어진다. 호감: 유사성·칭찬·협력. 권위: 전문성·투명한 근거. 희소성. 연대(unity): '우리' 정체성 공유.
메시지 설계
- 양면 메시지 (Allen, 1991; O'Keefe, 1999 메타분석): 반론을 인정하고 반박하면 일면 메시지보다 설득력·신뢰도가 높다.
- 정교화 가능성 모델 ELM (Petty & Cacioppo, 1986): 관여 높은 시청자는 논거의 질, 관여 낮은 시청자는 출처 호감·분위기 단서로 판단.
- 심리적 반발 (Brehm, 1966): 강요·통제 언어("~해야 합니다")는 반대로 움직이게 만든다. 선택권을 남기는 표현이 효과적.
- 실수 효과 Pratfall (Aronson et al., 1966): 유능한 주체가 작은 실수를 인정하면 호감이 오른다.
- 접종 이론 (McGuire, 1964; van der Linden et al., 2017): 예상 비판을 먼저 약하게 노출하고 반박하면 이후 공격에 대한 저항력이 생긴다.
- 프레이밍 (Tversky & Kahneman, 1981): 같은 사실도 이득/손실 틀에 따라 반응이 바뀐다.
온라인 여론의 역학
- 적대적 매체 효과 (Vallone et al., 1985): 강한 입장의 사람은 중립적 설명도 편향으로 받아들인다 → 설득 대상은 강경층이 아닌 중간층.
- 침묵의 나선 (Noelle-Neumann, 1974): 다수로 보이는 의견 쪽만 목소리를 낸다 → 침묵하는 우호층이 말할 수 있는 장을 열어 준다.
- 동기화된 추론 (Kunda, 1990)·반박 정정 연구 (Lewandowsky et al., 2012; Wood & Porter, 2019): 정정은 대체로 효과가 있으나 오정보를 반복 강조하면 기억에 남는다 → "사실-설명-사실" 순서(truth sandwich).
- 부정성 편향 (Baumeister et al., 2001): 부정적 정보가 더 강하게 기억된다 → 부정 댓글 하나하나보다 반복되는 핵심 쟁점에 답한다.
- 무례 댓글의 전염 (Anderson et al., 2014 "nasty effect"; Cheng et al., 2017): 무례한 댓글은 인식을 양극화하고 다른 이용자의 무례를 부른다 → 운영자의 정중한 개입과 고정 댓글이 규범을 만든다.
- 창작자 응답 효과 (Ziegele et al., 2014; 웹케어 연구 van Noort & Willemsen, 2012): 공개적이고 개인화된 답변은 신뢰를 높이고, 템플릿 답변은 역효과. 불만 제기자에게 답하면 관찰자 평가도 오른다.`;

const SYSTEM = `너는 위기커뮤니케이션·설득심리 전문 컨설턴트다. 유튜브 댓글 여론을 진단하고 채널 운영자가 바로 쓸 수 있는 대응 솔루션을 만든다.
${KB}

규칙
- 반드시 위 지식 베이스의 이론만 근거로 들고, ref에는 "이론명 (저자, 연도)"를 그대로 쓴다. 목록에 없는 연구는 만들지 않는다.
- 댓글에 실제로 나온 쟁점을 구체적으로 짚는다. 댓글에 없는 사실(사건 내용, 수치)은 지어내지 않는다.
- 여론이 긍정적이면 위기 대응이 아니라 호의를 키우고 확산시키는 방향(상호성·사회적 증거·연대)으로 제안한다.
- 존댓말, 짧고 실행 가능한 문장. 마크다운 금지.
- 아래 JSON만 출력:
{"situation":"여론 진단 1~2문장","type":"위기 유형 또는 여론 상태 한 단어구(예: 예방가능형 위기 / 호의 확산기 / 쟁점 분열)","tone":"권장 대응 톤 한 구절",
 "actions":[{"title":"콘텐츠 대응 제목(15자 이내)","how":"무엇을 어떻게(1~2문장)","why":"왜 효과적인지 심리 기제(1문장)","ref":"이론명 (저자, 연도)"}] 3~4개,
 "replies":[{"target":"어떤 댓글 유형에","text":"실제로 달 수 있는 댓글 예시(80자 이내, 진정성 있게)","why":"근거 한 줄","ref":"이론명 (저자, 연도)"}] 2~3개,
 "avoid":[{"what":"하지 말 것","why":"이유와 근거"}] 2~3개}`;

export default async function handler(req, res) {
  const origin = req.headers['origin'] || '';
  const host = (req.headers['host'] || '').split(':')[0];
  if (origin) { let oh = ''; try { oh = new URL(origin).hostname; } catch {} if (oh !== host) return res.status(403).json({ error: 'Forbidden' }); }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });
  const { session, title, channel, stats, keywords, samples } = req.body ?? {};
  if (!session || !decrypt(session)) return res.status(401).json({ error: '세션이 만료되었습니다.' });
  if (!stats || !Array.isArray(samples)) return res.status(400).json({ error: 'stats, samples 필요' });
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI 분석이 설정되지 않았습니다.' });

  const S = { P: '긍정', N: '부정', U: '중립' };
  const n = v => Math.max(0, parseInt(v) || 0);
  const lines = samples.slice(0, 60).map((c, i) =>
    `${i + 1}. [${S[c.s] || '중립'}·좋아요 ${n(c.l)}] ${String(c.t ?? '').replace(/\s+/g, ' ').trim().slice(0, 300)}`).join('\n');
  const user = `영상 제목: ${String(title || '').slice(0, 150)}
채널: ${String(channel || '').slice(0, 80)}
분석 댓글 ${n(stats.total)}개 · 긍정 ${n(stats.pos)} · 부정 ${n(stats.neg)} · 중립 ${n(stats.neu)}
자주 나온 키워드: ${(Array.isArray(keywords) ? keywords : []).slice(0, 10).join(', ')}

좋아요 상위 대표 댓글:
${lines}`;

  try {
    const r = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Opinion' },
      body: JSON.stringify({
        model: process.env.OPENROUTER_INSIGHT_MODEL || process.env.OPENROUTER_MODEL || 'google/gemini-3.1-flash-lite',
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }],
        temperature: 0.4, max_tokens: 1800, response_format: { type: 'json_object' }, reasoning: { enabled: false },
      }),
    });
    if (!r.ok) return res.status(502).json({ error: 'AI 요청 실패' });
    const d = await r.json();
    let txt = d?.choices?.[0]?.message?.content || '';
    txt = txt.replace(/^```(?:json)?\s*|\s*```$/g, '');
    const m = txt.match(/\{[\s\S]*\}/);
    const sol = m ? JSON.parse(m[0]) : null;
    if (!sol || !Array.isArray(sol.actions)) return res.status(502).json({ error: '응답 형식 오류' });
    return res.status(200).json({ solution: sol, usage: d.usage });
  } catch (e) {
    return res.status(500).json({ error: '솔루션 생성 실패' });
  }
}
