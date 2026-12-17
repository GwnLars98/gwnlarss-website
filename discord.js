/* Dashboard van de Discord-bot GwnLarss Studio's. De API staat in de bot-repo (utils/dashboardWeb.js en
   utils/dashboardDiscord.js); daar wordt ook alles gecontroleerd, deze pagina toont het alleen. */
(() => {
  const API = location.hostname === 'localhost' ? '' : 'https://api.gwnlarss.nl';
  const VOORBEELD = new URLSearchParams(location.search).has('voorbeeld');   // oefenversie: discord-voorbeeld.js
  const INLOGGEN = `${API}/api/dashboard/inloggen`;
  const BOT_PLAATJE = '/studios-bot.png';
  const app = document.getElementById('app'), account = document.getElementById('account'), meldingEl = document.getElementById('melding');
  let ik = null, srv = null, vuil = false, timer;

  // klein hulpje om elementen te maken; tekst gaat altijd als tekst, nooit als HTML
  const el = (tag, props = {}, ...kinderen) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && typeof v !== 'string') e[k] = v;
      else e.setAttribute(k, v === true ? '' : v);
    }
    e.append(...kinderen.flat(3).filter(x => x != null && x !== false));
    return e;
  };
  const toon = (...k) => app.replaceChildren(...k);
  const meld = (tekst, fout = false) => {
    meldingEl.textContent = tekst; meldingEl.className = fout ? 'fout' : ''; meldingEl.hidden = false;
    clearTimeout(timer); timer = setTimeout(() => { meldingEl.hidden = true; }, fout ? 8000 : 3500);
  };
  async function api(pad, body) {
    if (VOORBEELD) return (await import('/discord-voorbeeld.js?v=7')).api(pad, body);
    let r;
    try {
      r = await fetch(`${API}/api/dashboard/${pad}`, { credentials: 'include', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    } catch { throw Object.assign(new Error('Geen verbinding. Controleer je internet en probeer het opnieuw.'), { status: 0 }); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.fout || 'Er ging iets mis. Probeer het opnieuw.'), { status: r.status });
    return d;
  }
  const icoon = s => (s.icoon ? el('img', { class: 'icoon', src: s.icoon, alt: '' }) : el('span', { class: 'icoon', 'aria-hidden': 'true' }, s.naam.split(/\s+/).map(w => [...w][0]).join('').slice(0, 2)));
  const leden = n => `${n.toLocaleString('nl-NL')} ${n === 1 ? 'lid' : 'leden'}`;

  const MODULES = {
    welkom: ['Welkomstbericht', 'Een bericht in een kanaal zodra iemand je server binnenkomt.'],
    afscheid: ['Afscheidsbericht', 'Een regel in een kanaal als iemand de server verlaat.'],
    autorol: ['Automatische rollen', 'Nieuwe leden krijgen meteen een rol. Bots kunnen een eigen rol krijgen.'],
    rolmenu: ['Rollen kiezen', 'Leden kiezen zelf hun rollen met knoppen onder een bericht.'],
    socials: ['Socials', 'Een melding als iemand live gaat of iets nieuws plaatst op Twitch, YouTube, TikTok of Kick.'],
    giveaways: ['Giveaways', 'Verloot iets onder je leden. De bot telt af, loot eerlijk en maakt de winnaar bekend.'],
    verjaardagen: ['Verjaardagen', 'Leden zetten hun verjaardag erin met /verjaardag. De bot feliciteert ze op de dag zelf.'],
    radio: ['Muziek en radio', 'Nummers van SoundCloud en meer dan 100 radiozenders in je voicekanaal.'],
    tickets: ['Tickets', 'Leden openen met een knop een eigen kanaal met je team.'],
    logboek: ['Logboek', 'Houdt bij wat er gebeurt: wie er komt en gaat, verwijderde berichten, wijzigingen aan kanalen en rollen.'],
    moderatie: ['Moderatie', 'Haalt spam, scheldwoorden en ongewenste links weg. Jij bepaalt de grenzen en de straf.'],
    levels: ['Levels', 'Leden verdienen punten door te chatten. Een level kan een rol opleveren.'],
    eigenkanaal: ['Eigen voicekanaal', 'Wie een bepaald voicekanaal in gaat, krijgt een eigen kanaal. Is het leeg, dan verdwijnt het weer.'],
  };
  // in het overzicht: wat het doet als het uit staat, en anders wat er nu is ingesteld
  const KORT = {
    welkom: 'Groet nieuwe leden', afscheid: 'Meldt wie er weggaat', autorol: 'Geeft nieuwe leden een rol', rolmenu: 'Laat leden zelf rollen kiezen', levels: 'Punten voor wie chat', giveaways: 'Verloot iets onder je leden', verjaardagen: 'Feliciteert jarigen',
    radio: 'SoundCloud en radio in voice', eigenkanaal: 'Maakt een voicekanaal per lid', socials: 'Meldt wie er live gaat', moderatie: 'Haalt spam en schelden weg', logboek: 'Houdt bij wat er gebeurt', tickets: 'Leden vragen je team om hulp',
  };
  const aantal = (n, een, meer) => `${n.toLocaleString('nl-NL')} ${n === 1 ? een : meer}`;
  function standVan(m) {
    const i = srv.instellingen[m];
    if (srv.opSlot[m]) return 'Mag jij niet wijzigen';   // de bot stuurt dan ook geen instellingen mee
    if (!i.aan) return KORT[m];
    const plek = (id, lijst = srv.kanalen, teken = '#') => { const k = lijst.find(x => x.id === id); return k ? `${teken}${k.naam}` : 'een verborgen kanaal'; };
    const rolNaam = id => srv.rollen.find(x => x.id === id)?.naam ?? 'verwijderde rol';
    switch (m) {
      case 'welkom': case 'afscheid': return `In ${plek(i.kanaal)}`;
      case 'autorol': return [i.rol && `Leden: ${rolNaam(i.rol)}`, i.rolBots && `bots: ${rolNaam(i.rolBots)}`].filter(Boolean).join(', ');
      case 'rolmenu': return `${aantal(i.rollen.length, 'rol', 'rollen')} in ${plek(i.kanaal)}`;
      case 'levels': return srv.levels.aantal ? `${aantal(srv.levels.aantal, 'lid', 'leden')} met punten` : 'Nog niemand heeft punten';
      case 'giveaways': { const n = srv.giveaways.filter(g => g.actief).length; return n ? `${n} ${n === 1 ? 'loopt' : 'lopen'} nu` : 'Er loopt er nu geen'; }
      case 'verjaardagen': return `${aantal(srv.jarigen ?? 0, 'verjaardag', 'verjaardagen')} in ${plek(i.kanaal)}`;
      case 'radio': return i.vast ? `Altijd aan in ${plek(i.kanaal, srv.voice, '')}` : 'Klaar voor /play en /radio';
      case 'eigenkanaal': return `Via ${plek(i.kanaal, srv.voice, '')}`;
      case 'socials': return `${aantal(i.lijst.length, 'account', 'accounts')} in ${plek(i.kanaal)}`;
      case 'moderatie': return `${aantal(['flood', 'herhaal', 'mentions', 'caps', 'emoji', 'invites', 'links', 'ip'].filter(k => i[k]).length + (i.woorden.length ? 1 : 0), 'regel', 'regels')} aan`;
      case 'logboek': return `In ${plek(i.kanaal)}`;
      case 'tickets': return `${aantal(i.soorten.length, 'soort', 'soorten')} in ${plek(i.kanaal)}`;
    }
  }
  // volgorde en groepjes in het menu en op het stickervel
  const GROEPEN = { Binnenkomst: ['welkom', 'afscheid', 'autorol', 'rolmenu'], Gezelligheid: ['levels', 'giveaways', 'verjaardagen', 'radio', 'eigenkanaal', 'socials'], Team: ['moderatie', 'logboek', 'tickets'] };
  const VOLGORDE = Object.values(GROEPEN).flat();

  // soorten in het logboek, in groepjes: [naam, wat erin komt]
  const LOGGROEPEN = {
    Leden: { joinleave: ['Komen en gaan', 'Wie er binnenkomt, vertrekt, gekickt of verbannen wordt'], invite: ['Uitnodigingen', 'Welke invites er zijn, en via wie iemand binnenkwam'], member: ['Straffen via de bot', 'Wie /ban, /kick of /timeout gebruikte, en waarom'] },
    Gesprekken: { message: ['Berichten', 'Bewerkte en verwijderde berichten, met de oude tekst'], voice: ['Voice', 'Wie een voicekanaal in of uit gaat, muten en deafen'] },
    Server: { server: ['Wijzigingen', 'Kanalen, rollen en wat er in dit dashboard verandert'], default: ['Automatische moderatie', 'Spam, reclame en woorden die de bot weghaalde'] },
  };
  const SOORTEN = Object.assign({}, ...Object.values(LOGGROEPEN));

  // ---------- voorbeeld ----------
  function rijk(tekst, w) {   // invulwoorden, **vet** en kanaalvermeldingen zoals Discord ze toont
    return String(tekst).split(/(\{\w+\}|<#\d+>|\*\*[^*]+\*\*)/g).filter(Boolean).map(d => {
      if (d === '{lid}') return w.atLid === false ? w.naam : el('span', { class: 'at' }, `@${w.naam}`);
      if (/^\{\w+\}$/.test(d)) return String(w[d.slice(1, -1)] ?? d);
      if (d.startsWith('<#')) return el('span', { class: 'at' }, `#${srv?.kanalen.find(k => k.id === d.slice(2, -1))?.naam ?? 'kanaal'}`);
      if (d.startsWith('**') && d.length > 4) return el('strong', {}, rijk(d.slice(2, -2), w));
      return d;
    });
  }
  const bericht = (...inhoud) => el('div', { class: 'dc' }, el('img', { class: 'bot', src: BOT_PLAATJE, alt: '' }),
    el('div', {}, el('div', { class: 'wie' }, "GwnLarss Studio's", el('i', {}, 'APP')), inhoud));
  const welkomVoorbeeld = (v, w) => {
    const embed = el('div', { class: 'embed' }, el('div', {}, v.titel && el('div', { class: 'titel tekst' }, rijk(v.titel, { ...w, atLid: false })), v.tekst && el('div', { class: 'tekst' }, rijk(v.tekst, w))),
      w.avatar ? el('img', { src: w.avatar, alt: '' }) : el('span', { class: 'foto', 'aria-hidden': 'true' }, [...w.naam][0]), el('div', { class: 'voet' }, `Lid #${w.aantal.toLocaleString('nl-NL')}`));
    embed.style.borderLeftColor = v.kleur;
    return bericht(el('div', { class: 'tekst' }, rijk('{lid}', w)), embed);
  };
  const gegevens = () => ({ naam: srv.jij.naam, avatar: srv.jij.avatar, server: srv.naam, aantal: srv.leden, level: 5 });

  // ---------- schermen ----------
  // losse stickers naast de kop, met de muis te verslepen
  function losseStickers() {
    let boven = 1;
    return el('div', { class: 'los', 'aria-hidden': 'true' }, [['levels', 2, 2, -9], ['moderatie', 25, 0, 7], ['welkom', 50, 6, -4], ['eigenkanaal', 76, 0, 10], ['logboek', 11, 50, 6], ['afscheid', 37, 53, -7], ['autorol', 63, 49, 5]].map(([m, x, y, hoek]) => {
      const p = glSticker(m);
      p.style.cssText = `left:${x}%;top:${y}%;rotate:${hoek}deg`;
      let dx = 0, dy = 0;
      p.addEventListener('pointerdown', b => {
        if (b.pointerType !== 'mouse' || b.button) return;   // met een vinger moet je gewoon kunnen scrollen
        b.preventDefault(); p.setPointerCapture(b.pointerId); p.style.zIndex = ++boven;
        const bx = dx, by = dy, mee = v => { dx = bx + v.clientX - b.clientX; dy = by + v.clientY - b.clientY; p.style.translate = `${dx}px ${dy}px`; };
        p.addEventListener('pointermove', mee); p.addEventListener('lostpointercapture', () => p.removeEventListener('pointermove', mee), { once: true });
      });
      return p;
    }));
  }

  function start(fout) {
    account.replaceChildren();
    document.body.className = 'voor';
    document.querySelector('meta[name=theme-color]').content = '#7a4be0';
    document.title = "De Discord-bot van GwnLarss Studio's";
    const kamer = glHuiskamer({ el, welkomVoorbeeld }), doe = (t, wat) => el('button', { type: 'button', onclick: () => kamer.doe[wat]() }, t);
    const inloggen = () => el('a', { class: 'knop', href: INLOGGEN }, 'Inloggen met Discord');
    toon(el('div', { class: 'start' },
      fout && el('div', { class: 'let-op' }, el('p', {}, fout)),
      el('div', { class: 'held' },
        el('div', {}, el('h1', {}, 'Zet mijn bot in jouw Discord'),
          el('p', {}, 'Hij zwaait nieuwe mensen binnen, gooit reclame eruit en houdt bij wie het meest kletst. Jij kiest wat aan staat.'),
          el('div', { class: 'rij' }, inloggen(), el('a', { class: 'knop wit', href: '?voorbeeld' }, 'Eerst uitproberen'))),
        losseStickers()),
      kamer,
      el('p', { class: 'doe' }, 'Dit is een nepserver, dus ga je gang: ', doe('plak een invite-link', 'invite'), ', ', doe('scheld iemand uit', 'scheld'), ', ', doe('kies een rol', 'rol'), ', ', doe('open een ticket', 'ticket'), ', ', doe('bedien de muziek', 'muziek'), ', ', doe('doe mee met de giveaway', 'giveaway'), ' of ', doe('typ een /', 'slash'), '. Daarna zie je in ', doe('#logboek', 'logboek'), ' wat de bot deed.'),
      el('div', { class: 'tussenkop' }, el('h2', {}, 'Dit zit erin'), el('p', {}, 'Klik op een sticker om te zien wat je kunt instellen.')),
      el('ul', { class: 'vel' }, VOLGORDE.map(m => [m, MODULES[m]]).map(([m, [n, t]]) => el('li', {}, el('a', { href: `?voorbeeld#1001/${m}` }, glSticker(m), el('b', {}, n), el('span', { class: 'vel-tekst' }, t)))),
        el('li', { class: 'vel-merk', 'aria-hidden': 'true' }, el('img', { src: '/gwnlarss-studios-emote.png', alt: '' }))),
      el('div', { class: 'slot' },
        el('div', {}, el('h2', {}, 'Ook in jouw server?'), el('p', {}, 'Het kost niks. Je logt in, kiest je server en voegt de bot toe. Daarna staat alles uit tot jij iets aanzet. Je hebt wel het recht “Server beheren” nodig.'), inloggen()),
        el('div', { class: 'slot-klein' }, el('h3', {}, 'Wat bewaart de bot?'), el('p', {}, 'Je Discord-naam, je profielfoto en je serverlijst (7 dagen, of tot je uitlogt), de instellingen van je server, de punten voor levels, verjaardagen en deelnemers aan giveaways, en 30 dagen lang wie door de moderatie is aangepakt. Berichten niet: het logboek staat in je eigen server.'),
          el('h3', {}, 'Kom je er niet uit?'), el('p', {}, 'Vraag het in ', el('a', { href: 'https://discord.gg/NDBSrTyhSw', target: '_blank', rel: 'noopener' }, 'mijn Discord'), '.')))));
  }

  function accountBalk() {
    if (VOORBEELD) {
      document.querySelector('.kop').after(el('p', { class: 'strook' }, 'Dit is een voorbeeld met een verzonnen server. Klik en wijzig wat je wilt, er gebeurt niets in het echt.'));
      return account.replaceChildren(el('a', { class: 'knop stil klein', href: location.pathname }, 'Voorbeeld sluiten'));
    }
    account.replaceChildren(ik.avatar ? el('img', { src: ik.avatar, alt: '' }) : '', el('span', {}, ik.naam),
      el('button', { class: 'knop stil klein', type: 'button', onclick: async () => {
        try { await api('uitloggen', {}); } catch (e) { if (e.status !== 401) return fout(e); }
        ik = srv = null; vuil = false; history.replaceState(null, '', location.pathname); start();
      } }, 'Uitloggen'));
  }

  function kiezen() {
    srv = null;
    document.title = 'Kies een server, GwnLarss';
    toon(el('div', { class: 'keuze' }, el('h1', {}, 'Kies een server'),
      ik.servers.length
        ? el('ul', { class: 'servers' }, ik.servers.map(s => el('li', {}, el('a', { href: `#${s.id}` }, icoon(s), el('span', { class: 'naam' }, s.naam), el('span', { class: 'dim' }, leden(s.leden))))))
        : el('p', { class: 'uitleg' }, 'De bot zit nog niet in een server die jij beheert.'),
      ik.zonderBot.length > 0 && [el('h2', {}, 'Bot toevoegen'), el('p', { class: 'dim' }, VOORBEELD ? 'In het echt opent Discord nu en geef je toestemming. Hier staat de bot er meteen in.' : 'Discord opent in een nieuw tabblad. Kom daarna hier terug: je server staat er dan meteen bij.'),
        el('ul', { class: 'servers' }, ik.zonderBot.map(s => el('li', {}, el('a', VOORBEELD ? { href: '#', onclick: async e => { e.preventDefault(); ik = await api(`toevoegen/${s.id}`); kiezen(); meld(`De bot zit nu in ${s.naam}.`); } } : { href: `${ik.uitnodigen}&guild_id=${s.id}&disable_guild_select=true`, target: '_blank', rel: 'noopener' }, icoon(s), el('span', { class: 'naam' }, s.naam), el('span', { class: 'actie' }, 'Toevoegen')))))],
      !VOORBEELD && el('p', { class: 'klein-druk' }, 'Staat je server er niet bij? ', el('a', { href: INLOGGEN }, 'Haal je serverlijst opnieuw op'), '. Je hebt in die server het recht “Server beheren” nodig.')));
  }

  let huidig = null;   // open onderdeel, null = overzicht
  function tekenServer(module = null) {
    vuil = false; huidig = module;
    document.title = `${module ? MODULES[module][0] : 'Overzicht'}, ${srv.naam}`;
    const zij = el('aside', { class: 'zij' },
      el('div', { class: 'server' }, icoon(srv), el('div', {}, el('b', {}, srv.naam), el('a', { href: '#' }, 'Andere server'))),
      springLijst(module),
      el('nav', { class: 'menu', 'aria-label': 'Onderdelen' }, el('a', { href: `#${srv.id}`, 'aria-current': !module && 'page' }, 'Overzicht'),
        Object.entries(GROEPEN).map(([groepNaam, ms]) => [el('p', { class: 'menu-groep' }, groepNaam), ms.map(m => el('div', { class: `menu-rij${m === module ? ' open' : ''}` }, el('a', { href: `#${srv.id}/${m}`, 'aria-current': m === module && 'page' }, MODULES[m][0], srv.problemen[m] && el('span', { class: 'stand let' }, 'Let op')), snelSchakel(m)))])));
    toon(el('div', { class: 'werk' }, zij, el('section', { class: 'inhoud' }, module ? moduleScherm(module) : overzicht())));
    if (wachtFout) { const t = wachtFout; wachtFout = null; if (!bijVeld(t)) meld(t, true); }
  }
  // op een telefoon: alle onderdelen in één keuzelijst, met erbij wat er aan staat
  function springLijst(module) {
    const s = el('select', { 'aria-label': 'Ga naar een onderdeel', onchange: () => { const naar = s.value; s.value = module ?? ''; location.hash = naar ? `${srv.id}/${naar}` : srv.id; } }, el('option', { value: '' }, 'Overzicht'),
      Object.entries(GROEPEN).map(([g, ms]) => el('optgroup', { label: g }, ms.map(m => el('option', { value: m }, `${MODULES[m][0]}${srv.instellingen[m].aan ? ' (aan)' : ''}`)))));
    s.value = module ?? '';
    return el('div', { class: 'spring' }, s);
  }

  // een fout die bij één veld hoort, komt onder dat veld te staan
  let wachtFout = null;
  function bijVeld(tekst) {
    const form = app.querySelector('.inhoud form'); if (!form) return false;
    const zoek = /kanaal is nog niet gekozen/i.test(tekst) ? '[name=kanaal]' : /zender/i.test(tekst) ? '[name=zender]' : /minstens één rol/i.test(tekst) ? '[data-lijst=rollen]' : /eerst een rol/i.test(tekst) ? '[name=rol]' : /soort ticket/i.test(tekst) ? '[data-lijst=soorten]' : null;
    const doel = zoek && form.querySelector(zoek); if (!doel) return false;
    const vak = doel.matches('select') ? doel : doel.querySelector('button, select, input'), plek = doel.closest('.veld') ?? doel;
    if (!vak || vak.closest('[hidden]')) return false;
    form.querySelector('.veldfout')?.remove();
    const p = el('p', { class: 'veldfout', id: 'veldfout' }, tekst);
    vak.setAttribute('aria-invalid', 'true'); vak.setAttribute('aria-describedby', 'veldfout');
    plek.append(p); vak.focus({ preventScroll: true }); plek.scrollIntoView({ block: 'center' });
    plek.addEventListener('input', () => { p.remove(); vak.removeAttribute('aria-invalid'); vak.removeAttribute('aria-describedby'); }, { once: true });
    return true;
  }

  let netAan = null;   // onderdeel dat zojuist is aangezet: die sticker wordt erop geplakt
  function plakje(m, aan) {
    const p = glSticker(m, !aan);
    if (netAan === m) { p.classList.add('plak'); netAan = null; }
    return p;
  }
  // aan en uit zetten vanuit het zijmenu en het overzicht; mist er nog iets (een kanaal of rol), dan door naar de instellingen
  function snelSchakel(m) {
    const vak = el('input', { type: 'checkbox', role: 'switch', name: `snel-${m}`, checked: srv.instellingen[m].aan, disabled: Boolean(srv.opSlot[m]), 'aria-label': `${MODULES[m][0]} aan of uit`, onchange: async () => {
      const aan = vak.checked, id = srv.id, plek = vak.closest('.zij') ? '.zij' : '.vel';
      if (vuil) { vak.checked = !aan; return meld('Sla eerst je wijzigingen op, of kies Herstel.', true); }
      app.querySelectorAll('[name^="snel-"]').forEach(x => { x.disabled = true; });
      try {
        const nieuw = await api(`server/${id}/bewaar`, { module: m, waarden: { ...srv.instellingen[m], aan } });
        if (!vak.isConnected) return;
        if (aan) netAan = m;
        srv = nieuw; tekenServer(huidig);
        app.querySelector(`${plek} [name="snel-${m}"]`)?.focus({ preventScroll: true });
        meld(`${MODULES[m][0]} staat ${aan ? 'aan' : 'uit'}.`);
      } catch (e) {
        if (!vak.isConnected) return;
        if (aan && e.status === 400) {   // er mist nog iets: ga naar de instellingen en wijs het veld aan
          wachtFout = e.message;
          if (huidig !== m) location.hash = `${id}/${m}`; else tekenServer(huidig);
          return;
        }
        if (e.status !== 401) tekenServer(huidig);
        fout(e);
      }
    } });
    return el('label', { class: 'schakel snel', title: srv.opSlot[m] ? `Hiervoor heb je het recht “${srv.opSlot[m]}” nodig` : null }, vak);
  }

  function overzicht() {
    const totaal = Object.keys(MODULES).length, aan = Object.keys(MODULES).filter(m => srv.instellingen[m].aan).length;
    return [el('h1', {}, srv.naam), el('p', { class: 'uitleg' }, `${leden(srv.leden)}. ${aan ? `${aan} van de ${totaal} onderdelen ${aan === 1 ? 'staat' : 'staan'} aan.` : 'Alles staat nog uit. Kies hieronder waar je mee wilt beginnen.'}`),
      el('div', { class: 'vel stand-vel' }, Object.entries(GROEPEN).map(([g, ms]) => el('section', {}, el('h2', {}, g), el('ul', {}, ms.map(m => {
        const let_op = srv.problemen[m]?.[0];
        return el('li', {}, el('a', { href: `#${srv.id}/${m}` }, plakje(m, srv.instellingen[m].aan), el('span', { class: 'wat' }, el('b', {}, MODULES[m][0]), el('span', { class: `vel-tekst${let_op ? ' let' : ''}` }, let_op ? `Let op: ${let_op}` : standVan(m)))), snelSchakel(m));
      }))))),
      srv.kanWissen && el('div', { class: 'gevaar' }, el('h3', {}, 'Alles wissen'), el('p', { class: 'dim' }, 'Verwijdert alle instellingen en levels van deze server. Dit kan niet ongedaan worden gemaakt.'),
        el('button', { class: 'knop stil klein wissen', type: 'button', onclick: async () => {
          if (!confirm(`Alle instellingen en levels van ${srv.naam} definitief wissen?`)) return;
          try { srv = await api(`server/${srv.id}/wis`, {}); tekenServer(); meld('Alles is gewist.'); } catch (e) { fout(e); }
        } }, 'Wis gegevens van deze server'))];
  }

  // ---------- formulieren ----------
  let volg = 0;
  const veld = (label, invoer, tip) => {
    const id = `v${++volg}`;
    (invoer.matches('input,select,textarea') ? invoer : invoer.querySelector('input,select,textarea')).id = id;
    return el('div', { class: 'veld' }, el('label', { for: id }, label), invoer, tip && el('p', { class: 'tip' }, tip));
  };
  const schakel = (naam, aan, label, tip, groot) => el('label', { class: `schakel${groot ? ' groot' : ''}` }, el('input', { type: 'checkbox', role: 'switch', name: naam, checked: Boolean(aan) }), el('span', {}, el('b', {}, label), tip && el('span', { class: 'dim' }, tip)));
  function kanaalLijst(naam, waarde, leeg, lijst = srv.kanalen) {
    const s = el('select', { name: naam }, el('option', { value: '' }, leeg)), groepen = new Map();
    for (const k of lijst) {
      let doel = s;
      if (k.groep) {
        if (!groepen.has(k.groep)) groepen.set(k.groep, s.appendChild(el('optgroup', { label: k.groep })));
        doel = groepen.get(k.groep);
      }
      doel.append(el('option', { value: k.id, disabled: k.kan === false && k.id !== waarde }, `${lijst === srv.kanalen ? '# ' : ''}${k.naam}${k.kan === false ? ' (bot mag hier niet schrijven)' : ''}`));
    }
    if (waarde && !lijst.some(k => k.id === waarde)) s.append(el('option', { value: waarde }, 'Huidig kanaal (voor jou niet zichtbaar of verwijderd)'));
    s.value = waarde ?? '';
    return s;
  }
  const tekstvak = (naam, waarde, max, woorden, kort) => {
    const t = kort ? el('input', { type: 'text', name: naam, maxlength: String(max) }) : el('textarea', { name: naam, maxlength: String(max) });
    t.value = waarde ?? '';
    return el('div', {}, t, el('div', { class: 'codes' }, Object.entries(woorden).map(([code, uitleg]) => el('button', { type: 'button', title: uitleg, 'aria-label': `${uitleg} invoegen`, onclick: () => {
      t.setRangeText(code, t.selectionStart, t.selectionEnd, 'end'); t.focus(); t.dispatchEvent(new Event('input', { bubbles: true }));
    } }, code))));
  };
  const LID = { '{lid}': 'Vermelding van het lid', '{naam}': 'Naam van het lid', '{server}': 'Naam van je server', '{aantal}': 'Aantal leden' };
  const kies = (...k) => Object.fromEntries(k.map(x => [x, LID[x]]));

  function kleurVeld(waarde) {
    const vrij = el('input', { type: 'color', name: 'kleur', value: waarde, 'aria-label': 'Eigen kleur' });
    const stalen = [['#ff4fa3', 'Roze'], ['#7a4be0', 'Paars'], ['#4a9bf0', 'Blauw'], ['#4cc38a', 'Groen'], ['#ffc94a', 'Geel'], ['#ed4245', 'Rood']].map(([k, n]) => {
      const b = el('button', { type: 'button', class: 'staal', 'aria-label': n, title: n, onclick: () => { vrij.value = k; vrij.dispatchEvent(new Event('input', { bubbles: true })); } });
      b.style.background = k; b._k = k;
      return b;
    });
    const bij = () => stalen.forEach(b => b.setAttribute('aria-pressed', String(b._k === vrij.value.toLowerCase())));
    vrij.addEventListener('input', bij); bij();
    return el('fieldset', {}, el('legend', {}, 'Kleur van de rand'), el('div', { class: 'stalen' }, stalen, el('label', { class: 'vrij' }, vrij, 'Eigen kleur')));
  }

  // lijst die je zelf aanvult; lees() haalt de waarden op via _lees
  function zelfLijst(naam, rijen, { max, leeg, maak, knop: knopTekst }) {
    const bak = el('div', { class: 'rijen' }), niets = el('p', { class: 'dim niets' }, leeg);
    const veranderd = () => { niets.hidden = bak.children.length > 0; if (bij) bij.disabled = bak.children.length >= max; };
    const meldVeranderd = () => { veranderd(); lijst.dispatchEvent(new Event('input', { bubbles: true })); };
    const voegToe = item => {
      const { inhoud, waarde } = maak(item), rij = el('div', { class: 'rij-item' }, inhoud, el('button', { type: 'button', class: 'weghalen', 'aria-label': 'Weghalen', title: 'Weghalen', onclick: () => { rij.remove(); meldVeranderd(); } }, '✕'));
      rij._waarde = waarde;
      bak.append(rij);
      return rij;
    };
    const bij = knopTekst && el('button', { type: 'button', class: 'knop stil klein', onclick: () => { const rij = voegToe({}); meldVeranderd(); rij.querySelector('select, input')?.focus(); } }, knopTekst);
    const lijst = el('div', { class: 'zelflijst', 'data-lijst': naam }, niets, bak, bij);
    lijst._lees = () => [...bak.children].map(x => x._waarde()).filter(Boolean);
    lijst._erbij = item => { voegToe(item); meldVeranderd(); };
    rijen.forEach(voegToe); veranderd();
    return lijst;
  }
  const rolLijst = (naam, waarde, leeg) => {
    const x = el('select', { name: naam }, el('option', { value: '' }, leeg), srv.rollen.map(r => el('option', { value: r.id, disabled: Boolean(r.bezwaar) && r.id !== waarde }, r.bezwaar ? `${r.naam} (${r.bezwaar})` : r.naam)));
    if (waarde && !srv.rollen.some(r => r.id === waarde)) x.append(el('option', { value: waarde }, 'Verwijderde rol'));
    x.value = waarde ?? '';
    return x;
  };
  const getal = (naam, waarde, min, max, label) => el('input', { type: 'number', name: naam, min: String(min), max: String(max), value: String(waarde), 'aria-label': label });
  const keuze = (naam, waarde, opties) => { const x = el('select', { name: naam }, opties.map(([v, t]) => el('option', { value: v }, t))); x.value = waarde; return x; };
  // schakelaar met daaronder instellingen die alleen zichtbaar zijn als hij aan staat
  function regel(naam, aan, label, tip, ...extra) {
    const schuif = schakel(naam, aan, label, tip), vak = schuif.querySelector('input');
    const deel = extra.length ? el('div', { class: 'regel-extra' }, extra) : null;
    const bij = () => { if (deel) deel.hidden = !vak.checked; };
    vak.addEventListener('input', bij); bij();
    return el('div', { class: 'mod-regel' }, schuif, deel);
  }
  const groep = (titel, ...inhoud) => el('fieldset', { class: 'loggroep' }, el('legend', {}, titel), inhoud);
  // meerdere kanalen of rollen kiezen: lijstje om uit te kiezen, met blokjes die je weer weg kunt klikken
  function meerkeuze(naam, opties, gekozen, leeg) {
    const blokjes = el('div', { class: 'blokjes' });
    const kies = el('select', { 'aria-label': leeg, onchange: () => { if (kies.value) { zet(kies.value); kies.value = ''; bak.dispatchEvent(new Event('input', { bubbles: true })); } } }, el('option', { value: '' }, leeg), opties.map(o => el('option', { value: o.id }, o.naam)));
    const zet = id => {
      const o = [...kies.options].find(x => x.value === id);
      if (o) o.hidden = o.disabled = true;
      const b = el('button', { type: 'button', title: 'Weghalen', onclick: () => { b.remove(); if (o) o.hidden = o.disabled = false; bak.dispatchEvent(new Event('input', { bubbles: true })); } }, `${opties.find(x => x.id === id)?.naam ?? 'Verwijderd'} ✕`);
      b._id = id; blokjes.append(b);
    };
    const bak = el('div', { class: 'meerkeuze', 'data-lijst': naam }, kies, blokjes);
    bak._lees = () => [...blokjes.children].map(b => b._id);
    gekozen.forEach(zet);
    return bak;
  }

  const PLATFORM = { twitch: ['Twitch', '#9146ff', 'Naam of link, bijvoorbeeld twitch.tv/naam'], youtube: ['YouTube', '#ff0033', '@naam of link van het kanaal'], tiktok: ['TikTok', '#fe2c55', '@naam of link van het profiel'], kick: ['Kick', '#2f9e0c', 'Naam of link, bijvoorbeeld kick.com/naam'] };
  function socialLijst(i) {
    const lijst = zelfLijst('lijst', i.lijst, { max: 15, leeg: 'Nog niemand. Zoek hieronder een account op.', maak: a => {
      const [naam, kleur] = PLATFORM[a.platform], status = srv.socialStatus?.[`${a.platform}:${a.id}`];
      const label = el('b', { class: 'platform' }, naam); label.style.background = kleur;
      const live = schakel('', a.live, 'Live'), posts = ['youtube', 'tiktok'].includes(a.platform) && schakel('', a.posts, "Nieuwe video's");
      return {
        inhoud: [label, el('div', { class: 'wie-social' }, el('strong', {}, a.naam), el('span', { class: status?.fout ? 'stand let' : status?.live ? 'stand aan' : 'dim' }, status?.fout ? 'Nu niet op te vragen' : status?.live ? 'Nu live' : `@${a.login}`)), el('div', { class: 'social-keus' }, live, posts)],
        waarde: () => ({ platform: a.platform, id: a.id, login: a.login, naam: a.naam, avatar: a.avatar, live: live.querySelector('input').checked, posts: posts ? posts.querySelector('input').checked : false }),
      };
    } });
    const platform = el('select', { 'aria-label': 'Platform', onchange: () => { invoer.placeholder = PLATFORM[platform.value][2]; } }, Object.entries(PLATFORM).map(([k, [n]]) => el('option', { value: k }, n)));
    const invoer = el('input', { type: 'text', maxlength: '200', placeholder: PLATFORM.twitch[2], 'aria-label': 'Naam of link van het account', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); zoek.click(); } } });
    const zoek = el('button', { type: 'button', class: 'knop stil klein', onclick: async () => {
      if (!invoer.value.trim()) return invoer.focus();
      zoek.disabled = true; zoek.textContent = 'Zoeken…';
      try {
        const { account } = await api(`server/${srv.id}/zoek`, { platform: platform.value, invoer: invoer.value });
        if (lijst._lees().some(a => a.platform === account.platform && a.id === account.id)) meld(`${account.naam} staat er al in.`, true);
        else if (lijst._lees().length >= 15) meld('Hooguit 15 accounts per server.', true);
        else { lijst._erbij(account); invoer.value = ''; meld(`${account.naam} toegevoegd. Vergeet niet op te slaan.`); }
      } catch (e) { fout(e); } finally { zoek.disabled = false; zoek.textContent = 'Toevoegen'; }
    } }, 'Toevoegen');
    // typen in het zoekveld is nog geen wijziging
    const balk = el('div', { class: 'zoekbalk' }, platform, invoer, zoek);
    for (const soort of ['input', 'change']) balk.addEventListener(soort, e => e.stopPropagation());
    return el('div', {}, lijst, balk);
  }

  const FORM = {
    welkom: i => [veld('Kanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')), veld('Titel', tekstvak('titel', i.titel, 200, kies('{naam}', '{server}'), true)),
      veld('Tekst', tekstvak('tekst', i.tekst, 1500, LID), 'Zet **sterretjes** om woorden die vet moeten zijn.'), kleurVeld(i.kleur)],
    afscheid: i => [veld('Kanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')), veld('Tekst', tekstvak('tekst', i.tekst, 1000, kies('{naam}', '{server}', '{aantal}')))],
    autorol: i => [veld('Rol voor nieuwe leden', rolLijst('rol', i.rol, 'Geen rol')), veld('Rol voor bots', rolLijst('rolBots', i.rolBots, 'Geen rol'), 'Een rol kan alleen als hij lager staat dan de rol van de bot en geen beheerrechten geeft.')],
    rolmenu: i => [veld('Kanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal'), 'De bot plaatst hier één bericht en houdt het zelf bij.'), veld('Titel', tekstvak('titel', i.titel, 200, {}, true)), veld('Tekst erboven', tekstvak('tekst', i.tekst, 1500, {})),
      el('fieldset', {}, el('legend', {}, 'Welke rollen, en voor wie?'), zelfLijst('rollen', i.rollen, { max: 20, leeg: 'Nog geen rollen.', knop: 'Rol toevoegen', maak: x => {
        const rol = rolLijst('', x.rol, 'Kies een rol'), uitleg = el('input', { type: 'text', maxlength: '100', placeholder: 'Voor wie? Bijvoorbeeld: speelt Minecraft', 'aria-label': 'Voor wie is deze rol?' });
        rol.setAttribute('aria-label', 'Rol'); uitleg.value = x.uitleg ?? '';
        return { inhoud: [rol, uitleg], waarde: () => rol.value && { rol: rol.value, uitleg: uitleg.value } };
      } })), schakel('meerdere', i.meerdere, 'Meerdere rollen tegelijk', 'Staat dit uit, dan kan iemand er één kiezen.')],
    socials: i => [veld('Kanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')),
      veld('Wie krijgt een ping?', (() => {
        const x = el('select', { name: 'rol' }, el('option', { value: '' }, 'Niemand'), el('option', { value: srv.id, disabled: !srv.magEveryone && i.rol !== srv.id }, '@everyone'), srv.rollen.map(r => el('option', { value: r.id, disabled: r.ping === false && r.id !== i.rol }, r.naam)));
        x.value = i.rol ?? ''; return x;
      })(), 'Tip: zet deze rol ook bij Rollen kiezen, dan bepalen leden zelf of ze een ping willen.'),
      el('fieldset', {}, el('legend', {}, 'Wie volgt de bot?'), socialLijst(i)),
      veld('Tekst bij live', tekstvak('tekstLive', i.tekstLive, 500, { '{naam}': 'Naam van het account', '{platform}': 'Twitch, YouTube, TikTok of Kick', '{titel}': 'Titel van de stream' }, true)),
      veld('Tekst bij een nieuwe video', tekstvak('tekstPost', i.tekstPost, 500, { '{naam}': 'Naam van het account', '{platform}': 'YouTube of TikTok', '{titel}': 'Titel van de video', '{soort}': 'video of Short' }, true)),
      schakel('opruimen', i.opruimen, 'Live-melding weghalen na de stream', 'Zo staat er nooit een oude stream als live in je kanaal.')],
    giveaways: i => [veld('Vast kanaal', kanaalLijst('kanaal', i.kanaal, 'Elke keer kiezen'), 'Staat alvast klaar als je een giveaway start. Met /giveaway kan het ook vanuit Discord.')],
    verjaardagen: i => [veld('Kanaal voor de felicitaties', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')), veld('Tekst', tekstvak('tekst', i.tekst, 1000, { ...kies('{lid}', '{naam}'), '{leeftijd}': 'Leeftijd, alleen als iemand het jaar invulde' })),
      el('p', { class: 'dim' }, `${srv.jarigen ?? 0} ${srv.jarigen === 1 ? 'lid heeft' : 'leden hebben'} een verjaardag ingevuld. Weghalen kan altijd met /verjaardag-weg.`)],
    radio: i => {
      const keus = el('div', { class: 'regel-extra radio-keus' }, veld('Voicekanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een voicekanaal', srv.voice)), veld('Zender', (() => { const x = el('select', { name: 'zender' }, el('option', { value: '' }, 'Kies een zender'), srv.zenders.map(z => el('option', { value: z.id }, z.naam))); x.value = i.zender ?? ''; return x; })()));
      const vast = schakel('vast', i.vast, 'Radio, de hele dag door', 'De bot blijft in het kanaal en speelt altijd. Na opslaan begint hij binnen een minuut.'), vak = vast.querySelector('input');
      const bij = () => { keus.hidden = !vak.checked; };
      vak.addEventListener('input', bij); bij();
      const kaart = schakel('kaart', i.kaart, 'Draaiende plaat in de chat', 'Een bericht met de platenhoes dat meeverandert met elk nummer, ook bij veel radiozenders.'), kaartVak = kaart.querySelector('input');
      const kaartKeus = el('div', { class: 'regel-extra' }, veld('In welk kanaal?', kanaalLijst('kaartKanaal', i.kaartKanaal, 'Waar /play of /radio is getypt')));
      const bijKaart = () => { kaartKeus.hidden = !kaartVak.checked; };
      kaartVak.addEventListener('input', bijKaart); bijKaart();
      return [veld('Wie mag de muziek bedienen?', (() => { const x = el('select', { name: 'djRol' }, el('option', { value: '' }, 'Iedereen die meeluistert'), srv.rollen.map(r => el('option', { value: r.id }, r.naam))); x.value = i.djRol ?? ''; return x; })(), 'Wie de server beheert, mag altijd.'), kaart, kaartKeus, vast, keus,
        el('p', { class: 'dim' }, 'In Discord: /play voor een nummer, /radio voor een zender, en /skip, /pause, /volume, /queue en /stop. Luistert er 5 minuten niemand, dan gaat de bot weg. Sommige bekende nummers zijn op SoundCloud niet vrij, dan laat de bot een andere versie zien.')];
    },
    tickets: i => [veld('Kanaal voor de knoppen', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')), veld('Titel', tekstvak('titel', i.titel, 200, {}, true)), veld('Tekst erbij', tekstvak('tekst', i.tekst, 1500, {})),
      el('fieldset', {}, el('legend', {}, 'Soorten tickets'), el('p', { class: 'dim' }, 'Elke soort wordt een knop. De begroeting staat bovenaan in het nieuwe ticket.'), zelfLijst('soorten', i.soorten, { max: 5, leeg: 'Nog geen soorten.', knop: 'Soort toevoegen', maak: x => {
        const naam = el('input', { type: 'text', maxlength: '60', placeholder: 'Tekst op de knop', 'aria-label': 'Tekst op de knop' }), begroeting = el('textarea', { maxlength: '1000', placeholder: 'Begroeting, bijvoorbeeld: Hoi {lid}! Wat is er aan de hand?', 'aria-label': 'Begroeting' });
        naam.value = x.naam ?? ''; begroeting.value = x.begroeting ?? '';
        return { inhoud: [naam, begroeting], waarde: () => naam.value.trim() && { id: x.id, naam: naam.value, begroeting: begroeting.value } };
      } })),
      veld('Welke rol helpt?', (() => { const x = el('select', { name: 'staffRol' }, el('option', { value: '' }, 'Alleen beheerders'), srv.rollen.map(r => el('option', { value: r.id }, r.naam))); x.value = i.staffRol ?? ''; return x; })(), 'Deze rol ziet alle tickets en krijgt een ping bij een nieuw ticket.'),
      veld('Categorie', (() => { const x = el('select', { name: 'categorie' }, el('option', { value: '' }, 'Geen categorie'), srv.categorieen.map(c => el('option', { value: c.id }, c.naam))); x.value = i.categorie ?? ''; return x; })(), 'Hier komen de ticketkanalen te staan.'),
      veld('Verslag bewaren in', kanaalLijst('verslagKanaal', i.verslagKanaal, 'Geen verslag'), 'Bij het sluiten zet de bot het hele gesprek als tekstbestand in dit kanaal.'),
      schakel('zelfSluiten', i.zelfSluiten, 'Leden mogen hun eigen ticket sluiten')],
    logboek: i => {
      const rijen = [], stand = el('p', { class: 'dim', role: 'status' });
      const groepen = Object.entries(LOGGROEPEN).map(([groep, soorten]) => el('fieldset', { class: 'loggroep' }, el('legend', {}, groep), Object.entries(soorten).map(([s, [n, uitleg]]) => {
        const schuif = schakel(`soort-${s}`, i.soorten[s], n, uitleg), keus = kanaalLijst(`kanaal-${s}`, i.kanalen[s], 'In het logkanaal');
        keus.setAttribute('aria-label', `Kanaal voor ${n}`);
        const rij = { vak: schuif.querySelector('input'), keus };
        rijen.push(rij);
        return el('div', { class: 'soort' }, schuif, keus);
      })));
      const bij = () => {
        for (const { vak, keus } of rijen) keus.classList.toggle('weg', !vak.checked);
        const aan = rijen.filter(x => x.vak.checked), eigen = new Set(aan.map(x => x.keus.value).filter(Boolean)).size;
        stand.textContent = `${aan.length} van de ${rijen.length} staan aan${eigen ? `, ${eigen} met een eigen kanaal` : ''}.`;
      };
      const alles = aan => { rijen.forEach(x => { x.vak.checked = aan; }); rijen[0].vak.dispatchEvent(new Event('input', { bubbles: true })); };
      const deel = el('div', { class: 'logdeel', oninput: bij }, el('div', { class: 'logkop' }, el('div', {}, el('h2', {}, 'Wat wil je bijhouden?'), stand),
        el('div', { class: 'rij' }, el('button', { type: 'button', class: 'knop stil klein', onclick: () => alles(true) }, 'Alles aan'), el('button', { type: 'button', class: 'knop stil klein', onclick: () => alles(false) }, 'Alles uit'))), groepen);
      bij();
      return [veld('Logkanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal'), 'Kies een kanaal dat alleen je team kan zien. Een soort kan ook een eigen kanaal krijgen.'), deel];
    },
    moderatie: i => {
      const gebied = (naam, w, tip) => { const t = el('textarea', { name: naam, 'aria-label': tip }); t.value = w.join('\n'); return t; };
      const tijd = el('label', { class: 'inline' }, 'Hoe lang, in minuten', getal('timeoutMinuten', i.timeoutMinuten, 1, 1440)), keren = el('label', { class: 'inline' }, 'Vanaf overtreding', getal('naAantal', i.naAantal, 2, 10)), dagen = el('label', { class: 'inline' }, 'Jonger dan (dagen)', getal('nieuwDagen', i.nieuwDagen, 1, 90));
      const straf = keuze('straf', i.straf, [['verwijderen', 'Alleen het bericht weghalen'], ['waarschuwing', 'Weghalen en waarschuwen'], ['timeout', 'Weghalen, waarschuwen en time-out']]);
      const herhaling = keuze('herhaling', i.herhaling, [['niets', 'Steeds dezelfde straf'], ['kick', 'Kicken'], ['ban', 'Verbannen']]);
      const nieuw = keuze('nieuwAccount', i.nieuwAccount, [['niets', 'Niets doen'], ['melden', 'Melden in het logboek'], ['kick', 'Kicken']]);
      const bij = () => { tijd.hidden = straf.value !== 'timeout'; keren.hidden = herhaling.value === 'niets'; dagen.hidden = nieuw.value === 'niets'; };
      for (const x of [straf, herhaling, nieuw]) x.addEventListener('input', bij);
      bij();
      return [
        groep('Spam',
          regel('flood', i.flood, 'Te snel typen', 'Te veel berichten achter elkaar', el('label', { class: 'inline' }, 'Aantal berichten', getal('floodAantal', i.floodAantal, 3, 30)), el('label', { class: 'inline' }, 'Binnen (seconden)', getal('floodSeconden', i.floodSeconden, 2, 60))),
          regel('herhaal', i.herhaal, 'Steeds hetzelfde', '3 keer hetzelfde bericht binnen een minuut'),
          regel('mentions', i.mentions, 'Veel mensen taggen', 'Te veel vermeldingen in één bericht', el('label', { class: 'inline' }, 'Vanaf', getal('mentionsMax', i.mentionsMax, 2, 50))),
          regel('caps', i.caps, 'Schreeuwen', 'Langere berichten met bijna alleen hoofdletters'),
          regel('emoji', i.emoji, "Veel emoji's", "Meer dan 10 emoji's in één bericht")),
        groep('Links',
          regel('invites', i.invites, 'Discord-uitnodigingen', 'Links naar andere Discord-servers'),
          regel('links', i.links, 'Alle andere links', 'Alleen de websites uit je lijst mogen nog', el('label', { class: 'blok' }, 'Deze websites mogen wel, één per regel', gebied('linksMag', i.linksMag, 'Toegestane websites'))),
          regel('ip', i.ip, 'IP-adressen', 'Alleen weghalen met een uitleg, nooit een straf')),
        groep('Verboden woorden', el('div', { class: 'mod-regel' }, gebied('woorden', i.woorden, 'Verboden woorden'), el('p', { class: 'tip' }, 'Eén woord per regel. Schrijfwijzen met cijfers of tekens ertussen herkent de bot ook.'))),
        groep('Straf', el('div', { class: 'mod-regel keuzes' }, el('label', { class: 'blok' }, 'Bij een overtreding', straf), tijd), el('div', { class: 'mod-regel keuzes' }, el('label', { class: 'blok' }, 'Gaat iemand door binnen 24 uur', herhaling), keren)),
        groep('Nieuwe accounts', el('div', { class: 'mod-regel keuzes' }, el('label', { class: 'blok' }, 'Komt er iemand binnen met een vers account', nieuw), dagen)),
        groep('Uitzonderingen', el('div', { class: 'mod-regel' }, el('p', { class: 'tip' }, 'Beheerders en moderators worden altijd met rust gelaten. Hier kies je wie en waar nog meer.'),
          meerkeuze('nietRollen', srv.rollen.map(x => ({ id: x.id, naam: x.naam })), i.nietRollen, 'Rol toevoegen'), meerkeuze('nietKanalen', srv.kanalen.map(x => ({ id: x.id, naam: `# ${x.naam}` })), i.nietKanalen, 'Kanaal toevoegen'))),
      ];
    },
    levels: i => [veld('Bericht bij een nieuw level', kanaalLijst('kanaal', i.kanaal, 'Geen bericht sturen')), veld('Tekst', tekstvak('tekst', i.tekst, 500, { ...kies('{lid}', '{naam}'), '{level}': 'Het nieuwe level' })),
      el('fieldset', {}, el('legend', {}, 'Rollen als beloning'), zelfLijst('beloningen', i.beloningen, { max: 25, leeg: 'Nog geen beloningen.', knop: 'Beloning toevoegen', maak: x => {
        const level = getal('', x.level ?? 5, 1, 200, 'Level'), rol = rolLijst('', x.rol, 'Kies een rol');
        rol.setAttribute('aria-label', 'Rol');
        return { inhoud: [el('label', { class: 'inline' }, 'Vanaf level', level), rol], waarde: () => rol.value && { level: Number(level.value), rol: rol.value } };
      } }))],
    eigenkanaal: i => [veld('Voicekanaal om in te gaan', kanaalLijst('kanaal', i.kanaal, 'Kies een voicekanaal', srv.voice), 'Maak hiervoor in Discord een los voicekanaal, bijvoorbeeld “Maak je eigen kanaal”.'),
      veld('Naam van het nieuwe kanaal', tekstvak('naam', i.naam, 80, kies('{naam}'), true))],
  };
  function lees(module, form) {
    const uit = {};
    for (const [k, v] of new FormData(form)) uit[k] = v;
    for (const c of form.querySelectorAll('input[type=checkbox]')) uit[c.name] = c.checked;
    for (const k of ['kanaal', 'rol', 'rolBots', 'staffRol', 'categorie', 'verslagKanaal', 'djRol', 'zender', 'kaartKanaal']) if (uit[k] === '') uit[k] = null;
    for (const l of form.querySelectorAll('[data-lijst]')) uit[l.dataset.lijst] = l._lees();
    if (module === 'logboek') {
      uit.kanalen = {}; uit.soorten = {};
      for (const s of Object.keys(SOORTEN)) { uit.kanalen[s] = uit[`kanaal-${s}`] || null; uit.soorten[s] = uit[`soort-${s}`]; }
    }
    if (module === 'moderatie') for (const k of ['woorden', 'linksMag']) uit[k] = uit[k].split(/[\n,]/).map(w => w.trim()).filter(Boolean);
    return uit;
  }

  // ---------- muziekspeler ----------
  function muziekSpeler() {
    const id = srv.id, duur = s => (s == null ? '' : `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`);
    const hoes = x => (x.plaatje ? el('img', { class: 'hoes', src: x.plaatje, alt: '', loading: 'lazy' }) : el('span', { class: 'hoes', 'aria-hidden': 'true' }, x.radio ? 'FM' : '♪'));
    const nu = el('div', { class: 'nu' }), rij = el('div', {}), gevonden = el('ol', { class: 'nummers' });
    const kanaal = kanaalLijst('', null, 'Kies een voicekanaal', srv.voice), kanaalVeld = veld('In welk voicekanaal?', kanaal);
    let bezig = false, gekozen = false, sleept = false;
    kanaal.addEventListener('change', () => { gekozen = true; });

    const vraag = body => api(`server/${id}/muziek`, body);
    async function doe(body, klaar) {
      if (bezig) return;
      bezig = true; bak.classList.add('bezig');
      try { teken(await vraag({ ...body, kanaal: kanaal.value || undefined })); if (klaar) meld(klaar); } catch (e) { if (bak.isConnected) fout(e); } finally { bezig = false; bak.classList.remove('bezig'); }
    }
    const knop = (t, body, klaar) => el('button', { type: 'button', class: 'knop stil klein', onclick: () => doe(body, klaar) }, t);
    function teken(s) {
      kanaalVeld.hidden = Boolean(s.kanaal);
      if (s.volume && !sleept && document.activeElement !== schuif) { schuif.value = s.volume; stand.textContent = `${s.volume}%`; }
      if (!gekozen && s.jouwKanaal && srv.voice.some(k => k.id === s.jouwKanaal)) kanaal.value = s.jouwKanaal;
      nu.replaceChildren(...(s.nu
        ? [hoes(s.nu), el('div', { class: 'nu-tekst' }, el('strong', {}, s.nu.naam), el('span', { class: 'dim' }, [s.nu.wie, s.nu.radio ? 'radio' : `${duur(s.nu.tijd)} van ${duur(s.nu.duur)}`, s.kanaal && `in ${s.kanaal.naam}`].filter(Boolean).join(', '))),
          el('div', { class: 'rij' }, s.pauze ? knop('Verder', { wat: 'verder' }) : knop('Pauze', { wat: 'pauze' }), s.rij.length > 0 && knop('Volgende', { wat: 'skip' }), knop('Stop', { wat: 'stop' }, 'Gestopt.'))]
        : [el('p', { class: 'dim' }, 'Er speelt nu niets.')]));
      rij.replaceChildren(...(s.rij.length ? [el('h3', {}, `Wachtrij (${s.rij.length})`), el('ol', { class: 'nummers' }, s.rij.map((x, i) => el('li', {}, hoes(x), el('div', { class: 'nu-tekst' }, el('strong', {}, x.naam), el('span', { class: 'dim' }, [x.wie, duur(x.duur), x.door && `van ${x.door}`].filter(Boolean).join(', '))),
        el('button', { type: 'button', class: 'uit-rij', 'aria-label': `${x.naam} uit de wachtrij halen`, title: 'Uit de wachtrij', onclick: () => doe({ wat: 'weg', plek: i + 1, id: x.id }) }, '✕'))))] : []));
    }
    const term = el('input', { type: 'text', maxlength: '300', placeholder: 'Typ een titel of plak een link', 'aria-label': 'Zoek op SoundCloud', oninput: () => {
      wis.hidden = !term.value; clearTimeout(zoekKlok);
      const wat = term.value.trim();
      if (!wat) return leegZoek();
      // even wachten tot je klaar bent met typen; een half getypte link nog niet opzoeken
      if (/^https?:/i.test(wat) ? /^https?:\/\/[^/]+\/\S{6,}/i.test(wat) : wat.length >= 3) zoekKlok = setTimeout(zoek, 350);
    }, onkeydown: e => { if (e.key === 'Escape' && term.value) { e.preventDefault(); wis.click(); } } }), zoekKnop = el('button', { type: 'submit', class: 'knop stil klein' }, 'Zoeken');
    // veld leeg = resultaten weg; een zoekopdracht die dan nog onderweg is, telt niet meer
    let zoekBeurt = 0, zoekKlok = null;
    const leegZoek = () => { zoekBeurt++; clearTimeout(zoekKlok); gevonden.classList.remove('zoekt'); gevonden.replaceChildren(); };
    const wis = el('button', { type: 'button', class: 'wis', hidden: true, 'aria-label': 'Zoekveld leegmaken', title: 'Leegmaken', onclick: () => { term.value = ''; wis.hidden = true; leegZoek(); term.focus(); } }, '✕');
    async function zoek(zelf) {   // zelf = op de knop geklikt; tijdens het typen geen foutmeldingen tonen
      clearTimeout(zoekKlok);
      const wat = term.value.trim();
      if (!wat) { leegZoek(); if (zelf) term.focus(); return; }
      const beurt = ++zoekBeurt;
      gevonden.classList.add('zoekt');
      try {
        const r = await vraag({ wat: 'zoek', zoek: wat });
        if (beurt !== zoekBeurt) return;   // intussen verder getypt of leeggemaakt
        gevonden.replaceChildren(...(r.gevonden.length ? r.gevonden.map(x => el('li', {}, hoes(x), el('div', { class: 'nu-tekst' }, el('strong', {}, x.titel), el('span', { class: 'dim' }, [x.wie, duur(x.duur)].filter(Boolean).join(', '))),
          el('button', { type: 'button', class: 'knop stil klein', 'aria-label': `Speel ${x.titel}`, onclick: () => doe({ wat: 'nummer', url: x.url }, `${x.titel} staat klaar.`) }, 'Speel'))) : [el('li', { class: 'dim' }, 'Niets gevonden dat vrij te beluisteren is. Probeer een andere titel.')]));
      } catch (x) { if (beurt === zoekBeurt && (zelf || x.status === 401)) fout(x); } finally { if (beurt === zoekBeurt) gevonden.classList.remove('zoekt'); }
    }
    const zoekForm = el('form', { class: 'zoekbalk', novalidate: true, onsubmit: e => { e.preventDefault(); zoek(true); } }, el('div', { class: 'zoekveld' }, term, wis), zoekKnop);
    const zender = el('select', { 'aria-label': 'Zender' }, el('option', { value: '' }, 'Kies een zender'), srv.zenders.map(z => el('option', { value: z.id }, z.naam)));
    const zenderBalk = el('div', { class: 'zoekbalk' }, zender, el('button', { type: 'button', class: 'knop stil klein', onclick: () => (zender.value ? doe({ wat: 'radio', zender: zender.value }, 'De zender start.') : zender.focus()) }, 'Aanzetten'));

    const stand = el('output', {}), schuif = el('input', { type: 'range', min: '1', max: '100', value: String(srv.instellingen.radio.volume ?? 100), 'aria-label': 'Volume', oninput: () => { stand.textContent = `${schuif.value}%`; sleept = true; }, onchange: async () => { try { await vraag({ wat: 'volume', volume: Number(schuif.value) }); srv.instellingen.radio.volume = Number(schuif.value); } catch (e) { fout(e); } finally { sleept = false; } } });
    stand.textContent = `${schuif.value}%`;
    const volume = el('label', { class: 'volume' }, el('span', {}, 'Volume'), schuif, stand);

    const bak = el('div', { class: 'speler' }, el('h2', {}, 'Speler'), nu, volume, kanaalVeld, el('h3', {}, 'Nummer zoeken'), zoekForm, gevonden, el('h3', {}, 'Radiozender'), zenderBalk, rij);
    // elke 5 seconden bijwerken zolang je deze pagina voor je hebt
    const kijk = async () => { if (!bezig && !document.hidden) { try { const s = await vraag({ wat: 'stand' }); if (bak.isConnected && !bezig) teken(s); } catch (e) { if (e.status === 401 && bak.isConnected) fout(e); } } };
    teken({ nu: null, rij: [], kanaal: null }); setTimeout(kijk, 0);
    const klok = setInterval(() => { if (!bak.isConnected) return clearInterval(klok); kijk(); }, 5000);
    return bak;
  }

  async function giveawayActie(body, klaar) {
    if (vuil) return meld('Sla eerst je wijzigingen op.', true);
    const id = srv.id;
    try { const nieuw = await api(`server/${id}/giveaway`, body); if (srv?.id !== id) return; srv = nieuw; tekenServer('giveaways'); meld(klaar); } catch (e) { fout(e); }
  }
  function giveawayForm(i) {
    const rolKeus = leeg => el('select', {}, el('option', { value: '' }, leeg), srv.rollen.map(r => el('option', { value: r.id }, r.naam)));
    const prijs = el('input', { type: 'text', maxlength: '200', placeholder: 'Bijvoorbeeld: een maand Discord Nitro' }), aantal = getal('', 1, 1, 365, 'Hoe lang'), eenheid = el('select', { 'aria-label': 'Eenheid' }, [['60', 'uur'], ['1440', 'dagen'], ['1', 'minuten']].map(([v, t]) => el('option', { value: v }, t)));
    eenheid.value = '1440';
    const winnaars = getal('', 1, 1, 20), kanaal = kanaalLijst('', i.kanaal, 'Kies een kanaal'), alleen = rolKeus('Iedereen'), ping = rolKeus('Niemand'), knop = el('button', { class: 'knop', type: 'submit' }, 'Start giveaway');
    return el('form', { class: 'deel', novalidate: true, onsubmit: async e => {
      e.preventDefault(); knop.disabled = true;
      await giveawayActie({ wat: 'start', prijs: prijs.value, duur: Number(aantal.value) * Number(eenheid.value), winnaars: Number(winnaars.value), kanaal: kanaal.value || null, alleenRol: alleen.value || null, ping: ping.value || null }, 'De giveaway loopt.');
      knop.disabled = false;
    } }, el('h3', {}, 'Nieuwe giveaway'), el('br'), veld('Wat is er te winnen?', prijs), veld('Hoe lang?', el('div', { class: 'duur' }, aantal, eenheid)), veld('Aantal winnaars', winnaars), veld('Kanaal', kanaal), veld('Wie mag meedoen?', alleen), veld('Wie krijgt een ping?', ping), knop);
  }
  function giveawayLijst() {
    const tijd = t => new Date(t).toLocaleString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    return el('div', { class: 'loterij' }, el('h2', {}, 'Lopend en geweest'), srv.giveaways.length
      ? el('ul', {}, srv.giveaways.map(g => el('li', {}, el('div', {}, el('strong', {}, g.prijs), el('span', { class: 'dim' }, `${g.actief ? 'Eindigt' : 'Was klaar op'} ${tijd(g.eindTijd)}${g.kanaal ? ` in #${g.kanaal}` : ''}, ${g.deelnemers} ${g.deelnemers === 1 ? 'deelnemer' : 'deelnemers'}`), !g.actief && el('span', {}, g.gewonnen.length ? `Gewonnen door ${g.gewonnen.join(', ')}` : 'Geen winnaar')),
        g.actief ? el('button', { type: 'button', class: 'knop stil klein', onclick: () => confirm(`"${g.prijs}" nu meteen laten eindigen en loten?`) && giveawayActie({ wat: 'stop', id: g.id }, 'Geloot.') }, 'Nu loten')
          : g.deelnemers > g.gewonnen.length && el('button', { type: 'button', class: 'knop stil klein', onclick: () => confirm('Een extra winnaar loten? De bot maakt dit bekend in het kanaal.') && giveawayActie({ wat: 'loten', id: g.id }, 'Er is een nieuwe winnaar.') }, 'Opnieuw loten'))))
      : el('p', { class: 'dim' }, 'Nog geen giveaways.'));
  }

  // zelf een link plaatsen, bijvoorbeeld van Instagram: dat laat zich niet automatisch volgen
  function deelForm(i) {
    const link = el('input', { type: 'text', inputmode: 'url', maxlength: '500', placeholder: 'https://www.instagram.com/p/…' }), zin = el('input', { type: 'text', maxlength: '500', placeholder: 'Bijvoorbeeld: nieuwe foto staat online!' });
    const knop = el('button', { class: 'knop stil klein', type: 'submit', disabled: !i.kanaal }, 'Plaats in Discord');
    const f = el('form', { class: 'deel', novalidate: true, onsubmit: async e => {
      e.preventDefault();
      if (!link.value.trim()) return link.focus();
      knop.disabled = true;
      try { const r = await api(`server/${srv.id}/deel`, { link: link.value, bericht: zin.value }); link.value = zin.value = ''; meld(r.tekst ?? `Geplaatst in #${r.kanaal}.`); } catch (x) { fout(x); } finally { knop.disabled = false; }
    } }, el('h3', {}, 'Deel zelf een post'), el('p', { class: 'dim' }, 'Instagram laat bots niet meekijken, dus dat kan niet vanzelf. Plak hier de link, dan plaatst de bot hem met een ping. Werkt ook met TikTok, YouTube, X, Facebook en Threads.'), veld('Link', link), veld('Tekst erbij', zin), knop);
    return f;
  }

  function moduleScherm(module) {
    const [naam, uitleg] = MODULES[module], i = srv.instellingen[module], letOp = srv.problemen[module];
    const plaatje = plakje(module, i.aan);
    const kop = [el('div', { class: 'module-kop' }, plaatje, el('div', {}, el('h1', {}, naam), el('p', { class: 'uitleg' }, uitleg))), letOp && el('div', { class: 'let-op' }, letOp.map(t => el('p', {}, t)))];
    if (srv.opSlot[module]) return [...kop, el('p', {}, `Dit onderdeel staat ${i.aan ? 'aan' : 'uit'}. Om het te wijzigen heb je zelf in Discord het recht “${srv.opSlot[module]}” nodig.`)];

    const form = el('form', { novalidate: true, class: ['logboek', 'moderatie'].includes(module) ? 'breed' : null }, schakel('aan', i.aan, '', null, true), FORM[module](i));
    const groot = form.querySelector('[name=aan]'), grootTekst = groot.parentElement.querySelector('b');
    groot.setAttribute('aria-label', `${naam} aan of uit`); groot.setAttribute('aria-describedby', 'stand-tekst'); grootTekst.id = 'stand-tekst';
    const tekenStand = () => { grootTekst.textContent = groot.checked === i.aan ? '' : groot.checked ? 'Gaat aan als je opslaat' : 'Gaat uit als je opslaat'; };
    tekenStand();
    const metVoorbeeld = ['welkom', 'afscheid', 'levels', 'rolmenu', 'socials', 'tickets', 'verjaardagen'].includes(module), vb = el('div', { class: 'voorbeeld' });
    const tekenVoorbeeld = () => {
      if (!metVoorbeeld) return;
      const v = lees(module, form), w = gegevens();
      let b;
      if (module === 'welkom') b = welkomVoorbeeld(v, w);
      else if (module === 'tickets') {
        const e = el('div', { class: 'embed' }, el('div', {}, el('div', { class: 'titel tekst' }, v.titel || 'Hulp nodig?'), el('div', { class: 'tekst' }, rijk(v.tekst, w))));
        e.style.borderLeftColor = '#5865f2';
        b = bericht(e, el('div', { class: 'dc-knoppen' }, v.soorten.map((x, n) => el('span', { class: n ? '' : 'eerst' }, x.naam))));
      } else if (module === 'verjaardagen') {
        const e = el('div', { class: 'embed' }, el('div', {}, el('div', { class: 'titel tekst' }, '🎉 Gefeliciteerd!'), el('div', { class: 'tekst' }, rijk(v.tekst.replaceAll('{leeftijd}', ' en wordt **24**'), w))));
        e.style.borderLeftColor = '#fee75c';
        b = bericht(el('div', { class: 'tekst' }, rijk('{lid}', w)), e);
      } else if (module === 'rolmenu') {
        const e = el('div', { class: 'embed' }, el('div', {}, el('div', { class: 'titel tekst' }, v.titel || 'Kies je rollen'), v.tekst && el('div', { class: 'tekst' }, rijk(v.tekst, w)), el('div', { class: 'tekst' }, v.rollen.map(x => el('div', {}, el('span', { class: 'at' }, `@${srv.rollen.find(q => q.id === x.rol)?.naam ?? 'rol'}`), ` ${x.uitleg}`)))),
          el('div', { class: 'voet' }, v.meerdere ? 'Klik om een rol te krijgen, klik nog eens om hem weg te halen.' : 'Je kunt er één kiezen. Klik nog eens om hem weg te halen.'));
        e.style.borderLeftColor = '#5865f2';
        b = bericht(e, el('div', { class: 'dc-knoppen' }, v.rollen.map(x => el('span', {}, srv.rollen.find(q => q.id === x.rol)?.naam ?? 'rol'))));
      } else if (module === 'socials') {
        const a = v.lijst[0] ?? { naam: 'jouwnaam', platform: 'twitch' }, p = PLATFORM[a.platform], rol = v.rol && (v.rol === srv.id ? 'everyone' : srv.rollen.find(x => x.id === v.rol)?.naam);
        const e = el('div', { class: 'embed' }, el('div', {}, el('div', {}, `${a.naam} is live op ${p[0]}`), el('div', { class: 'titel tekst' }, 'Vanavond samen bouwen')));
        e.style.borderLeftColor = p[1];
        b = bericht(el('div', { class: 'tekst' }, rol && [el('span', { class: 'at' }, `@${rol}`), ' '], rijk(v.tekstLive, { naam: a.naam, platform: p[0], titel: 'Vanavond samen bouwen' })), e, el('div', { class: 'dc-knoppen' }, el('span', {}, `Kijk op ${p[0]}`)));
      } else if (module === 'afscheid') b = bericht(el('div', { class: 'tekst' }, rijk(v.tekst.replaceAll('{lid}', '**{naam}**'), w)));
      else { const e = el('div', { class: 'embed' }, el('div', { class: 'tekst' }, rijk(v.tekst, w))); e.style.borderLeftColor = '#fee75c'; b = bericht(e); }
      vb.replaceChildren(el('p', {}, 'Zo ziet het eruit'), b);
    };
    if (['welkom', 'afscheid', 'socials'].includes(module)) {
      form.append(el('button', { class: 'knop stil', type: 'button', disabled: !i.kanaal, onclick: async e => {
        if (vuil) return meld('Sla eerst je wijzigingen op.', true);
        const knop = e.currentTarget; knop.disabled = true;
        try { const r = await api(`server/${srv.id}/test`, { module }); meld(r.tekst ?? `Testbericht gestuurd in #${r.kanaal}.`); } catch (f) { fout(f); } finally { knop.disabled = false; }
      } }, 'Stuur een testbericht'));
    }
    const opslaan = el('button', { class: 'knop klein', type: 'submit' }, 'Opslaan');
    const balk = el('div', { class: 'bewaar', hidden: true }, el('span', {}, 'Nog niet opgeslagen'),
      el('div', { class: 'rij' }, el('button', { class: 'knop stil klein', type: 'button', onclick: () => tekenServer(module) }, 'Herstel'), opslaan));
    form.append(balk);
    form.addEventListener('input', () => { vuil = true; balk.hidden = false; tekenStand(); tekenVoorbeeld(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!vuil || opslaan.disabled) return;
      const wie = srv.id;
      opslaan.disabled = true; opslaan.textContent = 'Opslaan…';
      try {
        const nieuw = await api(`server/${wie}/bewaar`, { module, waarden: lees(module, form) });
        meld('Opgeslagen.');
        if (form.isConnected) { if (!i.aan && nieuw.instellingen[module].aan) netAan = module; srv = nieuw; tekenServer(module); }
      } catch (f) { if (f.status !== 400 || !bijVeld(f.message)) fout(f); opslaan.disabled = false; opslaan.textContent = 'Opslaan'; }
    });
    tekenVoorbeeld();
    if (module === 'moderatie' && srv.acties?.length) {
      const wanneer = t => new Date(t).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      return [...kop, form, el('div', { class: 'acties' }, el('h2', {}, 'Laatst aangepakt'), el('p', { class: 'uitleg' }, 'De laatste 15 keer dat de bot ingreep. De tekst van het bericht bewaren we niet.'),
        el('ul', {}, srv.acties.map(a => el('li', {}, el('time', {}, wanneer(a.op)), el('strong', {}, a.wie), el('span', {}, a.reden), el('span', { class: 'dim' }, a.actie)))))];
    }
    if (module === 'radio') return [...kop, el('div', { class: 'met-voorbeeld' }, form, i.aan && muziekSpeler())];
    if (module === 'giveaways') return [...kop, el('div', { class: 'met-voorbeeld' }, el('div', {}, form, i.aan && giveawayForm(i)), i.aan && giveawayLijst())];
    if (module === 'socials') return [...kop, el('div', { class: 'met-voorbeeld' }, form, el('div', { class: 'voorbeeld' }, vb, deelForm(i)))];
    const extra = module === 'levels' && srv.levels.aantal > 0 && el('div', {}, el('h2', {}, 'Ranglijst'), el('p', { class: 'uitleg' }, `${srv.levels.aantal} ${srv.levels.aantal === 1 ? 'lid heeft' : 'leden hebben'} punten. Dit is de top 5.`),
      el('table', { class: 'ranglijst' }, el('tbody', {}, srv.levels.top.map(t => el('tr', {}, el('td', {}, t.naam), el('td', {}, `level ${t.level}, ${t.xp.toLocaleString('nl-NL')} punten`))))));
    return [...kop, metVoorbeeld ? el('div', { class: 'met-voorbeeld' }, form, vb) : form, extra];
  }

  function fout(e) {
    if (e.status === 401) { ik = srv = null; vuil = false; return start('Je bent uitgelogd. Log opnieuw in om verder te gaan.'); }
    meld(e.message, true);
  }

  // ---------- adres (#server/onderdeel) ----------
  let vorigeHash = location.hash, beurt = 0, gewisseld = false;
  async function ga() {
    if (!ik) return;
    if (vuil && !confirm('Je hebt wijzigingen die nog niet zijn opgeslagen. Toch verder gaan?')) return history.replaceState(null, '', vorigeHash || location.pathname + location.search);
    const [id, module] = location.hash.slice(1).split('/'), deze = ++beurt;
    vuil = false; vorigeHash = location.hash;
    if (!/^\d+$/.test(id)) return kiezen();
    if (srv?.id !== id) {
      toon(el('p', { class: 'laden', role: 'status' }, 'Server laden…'));
      try { const s = await api(`server/${id}`); if (deze !== beurt) return; srv = s; } catch (e) { if (deze !== beurt) return; if (e.status !== 401) kiezen(); return fout(e); }
    }
    const moetNaarVeld = Boolean(wachtFout);
    if (!moetNaarVeld) scrollTo(0, 0);
    tekenServer(Object.hasOwn(MODULES, module ?? '') ? module : null);
    if (!moetNaarVeld && gewisseld) { const h = app.querySelector('h1'); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    gewisseld = true;
  }
  document.querySelector('.naar-inhoud').addEventListener('click', e => { e.preventDefault(); app.focus(); });   // het #-adres is hier voor de schermen
  addEventListener('hashchange', ga);
  addEventListener('beforeunload', e => { if (vuil) e.preventDefault(); });
  // terug van het toevoegen in Discord: de lijst meteen bijwerken
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !ik || srv || location.hash.length > 1) return;
    try { const d = await api('ik'); if (d.uitgelogd) return; ik = d; if (!srv && location.hash.length <= 1) kiezen(); } catch { /* volgende keer beter */ }
  });

  const FOUTEN = { verlopen: 'Die inlogpoging is verlopen. Probeer het opnieuw.', geannuleerd: 'Je hebt het inloggen geannuleerd.', mislukt: 'Inloggen bij Discord lukte niet. Probeer het over een minuutje opnieuw.' };
  (async () => {
    const f = new URLSearchParams(location.search).get('fout');
    if (f) history.replaceState(null, '', location.pathname + location.hash);
    try { ik = await api('ik'); if (ik.uitgelogd) throw Object.assign(new Error(''), { status: 401 }); } catch (e) {
      ik = null;
      return start(f ? FOUTEN[f] ?? FOUTEN.mislukt : e.status === 401 ? null : e.message);
    }
    document.body.className = ''; document.querySelector('meta[name=theme-color]').content = '#1c1430'; accountBalk(); await ga();
    if (f) meld(FOUTEN[f] ?? FOUTEN.mislukt, true);
  })();
})();
