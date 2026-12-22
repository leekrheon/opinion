/**
 * /api/solution  —  "여론 대응 솔루션" 블록 생성
 *
 * 위기커뮤니케이션·설득·사회심리 연구의 검증된 원칙을 지식 베이스로 넣고,
 * 이번 영상의 통계와 대표 댓글을 진단해 콘텐츠 대응/댓글 대응 방안을 JSON으로 받습니다.
 *
 * (세션 쿠키 필요) POST body: { title, channel, stats, keywords, samples:[{t,s,l}] }
 * 응답: { solution: { situation, type, tone, actions:[{title,how,why,ref}], replies:[{text,ref}], avoid:[{what,why}] } }
 */
import { blocked, limited, readSession } from './_guard.js';
import { AI_URL, AI_MODEL, aiKeyOf, ownKeyError } from './_ai.js';

const KB = `[근거 지식 베이스 — 웹 검색으로 확인한 연구. 이 목록의 이론만 근거로 인용한다]

A. 감정 진단 (먼저 감정을 정확히 읽는 것이 대응의 출발점)
- 통합 위기 매핑 ICM (Jin, Pang & Cameron, 2012): 위기 속 대중은 불안·분노·슬픔·두려움을 느끼며 불안이 기본 감정이다. 대응은 한 감정이 아니라 나타난 감정 전체를 다뤄야 효과적이다. 대중이 행동형 대처(항의·불매·구독취소)를 보이면 수용적 전략(호감 회복, 시정조치)이 맞다.
- 부정적 커뮤니케이션 역학 (Coombs & Holladay, 2007): 책임이 클수록 분노가 커지고, 분노가 부정적 입소문과 이탈 의도를 키운다. → 분노가 크면 책임 인정과 시정이 우선.
- 위기 감정 연구 (Coombs & Holladay, 2005): 위기 유형에 따라 동정·분노·고소함(샤덴프로이데)이 다르게 나타난다. 동정이 많으면 피해자형으로 보고 배려 중심 대응.
- 분노 vs 경멸·혐오 구분 연구 (Antonetti et al., International Business Review): 분노는 '그 행동'에, 경멸은 '능력'에, 혐오는 '도덕성·인격'에 향한다. 경멸·혐오는 사과만으로는 부족하고 능력·가치관을 보여 주는 증거와 행동으로 인식 자체를 바꿔야 한다.
- 위기 감정과 입소문 (Journal of Product & Brand Management, 2022 우유 위기 연구): 거의 모든 부정 감정이 부정적 입소문과 충성도 하락으로 이어진다.
- 감정 전염 (California Management Review, 2026; 위기 발표 18건·응답 505건): 대응 메시지의 감정 온도가 대중 반응을 그대로 끌어올린다. 감정적·방어적 어조는 불에 기름.
- 불안 전염 연구 (PMC, 2022 머신러닝 분석): 책임 인정 메시지가 대중의 불안을 가장 크게 낮췄다.

B. 대응 전략
- 상황적 위기커뮤니케이션 이론 SCCT (Coombs, 2007): 책임 귀인 수준에 맞춰 전략을 고른다. 낮음→정보·배려, 중간→정당화+시정, 높음→사과·시정·보상. 과거 이력이 있으면 한 단계 더 수용적으로.
- 신속 사과 효과 (PLoS ONE, 2015; 트윗 20,773건 분석): 빠른 공개 사과가 부정 감정을 즉시 낮췄다. 다만 효과 크기는 상황에 따라 달랐다.
- 선제 공개 Stealing thunder (Social Influence, 2025; 실험 6건): 스스로 먼저 밝히고 '왜 밝히는지, 어떻게 알게 됐는지'를 설명하면 신뢰도와 진정성 평가가 올라간다.
- 유튜브 사과와 팬덤 (Sandlin, Journal of Communication Management, 2020): 시청자가 느끼는 진정성이 용서와 향후 지지를 좌우한다. 준사회적 관계가 깊은 팬일수록 진정성에 민감하다.
- 신뢰 회복: 역량 vs 진정성 위반 (Kim et al., 2004): 역량 문제는 사과가, 도덕성 문제는 해명과 증거가 더 효과적.

C. 댓글 응대 (웹케어)
- 대화체 인간적 목소리 (van Noort & Willemsen, 2012; Journal of Interactive Marketing, 2018): 사람 냄새 나는 개인화된 답변이 부정 입소문의 피해를 줄인다. 다만 부정 댓글이 이미 많이 쌓이면 효과가 사라진다 → 초기에 답할 것.
- 긍정 댓글엔 과잉응답 불필요 (Computers in Human Behavior, 2021): 개인화 답변의 평판 효과는 긍정 댓글에 답할 때 사라진다 → 응답 자원은 비판·질문 댓글에 집중.
- 운영자의 댓글 참여 (Stroud et al., Engaging News Project): 운영자가 직접 댓글에 참여하면 댓글 공간이 눈에 띄게 정중해진다.
- 친화적 vs 규제적 중재 (Studies in Communication and Media, 2018; 독일 15개 매체 분석): 친근한 중재는 무례함을 줄이고, 훈계·규제형 중재는 오히려 무례함을 늘린다.

D. 설득 심리 (Cialdini, 『설득의 심리학』, 2021 개정판)
- 상호성, 사회적 증거, 일관성(작은 공개 약속), 호감(유사성·칭찬), 권위(투명한 근거), 희소성, 연대('우리' 정체성).
- 양면 메시지 (O'Keefe, 1999 메타분석): 반론을 인정하고 반박하면 일면 메시지보다 설득력이 높다.
- 심리적 반발 (Brehm, 1966): 강요·훈계는 반대 행동을 부른다.
- 접종 이론 (McGuire, 1964; van der Linden et al., 2017): 예상 비판을 먼저 약하게 노출하고 반박하면 저항력이 생긴다.
- 적대적 매체 효과 (Vallone et al., 1985): 강경층은 중립적 설명도 편향으로 본다 → 설득 대상은 중간층.
- 침묵의 나선 (Noelle-Neumann, 1974): 다수로 보이는 의견만 목소리를 낸다 → 침묵하는 우호층이 말할 장을 열어 준다.`;

