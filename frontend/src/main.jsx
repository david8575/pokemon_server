import Home from './Home.jsx';
import Recommend from './Recommend.jsx';
import {Ontology,Sparql} from './Research.jsx';
import {useApi,Status,Type,Types,Artwork,PokemonCard,TypeSelect} from './shared.jsx';
import {DEMO_MODE} from './demo.mjs';
import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {request,recommendBody} from './api.mjs';
import types from './types.json';
import './tokens.css';
import './style.css';
import './react.css';

function Catalog({onOpen}) {
  const [q,setQ]=useState(''),[query,setQuery]=useState(''),[type,setType]=useState(''),[page,setPage]=useState(1);
  useEffect(()=>{const timer=setTimeout(()=>{setQuery(q);setPage(1);},250);return()=>clearTimeout(timer);},[q]);
  const params=new URLSearchParams({q:query,page:String(page),pageSize:'24'});if(type)params.set('type',type);
  const state=useApi('/api/pokemon?'+params);
  return <><div className="intro"><div><div className="eyebrow">POKÉDEX / 02</div><h1>포켓몬 도감</h1><p>151종의 능력치, 진화와 타입 상성을 살펴보세요.</p></div></div><div className="catalog-toolbar"><label className="field">이름 검색<input value={q} onChange={e=>setQ(e.target.value)} placeholder="이상해씨 또는 Bulbasaur"/></label><label className="field">타입<select value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="">모든 타입</option>{Object.entries(types).map(([id,t])=><option key={id} value={id}>{t[0]}</option>)}</select></label></div><Status state={state}/>{state.data&&<><p className="result-count">총 {state.data.total}마리 · {page}페이지</p><div className="catalog">{state.data.items.map(p=><PokemonCard key={p.id} pokemon={p} onOpen={onOpen}/>)}</div>{!state.data.items.length&&<div className="empty">검색 결과가 없습니다. 다른 이름이나 타입을 선택해 주세요.</div>}<div className="pagination"><button className="secondary" disabled={page===1} onClick={()=>setPage(p=>p-1)}>이전</button><span>{page} / {Math.max(1,Math.ceil(state.data.total/24))}</span><button className="secondary" disabled={page*24>=state.data.total} onClick={()=>setPage(p=>p+1)}>다음</button></div></>}</>;
}
// #/matchup?atk=grass&def=poison opens with those types (home banner "직접 해보기").
function Matchup({params=new URLSearchParams()}) {
 const ok=t=>t&&types[t]?t:null,defs=(params.get('def')||'').split(',').map(ok),preset=ok(params.get('atk'))&&defs[0];
 const [atk,setAtk]=useState(preset?params.get('atk'):'rock'),[def1,setDef1]=useState(preset?defs[0]:'fire'),[def2,setDef2]=useState(preset?(defs[1]&&defs[1]!==defs[0]?defs[1]:''):'flying');
 const state=useApi('/api/matchup?'+new URLSearchParams({atk,def:[def1,def2].filter(Boolean).join(',')}));
 return <><div className="intro"><div><div className="eyebrow">TYPE LAB / 03</div><h1>타입 상성 계산기</h1><p>공격 타입과 방어 타입을 골라 피해 배율을 확인하세요.</p></div></div><div className="calculator panel"><div className="calc-form"><TypeSelect label="공격 타입" value={atk} onChange={setAtk}/><TypeSelect label="방어 타입 1" value={def1} onChange={v=>{setDef1(v);if(v===def2)setDef2('');}}/><TypeSelect label="방어 타입 2" value={def2} optional onChange={v=>{if(v!==def1)setDef2(v);}}/><div className="preset"><button className="secondary" onClick={()=>{setAtk('rock');setDef1('fire');setDef2('flying');}}>4배 상성 예시</button><button className="secondary" onClick={()=>{setAtk('ground');setDef1('fire');setDef2('flying');}}>무효 상성 예시</button></div></div><div className="calc-result" aria-live="polite"><Status state={state}/>{state.data&&<><p>{DEMO_MODE ? "저장된 상성 계산 예시" : "선택한 타입의 상성"}</p><strong className="multiplier">×{state.data.multiplier}</strong><p>{state.data.multiplier===0?'효과가 없습니다':state.data.multiplier>1?'효과가 굉장합니다':state.data.multiplier<1?'효과가 별로입니다':'보통의 효과입니다'}</p><p className="small muted">타입만 비교한 배율이에요. 특성과 같은 타입 기술의 추가 배율(자속)은 포함하지 않아요.</p></>}</div></div></>;
}
const statNames={hp:'HP',attack:'공격',defense:'방어',specialAttack:'특수공격',specialDefense:'특수방어',speed:'스피드'};
function Detail({id,onClose,onOpen}) {
 const state=useApi('/api/pokemon/'+id),ref=useRef(null);
 useEffect(()=>{const d=ref.current;d.showModal();return()=>d.close();},[]);
 const d=state.data;
 return <dialog ref={ref} onCancel={onClose} aria-label="포켓몬 상세 도감"><div className="dialog-head"><span>포켓몬 상세 도감</span><button className="secondary" onClick={onClose} autoFocus>닫기</button></div><Status state={state}/>{d&&<><div className="detail-hero"><Artwork pokemon={d.pokemon}/><div><div className="dex-no">NO. {d.pokemon.id}</div><h2>{d.pokemon.nameKo}</h2><p className="muted">{d.pokemon.nameEn}</p><Types values={d.pokemon.types}/></div></div><div className="detail-grid"><section><h3>기본 능력치</h3>{Object.entries(d.stats).map(([k,v])=><div className="stat" key={k}><span>{statNames[k]}</span><meter min="0" max="255" value={v}/><strong>{v}</strong></div>)}</section><section><h3>특성</h3>{d.abilities.map((a,i)=><p key={i}>{a.nameKo}{a.isHidden?' (숨겨진 특성)':''}</p>)}</section></div><section className="divider"><h3>진화 관계</h3>{d.evolution.edges.length?d.evolution.edges.map((e,i)=><p className="evolution-edge" key={i}><button className="secondary" onClick={()=>onOpen(e.fromPokemonId)}>{d.evolution.nodes.find(n=>n.id===e.fromPokemonId)?.nameKo}</button><span>→ {e.conditionLabel} →</span><button className="secondary" onClick={()=>onOpen(e.toPokemonId)}>{d.evolution.nodes.find(n=>n.id===e.toPokemonId)?.nameKo}</button></p>):<p>진화 관계가 없습니다.</p>}</section><section className="divider"><h3>방어 타입 상성</h3><div className="matchup-list">{d.defensiveTypeMatchups.map(m=><div key={m.attackType}><Type value={m.attackType}/> ×{m.multiplier}</div>)}</div></section><section className="divider"><h3>같은 타입의 기술(자속)</h3><p className="help-copy">포켓몬과 기술의 타입이 같으면 추가 배율이 적용돼요.</p>{d.stabMoves.map((s,i)=><p className="move-row" key={i}><Type value={s.move.type}/> {s.move.nameKo}<span>{s.level===0?'진화 시':'Lv. '+s.level} · 같은 타입 보너스 ×{s.stabMultiplier}</span></p>)}{!d.stabMoves.length&&<p>등록된 기술이 없습니다.</p>}</section></>}</dialog>;
}
// #/path?query. Banner links: #/recommend?preset=24 (auto-recommend vs that Pokémon), #/pokemon?open=24 (detail).
function readHash(){const [path,query='']=location.hash.slice(2).split('?');return {route:path||'home',params:new URLSearchParams(query)};}
const dexId=v=>{const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=151?n:null;};
function App() {
 const [route,setRoute]=useState(()=>readHash().route),[query,setQuery]=useState(()=>readHash().params.toString()),[detail,setDetail]=useState(null),[example,setExample]=useState({id:0,reasons:false,preset:null});
 function startExample(reasons){setExample(x=>({id:x.id+1,reasons,preset:null}));location.hash='/recommend';}
 function applyHash(first){const {route,params}=readHash(),open=dexId(params.get('open')),preset=dexId(params.get('preset'));setRoute(route);setQuery(params.toString());setDetail(route==='pokemon'?open:null);if(route==='recommend'&&preset)setExample(x=>({id:x.id+1,reasons:true,preset}));if(!first)window.scrollTo(0,0);}
 useEffect(()=>{applyHash(true);const update=()=>applyHash(false);window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update);},[]);
 return <><header className="header"><div className="header-inner"><a className="wordmark" href="#/home"><span className="wordmark-en">POKÉ<span>NOTE</span></span><span className="wordmark-ko">포켓몬 연구노트</span></a><nav aria-label="주 메뉴">{[['home','홈'],['recommend','배틀 추천'],['pokemon','포켓몬 도감'],['matchup','상성 계산기'],['ontology','포켓몬 관계 탐색(온톨로지)'],['sparql','데이터 검색(SPARQL)']].map(([r,t])=><a key={r} href={'#/'+r} aria-current={route===r?'page':undefined}>{t}</a>)}</nav><div className="edition"><b>KANTO</b>FIELD NOTES · 151</div></div></header>{DEMO_MODE&&<div className="demo-banner" role="note"><strong>서버 응답 시연본</strong> · 2026.11.30 저장 · 실시간 API 호출 없이 저장된 결과를 표시합니다.</div>}<main>{route==='home'&&<Home onExample={startExample}/>}<section hidden={route!=='recommend'}><Recommend key={example.id} autoExample={example.id>0} showReasons={example.reasons} preset={example.preset} onOpen={setDetail}/></section>{route==='pokemon'?<Catalog onOpen={setDetail}/>:route==='matchup'?<Matchup key={query} params={new URLSearchParams(query)}/>:route==='ontology'?<Ontology/>:route==='sparql'?<Sparql/>:null}</main><footer>POKÉNOTE · 포켓몬 연구노트 · 비영리 수업 프로젝트</footer>{detail!==null&&<Detail id={detail} onOpen={setDetail} onClose={()=>setDetail(null)}/>}</>;
}
createRoot(document.getElementById('root')).render(<App/>);

