import {JSDOM} from 'jsdom';
const dom=new JSDOM('<!doctype html><html><body></body></html>',{url:'http://localhost'});
global.window=dom.window;global.document=dom.window.document;global.HTMLElement=dom.window.HTMLElement;
global.IS_REACT_ACT_ENVIRONMENT=true;
Object.defineProperty(global,'navigator',{value:dom.window.navigator,configurable:true});
dom.window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
dom.window.HTMLDialogElement.prototype.close=function(){this.open=false;};
const realFetch=global.fetch;
global.fetch=(url,options)=>realFetch(new URL(url,process.env.TEST_BASE_URL || 'http://127.0.0.1:8001'),options);
const React=(await import('react')).default;
const {render,screen,fireEvent,waitFor,cleanup}=await import('@testing-library/react');
const {default:Recommend}=await import('../src/Recommend.jsx');
const {Ontology,Sparql}=await import('../src/Research.jsx');
const {default:test}=await import('node:test');
const assert=(await import('node:assert/strict')).default;

test('party editor: copy, move, delete, duplicate selection, six-slot maximum and result invalidation',async()=>{
 render(<Recommend onOpen={()=>{}}/>);
 await screen.findByRole('button',{name:'이 파티 편집하기'});
 fireEvent.click(screen.getByRole('button',{name:'추천 보기'}));
 await screen.findByRole('button',{name:'거북왕',exact:true});
 fireEvent.click(screen.getByRole('button',{name:'이 파티 편집하기'}));
 assert.equal(screen.queryByRole('button',{name:'거북왕',exact:true}),null);
 fireEvent.click(screen.getByRole('button',{name:'슬롯 2 앞으로'}));
 fireEvent.click(screen.getByRole('button',{name:'슬롯 1 삭제'}));
 for(let i=1;i<6;i++){
  fireEvent.click(screen.getByRole('button',{name:new RegExp('포켓몬 추가')}));
  const search=screen.getByRole('textbox',{name:'포켓몬 검색'});
  fireEvent.change(search,{target:{value:'피카츄'}});
  fireEvent.click(await screen.findByRole('button',{name:'피카츄 선택'}));
 }
 assert.ok(screen.getByRole('button',{name:'포켓몬 추가 (6/6)'}).disabled);
 assert.equal(screen.getAllByRole('heading',{name:'피카츄',exact:true}).length,5);
 fireEvent.change(screen.getByRole('spinbutton',{name:'레벨 상한'}),{target:{value:'15'}});
 fireEvent.click(screen.getByRole('button',{name:'추천 보기'}));
 await waitFor(()=>assert.equal(document.querySelectorAll('.recommendation').length,3));
 fireEvent.change(screen.getByRole('spinbutton',{name:'레벨 상한'}),{target:{value:'101'}});
 assert.ok(screen.getByRole('button',{name:'추천 보기'}).disabled);
 assert.equal(document.querySelectorAll('.recommendation').length,0);
 fireEvent.click(screen.getByRole('button',{name:'전체 비우기'}));
 assert.ok(screen.getByRole('button',{name:'추천 보기'}).disabled);
 cleanup();
});
test('ontology tree and real query table',async()=>{
 render(<Ontology/>);await screen.findByRole('button',{name:/AttackMove/});
 assert.ok(screen.getByText('전체(중복 제외)'));
 fireEvent.click(screen.getByRole('button',{name:/Pokemon/}));
 assert.ok(await screen.findByText('추론으로 알게 된 관계'));
 assert.ok(screen.getByText(/같은 진화 계열/));cleanup();
 render(<Sparql/>);
 fireEvent.click(screen.getByRole('button',{name:'검색 실행'}));
 await waitFor(()=>assert.ok(document.querySelectorAll('tbody tr').length>0));
 fireEvent.change(screen.getByRole('textbox',{name:'검색문(SPARQL)'}),{target:{value:'ASK {}'}});
 assert.equal(document.querySelector('table'),null);
 fireEvent.click(screen.getByRole('button',{name:'검색 실행'}));
 await screen.findByRole('alert');
 cleanup();
});

