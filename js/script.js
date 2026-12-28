if(!document.querySelector('link[data-tt-glass]')){const glass=document.createElement('link');glass.rel='stylesheet';glass.href='css/glass.css?v=1';glass.dataset.ttGlass='1';document.head.appendChild(glass)}
const SUPABASE_URL = 'https://azfacbrdujwadnsoasnz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_AwJd2SUhBwiL3OMaGGhkQw_j2kycR6X';
const TELEGRAM_BOT = 'TTbeautylounge_bot';

function escapeHtml(v) { return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }

async function loadApprovedReviews() {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/reviews?select=name,rating,message&status=eq.approved&order=created_at.desc`, {
    headers: { apikey: SUPABASE_KEY }
  });
  if (!response.ok) throw new Error('Nu au putut fi încărcate recenziile.');
  const reviews = await response.json();
  if (!reviews.length) return;
  document.getElementById('reviewsList').innerHTML = reviews.map(review => `
    <div class="review-card">
      <div class="stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</div>
      <p>„${escapeHtml(review.message)}”</p>
      <div class="who">${escapeHtml(review.name)}</div>
    </div>
  `).join('');
}

loadApprovedReviews().catch(() => {});

const bookingService = document.getElementById('bkService');
const bookingDate = document.getElementById('bkDate');
const bookingTime = document.getElementById('bkTime');
const availabilityMessage = document.getElementById('bkAvailability');
const bookingToday = new Date();
const bookingLastDay = new Date(bookingToday);
bookingLastDay.setDate(bookingLastDay.getDate() + 180);
const salonDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Chisinau', year: 'numeric', month: '2-digit', day: '2-digit' });
const localBookingDate = date => {
  const parts = Object.fromEntries(salonDate.formatToParts(date).map(({type, value}) => [type, value]));
  return [parts.year, parts.month, parts.day].join('-');
};
bookingDate.min = localBookingDate(bookingToday);
bookingDate.max = localBookingDate(bookingLastDay);
let slotRequest = 0;

async function fetchAvailableSlots(service, date, signal) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/available_appointment_slots`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_date: date, p_service: service }),
    signal
  });
  if (!response.ok) throw new Error('Orele libere nu au putut fi încărcate.');
  const slots = await response.json();
  if (!Array.isArray(slots)) throw new Error('Orele libere nu au putut fi încărcate.');
  return slots;
}

async function loadAvailableSlots() {
  const request = ++slotRequest;
  const service = bookingService.value;
  const date = bookingDate.value;
  bookingTime.disabled = true;
  bookingTime.innerHTML = '<option value="">Alege mai întâi serviciul și data</option>';
  availabilityMessage.textContent = '';
  if (!service || !date) return;

  availabilityMessage.textContent = 'Verificăm orele disponibile...';
  try {
    const slots = await fetchAvailableSlots(service, date);
    if (request !== slotRequest) return;
    if (!slots.length) {
      bookingTime.innerHTML = '<option value="">Nu există ore libere în această zi</option>';
      availabilityMessage.textContent = 'Nu există suficient timp liber pentru această procedură. Alege altă zi.';
      return 'empty';
    }
    bookingTime.innerHTML = `<option value="">Alege ora</option>${slots.map(slot => `<option value="${escapeHtml(String(slot.slot_time).slice(0, 5))}">${escapeHtml(slot.label)}</option>`).join('')}`;
    bookingTime.disabled = false;
    const duration = bookingService.selectedOptions[0]?.dataset.duration;
    availabilityMessage.textContent = `${slots.length} ore disponibile${duration ? ` · durata procedurii: ${Math.floor(duration / 60) ? `${Math.floor(duration / 60)} h ` : ''}${duration % 60 ? `${duration % 60} min` : ''}` : ''}`;
  } catch (error) {
    if (request !== slotRequest) return;
    bookingTime.innerHTML = '<option value="">Orele nu sunt disponibile momentan</option>';
    availabilityMessage.textContent = error.message;
    return 'error';
  }
}

