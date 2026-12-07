import {partyKey,remapRecommendation} from './party.mjs';
export const DEMO_MODE = import.meta.env?.VITE_DATA_MODE === 'snapshot';
let snapshotPromise;
export async function demoRequest(path,{body,signal}={}) {
  signal?.throwIfAborted();
  snapshotPromise ||= fetch('/demo/snapshot.json').then(r=>{if(!r.ok)throw new Error('저장된 시연 데이터를 불러오지 못했습니다.');return r.json();}).catch(e=>{snapshotPromise=null;throw e;});
  const snapshot=await snapshotPromise;
  signal?.throwIfAborted();
  return resolveSnapshot(snapshot,path,body);
}
function unavailable(message) {const e=new Error(message);e.code='DEMO_UNAVAILABLE';throw e;}
export function resolveSnapshot(s,path,body) {
  const url=new URL(path,'http://snapshot.local'),p=url.searchParams;
  if(url.pathname==='/api/gyms')return s.gyms;
  if(url.pathname==='/api/pokemon') {
    const q=(p.get('q')||'').trim().toLowerCase(),type=p.get('type');
    const items=Object.values(s.details).map(d=>d.pokemon).filter(x=>(!q||x.nameKo.includes(q)||x.nameEn.toLowerCase().includes(q))&&(!type||x.types.includes(type)));
    const page=Number(p.get('page')||1),pageSize=Number(p.get('pageSize')||24);
    return {items:items.slice((page-1)*pageSize,page*pageSize),total:items.length,page,pageSize};
  }
  if(/^\/api\/pokemon\/\d+$/.test(url.pathname)) {
    const detail=s.details[url.pathname.split('/').pop()];if(detail)return detail;
  }
  if(url.pathname==='/api/random-team') {
    const result=s.randomTeams[[p.get('n')||'3',p.get('legendary')||'false',p.get('seed')||'42'].join('|')];
    if(result)return result;
    throw new Error('시연본은 저장된 시드 42, 7, 2026만 지원합니다.');
  }
  if(url.pathname==='/api/recommend') {
    const record=s.recommendations[partyKey(body.opponents,body.levelCap)];
    if(record)return remapRecommendation(record.data,record.slots,body.opponents);
    unavailable('이 파티·레벨 조건은 저장된 예시가 없습니다. 실제 서버 연결 후 추천할 수 있습니다.');
  }
  if(url.pathname==='/api/ontology/classes') return s.ontology;
  if(url.pathname==='/api/sparql') {
    const saved=s.sparql[body.query];
    if(saved)return saved;
    unavailable('수정한 질의는 실제 서버 연결 후 실행할 수 있습니다. 예제 질의를 선택하면 저장 결과를 볼 수 있어요.');
  }
  if(url.pathname==='/api/matchup') {
    const result=s.matchups[p.get('atk')+'|'+(p.get('def')||'').split(',').sort().join(',')];
    if(result)return result;
  }
  throw new Error('저장된 시연 응답이 없는 요청입니다.');
}
