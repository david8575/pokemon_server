// Home banner tabs: one Stage at a time, stop shows the result poster, try-it links.
// Run: npm run test:banner (no API server needed; banners use saved responses).
import {register} from 'node:module';
register('data:text/javascript,' + encodeURIComponent(
 "export async function load(url,context,next){if(url.endsWith('.css'))return {format:'module',source:'',shortCircuit:true};return next(url,context);}"));
import {JSDOM} from 'jsdom';
const dom = new JSDOM('<!doctype html><html><body></body></html>', {url: 'http://localhost/'});
const w = dom.window;
Object.assign(global, {window: w, document: w.document, HTMLElement: w.HTMLElement, location: w.location, IS_REACT_ACT_ENVIRONMENT: true});
Object.defineProperty(global, 'navigator', {value: w.navigator, configurable: true});
w.matchMedia = global.matchMedia = () => ({matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}});
class Observer { observe() {} unobserve() {} disconnect() {} }
w.IntersectionObserver = global.IntersectionObserver = Observer;
w.ResizeObserver = global.ResizeObserver = Observer;
global.MutationObserver = w.MutationObserver; global.getComputedStyle = w.getComputedStyle.bind(w);
global.requestAnimationFrame = w.requestAnimationFrame = cb => setTimeout(cb, 16);
global.cancelAnimationFrame = w.cancelAnimationFrame = id => clearTimeout(id);

const React = (await import('react')).default;
global.React = React; // kit .tsx files rely on the automatic JSX runtime under Vite; tsx compiles them classic.
const {render, screen, fireEvent, cleanup} = await import('@testing-library/react');
const {BannerTabs} = await import('../src/banner/BannerTabs.jsx');
const {bannerData} = await import('../src/banner/data.js');
const {SCENES} = await import('../src/banner/scenes.jsx');
const {default: test} = await import('node:test');
const assert = (await import('node:assert/strict')).default;

test('three situation tabs, only the selected banner is mounted, try-it links', () => {
 const {container} = render(<BannerTabs data={bannerData}/>);
 const tabs = screen.getAllByRole('tab');
 assert.equal(tabs.length, 3);
 assert.equal(tabs[0].getAttribute('aria-selected'), 'true');
 assert.equal(container.querySelectorAll('.ss-stage').length, 1);
 const expected = {battle: '/#/recommend?preset=24', matchup: '/#/matchup?atk=grass&def=poison', pokedex: '/#/pokemon?open=24'};
 SCENES.forEach((scene, i) => {
  fireEvent.click(tabs[i]);
  assert.equal(container.querySelectorAll('.ss-stage').length, 1, 'one stage after switching');
  assert.ok(container.querySelector('.gb-stage').classList.contains('gb-' + scene.id));
  assert.equal(screen.getByText('이 예시 직접 해보기 →').getAttribute('href'), expected[scene.id]);
 });
 cleanup();
});

test('stop shows each banner\'s result poster built from saved responses', () => {
 const {container} = render(<BannerTabs data={bannerData}/>);
 const tabs = screen.getAllByRole('tab');
 const checks = {battle: ['딱구리', '지진'], matchup: ['×0.5', '×2'], pokedex: ['아보크', '레벨 22']};
 SCENES.forEach((scene, i) => {
  fireEvent.click(tabs[i]);
  fireEvent.click(screen.getByText('정지하고 결과 보기'));
  assert.equal(container.querySelector('.gb-scene').dataset.step, '4');
  for (const text of checks[scene.id]) assert.ok(container.querySelector('.gb-scene').textContent.includes(text), scene.id + ' shows ' + text);
  assert.equal(screen.getByRole('button', {name: '재생'}).getAttribute('aria-pressed'), 'true');
 });
 cleanup();
});

test('pokedex banner data carries no official artwork URLs', () => {
 assert.ok(!JSON.stringify(bannerData.pokedex).includes('official-artwork'));
});
