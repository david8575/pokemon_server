import React from 'react';
import './home.css';
import {BannerTabs} from './banner/BannerTabs.jsx';
import {bannerData} from './banner/data.js';

export default function Home({onExample}) {
 return <div className="home">
  <section className="home-intro" aria-labelledby="home-title">
   <div className="eyebrow">포켓몬을 알아가는 첫걸음</div>
   <h1 id="home-title">처음 만나는 포켓몬,<br/>궁금한 순간부터 시작하세요.</h1>
   <p>누구로 싸울지, 어떤 공격이 유리한지.<br className="desktop-break"/> 포켓몬 연구노트에서 이유와 함께 알아보세요.</p>
  </section>
  <section aria-labelledby="situations-title">
   <div className="home-section-heading"><h2 id="situations-title">이럴 때 사용해 보세요</h2><p>이름이나 규칙을 몰라도 괜찮아요. 게임 속 장면을 고르면 도구로 확인하는 방법을 보여드려요.</p></div>
   <div className="home-banners"><BannerTabs data={bannerData}/></div>
   <div className="home-situations">
    <article className="home-situation"><div className="home-category">공격이 잘 통하는지 궁금할 때</div><div><h3>타입이 두 개면, 어떤 공격이 유리할까요?</h3><p>‘타입’은 불꽃, 물 같은 포켓몬의 속성이에요. 공격과 방어 타입을 골라 효과를 비교해 보세요.</p></div><a className="secondary" href="#/matchup">타입 상성 알아보기</a></article>
    <article className="home-situation"><div className="home-category">처음 보는 포켓몬을 만났을 때</div><div><h3>이 포켓몬은 어떤 특징이 있나요?</h3><p>도감에서 이름으로 찾아보세요. 타입, 능력치, 기술과 진화 정보를 한곳에서 살펴볼 수 있어요.</p></div><a className="secondary" href="#/pokemon">포켓몬 찾아보기</a></article>
    <article className="home-situation"><div className="home-category">추천의 이유를 알고 싶을 때</div><div><h3>왜 이 포켓몬이 추천됐을까요?</h3><p>추천 점수만으로는 궁금증이 남죠. 상대별 계산 결과와 추천에 사용된 사실을 함께 확인해 보세요.</p></div><button className="secondary" onClick={()=>onExample(true)}>추천 근거 살펴보기</button></article>
   </div>
  </section>
  <section className="home-research" aria-labelledby="research-title"><div><span className="home-category">한 걸음 더 깊이</span><h2 id="research-title">데이터와 추론이 궁금하다면</h2><p>포켓몬 사이의 관계가 어떻게 정리되어 있는지,<br/>그 관계에서 어떤 사실을 알아낼 수 있는지 살펴보세요.</p></div><div className="home-research-links"><a href="#/ontology"><strong>포켓몬 관계 탐색(온톨로지)</strong><span>분류 구조와 추론된 사실 보기</span></a><a href="#/sparql"><strong>데이터 검색(SPARQL)</strong><span>예제 검색문으로 데이터 찾아보기</span></a></div></section>
 </div>;
}
