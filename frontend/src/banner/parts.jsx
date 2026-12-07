import React from 'react';
import types from '../types.json';

export const typeName = t => types[t]?.[0] ?? t;
export const times = n => '×' + String(Number(n));

export function TypeChip({type, show = true}) {
 const [label, bg, fg] = types[type] ?? [type, '#F0EFEB', '#5C5A50'];
 return <span className="gb-chip" data-show={show} style={{background: bg, color: fg}}>{label}</span>;
}

// Arena: CSS-only field, platform and the Emmuffin Arbok sprite shared by every scene.
// A scene whose tag or dialog changes passes the later version as tagNext/dialogNext and
// flips `next`; both stay mounted and crossfade, so the box never jumps when its text swaps.
export function Arena({step, label, tag, tagNext, dialog, dialogNext, prefix = '상황', prefixNext = prefix, next = false, children}) {
 // The scene question (label) is the module caption's job now; the step track sits top-left.
 return <div className="gb-arena" aria-label={label}>
  <div className="gb-cloud gb-cloud-one"/><div className="gb-cloud gb-cloud-two"/>
  <div className="gb-tag" data-show={step >= 1}>
   <div className="gb-layer" data-show={!tagNext || !next}>{tag}</div>
   {tagNext && <div className="gb-layer" data-show={next}>{tagNext}</div>}
  </div>
  <div className="gb-platform"/>
  <div className="gb-opponent" data-show={step >= 1} role="img" aria-label="Emmuffin이 제작한 아보크 픽셀 애니메이션"><div className="gb-sprite"/></div>
  {children}
  <div className="gb-dialog">
   <div className="gb-layer" data-show={!dialogNext || !next}><span className="gb-dialog-prefix">{prefix}</span>{dialog}</div>
   {dialogNext && <div className="gb-layer" data-show={next}><span className="gb-dialog-prefix">{prefixNext}</span>{dialogNext}</div>}
  </div>
 </div>;
}

// A fixed slot that crossfades its placeholder into the value (no pop, no jump).
export function Slot({filled, placeholder, children}) {
 return <span className="gb-slot"><em data-show={!filled}>{placeholder}</em><span data-show={filled}>{children}</span></span>;
}

export function StepTrack({step, labels}) {
 return <div className="gb-steps" aria-hidden="true">{labels.map((x, i) => <span key={x} className={step >= i + 1 ? 'done' : ''}><b>{i + 1}</b>{x}</span>)}</div>;
}

export const LICENSE_HREF = '/banner-assets/LICENSE.PMDCollab_1.md';

export function Credits() {
 return <div className="gb-credits">
  <strong>비영리 수업 프로젝트</strong>
  <span>아보크 스프라이트: <a href="https://twitter.com/Ernmuffin" target="_blank" rel="noreferrer">Emmuffin</a> / <a href="https://github.com/PMDCollab/SpriteCollab/tree/7cff21b2e2ca70893e59a76d2cb04f9fb06c42b1/sprite/0024/0002" target="_blank" rel="noreferrer">PMDCollab SpriteCollab</a> / <a href={LICENSE_HREF} target="_blank" rel="noreferrer">PMDCollab_1</a></span>
  <span>원본 그림 유지, 프레임 재생·확대·등장 연출 적용. 배경과 화면 구성은 프로젝트 제작.</span>
  <span>Pokémon 캐릭터 권리: Nintendo / Creatures / GAME FREAK. 비공식 프로젝트이며 공식 서비스가 아닙니다.</span>
 </div>;
}
