/* De Huiskamer: het werkende Discord-venster op de startpagina van gwnlarss.nl/discord. Alles gebeurt in de
   browser, er gaat niets naar de bot. De teksten en regels zijn die van de echte bot. */
(() => {
  const P = '/discord-plaatjes/';
  const LEDEN = {
    daan_plays: ['leeg2.png', '#e0843a'], sjoerdje04: ['leeg1.png', '#f47fff'], pannenkoek_: ['leeg3.png', '#8fa1ff'], mirthe: ['leeg4.png', '#8fa1ff'], free_nitro_4820: ['leeg3.png', null],
  };
  const INVITE = /(discord\.gg\/|discord(?:app)?\.com\/invite\/)\S+/i;
  const IP = /\b(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\b/;
  const COMMANDS = [['/rank', 'Bekijk je level en xp'], ['/leaderboard', 'Top 10 van de berenladder'], ['/coinflip', 'Gooi een muntje op']];
  const xpVoor = l => 50 * l * l + 50 * l;
  const levelVan = xp => { let l = 0; while (xpVoor(l + 1) <= xp) l++; return l; };

  window.glHuiskamer = ({ el, welkomVoorbeeld }) => {
    const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let naam = 'jij', xp = 60, leden = 56, kanaal = null, inVoice = false, begroet = false, tijden = [], recent = [];
    const stand = [['sjoerdje04', 3940], ['mirthe', 2310], ['pannenkoek_', 340]];
    const KANALEN = {
      welkom: ['👋', 'zeg even hallo', 'Vul een naam in om binnen te komen', 24],
      kletshol: ['💬', 'doe normaal, de bot leest mee', 'Bericht #kletshol', 200],
      levels: ['🏆', 'hoe meer je typt, hoe hoger je komt', null],
      logboek: ['🔒', 'alleen staff, hier zie je wat de bot doet', null],
    };
    const img = (f, klas, alt = '') => el('img', { class: klas, src: P + f, alt, draggable: 'false' });
    const opmaak = t => String(t).split(/(@\w+)/g).filter(Boolean).map(d => (d[0] === '@' && d.length > 1 ? el('span', { class: 'at' }, d) : d));
    const alleenEmoji = t => /^(\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+$/u.test(t);

    // ---------- berichten ----------
    const lijst = {}, knop = {}, laatste = {};
    const klok = () => new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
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
    }
    const inzet = (kleur, ...inhoud) => { const e = el('div', { class: 'embed' }, el('div', {}, inhoud)); e.style.borderLeftColor = kleur; return e; };
    const log = (kleur, kop, ...regel) => plaats('logboek', 'bot', inzet(kleur, el('div', { class: 'titel' }, kop), el('div', {}, regel)));
    const straks = (ms, fn) => setTimeout(() => { if (venster.isConnected) fn(); }, rustig ? 0 : ms);
    const dik = t => el('strong', {}, t);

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
      naam = nieuw.slice(0, 24); leden++;
      ikNaam.textContent = ikInLijst.textContent = naam; aantal.textContent = `${leden} leden`;
      if (inVoice) tekenVoice();
      welkom(naam, leden, 'leeg0.png');
      log('#57f287', '📥 Lid gejoind', naam);
      log('#5865f2', '📨 Invite gebruikt', `${naam} is binnengekomen via een invite van `, dik('sjoerdje04'));
    }
    function zeg(t) {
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
      if (!begroet) { begroet = true; straks(1800, () => zegt('mirthe', naam === 'jij' ? 'yo' : `yo ${naam}`)); }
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
      } else if (c === '/coinflip') antwoord(tekst(`🪙 ${Math.random() < 0.5 ? 'Kop' : 'Munt'}!`));
      else antwoord(tekst('die ken ik hier niet, typ / voor de lijst'));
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
    const maakVoice = el('button', { type: 'button', class: 'spraak', onclick: () => { if (!inVoice) { inVoice = true; tekenVoice(); log('#57f287', '🔊 Voicekanaal betreden', `${naam} is `, dik(`🔊 ${naam}'s kanaal`), ' binnengekomen'); } } }, '➕ Maak je eigen kanaal');
    const ophangen = el('button', { type: 'button', class: 'ophangen', hidden: true, onclick: () => { inVoice = false; tekenVoice(); log('#ed4245', '🔇 Voicekanaal verlaten', `${naam} heeft `, dik(`🔊 ${naam}'s kanaal`), ' verlaten'); maakVoice.focus(); } }, 'Ophangen');
    function tekenVoice() {
      ophangen.hidden = !inVoice;
      voicelijst.replaceChildren(...(inVoice ? [el('span', {}, `🔊 ${naam}'s kanaal`), el('small', {}, img('leeg0.png', ''), naam)] : []));
    }

    // ---------- venster ----------
    for (const k of Object.keys(KANALEN)) {
      lijst[k] = el('div', { class: 'berichten', role: 'log', 'aria-label': `Berichten in ${k}`, hidden: true, tabIndex: 0 });
      knop[k] = el('button', { type: 'button', onclick: () => open(k) }, el('span', { class: 'hek' }, '#'), `${KANALEN[k][0]}${k}`);
    }
    const ikNaam = el('b', {}, naam), ikInLijst = el('span', {}, naam), aantal = el('span', {}, `${leden} leden`), titel = el('b', {}), onderwerp = el('span', { class: 'onderwerp' });
    function open(k) {
      kanaal = k;
      for (const x of Object.keys(KANALEN)) { lijst[x].hidden = x !== k; knop[x].setAttribute('aria-pressed', String(x === k)); }
      knop[k].classList.remove('nieuw');
      const [teken, uitleg, plek, max] = KANALEN[k];
      titel.textContent = `${teken}${k}`; onderwerp.textContent = uitleg;
      invoer.disabled = !plek; formulier.classList.toggle('dicht', !plek); invoer.value = ''; menu.hidden = true;
      invoer.placeholder = plek ?? 'Je kunt in dit kanaal geen berichten sturen'; invoer.setAttribute('aria-label', invoer.placeholder); invoer.maxLength = max ?? 200;
      lijst[k].scrollTop = lijst[k].scrollHeight;
    }
    const groep = (n, ...inhoud) => [el('p', { class: 'groep' }, n), inhoud];
    const lid = (n, onder) => { const [p, kleur] = LEDEN[n], b = el('span', {}, n); b.style.color = kleur; return el('li', {}, img(p, ''), el('div', {}, b, onder && el('small', {}, onder))); };
    const venster = el('section', { class: 'venster', 'aria-label': 'Werkend voorbeeld van een Discord-server' },
      el('div', { class: 'kanalen' }, el('div', { class: 'servernaam' }, el('span', { class: 'letters', 'aria-hidden': 'true' }, 'DH'), el('div', {}, el('b', {}, 'De Huiskamer'), aantal)),
        el('div', { class: 'kanaalrij' }, groep('de gang', knop.welkom), groep('de bank', knop.kletshol, knop.levels), groep('staff', knop.logboek), groep('voice', maakVoice)), voicelijst,
        el('div', { class: 'ik' }, img('leeg0.png', ''), ikNaam, ophangen)),
      el('div', { class: 'chat' }, el('div', { class: 'chatkop' }, el('span', { class: 'hek' }, '#'), titel, onderwerp), Object.values(lijst), formulier),
      el('div', { class: 'ledenlijst' }, el('p', {}, 'Eigenaar, 1'), el('ul', {}, lid('daan_plays', 'zit te eten')), el('p', {}, 'Leden, 4'), el('ul', {}, lid('mirthe'), lid('pannenkoek_', 'speelt Minecraft'), lid('sjoerdje04'), el('li', {}, img('leeg0.png', ''), el('div', {}, ikInLijst))),
        el('p', {}, "Bot's, 1"), el('ul', {}, el('li', {}, img('bot.png', ''), el('div', {}, el('span', {}, "GwnLarss Studio's"), el('small', {}, 'leest mee'))))));

    // ---------- wat er al stond ----------
    const oud = { stil: true };
    welkom('pannenkoek_', 56, 'leeg3.png', { ...oud, tijd: '16:48' });
    plaats('welkom', 'bot', tekst([dik('bram.exe'), ' heeft de server verlaten.']), { ...oud, tijd: '17:20' });
    for (const [w, l, tijd] of [['sjoerdje04', 8, '15:02'], ['pannenkoek_', 2, '18:31']]) plaats('levels', 'bot', inzet('#fee75c', '🐻 ', el('span', { class: 'at' }, `@${w}`), ' klimt naar ', dik(`level ${l}`), '! 🍯'), { ...oud, tijd });
    plaats('logboek', 'bot', inzet('#57f287', el('div', { class: 'titel' }, '📥 Lid gejoind'), 'pannenkoek_'), { ...oud, tijd: '16:48' });
    open('kletshol');
    const t = (wie, zin, tijd) => zegt(wie, zin, { ...oud, tijd });
    t('pannenkoek_', 'hoe laat live vanavond', '18:52');
    t('daan_plays', 'half 8 denk ik', '18:54');
    t('daan_plays', 'moet alleen nog ff eten', '18:54');
    reactie(t('sjoerdje04', 'dat wordt 9 uur dus', '18:55'), '😂', 3);
    t('daan_plays', '🤦', '18:55');
    straks(2200, () => {
      straf('free_nitro_4820', zegt('free_nitro_4820', '@everyone FREE NITRO 1 MONTH 🎁 claim snel discord.gg/ab12'), 'Discord-invite link gepost');
      straks(2600, () => reactie(zegt('mirthe', 'en weg was ie'), '👏', 2));
    });
    // voor de links onder het venster
    venster.doe = { invite: () => zeg('kom ook in mijn server discord.gg/gezellig'), scheld: () => zeg('wat een sukkel'), slash: () => { open('kletshol'); invoer.value = '/'; menu.hidden = false; invoer.focus({ preventScroll: true }); } };
    return venster;
  };
})();
