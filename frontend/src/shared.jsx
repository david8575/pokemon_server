import React,{useState,useEffect,useRef} from 'react';
import {request} from './api.mjs';
import types from './types.json';
export function useApi(path,body) {
  const [state,setState]=useState({loading:true,data:null,error:null});
  const [retry,setRetry]=useState(0);
  const serialized=JSON.stringify(body);
  useEffect(()=>{
    if(!path){setState({loading:false,data:null,error:null});return;}
    const controller=new AbortController();
    setState({loading:true,data:null,error:null});
    request(path,{signal:controller.signal,body:serialized ? JSON.parse(serialized):undefined})
      .then(data=>{if(!controller.signal.aborted)setState({loading:false,data,error:null});})
      .catch(error=>{if(!controller.signal.aborted)setState({loading:false,data:null,error:error.message});});
    return ()=>controller.abort();
  },[path,serialized,retry]);
  return {...state,retry:()=>setRetry(x=>x+1)};
}
export function Status({state}) {
  if(state.loading)return <div className="panel loading-state" role="status">데이터를 불러오고 있어요…<div className="loading-bar"/></div>;
  if(state.error)return <div className="panel" role="alert"><p>{state.error}</p><button className="secondary" onClick={state.retry}>다시 시도</button></div>;
  return null;
}
export function Type({value}) {const t=types[value];return <span className="type" style={{background:t?.[1],color:t?.[2]}}>{t?.[0]||value}</span>;}
export function Types({values=[]}) {return <div className="types">{values.map(t=><Type key={t} value={t}/>)}</div>;}
export function Artwork({pokemon}) {
  const [failed,setFailed]=useState(false);
  return pokemon.imageUrl&&!failed?<img src={pokemon.imageUrl} alt="" loading="lazy" onError={()=>setFailed(true)}/>:<span className="art-fallback" aria-hidden="true">No. {pokemon.id}</span>;
}
export function PokemonCard({pokemon,onOpen,slot}) {return <button className="opponent" onClick={()=>onOpen(pokemon.id)}>{slot&&<div className="slot">SLOT {slot}</div>}<Artwork pokemon={pokemon}/><h3>{pokemon.nameKo}</h3><Types values={pokemon.types}/></button>;}
export function TypeSelect({label,value,onChange,optional=false}) {return <label className="field">{label}<select value={value} onChange={e=>onChange(e.target.value)}>{optional&&<option value="">없음</option>}{Object.entries(types).map(([id,t])=><option key={id} value={id}>{t[0]}</option>)}</select></label>;}
