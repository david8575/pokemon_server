import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildRequest,partyKey,moveSlot} from '../src/party.mjs';
import {resolveSnapshot} from '../src/demo.mjs';
const snapshot=JSON.parse(readFileSync(new URL('../public/demo/snapshot.json',import.meta.url),'utf8'));
test('duplicate species keep identities and sequential positions after move/delete',()=>{
 const party=[{slotId:'a',pokemon:{id:109}},{slotId:'b',pokemon:{id:109}},{slotId:'c',pokemon:{id:25}}];
 const moved=moveSlot(party,2,-1);assert.deepEqual(buildRequest(moved,15).opponents.map(s=>s.pokemonId),[109,25,109]);
 assert.deepEqual(buildRequest(moved.slice(1)).opponents.map(s=>s.position),[1,2]);
 assert.equal(party[1].slotId,'b');
});
test('level and party limits',()=>{
 const p=[{slotId:'a',pokemon:{id:1}}];
 assert.equal(buildRequest(p,1).levelCap,1);assert.equal(buildRequest(p,100).levelCap,100);
 assert.ok(!('levelCap' in buildRequest(p)));
 for(const cap of [0,101,1.5,'x'])assert.throws(()=>buildRequest(p,cap));
 assert.throws(()=>buildRequest([]));assert.throws(()=>buildRequest(Array(7).fill(p[0])));
});
test('all caps and parties remap without changing source scores or slot identities',()=>{
 for(const record of Object.values(snapshot.recommendations)){
  const key=Object.keys(snapshot.recommendations).find(k=>snapshot.recommendations[k]===record);
  const {ids,levelCap}=JSON.parse(key);
  const opponents=ids.map((pokemonId,i)=>({slotId:'edited-'+i,position:i+1,pokemonId}));
  const response=resolveSnapshot(snapshot,'/api/recommend',{opponents,...(levelCap?{levelCap}:{})});
  assert.equal(response.overallTop3[0]?.score,record.data.overallTop3[0]?.score);
  assert.deepEqual(response.perOpponent.map(p=>p.slotId),opponents.map(p=>p.slotId));
  for(const c of response.overallTop3)assert.deepEqual(c.matchups.map(m=>m.slotId),opponents.map(p=>p.slotId));
 }
});
test('missing combinations never fall back to uncapped or unrelated results',()=>{
 const body=buildRequest(snapshot.gyms.gyms[0].party,16);
 assert.throws(()=>resolveSnapshot(snapshot,'/api/recommend',body),{code:'DEMO_UNAVAILABLE'});
 assert.notEqual(partyKey(body.opponents,16),partyKey(body.opponents,15));
});
test('ontology and query samples present; arbitrary query rejected in demo',()=>{
 assert.ok(resolveSnapshot(snapshot,'/api/ontology/classes').classes.length);
 assert.equal(Object.keys(snapshot.sparql).length,3);
 assert.throws(()=>resolveSnapshot(snapshot,'/api/sparql',{query:'SELECT * WHERE {}'}),{code:'DEMO_UNAVAILABLE'});
});
test('live server additions and input errors',async()=>{
 const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:8001';
 const send=async(path,body)=>fetch(base+path,{method:body?'POST':'GET',...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 assert.equal((await send('/api/ontology/classes')).status,200);
 for(const cap of [undefined,1,15,100])assert.equal((await send('/api/recommend',buildRequest([{slotId:'a',pokemon:{id:109}},{slotId:'b',pokemon:{id:109}}],cap??''))).status,200);
 for(const query of ['ASK {}','DELETE WHERE {?s ?p ?o}','SELECT * WHERE { SERVICE <https://example.com> {?s ?p ?o} }'])assert.equal((await send('/api/sparql',{query})).status,422);
 const empty=await (await send('/api/sparql',{query:'SELECT ?s WHERE { GRAPH <urn:asserted> { ?s a pk:DoesNotExist } } LIMIT 1'})).json();assert.equal(empty.data.rows.length,0);
 const large=await (await send('/api/sparql',{query:'SELECT ?s ?p ?o WHERE { GRAPH <urn:asserted> { ?s ?p ?o } } LIMIT 1001'})).json();assert.equal(large.data.rows.length,1000);assert.equal(large.data.truncated,true);
});
