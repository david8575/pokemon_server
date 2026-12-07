import React from 'react';
import {Window} from './kit/window';
import {Arena, Slot, TypeChip, typeName, times} from './parts.jsx';

// Adapted from Stageshow payout-flow: retained scene layers, overlapping arrivals,
// once-in-view choreography, separate compact composition and result poster.
// Each beat: [wait ms, mark, state patch]. The end holds 5 s on the result.
const timeline = beats => async a => {
 for (const [ms, mark, patch] of beats) { await a.wait(ms); if (mark) a.mark(mark); a.put(patch); }
 await a.wait(5000);
};
const seconds = beats => Math.round((beats.reduce((t, [ms]) => t + ms, 0) + 5000) / 1000);
const arbokTag = <><strong>아보크</strong><span>독 타입</span></>;

const battleBeats = [[600, 'opponent', {step: 1}], [2800, 'select', {step: 2}], [3000, 'recommend', {step: 3}], [2400, 'reason', {step: 4}]];
const battle = {
 id: 'battle', no: '01', situation: '상대를 만났을 때', question: '누구로 싸울까요?',
 aria: '아보크를 만났을 때 추천 도구 사용 예시', tryHref: '/#/recommend?preset=24',
 steps: ['상대 등장', '상대 선택', '추천 확인', '이유 이해'],
 initial: {step: 0}, poster: {step: 4}, script: timeline(battleBeats), seconds: seconds(battleBeats),
 render(s, data) {
  const top = data.battle.overallTop3, best = top[0], match = best.matchups[0];
  return <>
   <Arena step={s.step} label="어떤 포켓몬을 내보낼까요?" tag={arbokTag}
    dialog={<><strong>상대 아보크가 나타났다!</strong><p>포켓몬은 서로 다른 속성의 기술로 겨루어요.<br/>상대에게 유리한 친구를 찾아볼까요?</p></>}/>
   <Window title="포켓몬 연구노트" chrome="hairline" className="gb-window">
    <div className="gb-tool">
     <div className="gb-eyebrow">BATTLE RECOMMENDATION</div><div className="gb-title">누구로 싸우면 좋을까요?</div>
     <div className="gb-selection"><span>선택한 상대</span><strong data-show={s.step >= 2}>아보크 <small>독</small></strong><span className="gb-waiting" data-show={s.step < 2}>상대를 선택해요</span></div>
     <div className="gb-action" data-active={s.step >= 2} data-show={s.step < 3}><Slot filled={s.step >= 2} placeholder="상대를 먼저 골라요">추천 확인하기</Slot><span>→</span></div>
     <div className="gb-reveal gb-recommendations" data-show={s.step >= 3}>
      <div className="gb-label">이 상대에게 추천하는 후보</div>
      {top.map((r, i) => <div className={`gb-row ${i === 0 ? 'best' : ''}`} key={r.pokemon.id}><span className="gb-rank">{String(i + 1).padStart(2, '0')}</span><strong>{r.pokemon.nameKo}</strong><span className="gb-score">{r.score.toFixed(3)} <small>점</small></span></div>)}
     </div>
     <div className="gb-reveal gb-reason" data-show={s.step >= 4}>
      <strong>{best.pokemon.nameKo}의 {typeName(match.bestMove.type)} 기술 ‘{match.bestMove.nameKo}’이 유리해요.</strong>
      <p><span>공격 {times(match.attackMultiplier.toFixed(1))}</span> <small>(자속 {times(match.stabMultiplier)} 포함)</small> · 독 공격은 {times(match.defenseMultiplier)}로 받아요.</p>
     </div>
    </div>
   </Window>
  </>;
 }
};