bookingService.addEventListener('change', loadAvailableSlots);
bookingDate.addEventListener('change', loadAvailableSlots);

async function uploadBookingPhoto(file, bookingCode) {
  if (!window.ttClientToken || !window.ttClientUser?.id) throw new Error('Autentifică-te înainte de programare.');
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Alege o fotografie JPG, PNG sau WebP.');
  if (file.size > 8 * 1024 * 1024) throw new Error('Fotografia este prea mare. Dimensiunea maximă este 8 MB.');
  const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${window.ttClientUser.id}/${bookingCode}.${extension}`;
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/booking-photos/${path}`, {
    method: 'POST',
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${window.ttClientToken}`, 'Content-Type': file.type, 'x-upsert': 'false' },
    body: file
  });
  if (!response.ok) throw new Error('Fotografia nu a putut fi încărcată. Încearcă din nou.');
  return path;
}

// star picker for reviews
  let rating = 0;
  const starBtns = document.querySelectorAll('#starPicker button');
  starBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      rating = parseInt(btn.dataset.v, 10);
      document.getElementById('rvRating').value = rating;
      starBtns.forEach(b => b.classList.toggle('active', parseInt(b.dataset.v,10) <= rating));
    });
  });

  document.getElementById('reviewForm').addEventListener('submit', function(e){
    e.preventDefault();
    const msg = document.getElementById('rvMsg');
    if(!rating){
      msg.textContent = 'Te rugăm să alegi o notă (stele) înainte de a trimite.';
      return;
    }
    const form = this;
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'Se trimite...';
    if (form.querySelector('[name="bot-field"]').value) { button.disabled=false; button.textContent='Trimite recenzia'; return; }
    fetch(`${SUPABASE_URL}/rest/v1/reviews`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({
        name: document.getElementById('rvName').value.trim(),
        rating,
        message: document.getElementById('rvText').value.trim()
      })
    })
      .then(response => {
        if (!response.ok) throw new Error('Recenzia nu a putut fi trimisă.');
        msg.textContent = 'Mulțumim! Recenzia a fost trimisă spre aprobare.';
        form.reset();
        rating = 0;
        starBtns.forEach(b => b.classList.remove('active'));
      })
      .catch(() => {
        msg.textContent = 'Nu am putut trimite recenzia. Încearcă din nou.';
      })
      .finally(() => {
        button.disabled = false;
        button.textContent = 'Trimite recenzia';
      });
  });

const bookingForm = document.getElementById('bookingForm');
bookingForm.addEventListener('submit', async function (event) {
  event.preventDefault();
  const button = this.querySelector('button[type="submit"]');
  if (button.disabled) return;
  const success = document.getElementById('bkSuccess');
  const translate = text => window.siteT?.(text) || text;
  const showStatus = text => { success.textContent = translate(text); success.classList.add('show'); };
  const name = document.getElementById('bkName').value.trim();
  const phone = document.getElementById('bkPhone').value.trim();
  const service = bookingService.value;
  const date = bookingDate.value;
  const time = bookingTime.value;
  const note = document.getElementById('bkNote').value.trim();
  const consent = document.getElementById('bkPrivacy').checked;
  const session = window.ttClientUser?.id && window.ttClientToken;
  if (!date || !service || !time || bookingTime.disabled) return showStatus('Alege o dată și o oră disponibile.');
  if (!consent) return showStatus('Bifează acordul înainte de a trimite cererea.');
  const digits = phone.replace(/[^0-9]/g, '');
  if (name.length < 2 || !/^[+0-9() .-]+$/.test(phone) || digits.length < 8 || digits.length > 15) {
    return showStatus('Verifică numele și numărul de telefon.');
  }
  button.disabled = true;
  success.classList.remove('show');
  success.textContent = '';
  const values = { p_name: name, p_phone: phone, p_service: service, p_date: date, p_time: time, p_note: note || null };
  let bookingCode;
  try {
    let endpoint = 'create_guest_appointment';
    const headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
    if (session) {
      bookingCode = crypto.randomUUID().replace(/-/g, '').slice(0, 24);
      button.textContent = window.siteLanguage?.() === 'ru' ? 'Загружаем фото...' : 'Se încarcă fotografia...';
      values.p_hair_photo_path = await uploadBookingPhoto(document.getElementById('bkHairPhoto').files[0], bookingCode);
      values.p_hair_length = document.getElementById('bkHairLength').value;
      values.p_booking_code = bookingCode;
      headers.Authorization = 'Bearer ' + session;
      endpoint = 'create_appointment_with_photo';
    } else {
      values.p_privacy_consent = consent;
    }
    button.textContent = translate('Se trimite...');
    const response = await fetch(SUPABASE_URL + '/rest/v1/rpc/' + endpoint, { method: 'POST', headers, body: JSON.stringify(values) });
    const booking = await response.json().catch(() => ({}));
    if (!response.ok || booking.ok !== true) {
      const code = String(booking.message || '');
      const messages = {
        slot_unavailable: 'Ora aleasă tocmai a fost ocupată. Selectează altă oră.',
        invalid_guest_details: 'Verifică numele și numărul de telefon.',
        invalid_datetime: 'Alege o dată și o oră disponibile.',
        invalid_slot: 'Alege o dată și o oră disponibile.',
        guest_rate_limit: 'Momentan sunt prea multe cereri. Încearcă mai târziu sau sună la salon.',
        consent_required: 'Bifează acordul înainte de a trimite cererea.'
      };
      const key = Object.keys(messages).find(k => code.includes(k));
      throw new Error(key ? messages[key] : 'Programarea nu a putut fi trimisă.');
    }
    if (!session) {
      showStatus('Cererea a fost trimisă. Salonul te va contacta la numărul indicat pentru confirmare.');
    } else if (booking.notification_channel === 'telegram') {
      const telegramUrl = 'https://t.me/' + TELEGRAM_BOT + '?start=' + encodeURIComponent(bookingCode);
      success.innerHTML = window.siteLanguage?.() === 'ru'
        ? 'Заявка отправлена. <a href="' + telegramUrl + '" rel="noopener">Откройте Telegram</a> и нажмите Start, чтобы получать уведомления.'
        : 'Cererea a fost trimisă. <a href="' + telegramUrl + '" rel="noopener">Deschide Telegram</a> și apasă Start pentru a primi notificările.';
      success.classList.add('show');
      setTimeout(() => { window.location.href = telegramUrl; }, 900);
    } else {
      success.textContent = window.siteLanguage?.() === 'ru'
        ? 'Заявка отправлена прямо в панель администратора. Подтверждение придёт на ваш email.'
        : 'Cererea a ajuns direct în panoul administratorului. Confirmarea va veni pe email.';
      success.classList.add('show');
    }
    if (session && window.ttClientToken === session) window.ttReloadClientBookings?.().catch(() => {});
    this.reset();
    if (session && window.ttClientToken === session) {
      document.getElementById('bkName').value = window.ttClientUser?.user_metadata?.name || name;
      document.getElementById('bkPhone').value = window.ttClientUser?.user_metadata?.phone || phone;
    }
    loadAvailableSlots();
  } catch (error) {
    showStatus(error instanceof TypeError ? 'Programarea nu a putut fi trimisă.' : error.message);
    if (/Ora aleasă|Alege o dată/.test(error.message)) loadAvailableSlots();
  } finally {
    button.disabled = false;
    button.textContent = translate('Trimite cererea');
  }
});

// TT Beauty WOW Suite loader
if(!document.querySelector('link[data-tt-wow]')){const w=document.createElement('link');w.rel='stylesheet';w.href='css/wow-suite.css?v=1';w.dataset.ttWow='1';document.head.appendChild(w)}
if(!document.querySelector('script[data-tt-wow]')){const s=document.createElement('script');s.src='js/wow-suite.js?v=3';s.defer=true;s.dataset.ttWow='1';document.body.appendChild(s)}
