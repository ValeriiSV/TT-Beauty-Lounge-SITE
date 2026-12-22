"use strict";
const API='https://azfacbrdujwadnsoasnz.supabase.co/rest/v1/rpc/';
const KEY='sb_publishable_AwJd2SUhBwiL3OMaGGhkQw_j2kycR6X';
const headers={apikey:KEY,'Content-Type':'application/json'};
const HOME='https://ttbeautylounge.pages.dev/';
const TELEGRAM_USER='tataru_tatiana';
const $=(x)=>document.getElementById(x);
const stage=$('stage'), actions=$('actions'), rail=$('rail');
const pane=document.createElement('section');
pane.className='pane';
stage.replaceChildren(pane);
const services=[
 ['Tunsori dame','Tunsoare adaptată formei feței și stilului tău.','200–500','1 h','tunsori-dame'],
 ['Breton','Corectare sau realizare.','50','10 min','breton'],
 ['Tunsori bărbați (barbă)','Tunsoare și aranjarea bărbii.','150–250','30 min','tunsori-barbati-barba'],
 ['Vopsiri în tehnică','Balayage, AirTouch, șuvițe.','2 500–5 000','5 h','vopsiri-tehnica','vopsit-2'],
 ['Vopsire într-o nuanță / tonarea părului','Culoare uniformă și luciu.','450–1 500','1 h 30 min','vopsire-tonare','vopsit-1'],
 ['Coafuri de seară','Pentru evenimente și ocazii speciale.','1 000–2 000','1 h 30 min','coafuri-seara','coafura-eveniment-1'],
 ['Bucle pe ondulator','Bucle definite și styling.','450–800','1 h','bucle-ondulator','styling-1'],
 ['Coafuri de mireasă','Coafură adaptată ținutei și evenimentului.','2 000–2 500','2 h','coafuri-mireasa'],
 ['Make-Up de seară','Machiaj de seară.','600–900','1 h','makeup-seara'],
 ['Make-Up mireasă','Machiaj de mireasă.','1 500','1 h','makeup-mireasa']
 ];
const tz=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Chisinau',year:'numeric',month:'2-digit',day:'2-digit'});
const parts=Object.fromEntries(tz.formatToParts(new Date()).map(x=>[x.type,x.value]));
const base=new Date(parts.year+'-'+parts.month+'-'+parts.day+'T12:00:00Z');
const at=offset=>new Date(base.getTime()+offset*86400000);
const fmt=(date,options)=>new Intl.DateTimeFormat('ro-MD',{timeZone:'UTC',...options}).format(date);
const fullDate=x=>dateKey(x).split('-').reverse().join('.');
let state=initial();
let slotRequest, foldGhost;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const shouldAnimate=()=>!reduceMotion.matches;
function initial(){return {step:1,service:null,week:0,day:0,time:null,name:'',phone:'',consent:false,slots:[],slotStatus:'idle',sending:false,slotNotice:'',telegramDraft:''};}
const dateKey=offset=>at(offset).toISOString().slice(0,10);
async function available(direction='',animateDates=false){
 slotRequest?.abort();
 const controller=new AbortController(); slotRequest=controller;
 const service=services[state.service][0],day=state.day;
 state.slotStatus='loading';state.slots=[];
 render(Boolean(direction),direction,animateDates||Boolean(direction));
 try{
  const r=await fetch(API+'available_appointment_slots',{method:'POST',headers,body:JSON.stringify({p_date:dateKey(day),p_service:service}),signal:controller.signal});
  if(!r.ok)throw Error('availability');
  const data=await r.json();if(!Array.isArray(data))throw Error('availability');
  if(slotRequest!==controller||state.step!==3||controller.signal.aborted)return;
  state.slots=[...new Set(data.map(x=>String(x.slot_time??'').slice(0,5)).filter(t=>/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)))].sort();
  if(!state.slots.includes(state.time))state.time=null;
  state.slotStatus='ready';
 }catch{if(slotRequest!==controller||controller.signal.aborted||state.step!==3)return;state.slotStatus='error';state.time=null;}
 renderSlots();
 updateCta();
}

