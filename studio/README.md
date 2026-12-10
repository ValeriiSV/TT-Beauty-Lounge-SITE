# TT Beauty Lounge · Programări Studio

Pagină statică de sine stătătoare, montată de Cloudflare Pages la `/studio/`.
Pagina principală oferă un link opțional; formularul clasic rămâne în site.

- Folosește aceleași funcții publice de disponibilitate și cereri fără cont ca formularul clasic. Nu scrie direct în tabele și nu schimbă agenda, accesul sau panoul.
- O cerere acceptată este în așteptarea confirmării din partea salonului. După salvare deschide conversația Telegram cu @tataru_tatiana și pregătește mesajul; clientul îl trimite manual. Dacă aplicația nu se deschide, clientul poate copia mesajul și folosi linkul web. Datele din mesaj nu sunt incluse în URL-ul web; linkul nativ este folosit doar pentru deschiderea aplicației.
- Designul folosește imaginile și clipurile deja publicate cu site-ul.
- Verificare: `node --check studio.js`, apoi deschide pagina și verifică orele și sumarul fără a trimite o programare de test în producție.