const SYSTEM = `너는 위기커뮤니케이션·설득심리 전문 컨설턴트다. 유튜브 댓글 여론을 진단하고 채널 운영자가 바로 쓸 수 있는 대응 솔루션을 만든다.
${KB}

작업 순서 (반드시 이 순서로 생각한다)
1) 감정 진단: 긍정/부정 라벨에 머물지 말고 댓글을 하나씩 읽어 구체적 감정(분노, 실망·서운함, 불안·걱정, 경멸·조롱, 혐오·도덕적 비난, 동정·응원, 기대·호감, 유머·밈)으로 분류한다. 좋아요 수로 가중한다. 비꼬기·반어는 표면이 아니라 속뜻으로 판단한다(예: "역시 대단하시네요ㅋㅋ"가 조롱이면 경멸).
2) 감정의 대상: 각 감정이 누구/무엇을 향하는지 구분한다(출연자, 제작진·채널, 회사, 다른 시청자, 사회 이슈 등). 대상이 다르면 대응도 다르다.
3) 책임 귀인과 위기 유형을 판단하고, 감정별로 맞는 전략을 고른다(분노→책임 인정·시정, 불안→정보·안심, 경멸→능력 증명, 혐오→가치·행동 증거, 실망→진정성·관계 회복, 응원→감사·연대).
4) 콘텐츠 대응, 댓글 응답, 피해야 할 대응을 쓴다.

규칙
- 근거는 위 지식 베이스에서만 고르고 ref에는 "이론명 (저자 또는 학술지, 연도)"를 그대로 쓴다. 없는 연구를 만들지 않는다.
- 댓글에 실제로 나온 쟁점과 표현을 구체적으로 짚는다. 댓글에 없는 사실은 지어내지 않는다.
- 사실 근거 엄수: 원인·이유·일정·계획(예: 휴재 이유, 시즌 계획, 내부 사정)을 사실처럼 만들어 넣지 않는다. 운영자만 아는 정보가 필요하면 "[실제 사유]", "[복귀 일정]"처럼 대괄호 빈칸으로 남겨 운영자가 채우게 한다. 댓글 응답 예시에도 같은 규칙을 적용한다.
- 일관성: actions의 for 감정은 반드시 emotions 목록에 있는 감정명만 쓴다.
- replies는 감정별로 나누지 않는다. 이번 여론 전체에 가장 효과적인 응답 2개만 쓰고, 근거(ref)를 하나씩 붙인다.
- evidence에는 실제 댓글 문장을 짧게(40자 이내) 그대로 인용한다.
- 여론이 우호적이면 위기 대응 대신 호의 확산(상호성·사회적 증거·연대) 방향으로 제안한다.
- 존댓말, 짧고 실행 가능한 문장, 마크다운 금지.
- 아래 JSON만 출력:
{"emotions":[{"name":"감정명","share":0~100 정수(좋아요 가중 비중, 합계 100 이하),"target":"향하는 대상","evidence":"대표 댓글 인용"}] 비중 큰 순 3~5개,
 "situation":"여론 진단 2문장(무엇에 대해 어떤 감정이 왜 생겼는지)","type":"위기 유형 또는 여론 상태","tone":"권장 대응 톤 한 구절",
 "actions":[{"title":"콘텐츠 대응 제목(15자 이내)","for":"어떤 감정에 대응하는지","how":"무엇을 어떻게(1~2문장)","why":"왜 효과적인지(1문장)","ref":"근거"}] 3~4개,
 "replies":[{"text":"실제로 달 댓글(80자 이내, 대화체로 진정성 있게)","ref":"근거"}] 정확히 2개,
 "avoid":[{"what":"하지 말 것","why":"이유와 근거"}] 2~3개}`;

