import React from 'react';
import './banner.css';
import {BannerTabs} from './BannerTabs.jsx';
import {bannerData} from './data.js';

// Standalone review page (banner.html). ?banner=battle|matchup|pokedex shows one banner
// without tabs, for filming. "직접 해보기" links point at the local React site.
export default function Preview() {
 const only = new URLSearchParams(location.search).get('banner') || undefined;
 return <>
  <header className="preview-header"><a href="/#/home">POKÉ<span>NOTE</span><small>포켓몬 연구노트</small></a><span className="preview-status">로컬 검토용 · 미배포</span></header>
  <main className="banner-preview">
   <div className="intro"><p className="eyebrow">처음 만나는 포켓몬 배틀</p><h1>이럴 때, 포켓몬 연구노트를<br/>써 보세요.</h1><p>이름도, 규칙도 낯설다면 장면부터 보세요.<br/>게임에서 만나는 세 가지 상황과, 그때 도구로 확인하는 방법을 보여드려요.</p></div>
   <BannerTabs data={bannerData} only={only}/>
   <div className="preview-note"><strong>검토 안내</strong><p>세 배너 모두 저장된 서버 응답으로 재생되며 실시간 연결이 아닙니다.<br/>‘이 예시 직접 해보기’는 로컬 React 사이트(127.0.0.1:5175)가 켜져 있어야 열립니다.</p></div>
  </main>
 </>;
}
