import React, {useRef, useState} from 'react';
import {Stage} from './kit/stage';
import '../tokens.css';
import './banner-module.css';
import {SCENES} from './scenes.jsx';
import {StepTrack, Credits} from './parts.jsx';

// One banner: the Stage plays once when it comes into view. "정지" swaps in the
// poster (the result frame); "다시 재생" remounts the Stage to play from the start.
export function BannerModule({scene, data, tryHref = scene.tryHref}) {
 const [run, setRun] = useState(0), [still, setStill] = useState(false);
 const replay = () => { setStill(false); setRun(x => x + 1); };
 return <section className="gb-module" aria-label={scene.aria}>
  <div className="gb-caption"><span>{scene.no} / {scene.situation}</span><span>약 {scene.seconds}초의 사용 예시</span></div>
  <Stage key={`${scene.id}-${run}-${still}`} width={960} height={440} compact={{below: 650, width: 358, height: 690}}
   initial={still ? scene.poster : scene.initial} poster={scene.poster} script={still ? undefined : scene.script} play="once"
   accent="#C93636" className={`gb-stage gb-${scene.id}${still ? ' is-still' : ''}`} tokens={{'--ss-font': '"Segoe UI", "Malgun Gothic", sans-serif'}}>
   {s => <div className="gb-scene" data-step={s.step}>{scene.render(s, data)}<StepTrack step={s.step} labels={scene.steps}/></div>}
  </Stage>
  <div className="gb-playback">
   <p>이 배너는 사용 방법을 보여주는 예시예요. 직접 해보기에서 추천과 정보를 확인하세요.</p>
   <div>
    <button type="button" onClick={replay}>다시 재생</button>
    <button type="button" aria-pressed={still} onClick={() => still ? replay() : setStill(true)}>{still ? '재생' : '정지하고 결과 보기'}</button>
    <a className="gb-try" href={tryHref}>이 예시 직접 해보기 →</a>
   </div>
  </div>
  <Credits/>
 </section>;
}

// Situation tabs: only the selected banner is mounted, so only one ever plays.
export function BannerTabs({data, only, hrefFor}) {
 const [active, setActive] = useState(SCENES.some(x => x.id === only) ? only : SCENES[0].id);
 const refs = useRef({});
 const scene = SCENES.find(x => x.id === active);
 const shown = only ? [scene] : SCENES;
 function key(e, i) {
  const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
  if (!d) return;
  e.preventDefault();
  const next = SCENES[(i + d + SCENES.length) % SCENES.length].id;
  setActive(next); refs.current[next]?.focus();
 }
 return <div className="gb-tabs-wrap">
  {!only && <div className="gb-tabs" role="tablist" aria-label="사용 상황 고르기">{shown.map((x, i) =>
   <button type="button" key={x.id} ref={el => refs.current[x.id] = el} id={`gb-tab-${x.id}`} role="tab" aria-selected={x.id === active} aria-controls="gb-panel" tabIndex={x.id === active ? 0 : -1} onClick={() => setActive(x.id)} onKeyDown={e => key(e, i)}>
    <small>{x.no} · {x.situation}</small><strong data-no={x.no}>{x.question}</strong>
   </button>)}</div>}
  <div role={only ? undefined : 'tabpanel'} id="gb-panel" aria-labelledby={only ? undefined : `gb-tab-${active}`}>
   <BannerModule key={active} scene={scene} data={data} tryHref={hrefFor ? hrefFor(scene) : scene.tryHref}/>
  </div>
 </div>;
}
