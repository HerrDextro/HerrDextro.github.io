/*
  The Christmas theme. It switches itself on from 1 December to 6 January
  (the visitor's own date) and is completely absent the rest of the year.
    site.christmas in site.js:  'auto' | 'on' | 'off'
    ?xmas=1 / ?xmas=0           try it, or hide it, for one visit

  <html data-season="xmas">  it is Christmas time: the snowflake button shows
  <html data-snow="on">      ... and the visitor hasn't switched it off
  Both are set by the small script below, before the first paint.
*/
import { site } from '$lib/site.js';

export const headScript = `<script>(function(){var m=${JSON.stringify(site.christmas)},d=new Date(),x=(d.getMonth()+1)*100+d.getDate(),q=/[?&]xmas=([01])/.exec(location.search),s=m==='on'||(m==='auto'&&(x>=1201||x<=106));if(q)s=q[1]==='1';if(!s)return;var r=document.documentElement,o='on';r.dataset.season='xmas';try{if(localStorage.getItem('snow')==='off')o=''}catch(e){}if(o)r.dataset.snow=o})()</${'script'}>`;

export const xmas = $state({ on: false });

export function readSeason() {
  xmas.on = document.documentElement.dataset.snow === 'on';
}

export function toggleSnow() {
  xmas.on = !xmas.on;
  const { dataset } = document.documentElement;
  if (xmas.on) dataset.snow = 'on';
  else delete dataset.snow;
  try {
    if (xmas.on) localStorage.removeItem('snow');
    else localStorage.setItem('snow', 'off');
  } catch {}
}

/** what the drone's banner says */
export function greeting(d = new Date()) {
  if (d.getMonth() === 0) return `HAPPY ${d.getFullYear()}!`;
  return d.getMonth() === 11 && d.getDate() > 26 ? `HAPPY ${d.getFullYear() + 1}!` : 'MERRY CHRISTMAS!';
}
