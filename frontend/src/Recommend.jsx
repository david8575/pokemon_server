import React,{useState,useEffect,useRef} from 'react';
import {request} from './api.mjs';
import {DEMO_MODE} from './demo.mjs';
import {buildRequest,moveSlot} from './party.mjs';
import {useApi,Status,PokemonCard,Artwork,Types} from './shared.jsx';
import Results from './Results.jsx';
import types from './types.json';

function Picker({onSelect,onClose}) {
 const ref=useRef(null),[q,setQ]=useState(''),[type,setType]=useState(''),[page,setPage]=useState(1);
 useEffect(()=>{ref.current.showModal();return()=>ref.current?.close();},[]);
 const params=new URLSearchParams({q,page:String(page),pageSize:'24'});if(type)params.set('type',type);
 const state=useApi('/api/pokemon?'+params);
 return <dialog ref={ref} onCancel={onClose} aria-label="상대 포켓몬 선택"><div className="dialog-head"><h2>상대 포켓몬 선택</h2><button className="secondary" onClick={onClose}>닫기</button></div><div className="catalog-toolbar"><label className="field">포켓몬 검색<input autoFocus maxLength={100} value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="한국어 또는 영어 이름"/></label><label className="field">선택 타입<select value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="">모든 타입</option>{Object.entries(types).map(([k,v])=><option key={k} value={k}>{v[0]}</option>)}</select></label></div><Status state={state}/><div className="picker-grid">{state.data?.items.map(p=><button className="opponent" key={p.id} onClick={()=>onSelect(p)} aria-label={p.nameKo+' 선택'}><Artwork pokemon={p}/><h3>{p.nameKo}</h3><Types values={p.types}/></button>)}</div>{state.data&&!state.data.items.length&&<p className="empty">검색 결과가 없습니다.</p>}<div className="pagination"><button className="secondary" disabled={page===1} onClick={()=>setPage(x=>x-1)}>이전</button><span>{page}페이지</span><button className="secondary" disabled={!state.data||page*24>=state.data.total} onClick={()=>setPage(x=>x+1)}>다음</button></div></dialog>;
}
export default function Recommend({onOpen,autoExample=false,showReasons=false,preset=null}) {
 const gyms=useApi('/api/gyms');
 const [mode,setMode]=useState('gym'),[gymId,setGymId]=useState('');
 const [n,setN]=useState('3'),[seed,setSeed]=useState(DEMO_MODE?'42':''),[legendary,setLegendary]=useState(false);
 const [random,setRandom]=useState({data:null,loading:false,error:null}),[custom,setCustom]=useState([]),[picker,setPicker]=useState(null);
 const [cap,setCap]=useState(''),[scope,setScope]=useState('overall'),[result,setResult]=useState({data:null,error:null,loading:false});
 const [notice,setNotice]=useState(''),[submitted,setSubmitted]=useState(null);
 const recAbort=useRef(null),randomAbort=useRef(null),sequence=useRef(0);
 const gym=gyms.data?.gyms.find(g=>g.id===gymId)||gyms.data?.gyms[0];
 const party=(mode==='gym'?gym?.party:mode==='random'?random.data?.party:custom)||[];
 const fingerprint=JSON.stringify({party:party.map(s=>[s.slotId,s.pokemon.id]),cap,mode});
 function invalidate(){recAbort.current?.abort();setResult({data:null,error:null,loading:false});setSubmitted(null);setScope('overall');setNotice('');}
 useEffect(()=>{invalidate();},[fingerprint]);
 useEffect(()=>()=>{recAbort.current?.abort();randomAbort.current?.abort();},[]);
 const fresh=submitted===fingerprint;
 const candidates=fresh?(scope==='overall'?result.data?.overallTop3:result.data?.perOpponent.find(p=>p.slotId===scope)?.top3):null;
 function switchMode(next){invalidate();randomAbort.current?.abort();setRandom(x=>({...x,loading:false}));setMode(next);}
 function editParty(next){invalidate();setCustom(next);}
 function choose(p){const slot={slotId:'custom-'+(++sequence.current),pokemon:p};editParty(picker==='add'?[...custom,slot]:custom.map(s=>s.slotId===picker?{...s,pokemon:p}:s));setPicker(null);}
 async function generate(e){e?.preventDefault();invalidate();randomAbort.current?.abort();const controller=new AbortController();randomAbort.current=controller;setRandom({data:null,loading:true,error:null});
  try {const params=new URLSearchParams({n,legendary:String(legendary)});if(seed!=='')params.set('seed',seed);const data=await request('/api/random-team?'+params,{signal:controller.signal});if(!controller.signal.aborted)setRandom({data,loading:false,error:null});}
  catch(e){if(!controller.signal.aborted)setRandom({data:null,error:e.message,loading:false});}
 }
 async function recommend(){
  invalidate();let body;try{body=buildRequest(party,cap);}catch(e){setNotice(e.message);return;}
  const controller=new AbortController();recAbort.current=controller;setSubmitted(fingerprint);setResult({data:null,error:null,loading:true});
  try{const data=await request('/api/recommend',{body,signal:controller.signal});if(!controller.signal.aborted)setResult({data,error:null,loading:false});}
  catch(e){if(!controller.signal.aborted){if(e.code==='DEMO_UNAVAILABLE'){setNotice(e.message);setResult({data:null,error:null,loading:false});}else setResult({data:null,error:e.message,loading:false});}}
 }
 // preset: a Pokémon id from the home banner ("이 예시 직접 해보기"). Fills "직접 구성" with it, then recommends.
 const [presetReady,setPresetReady]=useState(false);
 useEffect(()=>{if(!preset)return;const controller=new AbortController();
  request('/api/pokemon/'+preset,{signal:controller.signal}).then(d=>{if(controller.signal.aborted)return;setMode('custom');setCustom([{slotId:'banner-'+preset,pokemon:d.pokemon}]);setPresetReady(true);})
  .catch(e=>{if(!controller.signal.aborted)setNotice(e.message);});
  return()=>controller.abort();},[]); // eslint-disable-line react-hooks/exhaustive-deps
 const exampleStarted=useRef(false);
 useEffect(()=>{if(autoExample&&!exampleStarted.current&&(preset?presetReady&&mode==='custom'&&party.length>0:gym)){exampleStarted.current=true;recommend();}},[autoExample,gym,presetReady,mode,party.length]);
 const capValid=cap===''||(Number.isInteger(Number(cap))&&Number(cap)>=1&&Number(cap)<=100);
 return <><div className="intro"><div><div className="eyebrow">BATTLE RESEARCH</div><h1>상대를 알면, 선택이 쉬워져요.</h1><p>체육관을 고르거나 직접 상대 파티를 구성해 보세요.</p></div><div className="intro-note">{DEMO_MODE?'저장된 파티와 레벨 조건은 시연 가능하며, 자유 조합 추천은 서버 연결 후 사용할 수 있어요.':'선택한 상대와 레벨 조건에 맞는 추천과 이유를 확인하세요.'}</div></div>
 <div className="layout"><aside className="panel sidebar"><h2>상대 파티 선택</h2><div className="segments mode-tabs">{[['gym','체육관'],['random','랜덤'],['custom','직접 구성']].map(([k,t])=><button key={k} aria-pressed={mode===k} onClick={()=>switchMode(k)}>{t}</button>)}</div>
 {mode==='gym'&&<><Status state={gyms}/><div className="gyms">{gyms.data?.gyms.map(g=><button className="gym" key={g.id} aria-pressed={gym?.id===g.id} onClick={()=>{invalidate();setGymId(g.id);}}><strong>{g.nameKo}</strong><small>{types[g.specialtyType]?.[0]} 타입</small></button>)}</div><label className="field mobile-picker">체육관<select value={gym?.id||''} onChange={e=>{invalidate();setGymId(e.target.value);}}>{gyms.data?.gyms.map(g=><option key={g.id} value={g.id}>{g.nameKo}</option>)}</select></label></>}
 {mode==='random'&&<form onSubmit={generate}><label className="field">파티 인원<input type="number" min="1" max="6" required value={n} onChange={e=>setN(e.target.value)}/></label><label><input type="checkbox" checked={legendary} onChange={e=>setLegendary(e.target.checked)}/> 전설·환상 포함</label>{DEMO_MODE?<label className="field">저장된 예시 시드<select value={seed} onChange={e=>setSeed(e.target.value)}>{[42,7,2026].map(v=><option key={v} value={v}>{v}</option>)}</select></label>:<details className="divider"><summary>고급 옵션</summary><label className="field">같은 상대를 다시 만드는 번호 (시드, 선택)<input type="number" min="0" max="4294967295" value={seed} onChange={e=>setSeed(e.target.value)} placeholder="비우면 무작위"/></label><p className="help-copy">같은 번호, 파티 인원, 전설·환상 포함 여부를 선택하면 같은 상대 구성을 다시 만들 수 있어요.</p></details>}<button className="secondary full" disabled={random.loading}>{DEMO_MODE?'저장된 파티 불러오기':'랜덤 파티 생성'}</button></form>}
 {mode==='custom'&&<div className="divider"><p>최대 6마리까지 선택할 수 있어요. 같은 포켓몬도 여러 번 추가할 수 있습니다.</p><button className="secondary full" disabled={custom.length>=6} onClick={()=>setPicker('add')}>포켓몬 추가 ({custom.length}/6)</button><button className="text-button" disabled={!custom.length} onClick={()=>editParty([])}>전체 비우기</button></div>}
 <div className="divider"><h3>추천 조건</h3><label className="field">레벨 상한<input type="number" min="1" max="100" step="1" value={cap} onChange={e=>{invalidate();setCap(e.target.value);}} placeholder="비우면 제한 없음" aria-invalid={!capValid}/></label><button className="text-button" onClick={()=>{invalidate();setCap('');}}>상한 없음</button><p className="help-copy">추천 후보의 진화 조건과 기술 습득 레벨을 제한합니다. 상대의 개별 레벨이 아닙니다.</p>{DEMO_MODE&&<p className="help-copy">저장된 조건: 상한 없음 · 15 · 30 · 50</p>}<button className="primary full" disabled={!party.length||!capValid||result.loading||random.loading} onClick={recommend}>추천 보기</button>{!capValid&&<p role="alert">1~100의 정수를 입력해 주세요.</p>}</div></aside>
 <section><div className="section-head"><h2>{mode==='gym'?gym?.nameKo||'체육관':mode==='random'?'랜덤 상대':'직접 구성한 상대'}<span className="count">{party.length}마리</span></h2>{mode!=='custom'&&party.length>0&&<button className="secondary" onClick={()=>{editParty(party.map(s=>({slotId:'custom-'+(++sequence.current),pokemon:s.pokemon})));switchMode('custom');}}>이 파티 편집하기</button>}</div>
 {mode==='random'&&<Status state={{...random,retry:()=>generate()}}/>}
 <div className="party">{party.map((s,i)=><div className="slot-editor" key={s.slotId}><PokemonCard pokemon={s.pokemon} slot={i+1} onOpen={onOpen}/>{mode==='custom'&&<div className="slot-actions"><button className="secondary" aria-label={'슬롯 '+(i+1)+' 교체'} onClick={()=>setPicker(s.slotId)}>교체</button><button className="secondary" aria-label={'슬롯 '+(i+1)+' 삭제'} onClick={()=>editParty(custom.filter(x=>x.slotId!==s.slotId))}>삭제</button><button className="secondary" disabled={i===0} aria-label={'슬롯 '+(i+1)+' 앞으로'} onClick={()=>editParty(moveSlot(custom,i,-1))}>앞으로</button><button className="secondary" disabled={i===party.length-1} aria-label={'슬롯 '+(i+1)+' 뒤로'} onClick={()=>editParty(moveSlot(custom,i,1))}>뒤로</button></div>}</div>)}</div>
 {!party.length&&<div className="empty">{mode==='custom'?'포켓몬 추가를 눌러 상대를 구성해 주세요.':'상대 파티를 먼저 선택하거나 생성해 주세요.'}</div>}
 {mode==='random'&&random.data&&<p className="small muted">상대 구성 번호(시드): {random.data.seed}</p>}
 <div className="section-head result-head"><h2>추천 포켓몬 TOP 3</h2></div>
 {notice&&<div className="notice" role="status">{notice}</div>}
 {fresh&&<Status state={{...result,retry:recommend}}/>}
 {fresh&&result.data?<><label className="field slot-picker">추천 기준<select value={scope} onChange={e=>setScope(e.target.value)}><option value="overall">파티 전체</option>{party.map((s,i)=><option value={s.slotId} key={s.slotId}>슬롯 {i+1} · {s.pokemon.nameKo}</option>)}</select></label><Results defaultOpen={showReasons} candidates={candidates} party={party} onOpen={onOpen}/>{!candidates?.length&&<div className="empty">현재 조건에 맞는 추천이 없습니다.</div>}</>:!result.loading&&!notice&&<div className="empty">파티와 조건을 정한 뒤 ‘추천 보기’를 눌러 주세요.</div>}
 </section></div>{picker!==null&&<Picker onSelect={choose} onClose={()=>setPicker(null)}/>}</>;
}