const mini=()=>'<div class="mini"><img src="https://ttbeautylounge.pages.dev/images/tataru-tatiana.jpeg" alt=""><div><span>STILISTĂ</span><strong>Tatiana Tataru</strong></div></div>';
const money=s=>s[2]+' MDL';
function makeTelegramDraft(payload,service,day){
 const date=fullDate(day);
 const clean=value=>String(value).replace(/[\r\n\t]+/g,' ').trim();
 return [
  'Bună, Tatiana! Am trimis o cerere de programare prin TT Beauty Lounge Studio.',
  '',
  'Nume: '+clean(payload.p_name),
  'Telefon: '+payload.p_phone,
  'Stilistă: Tatiana Tataru',
  'Serviciu: '+service[0],
  'Data: '+date,
  'Ora: '+payload.p_time+' (Chișinău)',
  'Durată: '+service[3],
  'Preț orientativ: '+money(service),
  '',
  'Te rog să-mi confirmi dacă programarea este disponibilă. Mulțumesc!'
 ].join('\n');
}
function telegramAppLink(){
 return 'tg://resolve?'+new URLSearchParams({domain:TELEGRAM_USER,text:state.telegramDraft}).toString().replace(/\+/g,'%20');
}
function openTelegram(){
 if(!state.telegramDraft)return;
 try{window.location.assign(telegramAppLink());}catch{/* The success page keeps the manual options available. */}
}
function receipt(){
 const s=services[state.service];return '<div class="receipt"><div class="eyebrow">TT BEAUTY LOUNGE</div><h2>'+state.time+'</h2><dl><div><dt>Data</dt><dd>'+fullDate(state.day)+'</dd></div><div><dt>Stilistă</dt><dd>Tatiana Tataru</dd></div><div><dt>Serviciu</dt><dd>'+s[0]+'</dd></div><div><dt>Durată</dt><dd>'+s[3]+'</dd></div><div><dt>Preț orientativ</dt><dd>'+money(s)+'</dd></div></dl></div>';
}
function reset(){slotRequest?.abort();state=initial();render(true,'backward');}
function go(step){
 if(state.sending||step===state.step)return;
 const direction=step===5?'complete':step>state.step?'forward':'backward';
 if(step!==3)slotRequest?.abort();
 state.step=step;
 if(step===3){void available(direction);return;}
 render(true,direction);
}
function prepareFold(direction){
 if(!direction)return;
 foldGhost?.remove();
 foldGhost=null;
 pane.removeAttribute('data-motion');
 if(!shouldAnimate()||direction==='complete'||!pane.childElementCount)return;
 const ghost=pane.cloneNode(true);
 ghost.className='fold-ghost';
 ghost.dataset.fold=direction;
 ghost.setAttribute('aria-hidden','true');
 ghost.inert=true;
 // The old face is decorative. Never duplicate control IDs, video sources or draft data.
 ghost.querySelectorAll('video,textarea').forEach(el=>el.remove());
 ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
 ghost.querySelectorAll('input').forEach(el=>{el.value='';el.checked=false;});
 ghost.querySelectorAll('a').forEach(el=>el.removeAttribute('href'));
 ghost.querySelectorAll('form, label').forEach(el=>{el.removeAttribute('action');el.removeAttribute('for');});
 ghost.style.left=pane.offsetLeft+'px';
 ghost.style.top=pane.offsetTop+'px';
 ghost.style.width=pane.offsetWidth+'px';
 ghost.style.height=pane.offsetHeight+'px';
 stage.append(ghost);
 foldGhost=ghost;
 const clear=()=>{ghost.remove();if(foldGhost===ghost)foldGhost=null;};
 ghost.addEventListener('animationend',clear,{once:true});
 setTimeout(clear,560);
}
function animateStep(direction){
 if(!direction||!shouldAnimate())return;
 void pane.offsetWidth;
 pane.dataset.motion=direction;
}
function animateSlices(selector,kind,stagger=0){
 if(!shouldAnimate())return;
 const steps=Array.from(pane.querySelectorAll(selector));
 steps.forEach((el,index)=>{
  el.removeAttribute('data-slice');
  el.style.setProperty('--slice-delay',Math.min(index,9)*stagger+'ms');
 });
 if(!steps.length)return;
 void pane.offsetWidth;
 steps.forEach(el=>el.dataset.slice=kind);
}
function renderSlots(){
 const target=pane.querySelector('#slotContent');
 if(!target)return;
 let markup=state.slotNotice?'<p class="notice" role="status">'+state.slotNotice+'</p>':'';
 const times=state.slots;
 for(const group of ['Dimineață','După-amiază']){
  const entries=times.filter(t=>group==='Dimineață'?t<'12:00':t>='12:00');
  if(entries.length)markup+='<div class="slot-group"><div class="eyebrow">'+group+'</div><div class="times">'+entries.map(t=>'<button type="button" class="time-btn" data-time="'+t+'" aria-pressed="'+(t===state.time)+'">'+t+'</button>').join('')+'</div></div>';
 }
 if(state.slotStatus==='loading')markup+='<p class="notice" role="status">Verificăm orele disponibile…</p>';
 if(state.slotStatus==='error')markup+='<p class="notice" role="status">Nu putem încărca orele momentan.</p><button id="retry" type="button" class="secondary">Încearcă din nou</button>';
 if(state.slotStatus==='ready'&&!times.length)markup+='<p class="notice" role="status">Nu sunt ore disponibile în ziua aleasă. Încearcă altă dată.</p>';
 target.innerHTML=markup;
 const buttons=Array.from(target.querySelectorAll('[data-time]'));
 for(const button of buttons)button.onclick=()=>{
  state.time=button.dataset.time;
  state.slotNotice='';
  target.querySelector('[role="status"]')?.remove();
  for(const hour of buttons)hour.setAttribute('aria-pressed',String(hour===button));
  animateSlices('.time-btn[aria-pressed="true"]','picked');
  updateCta();
 };
 target.querySelector('#retry')?.addEventListener('click',()=>available());
 if(state.slotStatus==='ready')animateSlices('#slotContent .time-btn','hour',23);
}
function cta(current){
 const summary=state.service===null?'':money(services[state.service]);
 if(current===1)return '<button type="button" class="sticky-btn" id="next">Alege-o pe Tatiana <span>01 / 04</span></button><p class="footnote">Programare fără cont</p>';
 if(current===2)return '<button type="button" class="sticky-btn" id="next" '+(state.service===null?'disabled':'')+'>Continuă <span>'+summary+'</span></button>';
 if(current===3)return '<button type="button" class="sticky-btn" id="next" '+(!state.time||state.slotStatus!=='ready'?'disabled':'')+'>Continuă <span>'+((state.slotStatus==='ready'&&state.time)||'Alege o oră')+'</span></button>';
 if(current===4)return '<button class="sticky-btn" type="submit" form="details" '+(state.sending?'disabled':'')+'>'+(state.sending?'Se salvează…':'Confirmă și deschide Telegram')+' <span>04 / 04</span></button>';
 return '<button type="button" class="sticky-btn" id="next">Începe din nou</button>';
}
function updateCta(){
 actions.innerHTML=cta(state.step);
 $('next')?.addEventListener('click',()=>state.step===5?reset():go(state.step+1));
}
function render(move=false,direction='',animateDates=false){
 prepareFold(direction);
 const n=state.step;
 rail.hidden=n===5;
 const progressText='PASUL '+Math.min(n,4)+' / 4';
 if($('stepLabel').textContent!==progressText)$('stepLabel').textContent=progressText;
 $('back').disabled=n===1||state.sending;
 Array.from($('segments').children).forEach((e,i)=>e.className=i+1===n?'current':i+1<n?'past':'');
 let markup='';
 if(n===1)markup='<div class="welcome"><div class="eyebrow">BINE AI VENIT</div><h1 tabindex="-1">O programare pentru tine.</h1><p class="dim">Selectează stilista, apoi serviciul și ora dorită.</p><div class="stylist-select"><img src="/images/tataru-tatiana.jpeg" width="76" height="76" alt=""><div class="stylist-info"><span class="eyebrow">STILISTA TA</span><h2>Tatiana Tataru</h2><p>Culoare, tunsori și styling</p></div><span class="stylist-check" aria-label="Selectată">✓</span></div><div class="booking-guide"><div><span>01</span><strong>Alege serviciul</strong></div><div><span>02</span><strong>Alege data și ora</strong></div><div><span>03</span><strong>Trimite cererea</strong></div></div><p class="welcome-note">Programarea se confirmă de salon.</p></div>';
 if(n===2)markup=mini()+'<div class="eyebrow">SERVICII STUDIO</div><h1 tabindex="-1">Alege serviciul.</h1><p class="dim">Deschide un card pentru a vedea detaliile.</p><div class="services">'+services.map((s,i)=>'<div class="service '+(state.service===i?'selected':'')+'"><button type="button" class="service-btn" data-service="'+i+'" aria-expanded="'+(state.service===i)+'"><i class="radio" aria-hidden="true"></i><span><strong>'+s[0]+'</strong><small>'+s[1]+'</small></span><span class="price">'+money(s)+'<small>'+s[3]+'</small></span></button>'+(state.service===i?'<div class="media"><img src="https://ttbeautylounge.pages.dev/images/service-'+s[4]+'.jpg" alt="">'+(s[5]?'<button type="button" id="play">▶ Vezi lucrarea</button>':'')+'</div>':'')+'</div>').join('')+'</div>';
 if(n===3){
  markup=mini()+'<div class="eyebrow">CALENDAR STUDIO</div><h1 tabindex="-1">Când vii?</h1><p class="notice">Alege o zi și o oră din agenda salonului.</p><div class="week"><button type="button" data-week="-1" aria-label="Săptămâna anterioară" '+(state.week===0?'disabled':'')+'>‹</button><strong>'+fmt(at(state.week*7),{month:'long',year:'numeric'})+'</strong><button type="button" data-week="1" aria-label="Săptămâna următoare" '+(state.week===25?'disabled':'')+'>›</button></div><div class="days">'+Array.from({length:7},(_,i)=>{const x=state.week*7+i;return '<button type="button" class="date-btn" data-day="'+x+'" aria-label="'+fullDate(x)+'" aria-pressed="'+(x===state.day)+'" '+(x>180?'disabled':'')+'><small>'+fmt(at(x),{weekday:'short'}).replace('.','')+'</small><strong>'+at(x).getUTCDate()+'</strong></button>';}).join('')+'</div>';
  markup+='<p class="selected-date">Data aleasă: <strong>'+fullDate(state.day)+'</strong></p><div id="slotContent"></div>';
 }
 if(n===4){
  markup='<div class="eyebrow">ULTIMUL PAS</div><h1 tabindex="-1">Verifică programarea.</h1>'+receipt()+'<form id="details" class="form"><p class="notice">Salvezi cererea și deschizi conversația cu Tatiana în Telegram, cu numele, telefonul și detaliile completate. Verifici mesajul și apeși Trimite în Telegram. Programarea se confirmă de salon.</p><label>Nume complet<input id="guestName" type="text" minlength="2" maxlength="100" autocomplete="name" placeholder="Numele tău" required></label><label>Telefon<input id="guestPhone" type="tel" minlength="8" maxlength="30" inputmode="tel" autocomplete="tel" placeholder="06XX XXX XX" required></label><label class="consent"><input type="checkbox" id="consent" required><span>Sunt de acord cu prelucrarea datelor pentru programare și confirmare. <a href="'+HOME+'politica-confidentialitate.html" target="_blank" rel="noopener">Politica de confidențialitate</a>.</span></label><p id="result" class="notice" role="status" tabindex="-1"></p></form>';
 }
 if(n===5)markup='<div class="success"><div class="check" aria-hidden="true">✓</div><div class="eyebrow">ÎN AȘTEPTAREA CONFIRMĂRII</div><h1 tabindex="-1">Cerere trimisă!</h1><p class="dim">Cererea a ajuns la salon. Mesajul pentru Tatiana este pregătit, dar nu pleacă până nu apeși Trimite în Telegram.</p>'+receipt()+'<a id="openTelegram" class="sticky-btn telegram-cta">Deschide Telegram <span>@tataru_tatiana</span></a><button type="button" class="secondary" id="copyDraft">Copiază mesajul</button><a class="secondary telegram-web" href="https://t.me/tataru_tatiana" target="_blank" rel="noopener noreferrer">Deschide conversația în browser</a><textarea id="draftFallback" aria-label="Mesaj pregătit pentru copiere" readonly hidden></textarea><p class="notice" id="draftStatus" role="status"></p></div>';
 pane.innerHTML=markup;
 animateStep(direction);
 if(n===3){
  if(animateDates)animateSlices('.days .date-btn:not(:disabled)','day',20);
  renderSlots();
 }
 updateCta();
 pane.querySelectorAll('[data-service]').forEach(button=>button.onclick=()=>{
  const selected=Number(button.dataset.service);if(state.service!==selected){state.service=selected;state.time=null;}
  render();const focus=pane.querySelector('[data-service="'+selected+'"]');focus.focus({preventScroll:true});focus.scrollIntoView({block:'nearest'});
 });
 pane.querySelectorAll('[data-week]').forEach(button=>button.onclick=()=>{
  state.week+=Number(button.dataset.week);state.day=state.week*7;state.time=null;state.slotNotice='';available('',true);
  (pane.querySelector('[data-week="'+button.dataset.week+'"]:not(:disabled)')||pane.querySelector('.date-btn')).focus({preventScroll:true});
 });
 pane.querySelectorAll('[data-day]').forEach(button=>button.onclick=()=>{if(state.day!==Number(button.dataset.day)){state.day=Number(button.dataset.day);state.time=null;state.slotNotice='';available('',true);}else animateSlices('.date-btn[aria-pressed="true"]','picked');pane.querySelector('[data-day="'+state.day+'"]').focus({preventScroll:true});});
 $('play')?.addEventListener('click',()=>{const media=pane.querySelector('.media');const video=document.createElement('video');video.src='https://ttbeautylounge.pages.dev/videos/'+services[state.service][5]+'.mp4';video.setAttribute('playsinline','');video.controls=true;video.muted=true;video.setAttribute('aria-label','Lucrare TT Beauty Lounge');video.addEventListener('error',()=>{media.replaceChildren();const p=document.createElement('p');p.textContent='Clipul nu poate fi redat momentan.';media.append(p);},{once:true});media.replaceChildren(video);video.focus();video.play().catch(()=>{});});
 if(n===5&&state.telegramDraft){
  $('openTelegram').href=telegramAppLink();
  $('copyDraft').addEventListener('click',async ()=>{
   const info=$('draftStatus');
   try{
    await navigator.clipboard.writeText(state.telegramDraft);
    info.textContent='Mesaj copiat. Lipește-l în conversația cu Tatiana.';
   }catch{
    const field=$('draftFallback');field.value=state.telegramDraft;field.hidden=false;field.focus();field.select();
    info.textContent='Selectează și copiază mesajul, apoi lipește-l în conversație.';
   }
  });
 }
 if(n===4){$('guestName').value=state.name;$('guestPhone').value=state.phone;$('consent').checked=state.consent;}
 ['guestName','guestPhone'].forEach((id,i)=>$(id)?.addEventListener('input',e=>{state[i?'phone':'name']=e.target.value;e.target.setCustomValidity('');}));
 $('consent')?.addEventListener('change',e=>{state.consent=e.target.checked;});
 $('details')?.addEventListener('submit',async e=>{
  e.preventDefault();if(state.sending)return;
  const name=$('guestName'),phone=$('guestPhone'),status=$('result'),resultForm=e.currentTarget;
  name.setCustomValidity(name.value.trim().length<2?'Introdu cel puțin două caractere.':'');
  phone.setCustomValidity(!/^[+0-9(). -]+$/.test(phone.value)||!/^\d{8,15}$/.test(phone.value.replace(/\D/g,''))?'Introdu 8–15 cifre.':'');
  if(!resultForm.reportValidity()||!state.time||!state.slots.includes(state.time)||!$('consent').checked)return;
  state.name=name.value.trim();state.phone=phone.value.trim();state.consent=$('consent').checked;
  const payload={p_name:state.name,p_phone:state.phone,p_service:services[state.service][0],p_date:dateKey(state.day),p_time:state.time,p_note:null,p_privacy_consent:true};
  state.sending=true;$('back').disabled=true;resultForm.querySelectorAll('input').forEach(i=>i.disabled=true);
  updateCta();status.textContent='Se trimite…';
  try{
   const response=await fetch(API+'create_guest_appointment',{method:'POST',headers,body:JSON.stringify(payload)});
   const json=await response.json().catch(()=>null);
   if(!response.ok||json?.ok!==true){
    const code=String(json?.message??'');
    if(/slot_unavailable|invalid_slot|invalid_datetime/.test(code)){
     state.time=null;state.sending=false;state.slotNotice='Ora aleasă nu mai este disponibilă. Alege o altă oră.';go(3);return;
    }
    if(code.includes('guest_rate_limit'))throw Error('Momentan sunt prea multe cereri. Încearcă mai târziu sau sună la salon.');
    if(code.includes('invalid_guest_details'))throw Error('Verifică numele și numărul de telefon.');
    throw Error('Cererea nu a putut fi trimisă. Încearcă din nou.');
   }
   state.telegramDraft=makeTelegramDraft(payload,services[state.service],state.day);
   state.name='';state.phone='';state.consent=false;state.sending=false;go(5);openTelegram();
  }catch(err){
   status.textContent=err instanceof TypeError?'Nu am putut verifica dacă cererea a fost primită. Contactează salonul înainte de a retrimite.':err.message;
   status.focus({preventScroll:true});
  }finally{
   state.sending=false;
   if(state.step===4){$('back').disabled=false;resultForm.querySelectorAll('input').forEach(i=>i.disabled=false);updateCta();}
  }
 });
 if(move){window.scrollTo(0,0);pane.querySelector('h1')?.focus({preventScroll:true});}
}
$('back').addEventListener('click',()=>{if(state.step>1&&state.step<5)go(state.step-1);});
render();
