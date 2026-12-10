import test from 'node:test';
import assert from 'node:assert/strict';
import {request,recommendBody} from '../src/api.mjs';
test('minimal recommendation request preserves slot identity',()=>{
 assert.deepEqual(recommendBody([{slotId:'a',position:1,pokemon:{id:25,nameKo:'피카츄'}},{slotId:'b',position:2,pokemon:{id:25}}]),{opponents:[{slotId:'a',position:1,pokemonId:25},{slotId:'b',position:2,pokemonId:25}]});
});
test('successful response and POST payload',async()=>{
 const data=await request('/api/recommend',{base:'http://example.test/',body:{opponents:[]},fetcher:async(url,options)=>{
 assert.equal(url,'http://example.test/api/recommend');assert.equal(options.method,'POST');assert.equal(options.body,'{"opponents":[]}');
 return new Response(JSON.stringify({data:{overallTop3:[]}}));
 }});assert.deepEqual(data,{overallTop3:[]});
});
test('server errors are shown instead of replaced with demo data',async()=>{
 await assert.rejects(request('/api/pokemon',{fetcher:async()=>new Response(JSON.stringify({error:{message:'Fuseki unavailable'}}),{status:503})}),/Fuseki unavailable/);
});
test('abort remains an abort',async()=>{
 await assert.rejects(request('/api/gyms',{fetcher:async()=>{throw new DOMException('aborted','AbortError');}}),{name:'AbortError'});
});
test('invalid success envelope rejected',async()=>{
 await assert.rejects(request('/api/gyms',{fetcher:async()=>new Response('{}')}),/정보를 표시하는 중/);
});
test('live proxy supports complete frontend flow',async()=>{
 const options={base:process.env.TEST_BASE_URL || 'http://127.0.0.1:5173'};
 const gyms=await request('/api/gyms',options);assert.equal(gyms.gyms.length,8);
 const rec=await request('/api/recommend',{...options,body:recommendBody(gyms.gyms[0].party)});assert.equal(rec.overallTop3.length,3);
 const list=await request('/api/pokemon?page=1&pageSize=24',options);assert.equal(list.total,151);
 const detail=await request('/api/pokemon/133',options);assert.equal(detail.evolution.edges.length,3);
 const random=await request('/api/random-team?n=6&legendary=false&seed=42',options);assert.equal(random.party.length,6);
 const x4=await request('/api/matchup?atk=rock&def=fire,flying',options);assert.equal(x4.multiplier,4);
 const x0=await request('/api/matchup?atk=ground&def=fire,flying',options);assert.equal(x0.multiplier,0);
});
