(() => {
  const hero = document.querySelector('.signature-editorial .hero');
  if (!hero || !window.gsap || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Animate only the actual editorial artwork and headline, once; no blocking state.
  const {gsap} = window;
  const timeline = gsap.timeline({defaults:{duration:.85,ease:'power3.out'}});
  timeline.from(hero.querySelectorAll('.hero-copy > *'),{opacity:0,y:17,stagger:.055,clearProps:'opacity,transform'})
    .from(hero.querySelector('.signature-main'),{opacity:0,y:24,rotateY:-7,transformPerspective:1000,clearProps:'opacity,transform'},'-=.7')
    .from(hero.querySelector('.signature-secondary'),{opacity:0,y:28,rotateY:8,transformPerspective:1000,clearProps:'opacity,transform'},'-=.56')
    .from(hero.querySelector('.signature-label'),{opacity:0,y:-8,duration:.5,clearProps:'opacity,transform'},'-=.35');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const art = hero.querySelector('.hero-luxe-card');
    const panels = [art.querySelector('.signature-main'),art.querySelector('.signature-secondary')];
    timeline.eventCallback('onComplete',()=> {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const move = panels.map((panel,index)=>({x:gsap.quickTo(panel,'x',{duration:.55,ease:'power3.out'}),y:gsap.quickTo(panel,'y',{duration:.55,ease:'power3.out'}),factor:index?1.15:.55}));
      art.addEventListener('pointermove',event=>{
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const r=art.getBoundingClientRect(),x=(event.clientX-r.left)/r.width-.5,y=(event.clientY-r.top)/r.height-.5;
        move.forEach(m=>{m.x(x*12*m.factor);m.y(y*10*m.factor)});
      },{passive:true});
      art.addEventListener('pointerleave',()=>move.forEach(m=>{m.x(0);m.y(0)}));
    });
  }
})();
