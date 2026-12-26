(() => {
  // Visual-only: existing slot controls and reel controller remain authoritative.
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover:hover) and (pointer:fine)');
  const hero=document.querySelector('.noir-couture .hero-visual');
  if (hero) {
    const reset=()=>{hero.style.removeProperty('--noir-x');hero.style.removeProperty('--noir-y')};
    hero.addEventListener('pointermove',event=>{
      if(!pointer.matches||motion.matches)return reset();
      const r=hero.getBoundingClientRect();
      hero.style.setProperty('--noir-x',(((event.clientX-r.left)/r.width-.5)*8).toFixed(2)+'px');
      hero.style.setProperty('--noir-y',(((event.clientY-r.top)/r.height-.5)*6).toFixed(2)+'px');
    },{passive:true});
    hero.addEventListener('pointerleave',reset);
    motion.addEventListener?.('change',reset);
  }
  document.querySelectorAll('.noir-svc-summary').forEach(summary=>{
    summary.addEventListener('click',event=>{
      if(event.target.closest('a,button,input,select,textarea'))return;
      summary.closest('.svc-card')?.querySelector('.svc-open-booking')?.click();
    });
  });
})();
