/* De Huiskamer: het werkende Discord-venster op de startpagina van gwnlarss.nl/discord. Alles gebeurt in de
   browser, er gaat niets naar de bot. De teksten en regels zijn die van de echte bot. */
(() => {
  const P = '/discord-plaatjes/';
  // wie er in de server zit: [plaatje, kleur, rij in de ledenlijst, status]. Het aantal leden wordt hieruit geteld.
  const LEDEN = {
    daan_plays: ['leeg2.png', '#e0843a', 'eigenaar', 'zit te eten'],
    mirthe: ['leeg4.png', '#8fa1ff', 'online', 'is jarig'], pannenkoek_: ['leeg3.png', '#8fa1ff', 'online', 'speelt Minecraft'], sjoerdje04: ['leeg1.png', '#f47fff', 'online', 'luistert mee'], bibi_k: ['leeg2.png', '#8fa1ff', 'online'], free_nitro_4820: ['leeg3.png', null, 'online'],
    driss070: ['leeg4.png', '#8fa1ff', 'offline'], lotte__: ['leeg1.png', '#8fa1ff', 'offline'], 'tijn.exe': ['leeg3.png', '#8fa1ff', 'offline'], noorr: ['leeg2.png', '#f47fff', 'offline'], kees_bakt: ['leeg4.png', '#8fa1ff', 'offline'], vampiervis: ['leeg1.png', '#8fa1ff', 'offline'],
  };
  const NUMMERS = [['Nachtbus naar huis', 'De Huisband'], ['Zomeravond', 'DJ Pannenkoek'], ['Regen op het dakraam', 'Mirthe B.'], ['Zomeravond (remix)', 'Mirthe B.'], ['Frietje met', 'De Huisband']];
  const INVITE = /(discord\.gg\/|discord(?:app)?\.com\/invite\/)\S+/i;
  const IP = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\b/;
  const COMMANDS = [['/rank', 'Bekijk je level en xp'], ['/leaderboard', 'Top 10 van de berenladder'], ['/play', 'Zet een nummer op'], ['/poll', 'Laat iedereen stemmen'], ['/verjaardag', 'Sla je verjaardag op'], ['/coinflip', 'Gooi een muntje op']];
  const xpVoor = l => 50 * l * l + 50 * l;
  const levelVan = xp => { let l = 0; while (xpVoor(l + 1) <= xp) l++; return l; };

  window.glHuiskamer = ({ el, welkomVoorbeeld }) => {
    const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const leden = Object.keys(LEDEN).length + 2;   // plus jij en de bot
    let naam = 'gast', xp = 60, kanaal = null, bezig = false, inVoice = false, begroet = false, tijden = [], recent = [];
    const stand = [['sjoerdje04', 3940], ['mirthe', 2310], ['bibi_k', 1260], ['noorr', 720], ['pannenkoek_', 340]];
    const KANALEN = {   // [teken, onderwerp, tekst in het invoerveld (leeg = alleen lezen), hoeveel tekens]
      welkom: ['👋', 'zeg even hallo', 'Vul een naam in om binnen te komen', 24],
      rollen: ['🎨', 'kies zelf waar je een ping van krijgt', null],
      hulp: ['🎫', 'vraag of probleem? open een ticket', null],
      kletshol: ['💬', 'doe normaal, de bot leest mee', 'Bericht #kletshol', 200],
      live: ['📣', 'hier zie je het als Daan live gaat', null],
      muziek: ['🎵', 'wat er speelt in de Muziekhoek', null],
      giveaways: ['🎁', 'af en toe valt er wat te winnen', null],
      levels: ['🏆', 'hoe meer je typt, hoe hoger je komt', null],
      logboek: ['🔒', 'alleen staff, hier zie je wat de bot doet', null],
    };
    const img = (f, klas, alt = '') => el('img', { class: klas, src: P + f, alt, draggable: 'false' });
    const opmaak = t => String(t).split(/(@\w+)/g).filter(Boolean).map(d => (d[0] === '@' && d.length > 1 ? el('span', { class: 'at' }, d) : d));
    const alleenEmoji = t => /^(\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+$/u.test(t);

    // ---------- berichten ----------
    const lijst = {}, knop = {}, laatste = {};
    const klok = (terug = 0) => new Date(Date.now() - terug * 60000).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    function plaats(k, wie, inhoud, { tijd = klok(), stil = false } = {}) {
      const vervolg = laatste[k] === wie, bot = wie === 'bot', [plaatje, kleur] = bot ? ['bot.png', '#f2f3f5'] : LEDEN[wie] ?? ['leeg0.png', '#f2f3f5'];
      const kop = el('div', { class: 'wie' }, el('b', {}, bot ? "GwnLarss Studio's" : wie), bot && el('i', {}, 'APP'), el('time', {}, tijd));
      kop.firstChild.style.color = kleur ?? '#b5bac1';
      const b = el('div', { class: `regel${vervolg ? ' vervolg' : ''}` }, vervolg ? el('time', {}, tijd) : img(plaatje, 'pfp'), el('div', { class: 'lijf' }, !vervolg && kop, inhoud));
      laatste[k] = wie;
      lijst[k].append(b);
      while (lijst[k].children.length > 70) lijst[k].firstChild.remove();
      lijst[k].scrollTop = lijst[k].scrollHeight;
      if (!stil && k !== kanaal) knop[k].classList.add('nieuw');
      return b;
    }
    const tekst = t => el('div', { class: `tekst${typeof t === 'string' && alleenEmoji(t) ? ' groot' : ''}` }, typeof t === 'string' ? opmaak(t) : t);
    const zegt = (wie, t, opties) => plaats('kletshol', wie, tekst(t), opties);
    function reactie(b, e, n) {
      let rij = b.querySelector('.reacties');
      if (!rij) b.querySelector('.lijf').append(rij = el('div', { class: 'reacties' }));
      const tel = el('span', {}, String(n));
      const k = el('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `Reageer met ${e}`, onclick: () => { const aan = k.getAttribute('aria-pressed') !== 'true'; k.setAttribute('aria-pressed', String(aan)); tel.textContent = String(n + (aan ? 1 : 0)); } }, el('span', {}, e), tel);
      rij.append(k);
      lijst.kletshol.scrollTop = lijst.kletshol.scrollHeight;
      return b;
    }
    const inzet = (kleur, ...inhoud) => { const e = el('div', { class: 'embed' }, el('div', {}, inhoud)); e.style.borderLeftColor = kleur; return e; };
    const log = (kleur, kop, ...regel) => plaats('logboek', 'bot', inzet(kleur, el('div', { class: 'titel' }, kop), el('div', {}, regel)));
    const straks = (ms, fn) => setTimeout(() => { if (venster.isConnected) fn(); }, rustig ? 0 : ms);
    const dik = t => el('strong', {}, t);
    const at = t => el('span', { class: 'at' }, t);
    // knoppen onder een bericht, en een antwoord dat alleen jij ziet
    const knoppen = (...k) => el('div', { class: 'dc-rij' }, k);
    const dknop = (label, kleur, onclick) => el('button', { type: 'button', class: `dk ${kleur}`, onclick }, label);
    const alleenJij = (k, ...inhoud) => {
      lijst[k].querySelector('.alleen-jij')?.remove(); laatste[k] = null;
      const b = plaats(k, 'bot', [tekst(inhoud), el('small', { class: 'alleen-jij-tekst' }, 'Alleen jij kunt dit zien')]);
      b.classList.add('alleen-jij'); laatste[k] = null;
    };

    // ---------- wat de bot doet ----------
    function waarschuw(wie, t) {   // de echte bot haalt zijn waarschuwing ook na 15 seconden weg
      const b = plaats('kletshol', 'bot', tekst([`⚠️ `, el('span', { class: 'at' }, `@${wie}`), ...t]));
      setTimeout(() => { b.remove(); laatste.kletshol = null; }, 15000);
    }
    function haalWeg(b) { b.remove(); laatste.kletshol = null; }
    function straf(wie, b, reden) {
      straks(700, () => {
        [b].flat().forEach(haalWeg);
        waarschuw(wie, [', let op! Reden: ', dik(reden), '.']);
        log('#ed4245', '🚨 Spam gedetecteerd', dik('Lid'), ` ${wie}`, el('br'), dik('Reden'), ` ${reden}`, el('br'), dik('Actie'), ' Timeout (10 min), 1e overtreding');
      });
    }
    function welkom(wie, nr, plaatje, opties) {
      const v = welkomVoorbeeld({ titel: 'Hee {naam}, welkom!', tekst: 'Schoenen uit, pak een stoel. Kletsen doen we in **#kletshol**.', kleur: '#d27a2c' }, { naam: wie, server: 'De Huiskamer', aantal: nr });
      const embed = v.querySelector('.embed');
      embed.querySelector('.foto')?.replaceWith(img(plaatje, 'kiek'));
      plaats('welkom', 'bot', [tekst([el('span', { class: 'at' }, `@${wie}`)]), embed], opties);
    }
    function binnen(nieuw) {
      naam = nieuw.slice(0, 24);
      ikNaam.textContent = ikInLijst.textContent = naam; 
      if (inVoice) tekenVoice();
      welkom(naam, leden, 'leeg0.png');
      log('#57f287', '📥 Lid gejoind', naam);
      log('#5865f2', '📨 Invite gebruikt', `${naam} is binnengekomen via een invite van `, dik('sjoerdje04'));
    }
    function zeg(t) {
      if (kanaal === ticket?.kanaal) return inTicket(t);
      if (kanaal !== 'kletshol') open('kletshol');
      if (t.startsWith('/')) return commando(t.split(/\s+/)[0].toLowerCase());
      const b = zegt(naam, t), nu = Date.now();
      if (/s+[^a-z]*[uü]+[^a-z]*k+[^a-z]*[e3]+[^a-z]*l/i.test(t)) return straf(naam, b, 'Verboden taalgebruik gebruikt');
      if (IP.test(t)) return straks(700, () => { haalWeg(b); waarschuw(naam, [', je bericht is verwijderd omdat het een IP-adres bevatte (privacy/veiligheid).']); log('#ed4245', '🌐 IP-adres verwijderd', dik('Lid'), ` ${naam}`, el('br'), dik('Kanaal'), ' #kletshol'); });
      if (INVITE.test(t)) return straf(naam, b, 'Discord-invite link gepost');
      tijden = [...tijden.filter(x => nu - x < 5000), nu]; recent = [...recent, b].slice(-5);
      if (tijden.length >= 5) { tijden = []; const weg = recent; recent = []; return straf(naam, weg, 'Flood (5 berichten in 5s)'); }
      const oud = levelVan(xp); xp += 20;
      if (levelVan(xp) > oud) straks(500, () => plaats('levels', 'bot', inzet('#fee75c', '🐻 ', el('span', { class: 'at' }, `@${naam}`), ' klimt naar ', dik(`level ${levelVan(xp)}`), '! 🍯')));
      if (!begroet) { begroet = true; straks(1800, () => zegt('mirthe', naam === 'gast' ? 'yo' : `yo ${naam}`)); }
    }
    function commando(c) {
      const gebruikt = el('div', { class: 'gebruikt' }, img('leeg0.png', ''), el('b', {}, naam), ' gebruikte ', el('span', { class: 'at' }, c));
      const antwoord = (...inhoud) => straks(350, () => { laatste.kletshol = null; plaats('kletshol', 'bot', inhoud).prepend(gebruikt); lijst.kletshol.scrollTop = lijst.kletshol.scrollHeight; laatste.kletshol = null; });
      if (c === '/rank') {
        const l = levelVan(xp);
        antwoord(inzet('#fee75c', el('div', { class: 'titel' }, `🐻 ${naam}'s berenhol`), el('div', { class: 'velden' }, [['Level', l], ['XP', `${xp - xpVoor(l)} / ${xpVoor(l + 1) - xpVoor(l)} 🍯`], ['Totaal XP', xp]].map(([n, w]) => el('div', {}, dik(n), el('span', {}, String(w)))))));
      } else if (c === '/leaderboard') {
        const top = [...stand, [naam, xp]].sort((a, b) => b[1] - a[1]);
        antwoord(inzet('#fee75c', el('div', { class: 'titel' }, '🐻 Berenladder: wie klimt het hoogst? 🍯'), top.map(([n, x], i) => el('div', {}, `${['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} `, dik(n), `: level ${levelVan(x)} (${x} xp)`))));
      } else if (c === '/play') {
        const x = NUMMERS[nummerTeller++ % NUMMERS.length], eerste = !muziek.length;
        muziek.push(x); tekenMuziek(); knop.muziek.classList.add('nieuw');
        antwoord(tekst([eerste ? '🎶 Daar gaan we: ' : '✅ In de wachtrij: ', dik(x[0])]));
      } else if (c === '/poll') antwoord(inzet('#5865f2', el('div', { class: 'titel' }, '📊 Wat spelen we vrijdag?'), el('div', {}, '1️⃣ Minecraft'), el('div', {}, '2️⃣ Gartic Phone'), el('div', {}, '3️⃣ Mario Kart'), el('div', { class: 'voet' }, `Poll van ${naam}`)), stemmen());
      else if (c === '/verjaardag') antwoord(tekst(['🎂 Verjaardag opgeslagen: ', dik('14-6'), '. Ik laat het weten op de dag zelf in ', at('#kletshol'), '! Weghalen kan met ', at('/verjaardag-weg'), '.']), el('small', { class: 'alleen-jij-tekst' }, 'Alleen jij kunt dit zien'));
      else if (c === '/coinflip') antwoord(tekst(`🪙 ${Math.random() < 0.5 ? 'Kop' : 'Munt'}!`));
      else antwoord(tekst('die ken ik hier niet, typ / voor de lijst'));
    }

    function stemmen() {
      return el('div', { class: 'reacties' }, [['1️⃣', 4], ['2️⃣', 2], ['3️⃣', 5]].map(([e, n]) => {
        const tel = el('span', {}, String(n)), k = el('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': `Stem op ${e}`, onclick: () => { const aan = k.getAttribute('aria-pressed') !== 'true'; k.setAttribute('aria-pressed', String(aan)); tel.textContent = String(n + (aan ? 1 : 0)); } }, el('span', {}, e), tel);
        return k;
      }));
    }

    // ---------- rollen, giveaway, muziek, live ----------
    const mijnRollen = new Set();
    function rolmenu() {
      const R = [['Meldingen', 'wil een ping als Daan live is'], ['Minecraft', 'speelt mee op de server'], ['Filmavond', 'kijkt zondag mee']];
      plaats('rollen', 'bot', [inzet('#5865f2', el('div', { class: 'titel' }, 'Kies je rollen'), el('p', {}, 'Klik aan wat bij je past.'), R.map(([r, u]) => el('div', {}, at(`@${r}`), ` ${u}`)), el('div', { class: 'voet' }, 'Klik om een rol te krijgen, klik nog eens om hem weg te halen.')),
        knoppen(R.map(([r]) => dknop(r, 'grijs', () => {
          if (mijnRollen.delete(r)) alleenJij('rollen', 'Weggehaald: ', dik(r), '.'); else { mijnRollen.add(r); alleenJij('rollen', 'Je hebt nu de rol ', dik(r), '.'); }
          tekenRollen();
        })))], { stil: true, tijd: klok(2900) });
    }
    function tekenRollen() { ikRollen.textContent = ['dat ben jij', ...mijnRollen].join(', '); }
    function giveaway() {
      let n = 5, mee = false;
      const onder = el('p', {}), teken = () => { onder.textContent = `Klik op de knop hieronder om mee te doen! (${n} deelnemers)`; };
      teken();
      plaats('giveaways', 'bot', inzet('#57f287', el('div', { class: 'titel' }, '🐻 Giveaway beëindigd!'), el('div', {}, dik('Prijs:'), ' Discord Nitro, 1 maand'), el('p', {}, 'Gefeliciteerd ', at('@bibi_k'), '! 🍯🎉')), { stil: true, tijd: klok(400) });
      plaats('giveaways', 'bot', tekst(['🎉 ', at('@bibi_k'), ', je hebt gewonnen: ', dik('Discord Nitro, 1 maand'), '!']), { stil: true, tijd: klok(400) });
      laatste.giveaways = null;
      plaats('giveaways', 'bot', [inzet('#fee75c', el('div', { class: 'titel' }, '🐻 Giveaway! 🍯'), el('div', {}, dik('Prijs:'), ' Minecraft Java'), el('div', {}, dik('Winnaars:'), ' 1'), el('div', {}, dik('Eindigt:'), ' over 2 dagen'), onder),
        knoppen(dknop('🎉 Doe mee!', 'groen', () => { if (mee) return alleenJij('giveaways', '🐻 Je doet al mee!'); mee = true; n++; teken(); alleenJij('giveaways', '🍯 Je doet mee met de giveaway, succes!'); }))], { stil: true, tijd: klok(95) });
    }
    let nummerTeller = 2, pauze = false;
    const muziek = [NUMMERS[0], NUMMERS[1]], kaart = el('div', { class: 'speelt' });
    function tekenMuziek() {
      const nu = muziek[0], stuurKnop = (label, doe) => dknop(label, 'grijs', () => { const was = label; doe(); tekenMuziek(); [...kaart.querySelectorAll('.dk')].find(k => k.textContent === was || /Pauze|Verder/.test(k.textContent) && /Pauze|Verder/.test(was))?.focus(); });
      kaart.replaceChildren(...(nu ? [
        inzet('#7a4be0', pauze ? el('div', {}, '⏸️ Gepauzeerd') : el('div', {}, 'Klaar over 3 minuten'), muziek[1] && el('div', {}, dik('Hierna:'), ` ${muziek[1][0]}${muziek.length > 2 ? `, en nog ${muziek.length - 2}` : ''}`),
          el('div', { class: 'plaat' }, glSticker('radio'), el('div', {}, dik(nu[0]), el('span', {}, nu[1])))),
        knoppen(stuurKnop(pauze ? 'Verder' : 'Pauze', () => { pauze = !pauze; }), muziek[1] && stuurKnop('Volgende', () => { muziek.shift(); pauze = false; }), stuurKnop('Stop', () => { muziek.length = 0; pauze = false; })),
      ] : [tekst('Er speelt niets meer. Typ /play in #kletshol om iets op te zetten.')]));
      hoek.hidden = !nu;
    }
    const titelLive = 'Vanavond samen bouwen';
    function live() {
      plaats('live', 'bot', [tekst([at('@Meldingen'), ' 🔴 ', dik('daan_plays'), ' is live op Twitch!']), inzet('#9146ff', el('div', {}, 'daan_plays is live op Twitch'), el('div', { class: 'titel' }, titelLive), el('div', {}, dik('Categorie')), el('div', {}, 'Minecraft')), knoppen(el('span', { class: 'dk grijs' }, 'Kijk op Twitch'))]);
      statusVan.daan_plays.textContent = 'is live op Twitch';
    }

    // ---------- tickets: een eigen kanaal dat weer verdwijnt ----------
    let ticket = null;
    function openTicket(soort, begroeting) {
      if (ticket) return alleenJij('hulp', 'Je hebt al een open ticket: ', at(`#${ticket.kanaal}`));
      const k = `${soort}-${naam}`.toLowerCase().replace(/\s+/g, '-').slice(0, 60);
      KANALEN[k] = ['', 'alleen jij en het team lezen dit', 'Typ hier je vraag', 200];
      maakKanaal(k); ticket = { kanaal: k, soort, antwoord: 0 };
      ticketGroep.append(knop[k]); ticketGroep.hidden = false; formulier.before(lijst[k]);
      plaats(k, 'bot', [tekst([at(`@${naam}`), ' ', at('@Team')]), inzet('#5865f2', el('div', { class: 'titel' }, soort), el('div', {}, begroeting)), knoppen(dknop('Sluit ticket', 'rood', sluitTicket))]);
      alleenJij('hulp', 'Je ticket staat klaar: ', at(`#${k}`));
      log('#57f287', '🎫 Ticket geopend', naam, el('br'), `Soort: ${soort}`);
      straks(900, () => { if (ticket?.kanaal === k && kanaal === 'hulp') open(k); });
    }
    function inTicket(t) {
      const k = ticket.kanaal;
      plaats(k, naam, tekst(t));
      const terug = ['hoi! ik kijk even met je mee', 'top, komt goed. sluit het ticket maar als je klaar bent'][ticket.antwoord++];
      if (terug) straks(1600, () => { if (ticket?.kanaal === k) plaats(k, 'daan_plays', tekst(terug)); });
    }
    function sluitTicket() {
      const { kanaal: k, soort } = ticket; ticket = null;
      open('hulp'); knop[k].remove(); lijst[k].remove(); delete knop[k]; delete lijst[k]; delete KANALEN[k]; ticketGroep.hidden = true;
      alleenJij('hulp', 'Je ticket is gesloten.');
      log('#99aab5', '🎫 Ticket gesloten', dik('Soort'), ` ${soort}`, el('br'), dik('Van'), ' ', at(`@${naam}`), el('br'), dik('Gesloten door'), ` ${naam}`);
      knop.hulp.focus();
    }

    // ---------- typen en het /-menu ----------
    const invoer = el('input', { type: 'text', autocomplete: 'off', enterkeyhint: 'send' });
    const stuur = el('button', { type: 'submit', class: 'stuur', 'aria-label': 'Versturen' }, '➤');
    const menu = el('div', { class: 'menu-slash', hidden: true }, el('p', {}, "GwnLarss Studio's"), COMMANDS.map(([c, u]) => el('button', { type: 'button', onclick: () => { invoer.value = ''; menu.hidden = true; zeg(c); } }, img('bot.png', ''), el('b', {}, c), el('span', {}, u))));
    invoer.addEventListener('input', () => { menu.hidden = kanaal !== 'kletshol' || !/^\/\w*$/.test(invoer.value); });
    const formulier = el('form', { class: 'typen', onsubmit: e => {
      e.preventDefault();
      const t = invoer.value.trim(); if (!t) return;
      invoer.value = ''; menu.hidden = true;
      if (kanaal === 'welkom') binnen(t); else zeg(t);
    }, onkeydown: e => { if (e.key === 'Escape') menu.hidden = true; } }, menu, el('div', { class: 'balk' }, invoer, stuur));

    // ---------- voice ----------
    const voicelijst = el('div', { class: 'eigen' });
    const maakVoice = el('button', { type: 'button', class: 'spraak', onclick: () => { if (!inVoice) { inVoice = true; tekenVoice(); voicelijst.scrollIntoView({ block: 'nearest' }); log('#57f287', '🔊 Voicekanaal betreden', `${naam} is `, dik(`🔊 ${naam}'s kanaal`), ' binnengekomen'); } } }, '➕ Maak je eigen kanaal');
    const ophangen = el('button', { type: 'button', class: 'ophangen', hidden: true, onclick: () => { inVoice = false; tekenVoice(); log('#ed4245', '🔇 Voicekanaal verlaten', `${naam} heeft `, dik(`🔊 ${naam}'s kanaal`), ' verlaten'); maakVoice.focus(); } }, 'Ophangen');
    function tekenVoice() {
      ophangen.hidden = !inVoice;
      voicelijst.replaceChildren(...(inVoice ? [el('span', {}, `🔊 ${naam}'s kanaal`), el('small', {}, img('leeg0.png', ''), naam)] : []));
    }

    // ---------- venster ----------
    function maakKanaal(k) {
      lijst[k] = el('div', { class: 'berichten', role: 'log', 'aria-label': `Berichten in ${k}`, hidden: true, tabIndex: 0 });
      knop[k] = el('button', { type: 'button', onclick: () => open(k) }, el('span', { class: 'hek' }, '#'), `${KANALEN[k][0]}${k}`);
    }
    Object.keys(KANALEN).forEach(maakKanaal);
    const ticketGroep = el('div', { class: 'ticketgroep', hidden: true }, el('p', { class: 'groep' }, 'tickets'));
    const hoek = el('div', { class: 'eigen' }, el('span', {}, '🔊 Muziekhoek'), el('small', {}, img('bot.png', ''), "GwnLarss Studio's"), el('small', {}, img('leeg1.png', ''), 'sjoerdje04'));
    const ikRollen = el('small', {}, 'dat ben jij'), statusVan = {};
    const ikNaam = el('b', {}, naam), ikInLijst = el('span', {}, naam), aantal = el('span', {}, `${leden} leden`), titel = el('b', {}), onderwerp = el('span', { class: 'onderwerp' });
    function open(k) {
      kanaal = k;
      for (const x of Object.keys(KANALEN)) { lijst[x].hidden = x !== k; knop[x].setAttribute('aria-pressed', String(x === k)); }
      knop[k].classList.remove('nieuw');
      const strook = knop[k].closest('.kanaalrij');   // telefoon: het gekozen kanaal in beeld houden
      if (strook && strook.scrollWidth > strook.clientWidth) strook.scrollLeft += knop[k].getBoundingClientRect().left - strook.getBoundingClientRect().left - 60;
      const [teken, uitleg, plek, max] = KANALEN[k];
      titel.textContent = `${teken}${k}`; onderwerp.textContent = uitleg;
      invoer.disabled = !plek; formulier.classList.toggle('dicht', !plek); invoer.value = ''; menu.hidden = true;
      invoer.placeholder = plek ?? 'Je kunt in dit kanaal geen berichten sturen'; invoer.setAttribute('aria-label', invoer.placeholder); invoer.maxLength = max ?? 200;
      lijst[k].scrollTop = lijst[k].scrollHeight;
    }
    const groep = (n, ...inhoud) => [el('p', { class: 'groep' }, n), inhoud];
    const lid = n => { const [p, kleur, , status] = LEDEN[n], b = el('span', {}, n); b.style.color = kleur; return el('li', {}, img(p, ''), el('div', {}, b, statusVan[n] = el('small', {}, status ?? ''))); };
    const rijLeden = (kop, welke, extra = [], klas) => { const wie = Object.keys(LEDEN).filter(n => LEDEN[n][2] === welke); return [el('p', {}, `${kop}, ${wie.length + extra.length}`), el('ul', { class: klas }, wie.map(lid), extra)]; };
    const venster = el('section', { class: 'venster', 'aria-label': 'Werkend voorbeeld van een Discord-server' },
      el('div', { class: 'kanalen' }, el('div', { class: 'servernaam' }, el('span', { class: 'letters', 'aria-hidden': 'true' }, 'DH'), el('div', {}, el('b', {}, 'De Huiskamer'), aantal)),
        el('div', { class: 'kanaalrij' }, groep('de gang', knop.welkom, knop.rollen, knop.hulp), ticketGroep, groep('de bank', knop.kletshol, knop.live, knop.muziek, knop.giveaways, knop.levels), groep('staff', knop.logboek), groep('voice', hoek, maakVoice), voicelijst),
        el('div', { class: 'ik' }, img('leeg0.png', ''), ikNaam, ophangen)),
      el('div', { class: 'chat' }, el('div', { class: 'chatkop' }, el('span', { class: 'hek' }, '#'), titel, onderwerp), Object.values(lijst), formulier),
      el('div', { class: 'ledenlijst', tabIndex: 0, role: 'group', 'aria-label': 'Leden' }, rijLeden('Eigenaar', 'eigenaar'), rijLeden('Leden', 'online', [el('li', {}, img('leeg0.png', ''), el('div', {}, ikInLijst, ikRollen))]),
        rijLeden('Bots', 'bot', [el('li', {}, img('bot.png', ''), el('div', {}, el('span', {}, "GwnLarss Studio's"), el('small', {}, 'leest mee')))]), rijLeden('Offline', 'offline', [], 'weg')));

    // ---------- wat er al stond ----------
    const oud = min => ({ stil: true, tijd: klok(min) });
    welkom('bibi_k', leden - 2, 'leeg2.png', oud(310));
    plaats('welkom', 'bot', tekst([dik('bram.exe'), ' heeft de server verlaten.']), oud(225));
    laatste.welkom = null;
    welkom('pannenkoek_', leden - 1, 'leeg3.png', oud(140));
    rolmenu();
    plaats('hulp', 'bot', [inzet('#5865f2', el('div', { class: 'titel' }, 'Hulp nodig?'), el('div', {}, 'Klik op een knop om een ticket te openen. Alleen jij en het team kunnen het lezen.')),
      knoppen(dknop('Ik heb een vraag', 'blauw', () => openTicket('Ik heb een vraag', `Hoi ${naam}! Wat wil je weten?`)), dknop('Iets melden', 'grijs', () => openTicket('Iets melden', `Hoi ${naam}, vertel wat er gebeurde. Een screenshot helpt.`)))], oud(2900));
    plaats('live', 'bot', [tekst([at('@Meldingen'), ' ', dik('Daan'), ' heeft een nieuwe video op TikTok!']), inzet('#fe2c55', el('div', {}, 'Daan op TikTok'), el('div', { class: 'titel' }, 'hoe je NIET een dak bouwt')), knoppen(el('span', { class: 'dk grijs' }, 'Bekijk op TikTok'))], oud(190));
    laatste.live = null;
    plaats('muziek', 'bot', tekst(['🎶 Daar gaan we: ', dik(NUMMERS[0][0])]), oud(6)).prepend(el('div', { class: 'gebruikt' }, img('leeg1.png', ''), el('b', {}, 'sjoerdje04'), ' gebruikte ', at('/play')));
    plaats('muziek', 'bot', kaart, oud(6)); tekenMuziek();
    giveaway();
    for (const [w, l, min] of [['noorr', 3, 260], ['sjoerdje04', 8, 210], ['bibi_k', 4, 64], ['pannenkoek_', 2, 22]]) plaats('levels', 'bot', inzet('#fee75c', '🐻 ', at(`@${w}`), ' klimt naar ', dik(`level ${l}`), '! 🍯'), oud(min));
    const oudLog = (min, kleur, kop, ...regel) => plaats('logboek', 'bot', inzet(kleur, el('div', { class: 'titel' }, kop), el('div', {}, regel)), oud(min));
    oudLog(140, '#57f287', '📥 Lid gejoind', 'pannenkoek_');
    oudLog(140, '#5865f2', '📨 Invite gebruikt', 'pannenkoek_ is binnengekomen via een invite van ', dik('mirthe'));
    oudLog(48, '#ed4245', '🗑️ Bericht verwijderd', dik('Auteur'), ' sjoerdje04', el('br'), dik('Kanaal'), ' ', at('#kletshol'), el('br'), dik('Inhoud'), ' ik kan echt goed koken hoor');
    open('kletshol');
    const t = (wie, zin, min) => zegt(wie, zin, oud(min));
    reactie(plaats('kletshol', 'bot', [tekst([at('@mirthe')]), inzet('#fee75c', el('div', { class: 'titel' }, '🎉 Gefeliciteerd!'), el('div', {}, at('@mirthe'), ' is vandaag jarig en wordt ', dik('24'), '!'))], oud(61)), '🎂', 6);
    t('bibi_k', 'gefeliciteerd!! 🥳', 58);
    t('mirthe', 'dankje, ik voel me stokoud', 57);
    plaats('kletshol', 'bot', inzet('#fee75c', el('div', { class: 'titel' }, "🐻 sjoerdje04's berenhol"), el('div', { class: 'velden' }, [['Level', 8], ['XP', `${3940 - xpVoor(8)} / ${xpVoor(9) - xpVoor(8)} 🍯`], ['Totaal XP', 3940]].map(([n, w]) => el('div', {}, dik(n), el('span', {}, String(w)))))), oud(31))
      .prepend(el('div', { class: 'gebruikt' }, img('leeg1.png', ''), el('b', {}, 'sjoerdje04'), ' gebruikte ', at('/rank')));
    t('sjoerdje04', 'level 8 jongens', 30);
    t('pannenkoek_', 'dat is gewoon een lijst van wie er geen leven heeft', 29);
    reactie(t('sjoerdje04', 'klopt', 29), '💀', 4);
    t('pannenkoek_', 'hoe laat live vanavond', 9);
    t('daan_plays', 'zo, moet alleen nog ff eten', 7);
    reactie(t('bibi_k', 'dat wordt dus over 2 uur', 7), '😂', 3);
    t('daan_plays', '🤦', 6);

    // het gesprek gaat verder zodra je het venster ziet, en stopt vanzelf na een paar berichten
    function verder() {
      if (bezig) return; bezig = true;
      straks(1800, () => {
        straf('free_nitro_4820', zegt('free_nitro_4820', '@everyone FREE NITRO 1 MONTH 🎁 claim snel discord.gg/ab12'), 'Discord-invite link gepost');
        straks(2600, () => reactie(zegt('mirthe', 'en weg was ie'), '👏', 2));
        straks(5600, live);
        straks(6800, () => zegt('daan_plays', 'ben live! had toch geen honger'));
        straks(9000, () => zegt('pannenkoek_', 'OMW'));
      });
    }
    if ('IntersectionObserver' in window) { const kijk = new IntersectionObserver(x => { if (x.some(y => y.isIntersecting)) { kijk.disconnect(); verder(); } }, { threshold: .35 }); kijk.observe(venster); } else verder();
    // voor de links onder het venster
    const ga = (k, kies) => { open(k); venster.scrollIntoView({ block: 'nearest', behavior: rustig ? 'auto' : 'smooth' }); (kies ? lijst[k].querySelector(kies) : lijst[k])?.focus({ preventScroll: true }); };
    venster.doe = {
      invite: () => { ga('kletshol'); zeg('kom ook in mijn server discord.gg/gezellig'); }, scheld: () => { ga('kletshol'); zeg('wat een sukkel'); },
      slash: () => { ga('kletshol'); invoer.value = '/'; menu.hidden = false; invoer.focus({ preventScroll: true }); },
      rol: () => ga('rollen', '.dk'), ticket: () => ga('hulp', '.dk'), muziek: () => ga('muziek', '.dk'), giveaway: () => ga('giveaways', '.dk'), logboek: () => ga('logboek'),
    };
    return venster;
  };
})();
