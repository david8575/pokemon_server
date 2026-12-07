import {DEMO_MODE,demoRequest} from './demo.mjs';
export async function request(path, {signal, body, base = import.meta.env?.VITE_API_BASE_URL || '', fetcher = fetch} = {}) {
  if (DEMO_MODE) return demoRequest(path,{signal,body});
  let response;
  try {
    response = await fetcher(base.replace(/\/$/, '') + path, {
      signal, method: body ? 'POST' : 'GET',
      ...(body ? {headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)} : {})
    });
  } catch (error) {
    if(error.name === 'AbortError') throw error;
    throw new Error('서버에 연결할 수 없습니다. 백엔드 실행 상태를 확인한 뒤 다시 시도해 주세요.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) throw new Error(payload?.error?.message || '요청을 처리하지 못했습니다. (' + response.status + ')');
  if (!payload || !('data' in payload)) throw new Error('서버 응답 형식을 확인해 주세요.');
  return payload.data;
}
export function recommendBody(party) {
  return {opponents:party.map(({slotId,position,pokemon}) => ({slotId,position,pokemonId:pokemon.id}))};
}

