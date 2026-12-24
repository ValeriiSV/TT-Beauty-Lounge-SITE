(() => {
  const hero = document.querySelector('.signature-editorial .hero-visual');
  const button = hero?.querySelector('.signature-video-toggle');
  const films = Array.from(hero?.querySelectorAll('video.signature-motion') || []);
  if (!button || !films.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = navigator.connection?.saveData === true;
  let allowed = !reduced.matches && !saveData;
  let visible = false, attempted = false, serial = 0;
  const active = () => films.some(film => !film.paused && !film.ended);
  function reflect() {
    const playing = active();
    const ru = document.documentElement.lang === 'ru';
    const label = playing
      ? (ru ? 'Приостановить видео портфолио' : 'Oprește videourile din portofoliu')
      : (ru ? 'Воспроизвести видео портфолио' : 'Pornește videourile din portofoliu');
    button.classList.toggle('is-playing', playing);
    button.title = label;
    button.setAttribute('aria-label', label);
  }
  function pause() {
    serial++;
    for (const film of films) film.pause();
    reflect();
  }
  async function play() {
    if (!allowed || !visible || document.hidden) return;
    const id = ++serial;
    attempted = true;
    const results = await Promise.allSettled(films.map(film => {
      if (!film.getAttribute('src')) film.src = film.dataset.src;
      film.muted = true;
      return film.play();
    }));
    if (id !== serial) return;
    if (results.every(r => r.status === 'rejected')) allowed = false;
    reflect();
  }
  function reconcile() {
    if (!allowed || !visible || document.hidden) pause();
    else play();
  }
  for (const film of films) {
    film.addEventListener('playing', () => { film.classList.add('is-ready'); reflect(); });
    film.addEventListener('pause', reflect);
    film.addEventListener('error', () => { film.classList.remove('is-ready'); reflect(); });
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    if (active() || (allowed && attempted)) { allowed = false; pause(); }
    else { allowed = true; attempted = false; reconcile(); }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .15;
      reconcile();
    }, {threshold:[0,.15]}).observe(hero);
  } else { visible = true; reconcile(); }
  document.addEventListener('visibilitychange', reconcile);
  reduced.addEventListener?.('change', event => {
    if (event.matches) { allowed = false; pause(); }
  });
  new MutationObserver(reflect).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  reflect();
})();
