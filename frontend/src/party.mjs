export function partyKey(opponents,levelCap) {
 return JSON.stringify({ids:opponents.map(x=>x.pokemonId),levelCap:levelCap??null});
}
export function buildRequest(party,cap='') {
 if(!party.length||party.length>6)throw new Error('상대는 1~6마리로 구성해 주세요.');
 if(cap!==''&&(!Number.isInteger(Number(cap))||Number(cap)<1||Number(cap)>100))throw new Error('레벨 상한은 1~100의 정수로 입력해 주세요.');
 return {opponents:party.map((s,i)=>({slotId:s.slotId,position:i+1,pokemonId:s.pokemon.id})),...(cap!==''?{levelCap:Number(cap)}:{})};
}
export function remapRecommendation(data,savedSlots,opponents) {
 const map=new Map(savedSlots.map((slot,i)=>[slot,opponents[i].slotId]));
 const remap=c=>({...c,matchups:c.matchups.map(m=>({...m,slotId:map.get(m.slotId)}))});
 return {overallTop3:data.overallTop3.map(remap),perOpponent:data.perOpponent.map(p=>({slotId:map.get(p.slotId),top3:p.top3.map(remap)}))};
}
export function moveSlot(party,index,delta) {
 const next=[...party],target=index+delta;
 if(target<0||target>=next.length)return next;
 [next[index],next[target]]=[next[target],next[index]];
 return next;
}
