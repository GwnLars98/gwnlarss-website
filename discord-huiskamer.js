/* De Huiskamer: het werkende Discord-venster op de startpagina van gwnlarss.nl/discord. Alles gebeurt in de
   browser, er gaat niets naar de bot. De teksten en regels zijn die van de echte bot. */
(() => {
  const K = 'stroke="#140b24" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const oog = (x, y) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#140b24"/>`;
  const AVATAR = {
    // kat
    Noor: ['#3aa675', `<path d="M9 34V14l7 6h8l7-6v20Z" fill="#ffc94a" ${K}/>${oog(15.5, 25)}${oog(24.5, 25)}<path d="M18 29q2 2 4 0M9 28H5M31 28h4" fill="none" ${K}/>`],
    // gebakken ei
    Sam: ['#ff4fa3', `<path d="M20 7c7-2 13 3 12 9 4 5 1 13-6 14-5 5-13 3-15-3-6-3-6-11-1-14 1-4 5-6 10-6Z" fill="#fff" ${K}/><circle cx="21" cy="19" r="6.5" fill="#ffc94a" ${K}/>`],
    // cactus
    Joost: ['#4a9bf0', `<path d="M16 34V11q0-4 4-4t4 4v23Z" fill="#4cc38a" ${K}/><path d="M16 26h-4q-3 0-3-3v-4M24 23h4q3 0 3-3v-4" fill="none" stroke="#140b24" stroke-width="6.5" stroke-linecap="round"/><path d="M16 26h-4q-3 0-3-3v-4M24 23h4q3 0 3-3v-4" fill="none" stroke="#4cc38a" stroke-width="2.6" stroke-linecap="round"/>${oog(18.3, 16)}${oog(21.7, 16)}`],
    // cadeautje waar je niet op moet klikken
    xX_gratis_Xx: ['#8d5a3b', `<path d="M8 17h24v16H8Z" fill="#ed4245" ${K}/><path d="M6 13h28v6H6Z" fill="#ff7a7c" ${K}/><path d="M18 13h4v20h-4Z" fill="#ffc94a" ${K}/><path d="M20 13q-9-1-7-6t7 6q5-11 7-6t-7 6Z" fill="#ffc94a" ${K}/>`],
    // spookje
    jij: ['#7a4be0', `<path d="M9 33V18a11 11 0 0 1 22 0v15l-4-3-3.500 3L20 30l-3.500 3L13 30Z" fill="#fff" ${K}/>${oog(16, 18)}${oog(24, 18)}<circle cx="20" cy="23.500" r="1.800" fill="#140b24"/>`],
    // bank, het icoon van de server
    huis: ['#ffc94a', `<path d="M10 20v-7q0-3 3-3h14q3 0 3 3v7Z" fill="#ff4fa3" ${K}/><path d="M6 19q5-2 6 4h16q1-6 6-4 2 1 1 5l-1 6H6l-1-6q-1-4 1-5Z" fill="#dc2a80" ${K}/><path d="M10 30v4M30 30v4" ${K}/>`],
  };
  const svg = naam => {
    const [kleur, tek] = AVATAR[naam] ?? AVATAR.jij, t = document.createElement('template');
    t.innerHTML = `<svg class="bot poppetje" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="${kleur}"/>${tek}</svg>`;
    return t.content.firstElementChild;
  };
  const INVITE = /(discord\.gg\/|discord(?:app)?\.com\/invite\/)\S+/i;
  const IP = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\b/;
  const xpVoor = l => 50 * l * l + 50 * l;
  const levelVan = xp => { let l = 0; while (xpVoor(l + 1) <= xp) l++; return l; };

  window.glHuiskamer = ({ el, bericht, welkomVoorbeeld }) => {
    const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let naam = 'Jij', xp = 60, leden = 128, kanaal = null, inVoice = false, begroet = false, tijden = [];
    const stand = [['Noor', 3940], ['Joost', 2310], ['Sam', 340]];

    const KANALEN = {
      welkom: ['Elke nieuwkomer krijgt een welkom. Kanaal, tekst en kleur kies je zelf.', 'Typ je naam en kom binnen', 24],
      algemeen: ['De bot let op reclame, spam en woorden die jij verbiedt.', 'Typ een bericht in #algemeen', 200],
      levels: ['Wie meepraat krijgt punten en gaat een level omhoog.', null],
      logboek: ['Alleen voor je team. Alles wat jij hier doet, komt erin te staan.', null],
    };
    const lijst = {}, knop = {};
    for (const k of Object.keys(KANALEN)) {
      lijst[k] = el('div', { class: 'berichten', role: 'log', 'aria-label': `Berichten in ${k}`, hidden: true });
      knop[k] = el('button', { type: 'button', onclick: () => open(k) }, `# ${k}`);
    }
    const onderwerp = el('span', { class: 'onderwerp' }), titel = el('b', {});
    const invoer = el('input', { type: 'text', autocomplete: 'off', enterkeyhint: 'send' });
    const stuur = el('button', { type: 'submit' }, 'Stuur');
    const formulier = el('form', { class: 'typen', onsubmit: e => {
      e.preventDefault();
      const t = invoer.value.trim(); if (!t) return;
      invoer.value = '';
      if (kanaal === 'welkom') binnen(t); else zeg(t);
    } }, invoer, stuur);
    const probeer = el('div', { class: 'probeer' }, el('span', {}, 'Probeer'),
      [['Een invite-link', 'Kom naar mijn server! discord.gg/gratis'], ['Schelden', 'wat een sukkel ben je'], ['/rank', '/rank'], ['/leaderboard', '/leaderboard'], ['/coinflip', '/coinflip']]
        .map(([label, t]) => el('button', { type: 'button', onclick: () => zeg(t) }, label)));

    // ---------- berichten ----------
    const klok = () => new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const at = n => el('span', { class: 'at' }, `@${n}`);
    const inzet = (kleur, ...inhoud) => { const e = el('div', { class: 'embed' }, el('div', {}, inhoud)); e.style.borderLeftColor = kleur; return e; };
    function plaats(k, b) {
      b.querySelector('.wie')?.append(el('time', {}, klok()));
      lijst[k].append(b);
      while (lijst[k].children.length > 60) lijst[k].firstChild.remove();
      lijst[k].scrollTop = lijst[k].scrollHeight;
      if (k !== kanaal) knop[k].classList.add('nieuw');
      return b;
    }
    const mens = (wie, tekst, ik) => el('div', { class: 'dc' }, svg(ik ? 'jij' : wie), el('div', {}, el('div', { class: 'wie' }, wie), el('div', { class: 'tekst' }, tekst)));
    const bot = (k, ...inhoud) => plaats(k, bericht(...inhoud));
    const tekst = (...t) => el('div', { class: 'tekst' }, t);
    const log = (kleur, kop, ...regel) => bot('logboek', inzet(kleur, el('div', { class: 'titel' }, kop), regel));
    const straks = (ms, fn) => setTimeout(() => { if (venster.isConnected) fn(); }, rustig ? 0 : ms);
    function haalWeg(b) {
      b.classList.add('verwijderd');
      b.querySelector('.tekst').append(el('em', {}, 'verwijderd door de bot'));
    }

    // ---------- wat de bot doet ----------
    function straf(wie, b, reden) {
      straks(650, () => {
        [b].flat().forEach(haalWeg);
        bot('algemeen', tekst('⚠️ ', at(wie), ', let op! Reden: ', el('strong', {}, reden), '.'));
        log('#ed4245', '🚨 Spam gedetecteerd', `${wie} in #algemeen. ${reden}. Time-out van 10 minuten.`);
      });
    }
    function binnen(nieuw) {
      naam = nieuw.slice(0, 24); leden++;
      ikNaam.textContent = naam; aantal.textContent = `${leden} leden`;
      if (inVoice) tekenVoice();
      plaats('welkom', welkomVoorbeeld({ titel: 'Welkom bij {server}!', tekst: 'Leuk dat je er bent, {lid}! Stel je even voor in **#algemeen**.', kleur: '#ff4fa3' }, { naam, server: 'De Huiskamer', aantal: leden }));
      log('#57f287', '📥 Lid gejoind', naam);
      log('#5865f2', '📨 Invite gebruikt', `${naam} is binnengekomen via een invite van `, el('strong', {}, 'Noor'));
    }
    let recent = [];
    function zeg(t) {
      if (kanaal !== 'algemeen') open('algemeen');
      const b = plaats('algemeen', mens(naam, t, true)), nu = Date.now();
      if (t.startsWith('/')) return commando(t.split(/\s+/)[0].toLowerCase());
      if (/s+[^a-z]*[uü]+[^a-z]*k+[^a-z]*[e3]+[^a-z]*l/i.test(t)) return straf(naam, b, 'Verboden taalgebruik gebruikt');
      if (IP.test(t)) {
        return straks(650, () => { haalWeg(b); bot('algemeen', tekst('⚠️ ', at(naam), ', je bericht is verwijderd omdat het een IP-adres bevatte (privacy/veiligheid).')); log('#ed4245', '🌐 IP-adres verwijderd', `${naam} in #algemeen`); });
      }
      if (INVITE.test(t)) return straf(naam, b, 'Discord-invite link gepost');
      tijden = [...tijden.filter(x => nu - x < 5000), nu]; recent = [...recent, b].slice(-5);
      if (tijden.length >= 5) { tijden = []; const weg = recent; recent = []; return straf(naam, weg, 'Flood (5 berichten in 5s)'); }
      const oud = levelVan(xp); xp += 20;
      if (levelVan(xp) > oud) straks(500, () => bot('levels', inzet('#fee75c', at(naam), ' is nu ', el('strong', {}, `level ${levelVan(xp)}`), '!')));
      if (!begroet) { begroet = true; straks(1400, () => plaats('algemeen', mens('Noor', `hoi ${naam === 'Jij' ? 'jij' : naam}! gezellig dat je er bent`))); }
    }
    function commando(c) {
      straks(400, () => {
        if (c === '/rank') {
          const l = levelVan(xp);
          bot('algemeen', inzet('#fee75c', el('div', { class: 'titel' }, `🐻 ${naam}'s berenhol`), el('div', { class: 'velden' }, [['Level', l], ['XP', `${xp - xpVoor(l)} / ${xpVoor(l + 1) - xpVoor(l)} 🍯`], ['Totaal XP', xp]].map(([n, w]) => el('div', {}, el('strong', {}, n), el('span', {}, String(w)))))));
        } else if (c === '/leaderboard') {
          const top = [...stand, [naam, xp]].sort((a, b) => b[1] - a[1]);
          bot('algemeen', inzet('#fee75c', el('div', { class: 'titel' }, '🐻 Berenladder: wie klimt het hoogst? 🍯'), top.map(([n, x], i) => el('div', {}, `${['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`} `, el('strong', {}, n), `: level ${levelVan(x)} (${x} xp)`))));
        } else if (c === '/coinflip') bot('algemeen', tekst('🪙 Het is ', el('strong', {}, Math.random() < 0.5 ? 'kop' : 'munt'), '!'));
        else bot('algemeen', tekst('In dit voorbeeld werken /rank, /leaderboard en /coinflip.'));
      });
    }

    // ---------- voice ----------
    const voicelijst = el('div', { class: 'eigen' });
    const maakVoice = el('button', { type: 'button', class: 'spraak', onclick: () => { if (!inVoice) { inVoice = true; tekenVoice(); log('#57f287', '🔊 Voicekanaal betreden', `${naam} is `, el('strong', {}, `🔊 ${naam}'s kanaal`), ' binnengekomen'); } } }, '🔊 Maak je eigen kanaal');
    const ophangen = el('button', { type: 'button', class: 'ophangen', hidden: true, onclick: () => { inVoice = false; tekenVoice(); log('#ed4245', '🔇 Voicekanaal verlaten', `${naam} heeft `, el('strong', {}, `🔊 ${naam}'s kanaal`), ' verlaten. Het kanaal was leeg en is opgeruimd.'); maakVoice.focus(); } }, 'Ophangen');
    function tekenVoice() {
      ophangen.hidden = !inVoice;
      voicelijst.replaceChildren(...(inVoice ? [el('span', {}, `🔊 ${naam}'s kanaal`), el('small', {}, svg('jij'), naam)] : []));
    }

    // ---------- venster ----------
    const ikNaam = el('b', {}, naam), aantal = el('span', {}, `${leden} leden`);
    function open(k) {
      kanaal = k;
      for (const x of Object.keys(KANALEN)) { lijst[x].hidden = x !== k; knop[x].setAttribute('aria-pressed', String(x === k)); }
      knop[k].classList.remove('nieuw');
      const [uitleg, plek, max] = KANALEN[k];
      titel.textContent = `# ${k}`; onderwerp.textContent = uitleg;
      invoer.disabled = stuur.disabled = !plek; invoer.value = '';
      invoer.placeholder = plek ?? 'Hier schrijft alleen de bot'; invoer.setAttribute('aria-label', invoer.placeholder); invoer.maxLength = max ?? 200;
      stuur.textContent = k === 'welkom' ? 'Kom binnen' : 'Stuur'; probeer.hidden = k !== 'algemeen';
      lijst[k].scrollTop = lijst[k].scrollHeight;
    }
    const venster = el('section', { class: 'venster', 'aria-label': 'Werkend voorbeeld van een Discord-server' },
      el('div', { class: 'kanalen' }, el('div', { class: 'servernaam' }, svg('huis'), el('div', {}, el('b', {}, 'De Huiskamer'), aantal)),
        el('div', { class: 'kanaalrij' }, Object.values(knop), maakVoice), voicelijst,
        el('div', { class: 'ik' }, svg('jij'), ikNaam, ophangen)),
      el('div', { class: 'chat' }, el('div', { class: 'chatkop' }, titel, onderwerp), Object.values(lijst), probeer, formulier));

    // beginstand: er is al een avond gepraat
    plaats('welkom', welkomVoorbeeld({ titel: 'Welkom bij {server}!', tekst: 'Leuk dat je er bent, {lid}! Stel je even voor in **#algemeen**.', kleur: '#ff4fa3' }, { naam: 'Sam', server: 'De Huiskamer', aantal: 128 })).querySelector('.foto')?.replaceWith(svg('Sam'));
    bot('welkom', tekst(el('strong', {}, 'Bibi'), ' heeft de server verlaten.'));
    bot('levels', inzet('#fee75c', at('Noor'), ' is nu ', el('strong', {}, 'level 8'), '!'));
    bot('levels', inzet('#fee75c', at('Sam'), ' is nu ', el('strong', {}, 'level 2'), '!'));
    log('#57f287', '📥 Lid gejoind', 'Sam');
    open('algemeen');
    Object.values(knop).forEach(k => k.classList.remove('nieuw'));
    plaats('algemeen', mens('Noor', 'wie doet er vanavond mee met Among Us?'));
    plaats('algemeen', mens('Joost', 'ik, maar ik ben het nooit'));
    straks(1500, () => {
      const b = plaats('algemeen', mens('xX_gratis_Xx', 'GRATIS NITRO, join snel discord.gg/ab12'));
      straf('xX_gratis_Xx', b, 'Discord-invite link gepost');
      straks(2400, () => plaats('algemeen', mens('Sam', 'haha, die was snel weg')));
    });
    return venster;
  };
})();
