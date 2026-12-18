import React,{useState,useRef,useEffect} from 'react';
import {useApi,Status} from './shared.jsx';
import {request} from './api.mjs';
import {DEMO_MODE} from './demo.mjs';
import examples from './query-examples.json';

function ClassBranch({node,classes,selected,onSelect,visited=[]}) {
 if(visited.includes(node.id))return null;
 const children=classes.filter(c=>c.parentId===node.id);
 const label=<button className={'tree-node '+(selected===node.id?'selected':'')} aria-pressed={selected===node.id} onClick={()=>onSelect(node.id)}>{node.nameKo}<small>{node.id}</small></button>;
 return <li>{children.length?<details open><summary>{node.nameKo} 하위 분류</summary>{label}<ul>{children.map(c=><ClassBranch key={c.id} node={c} classes={classes} selected={selected} onSelect={onSelect} visited={[...visited,node.id]}/>)}</ul></details>:label}</li>;
}
export function Ontology(){
 const state=useApi('/api/ontology/classes'),[selected,setSelected]=useState(null);
 const classes=state.data?.classes||[],active=classes.find(c=>c.id===selected)||classes[0];
 const samples=state.data?.reclassified.find(r=>r.classId===active?.id);
 const links=state.data?.relations?.find(r=>r.classId===active?.id);
 return <><div className="intro"><div><div className="eyebrow">ONTOLOGY EXPLORER</div><h1>포켓몬 관계 탐색(온톨로지)</h1><p>분류를 선택해 어떤 항목이 속하는지 살펴보세요. 등록된 정보와 규칙으로 알아낸 정보(추론)를 함께 확인할 수 있어요.</p></div></div><Status state={state}/>{state.data&&<div className="research-layout"><aside className="panel"><h2>분류 구조</h2><ul className="class-tree">{classes.filter(c=>!c.parentId||!classes.some(p=>p.id===c.parentId)).map(c=><ClassBranch key={c.id} node={c} classes={classes} selected={active?.id} onSelect={setSelected}/>)}</ul>{!classes.length&&<p>등록된 분류가 없습니다.</p>}</aside>{active&&<article className="panel"><h2>{active.nameKo}</h2><p className="iri">{active.iri}</p><h3 className="divider">분류 기준</h3><pre className="definition">{active.definition||'별도로 지정된 분류 조건이 없습니다.'}</pre><div className="count-grid">{[['원본',active.assertedCount],['추론으로 분류',active.inferredCount],['전체(중복 제외)',active.totalCount]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value.toLocaleString()}</strong></div>)}</div><p className="help-copy">전체 수는 원본과 추론으로 분류된 항목을 합하고 중복을 뺀 값이에요.</p><h3 className="divider">추론으로 새로 분류된 항목</h3>{samples?<><p>{samples.count}개 중 최대 10개 예시</p><ul className="instances">{samples.examples.map((x,i)=><li key={x.iri+i}><strong>{x.nameKo||'이름 없음'}</strong><span className="iri">{x.iri}</span></li>)}</ul></>:<p>추론으로 새로 분류된 항목이 없습니다.</p>}{links&&<><h3 className="divider">추론으로 알게 된 관계</h3><p className="help-copy">등록된 정보를 규칙(속성 체인 등)으로 이어서 새로 알아낸 관계예요. 분류가 바뀐 것이 아니라 항목 사이에 관계가 생긴 것이어서 위의 '추론으로 분류' 수에는 들어가지 않아요.</p><div className="count-grid">{[['관계 종류',links.relations.length],['추론된 관계',links.count],[`관계가 생긴 ${active.nameKo}`,links.subjectCount]].map(([label,value])=><div key={label}><span>{label}</span><strong>{value.toLocaleString()}</strong></div>)}</div><p>{links.relations.length}종 관계와 예시</p><ul className="instances">{links.relations.map(r=><li key={r.id}><strong>{r.nameKo} · {r.count.toLocaleString()}건</strong><span className="iri">{r.id}{r.examples.length>0&&` · 예: ${r.examples.map(x=>`${x.subject} → ${x.object}`).join(', ')}`}</span></li>)}</ul></>}</article>}</div>}</>;
}
export function Sparql(){
 const [query,setQuery]=useState(examples[0].query),[chosen,setChosen]=useState(examples[0].id),[state,setState]=useState({data:null,loading:false,error:null}),[notice,setNotice]=useState('');
 const abort=useRef(null);
 useEffect(()=>()=>abort.current?.abort(),[]);
 function edit(value){abort.current?.abort();setQuery(value);setState({data:null,loading:false,error:null});setNotice('');}
 async function run(){
  setNotice('');if(!query.trim()||query.length>5000){setNotice('검색문은 1~5,000자로 입력해 주세요.');return;}
  abort.current?.abort();const controller=new AbortController();abort.current=controller;setState({data:null,loading:true,error:null});
  try{const data=await request('/api/sparql',{body:{query},signal:controller.signal});if(!controller.signal.aborted)setState({data,loading:false,error:null});}
  catch(e){if(!controller.signal.aborted){if(e.code==='DEMO_UNAVAILABLE'){setNotice(e.message);setState({data:null,loading:false,error:null});}else setState({data:null,loading:false,error:e.message});}}
 }
 return <><div className="intro"><div><div className="eyebrow">QUERY LAB</div><h1>데이터 검색(SPARQL)</h1><p>예제 검색문을 골라 실행하면 등록된 데이터와 추론 결과를 확인할 수 있어요. 검색문은 SPARQL 문법으로 작성해요.</p></div></div><section className="panel"><label className="field">예제 검색문<select value={chosen} onChange={e=>{setChosen(e.target.value);edit(examples.find(x=>x.id===e.target.value).query);}}>{examples.map(e=><option key={e.id} value={e.id}>{e.label}</option>)}</select></label><label className="field">검색문(SPARQL)<textarea className="query-editor" value={query} maxLength={5000} onChange={e=>edit(e.target.value)} spellCheck={false}/></label><div className="query-actions"><button className="primary" onClick={run} disabled={state.loading||!query.trim()}>{DEMO_MODE?'저장된 예제 결과 보기':'검색 실행'}</button><button className="secondary" onClick={()=>edit('')}>초기화</button><span className="muted">{query.length}/5,000자</span></div><p className="help-copy divider">GRAPH &lt;urn:asserted&gt; · &lt;urn:inferred&gt; · &lt;urn:schema&gt; 중 조회할 그래프를 지정하세요. SELECT만 지원하며 서버 제한은 10초·최대 1,000행입니다.</p>{DEMO_MODE&&<p className="notice">시연본은 제공된 예제 3개의 저장 결과를 보여줍니다. 직접 작성한 검색문은 실제 서버와 연결된 사이트에서 실행할 수 있어요.</p>}</section><section className="panel query-results" aria-live="polite"><h2>검색 결과</h2>{notice&&<p className="notice">{notice}</p>}<Status state={{...state,retry:run}}/>{state.data&&<><p className="result-count">{state.data.rows.length}행</p>{state.data.truncated&&<p className="warning">결과가 많아 1,000행까지만 표시했어요. LIMIT 또는 검색 조건을 조정해 주세요.</p>}{state.data.rows.length?<div className="table-scroll" tabIndex="0" aria-label="검색 결과 표"><table><thead><tr>{state.data.vars.map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{state.data.rows.map((r,i)=><tr key={i}>{state.data.vars.map(v=><td key={v}>{r[v]===null||r[v]===undefined?<em>값 없음</em>:r[v]}</td>)}</tr>)}</tbody></table></div>:<p className="empty">검색 결과가 없습니다.</p>}</>}{!state.data&&!state.error&&!state.loading&&!notice&&<p className="empty">검색문을 실행하면 결과가 여기에 표시됩니다.</p>}</section></>;
}