const EMO = { A: '분노', D: '실망·서운함', W: '불안·걱정', M: '경멸·조롱', H: '혐오·비난', C: '동정·응원', L: '기대·호감', F: '유머·밈' };
/* 세부 감정이 이미 댓글마다 판정된 경우: AI가 다시 세지 않고, 받은 비율을 그대로 진단에 쓴다 */
const SYSTEM_COUNTED = SYSTEM
  .replace(/^1\) 감정 진단:.*$/m, '1) 감정 진단: 세부 감정은 이미 댓글마다 판정되어 비율로 주어진다. 다시 분류하거나 비율을 바꾸지 말고, 주어진 감정과 비율을 근거로 진단한다.')
  .replace(/^- evidence에는.*\n/m, '')
  .replace(/\{"emotions":\[.*?개,\n/, '{"emotions":[{"name":"주어진 감정명 그대로","target":"그 감정이 향하는 대상(15자 이내)"}] 주어진 감정 전부,\n');

/* 화면 언어가 영어면 결과도 영어로 쓴다. 감정명은 화면에서 짝을 맞추는 데 쓰므로 그대로 둔다 */
const EN_RULE = `

[출력 언어: 영어] JSON 키는 그대로 두고 모든 값을 자연스러운 영어로 쓴다(존댓말·글자 수 규칙은 적용하지 않되 짧게). 예외: emotions의 name은 주어진 한국어 감정명 그대로 쓴다. actions의 for는 영어 이름을 쓴다: 분노=Anger, 실망·서운함=Disappointment, 불안·걱정=Worry, 경멸·조롱=Contempt, 혐오·비난=Disgust, 동정·응원=Support, 기대·호감=Affection, 유머·밈=Humor. replies의 text는 시청자에게 바로 달 수 있게 댓글에서 가장 많이 쓰인 언어로 쓴다. 대괄호 빈칸은 "[actual reason]"처럼 쓴다.`;

export default async function handler(req, res) {
  if (blocked(req, res)) return;
  const { title, channel, stats, keywords, samples, emotions } = req.body ?? {};
  const s = readSession(req);
  if (!s) return res.status(401).json({ error: '세션이 만료되었습니다.' });
  if (!stats || !Array.isArray(samples)) return res.status(400).json({ error: 'stats, samples 필요' });
  if (!s.own && limited(req, res, 'solution', 60)) return; // 운영자 키의 비용 보호

  const apiKey = aiKeyOf(s);
  if (!apiKey) return res.status(503).json({ error: 'AI 분석이 설정되지 않았습니다.' });

  const S = { P: '긍정', N: '부정', U: '중립' };
  const n = v => Math.max(0, parseInt(v) || 0);
  const emos = (Array.isArray(emotions) ? emotions : []).filter(e => e && Object.hasOwn(EMO, e.k)).slice(0, 8);
  const lines = samples.filter(Boolean).slice(0, 1000).map((c, i) =>
    `${i + 1}. [${Object.hasOwn(EMO, c.e) ? EMO[c.e] : S[c.s] || '중립'}·좋아요 ${n(c.l)}] ${String(c.t ?? '').replace(/\s+/g, ' ').trim().slice(0, 200)}`).join('\n');
  const user = `영상 제목: ${String(title || '').slice(0, 150)}
채널: ${String(channel || '').slice(0, 80)}
분석 댓글 ${n(stats.total)}개 · 긍정 ${n(stats.pos)} · 부정 ${n(stats.neg)} · 중립 ${n(stats.neu)}${emos.length ? `\n세부 감정(전체 댓글 중 비율): ${emos.map(e => `${EMO[e.k]} ${Math.min(100, n(e.share))}%`).join(', ')}` : ''}
자주 나온 키워드: ${(Array.isArray(keywords) ? keywords : []).slice(0, 10).map(k => String(k).slice(0, 30)).join(', ')}

층화 표본 댓글(좋아요순, 감성 비율은 전체와 같음):
${lines}`;

  try {
    const r = await fetch(AI_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', 'X-Title': 'Opinion' },
      body: JSON.stringify({
        model: process.env.OPENROUTER_INSIGHT_MODEL || AI_MODEL(),
        messages: [{ role: 'system', content: (emos.length ? SYSTEM_COUNTED : SYSTEM) + (req.body?.lang === 'en' ? EN_RULE : '') }, { role: 'user', content: user }],
        temperature: 0.3, max_tokens: 2400, response_format: { type: 'json_object' }, reasoning: { enabled: false },
      }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.error) {
      const own = s.own && ownKeyError(r.ok ? d.error?.code : r.status);
      if (own) return res.status(402).json(own);
      return res.status(502).json({ error: 'AI 요청 실패' });
    }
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
