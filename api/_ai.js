/**
 * _ai.js  —  어떤 OpenRouter 키로 AI를 호출할지 결정
 *
 * BYOK(own) 세션: 사용자가 등록한 키만 사용한다. 문제가 있어도 운영자 키로 대신하지 않는다.
 * 게스트·멤버스 세션: 운영자 키(OPENROUTER_API_KEY)를 사용한다.
 */

export const AI_URL = 'https://openrouter.ai/api/v1/chat/completions';
export const AI_MODEL = () => process.env.OPENROUTER_MODEL || 'google/gemini-3.1-flash-lite';

export function aiKeyOf(s) {
  return (s.own ? s.ai : process.env.OPENROUTER_API_KEY) || null;
}

/** 사용자 키의 오류를 사용자가 고칠 수 있는 말로 바꾼다. 해당 없으면 null */
export function ownKeyError(status) {
  if (status === 401) return { code: 'ai_key_invalid', error: 'AI 키가 올바르지 않거나 삭제됐어요.' };
  if (status === 402) return { code: 'ai_no_credit', error: 'AI 키의 크레딧이 부족해요. OpenRouter에서 충전해 주세요.' };
  if (status === 403) return { code: 'ai_limit', error: 'AI 키의 사용 한도에 걸렸어요. OpenRouter에서 한도를 확인해 주세요.' };
  if (status === 429) return { code: 'ai_busy', error: 'AI 요청이 잠시 몰렸어요. 조금 뒤 다시 시도해 주세요.' };
  return null;
}
