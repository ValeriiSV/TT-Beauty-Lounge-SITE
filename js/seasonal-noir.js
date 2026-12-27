/* TT Beauty Lounge — visual seasons use the visitor's local device date. */
(function(){
  'use strict';
  const SEASONS = Object.freeze({
    spring: { name:'Primăvară', note:'Petale de lumină', particleCount:22 },
    summer: { name:'Vară', note:'Strălucire solară', particleCount:18 },
    autumn: { name:'Toamnă', note:'Reflexe de cupru', particleCount:20 },
    winter: { name:'Iarnă', note:'Cristale de lumină', particleCount:26 },
  });
  function seasonForDate(date=new Date()) {
    if (!Number.isFinite(date.getTime())) return null;
    const month = date.getMonth(), day = date.getDate();
    // By design, these are LOCAL calendar fields, not UTC or a server time zone.
    const key = month>=2 && month<=4 ? 'spring'
      : month>=5 && month<=7 ? 'summer'
      : month>=8 && month<=10 ? 'autumn' : 'winter';
    const festive = (month===11 && day>=20) || (month===0 && day<=14);
    return { key, festive };
  }
  if (typeof module==='object' && module.exports) module.exports={seasonForDate};
  if (typeof document==='undefined') return;
  const root=document.body;
  const hero=document.querySelector('.noir-couture .hero>.wrap');
  const badge=document.getElementById('ttSeasonBadge');
  const layer=document.getElementById('ttSeasonAtmosphere');
  if (!hero || !badge || !layer || !root) return;
  const label=badge.querySelector('[data-season-name]');
  const subtitle=badge.querySelector('[data-season-note]');
  const emblem=badge.querySelector('.tt-season-emblem');
  const button=badge.querySelector('.tt-season-toggle');
  const text=button?.querySelector('[data-motion-label]');
  const particles=layer.querySelector('.tt-season-particles');
  const stars=layer.querySelector('.tt-season-festive');
  if (!label || !subtitle || !emblem || !button || !text || !particles || !stars) return;
  const key='tt_noir_season_motion_disabled_v1';
  let userOff=false, currentKey='', visible=true;
  try {userOff=localStorage.getItem(key)==='1';} catch {/* optional storage */}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaver=navigator.connection?.saveData===true;
  const motionOn=()=>!userOff&&!reduced.matches&&!dataSaver;
  const svg={
    spring:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.2" fill="currentColor" fill-opacity=".13"><path d="M24 21C13 15 17 5 24 5s11 10 0 16Z"/><path d="M26 22c8-10 17-3 15 3-2 7-13 9-15-3Z"/><path d="M25 26c12 2 12 13 5 16-7 2-11-9-5-16Z"/><path d="M22 26c6 11-2 18-8 14-6-4-4-15 8-14Z"/><path d="M21 23C10 28 4 20 8 14s15-3 13 9Z"/><circle cx="24" cy="24" r="4" fill="currentColor" fill-opacity=".65"/></g></svg>',
    summer:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="11" fill="currentColor" fill-opacity=".12" stroke="currentColor" stroke-width="1.5"/><circle cx="24" cy="24" r="7.5" fill="currentColor" fill-opacity=".32"/><g stroke="currentColor" stroke-linecap="round" stroke-width="1.65"><path d="M24 3v7m0 28v7M3 24h7m28 0h7M9 9l5 5m20 20 5 5m0-30-5 5M14 34l-5 5"/></g></svg>',
    autumn:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M38 5C38 5 14 5 9 20c-3 12 8 21 18 15C37 29 38 5 38 5Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.45"/><g stroke="currentColor" stroke-linecap="round" stroke-width="1.35"><path d="M7 43 36 8M19 29l-5-12m10 6 13-3M13 35l-3-9m20-8 3-9"/></g></svg>',
    winter:'<svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M24 3v42M6 13.5l36 21M6 34.5l36-21"/><path d="m17 9 7 7 7-7m-14 30 7-7 7 7m-25-18 10-2-1-9m18 28-1-9 10-2m-36 0 10 2-1 9m18-28-1 9 10 2"/><path d="m24 18 5 3v6l-5 3-5-3v-6z" fill="currentColor" fill-opacity=".16"/></g></svg>',
  };
  function setRo(node,value) {
    // Use a new Romanian text node: the site's existing i18n observer owns translation.
    if (node.dataset.ro===value) return;
    node.dataset.ro=value;
    node.replaceChildren(document.createTextNode(value));
  }
  function reflectMotion(){
    const on=motionOn();
    badge.dataset.motion=on?'on':'off';
    layer.dataset.motion=on?'on':'off';
    layer.dataset.running=on && visible && !document.hidden?'true':'false';
    button.setAttribute('aria-pressed',String(on));
    button.disabled=reduced.matches || dataSaver;
    const desc=reduced.matches ? 'Mișcare redusă' : dataSaver ? 'Efecte economisite' : on ? 'Oprește efectele sezoniere' : 'Pornește efectele sezoniere';
    const short=reduced.matches ? 'Mișcare redusă' : dataSaver ? 'Efecte economisite' : on ? 'Efecte active' : 'Efecte oprite';
    setRo(text,short);
    const translated=typeof window.siteT==='function'?window.siteT(desc):desc;
    button.title=translated;
    button.setAttribute('aria-label',translated);
  }
  function fillParticles(season){
    const fragment=document.createDocumentFragment();
    for(let i=0;i<SEASONS[season].particleCount;i++){
      const item=document.createElement('span');
      item.className='tt-season-particle tone-'+(i%3);
      // Bias decorative detail to the perimeter; never cover interactive controls.
      const x=i%4===0?3+(i*11%19):i%4===1?75+(i*7%23):12+(i*31%79);
      item.style.setProperty('--x',x+'%');
      item.style.setProperty('--origin-y',((i*23)%95)+'%');
      item.style.setProperty('--size',(season==='spring'?8:season==='autumn'?12:season==='summer'?5:4)+(i%5)*2+'px');
      item.style.setProperty('--duration',(11+(i*7%12))+'s');
      item.style.setProperty('--delay',-(i*4.73%22)+'s');
      item.style.setProperty('--drift',((i%2?1:-1)*(28+i*7%60))+'px');
      item.style.setProperty('--rot',(i*43%360)+'deg');
      item.style.setProperty('--alpha',(.26+(i%4)*.12).toFixed(2));
      fragment.appendChild(item);
    }
    particles.replaceChildren(fragment);
  }
  function refresh() {
    const state=seasonForDate();
    if(!state) return;
    const view=state.key+':'+state.festive;
    if(view!==currentKey){
      currentKey=view;
      root.dataset.ttSeason=state.key;
      root.dataset.ttFestive=String(state.festive);
      setRo(label,SEASONS[state.key].name);
      setRo(subtitle,state.festive?'Sărbători în lumină':SEASONS[state.key].note);
      emblem.innerHTML=svg[state.key];
      fillParticles(state.key);
      stars.hidden=!state.festive;
      badge.hidden=false;
    }
    reflectMotion();
  }
  button.addEventListener('click',()=>{
    if(button.disabled) return;
    userOff=!userOff;
    try{if(userOff)localStorage.setItem(key,'1');else localStorage.removeItem(key);}catch{/* session remains functional */}
    reflectMotion();
  });
  reduced.addEventListener?.('change',reflectMotion);
  if('IntersectionObserver' in window) new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    reflectMotion();
  },{threshold:0}).observe(hero);
  // Detect a changed local clock, midnight, resume from sleep and a language switch.
  addEventListener('focus',refresh);
  addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',refresh);
  new MutationObserver(reflectMotion).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  setInterval(refresh,60_000);
  refresh();
})();
