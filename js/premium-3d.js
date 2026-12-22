(() => {
  const nav=document.getElementById('mainNav');
  const toggle=document.querySelector('.premium-nav-toggle');
  const narrow=matchMedia('(max-width:900px)');
  if(nav&&toggle){
    const close=()=>{nav.removeAttribute('data-open');toggle.setAttribute('aria-expanded','false')};
    toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';if(open)close();else{nav.setAttribute('data-open','');toggle.setAttribute('aria-expanded','true')}});
    nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
    document.addEventListener('click',e=>{if(!nav.contains(e.target)&&!toggle.contains(e.target))close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.hasAttribute('data-open')){close();toggle.focus()}});
    window.addEventListener('resize',()=>{if(!narrow.matches)close()});
    if('IntersectionObserver' in window){
      const links=[...nav.querySelectorAll('a[href^="#"]')];
      const observer=new IntersectionObserver(entries=>{
        const active=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
        if(active)links.forEach(a=>a.getAttribute('href')==='#'+active.target.id?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
      },{rootMargin:'-18% 0px -52% 0px',threshold:0});
      links.forEach(a=>{const target=document.getElementById(a.hash.slice(1));if(target)observer.observe(target)});
    }
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover:hover) and (pointer:fine)');
  for(const card of document.querySelectorAll('.svc-card')){
    const reset=()=>{card.style.removeProperty('--tt-rx');card.style.removeProperty('--tt-ry')};
    card.addEventListener('pointermove',e=>{
      if(!pointer.matches||motion.matches||card.classList.contains('svc-booking-open'))return reset();
      const r=card.getBoundingClientRect();
      card.style.setProperty('--tt-rx',((.5-(e.clientY-r.top)/r.height)*6).toFixed(2)+'deg');
      card.style.setProperty('--tt-ry',(((e.clientX-r.left)/r.width-.5)*8).toFixed(2)+'deg');
    });
    card.addEventListener('pointerleave',reset);
    card.addEventListener('focusin',reset);
  }
})();
