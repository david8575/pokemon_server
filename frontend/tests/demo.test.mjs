import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolveSnapshot} from '../src/demo.mjs';
import {recommendBody} from '../src/api.mjs';
const s=JSON.parse(readFileSync(new URL('../public/demo/snapshot.json',import.meta.url),'utf8'));
test('all gym and saved random parties have exact server recommendations',()=>{
 for(const p of [...s.gyms.gyms.map(g=>g.party),...Object.values(s.randomTeams).map(t=>t.party)]){
 const result=resolveSnapshot(s,'/api/recommend',recommendBody(p));
 assert.equal(result.overallTop3.length,3);
 assert.equal(result.perOpponent.length,p.length);
 }
});
test('151 details, Korean search, filters and final page',()=>{
 assert.equal(Object.keys(s.details).length,151);
 assert.equal(resolveSnapshot(s,'/api/pokemon?q=이브이').items[0].id,133);
 assert.equal(resolveSnapshot(s,'/api/pokemon?page=7&pageSize=24').items.length,7);
 assert.ok(resolveSnapshot(s,'/api/pokemon?type=water').items.every(p=>p.types.includes('water')));
});
test('all 3078 saved type combinations and reversed defense order',()=>{
 assert.equal(Object.keys(s.matchups).length,3078);
 assert.equal(resolveSnapshot(s,'/api/matchup?atk=rock&def=flying,fire').multiplier,4);
 assert.equal(resolveSnapshot(s,'/api/matchup?atk=ground&def=fire,flying').multiplier,0);
});
test('unsupported random seed never invents results',()=>{
 assert.throws(()=>resolveSnapshot(s,'/api/random-team?n=3&seed=999'),/시연본/);
});
