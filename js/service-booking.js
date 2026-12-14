(() => {
  const form = document.getElementById('bookingForm');
  const cards = document.querySelectorAll('#servicii [data-book-service]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = null;
  let handoffVersion = 0;

  const dayAfter = (iso, days) => {
    const day = new Date(iso + 'T12:00:00Z');
    day.setUTCDate(day.getUTCDate() + days);
    return day.toISOString().slice(0, 10);
  };
  const timeValue = value => String(value || '').slice(0, 5);
  const show = (element, block = 'nearest') => {
    element.scrollIntoView({block, behavior: motion.matches ? 'instant' : 'smooth'});
  };

  function close(state) {
    if (!state) return;
    handoffVersion++;
    state.request?.abort();
    state.panel.hidden = true;
    state.card.classList.remove('svc-booking-open');
    state.toggle.setAttribute('aria-expanded', 'false');
    state.caption.textContent = 'Vezi orele disponibile';
    if (current === state) current = null;
  }

  async function load(state, autoNext = false) {
    handoffVersion++;
    state.request?.abort();
    const controller = new AbortController();
    state.request = controller;
    state.retry.hidden = true;
    state.slots.replaceChildren();
    const requestedDate = state.date.value;
    if (!requestedDate || !state.date.checkValidity()) {
      state.panel.removeAttribute('aria-busy');
      state.status.textContent = 'Alege ziua';
      return;
    }
    state.status.textContent = 'Verificăm orele disponibile...';
    state.panel.setAttribute('aria-busy', 'true');
    try {
      let date = requestedDate;
      let result = await fetchAvailableSlots(state.service, date, controller.signal);
      for (let i = 0; autoNext && !result.length && i < 3 && !controller.signal.aborted; i++) {
        const next = dayAfter(date, 1);
        if (next > state.date.max) break;
        date = next;
        result = await fetchAvailableSlots(state.service, date, controller.signal);
      }
      if (controller.signal.aborted || state.request !== controller) return;
      if (!result.length) {
        state.status.textContent = 'Nu există ore libere în această zi';
        return;
      }
      ttBookingDate.set(state.date, date);
      state.status.textContent = date === requestedDate
        ? 'Alege o oră ca să continui programarea.'
        : 'Prima zi cu ore libere.';
      for (const slot of result) {
        const time = timeValue(slot.slot_time);
        if (!/^\d{2}:\d{2}$/.test(time)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'svc-slot';
        button.textContent = time;
        if (slot.label) button.setAttribute('aria-label', String(slot.label));
        button.addEventListener('click', () => selectSlot(state, date, time));
        state.slots.append(button);
      }
    } catch (error) {
      if (controller.signal.aborted || state.request !== controller) return;
      state.status.textContent = 'Orele libere nu au putut fi încărcate.';
      state.retry.hidden = false;
    } finally {
      if (state.request === controller) state.panel.removeAttribute('aria-busy');
    }
  }

  async function selectSlot(state, date, time) {
    const version = ++handoffVersion;
    const buttons = Array.from(state.slots.querySelectorAll('button'));
    buttons.forEach(button => { button.disabled = true; });
    state.status.textContent = 'Verificăm orele disponibile...';
    bookingService.value = state.service;
    ttBookingDate.set(bookingDate, date);
    try {
      const result = await loadAvailableSlots();
      if (version !== handoffVersion || current !== state
          || bookingService.value !== state.service || bookingDate.value !== date) return;
      if (bookingTime.disabled) {
        state.status.textContent = result === 'empty'
          ? 'Ora aleasă nu mai este disponibilă. Alege alta.'
          : 'Orele libere nu au putut fi încărcate.';
        if (result === 'empty') state.slots.replaceChildren();
        state.retry.hidden = false;
        state.retry.focus({preventScroll:true});
        return;
      }
      bookingTime.value = time;
      if (!bookingTime.value) {
        const selected = buttons.find(button => button.textContent === time);
        selected?.remove();
        state.status.textContent = 'Ora aleasă nu mai este disponibilă. Alege alta.';
        state.retry.hidden = false;
        state.retry.focus({preventScroll:true});
        return;
      }
      // This does not submit or hold a booking; the user still sends the main form.
      state.status.textContent = 'Alege o oră ca să continui programarea.';
      history.replaceState(history.state, '', '#programare');
      show(form, 'start');
      document.getElementById('bkName').focus({preventScroll:true});
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  cards.forEach((card, index) => {
    const service = card.dataset.bookService;
    if (!Array.from(bookingService.options).some(option => option.value === service)) return;
    const id = 'svc-book-' + (index + 1);
    const heading = card.querySelector('h3');
    heading.id = id + '-title';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'svc-open-booking';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', id);
    toggle.setAttribute('aria-labelledby', id + '-title ' + id + '-caption');
    toggle.innerHTML = '<span>Vezi orele disponibile</span><svg class="svc-book-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const caption = toggle.querySelector('span');
    caption.id = id + '-caption';
    const panel = document.createElement('div');
    panel.id = id;
    panel.className = 'svc-book-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-labelledby', heading.id);
    panel.innerHTML = '<label>Alege ziua</label><input type="date" class="svc-book-date" data-tt-date required><p class="svc-book-status" role="status"></p><div class="svc-slots"></div><button type="button" class="svc-retry" hidden>Încearcă din nou</button>';
    const date = panel.querySelector('input');
    date.id = id + '-date';
    panel.querySelector('label').htmlFor = date.id;
    const state = {service,card,toggle,caption,panel,date,status:panel.querySelector('p'),slots:panel.querySelector('.svc-slots'),retry:panel.querySelector('.svc-retry'),request:null};
    date.addEventListener('change', () => load(state));
    state.retry.addEventListener('click', () => load(state));
    toggle.addEventListener('click', () => {
      if (current === state) { close(state); return; }
      close(current);
      current = state;
      panel.hidden = false;
      card.classList.add('svc-booking-open');
      toggle.setAttribute('aria-expanded','true');
      caption.textContent = 'Ascunde orele disponibile';
      date.min = bookingDate.min;
      date.max = bookingDate.max;
      const initial = !date.value || date.value < date.min;
      if (initial) ttBookingDate.set(date, date.min);
      load(state, initial);
      if (date.getBoundingClientRect().bottom > innerHeight - 24) show(date.closest(".tt-date-field") || date);
    });
    panel.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      close(state);
      toggle.focus();
    });
    card.append(toggle,panel);
  });
})();