const matchupBeats = [[600, 'opponent', {step: 1}], [2400, 'attack', {step: 2}], [3000, 'multiplier', {step: 3}], [2600, 'compare', {step: 4}]];
const matchup = {
 id: 'matchup', no: '02', situation: '공격이 약하게 들어갔을 때', question: '왜 효과가 약할까요?',
 aria: '공격 효과가 약할 때 상성 계산기 사용 예시', tryHref: '/#/matchup?atk=grass&def=poison',
 steps: ['상대 등장', '약한 공격', '배율 확인', '다른 공격'],
 initial: {step: 0}, poster: {step: 4}, script: timeline(matchupBeats), seconds: seconds(matchupBeats),
 render(s, data) {
  const {weak, strong} = data.matchup, atk = weak.attackType, def = weak.defenseTypes[0];
  return <>
   <Arena step={s.step} label="공격이 잘 통하지 않아요" tag={arbokTag}
    next={s.step >= 2}
    dialog={<><strong>상대 아보크가 나타났다!</strong><p>{typeName(atk)} 타입 기술로 공격해 볼까요?<br/>공격이 얼마나 통하는지 지켜봐요.</p></>}
    dialogNext={<><strong>{typeName(atk)} 공격! …효과가 별로인 것 같다.</strong><p>왜 약하게 들어갔을까요?<br/>속성끼리의 상성을 확인해 봐요.</p></>}>
    <div className="gb-leaves" data-run={s.step === 2} aria-hidden="true"><i/><i/><i/><i/><i/></div>
    <div className="gb-hit" data-show={s.step >= 2} aria-hidden="true">{times(weak.multiplier)}</div>
   </Arena>
   <Window title="포켓몬 연구노트" chrome="hairline" className="gb-window">
    <div className="gb-tool">
     <div className="gb-eyebrow">TYPE MATCHUP</div><div className="gb-title">어떤 공격이 잘 통할까요?</div>
     <div className="gb-pair">
      <span className="gb-field"><small>공격 타입</small><Slot filled={s.step >= 2} placeholder="고르기"><TypeChip type={atk}/></Slot></span>
      <span className="gb-arrow" aria-hidden="true">→</span>
      <span className="gb-field"><small>방어 타입</small><Slot filled={s.step >= 2} placeholder="고르기"><TypeChip type={def}/></Slot></span>
     </div>
     <div className="gb-multiplier" data-show={s.step >= 3}>
      <strong><Slot filled={s.step >= 3} placeholder="×?">{times(weak.multiplier)}</Slot></strong>
      <div><b><Slot filled={s.step >= 3} placeholder="배율을 확인해요">효과가 별로예요</Slot></b><span data-show={s.step >= 3}>{typeName(atk)} 공격은 {typeName(def)} 타입에게 절반만 들어가요.</span></div>
     </div>
     <div className="gb-reveal gb-compare" data-show={s.step >= 4}>
      <div className="gb-label">다른 공격과 비교하면</div>
      <div className="gb-row best"><TypeChip type={strong.attackType}/><strong>{typeName(strong.attackType)} 공격</strong><span className="gb-score">{times(strong.multiplier)} <small>효과가 굉장해요</small></span></div>
      <p className="gb-note">특성과 자속을 뺀 타입 상성 · 저장된 서버 계산 결과</p>
     </div>
    </div>
   </Window>
  </>;
 }
};

const statLabels = {hp: 'HP', attack: '공격', defense: '방어', specialAttack: '특수공격', specialDefense: '특수방어', speed: '스피드'};
const pokedexBeats = [[600, 'encounter', {step: 1}], [2400, 'search', {step: 2}], [2900, 'profile', {step: 3}], [2600, 'evolution', {step: 4}]];
const pokedex = {
 id: 'pokedex', no: '03', situation: '처음 보는 포켓몬을 만났을 때', question: '이 포켓몬은 누구일까요?',
 aria: '처음 보는 포켓몬을 도감에서 찾는 사용 예시', tryHref: '/#/pokemon?open=24',
 steps: ['처음 만남', '이름 검색', '특징 확인', '진화 확인'],
 initial: {step: 0}, poster: {step: 4}, script: timeline(pokedexBeats), seconds: seconds(pokedexBeats),
 render(s, data) {
  const {pokemon, stats, abilities, evolution} = data.pokedex, name = pokemon.nameKo;
  const top = Object.entries(stats).reduce((a, b) => b[1] > a[1] ? b : a);
  const edge = evolution.edges[0], [from, to] = evolution.nodes;
  const known = s.step >= 3;
  return <>
   <Arena step={s.step} label="처음 보는 포켓몬이에요" next={known} prefixNext="알게 된 점"
    tag={<><strong>???</strong><span>이름을 몰라요</span></>} tagNext={arbokTag}
    dialog={<><strong>처음 보는 포켓몬이 나타났다!</strong><p>이름도, 어떤 특징이 있는지도 몰라요.<br/>도감에서 찾아볼까요?</p></>}
    dialogNext={<><strong>{name}는 {statLabels[top[0]]}이 강한 {typeName(pokemon.types[0])} 타입!</strong><p>특징을 알면 어떻게 상대할지 정하기 쉬워요.<br/>진화하기 전 모습도 함께 볼 수 있어요.</p></>}/>
   <Window title="포켓몬 연구노트" chrome="hairline" className="gb-window">
    <div className="gb-tool">
     <div className="gb-eyebrow">POKÉDEX</div><div className="gb-title">이 포켓몬은 누구일까요?</div>
     <div className="gb-search" data-active={s.step >= 2}><span>포켓몬 검색</span><Slot filled={s.step >= 2} placeholder="이름을 입력해요"><b>{name}</b></Slot></div>
     <div className="gb-profile" data-show={known}>
      <div className="gb-stats">{Object.entries(stats).map(([k, v]) => <div key={k} className={known && k === top[0] ? 'top' : ''}><span>{statLabels[k]}</span><i style={{'--k': known ? (v / 150).toFixed(3) : 0}}/><b><Slot filled={known} placeholder="–">{v}</Slot></b></div>)}</div>
      <div className="gb-facts">
       <div><small>타입</small><Slot filled={known} placeholder="?">{pokemon.types.map(t => <TypeChip key={t} type={t}/>)}</Slot></div>
       <div><small>특성</small><Slot filled={known} placeholder="?">{abilities.filter(a => !a.isHidden).map(a => a.nameKo).join(' · ')}</Slot></div>
      </div>
     </div>
     <div className="gb-reveal gb-evo" data-show={s.step >= 4}>
      <small>진화</small><span>{from.nameKo}</span><em>{edge.conditionLabel}</em><span className="now">{to.nameKo}</span>
     </div>
    </div>
   </Window>
  </>;
 }
};

export const SCENES = [battle, matchup, pokedex];
