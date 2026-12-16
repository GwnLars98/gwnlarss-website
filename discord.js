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
    if (VOORBEELD) return (await import('/discord-voorbeeld.js?v=2')).api(pad, body);
    let r;
    try {
      r = await fetch(`${API}/api/dashboard/${pad}`, { credentials: 'include', ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}) });
    } catch { throw Object.assign(new Error('Geen verbinding. Controleer je internet en probeer het opnieuw.'), { status: 0 }); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.fout || 'Er ging iets mis. Probeer het opnieuw.'), { status: r.status });
    return d;
  }
  const icoon = s => (s.icoon ? el('img', { class: 'icoon', src: s.icoon, alt: '' }) : el('span', { class: 'icoon', 'aria-hidden': 'true' }, s.naam.split(/\s+/).map(w => [...w][0]).join('').slice(0, 2)));
  const leden = n => `${n} ${n === 1 ? 'lid' : 'leden'}`;

  const MODULES = {
    welkom: ['Welkomstbericht', 'Een bericht in een kanaal zodra iemand je server binnenkomt.'],
    afscheid: ['Afscheidsbericht', 'Een regel in een kanaal als iemand de server verlaat.'],
    autorol: ['Automatische rol', 'Nieuwe leden krijgen meteen een rol.'],
    logboek: ['Logboek', 'Houdt bij wat er gebeurt: wie er komt en gaat, verwijderde berichten, wijzigingen aan kanalen en rollen.'],
    moderatie: ['Moderatie', 'Haalt spam, scheldwoorden en ongewenste links weg en geeft een time-out.'],
    levels: ['Levels', 'Leden verdienen punten door te chatten. Bekijk ze met /rank en /leaderboard.'],
    eigenkanaal: ['Eigen voicekanaal', 'Wie een bepaald voicekanaal in gaat, krijgt een eigen kanaal. Is het leeg, dan verdwijnt het weer.'],
  };
  const SOORTEN = {
    joinleave: 'Leden komen en gaan', member: 'Bans, kicks en time-outs', message: 'Bewerkte en verwijderde berichten', voice: 'Voicekanalen',
    server: 'Kanalen, rollen en instellingen', invite: 'Uitnodigingen', default: 'Moderatie en overig',
  };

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
      w.avatar ? el('img', { src: w.avatar, alt: '' }) : el('span', { class: 'foto', 'aria-hidden': 'true' }, [...w.naam][0]), el('div', { class: 'voet' }, `Lid #${w.aantal}`));
    embed.style.borderLeftColor = v.kleur;
    return bericht(el('div', { class: 'tekst' }, rijk('{lid}', w)), embed);
  };
  const gegevens = () => ({ naam: srv.jij.naam, avatar: srv.jij.avatar, server: srv.naam, aantal: srv.leden, level: 5 });

  // ---------- schermen ----------
  // startpagina: een klein Discord-venster waarin je per kanaal ziet wat de bot daar plaatst
  const mens = (naam, kleur, tekst, weg) => {
    const foto = el('span', { class: 'bot letter', 'aria-hidden': 'true' }, naam[0]);
    foto.style.background = kleur;
    return el('div', { class: 'dc' }, foto, el('div', {}, el('div', { class: 'wie' }, naam), el('div', { class: `tekst${weg ? ' weg' : ''}` }, tekst)));
  };
  const inzet = (kleur, ...inhoud) => { const e = el('div', { class: 'embed' }, el('div', {}, inhoud)); e.style.borderLeftColor = kleur; return e; };
  const at = naam => el('span', { class: 'at' }, `@${naam}`);
  const DEMO = [
    ['welkom', 'Je kiest zelf het kanaal, de tekst en de kleur.', () => [
      welkomVoorbeeld({ titel: 'Welkom bij {server}!', tekst: 'Leuk dat je er bent, {lid}! Stel je even voor in **#algemeen**.', kleur: '#ff4fa3' }, { naam: 'Sam', server: 'De Huiskamer', aantal: 128 }),
      bericht(el('div', { class: 'tekst' }, el('strong', {}, 'Joost'), ' heeft de server verlaten.'))]],
    ['algemeen', 'Reclame, spam en scheldwoorden gaan weg. Jij bepaalt wat er mag.', () => [
      mens('Noor', '#3aa675', 'wie doet er vanavond mee met Among Us?'), mens('xX_gratis_Xx', '#8d5a3b', 'GRATIS NITRO, join snel discord.gg/ab...', true),
      bericht(el('div', { class: 'tekst' }, '⚠️ ', at('xX_gratis_Xx'), ', let op! Reden: ', el('strong', {}, 'Discord-invite link gepost'), '.')), mens('Sam', '#ff4fa3', 'ik! half negen?')]],
    ['levels', 'Wie meepraat, krijgt punten. Met /rank zie je waar je staat.', () => [
      bericht(inzet('#fee75c', at('Noor'), ' is nu ', el('strong', {}, 'level 12'), '!')), bericht(inzet('#fee75c', at('Sam'), ' is nu ', el('strong', {}, 'level 2'), '!'))]],
    ['logboek', 'Alleen voor je team. Zo zie je later nog wie wat deed.', () => [
      bericht(inzet('#ed4245', el('div', { class: 'titel' }, '🗑️ Bericht verwijderd'), 'xX_gratis_Xx in #algemeen')), bericht(inzet('#57f287', el('div', { class: 'titel' }, '📥 Lid gejoind'), 'Sam, account van 4 jaar geleden')),
      bericht(inzet('#5865f2', el('div', { class: 'titel' }, '📨 Invite gebruikt'), 'Sam is binnengekomen via een invite van ', el('strong', {}, 'Noor')))]],
  ];
  function venster() {
    const berichten = el('div', { class: 'berichten' }), uitleg = el('p', { class: 'onderschrift', 'aria-live': 'polite' });
    const knoppen = DEMO.map(([naam], n) => el('button', { type: 'button', onclick: () => kies(n) }, `# ${naam}`));
    const kies = n => {
      knoppen.forEach((k, x) => k.setAttribute('aria-pressed', String(x === n)));
      berichten.replaceChildren(...DEMO[n][2]()); uitleg.textContent = DEMO[n][1];
    };
    kies(0);
    return el('div', {}, el('div', { class: 'venster' }, el('div', { class: 'kanalen' }, el('b', {}, 'De Huiskamer'), knoppen,
      el('div', { class: 'voice' }, el('span', {}, '🔊 Maak je eigen kanaal'), el('span', {}, "🔊 Noor's kanaal"), el('small', {}, 'Noor'), el('small', {}, 'Sam'))), berichten), uitleg);
  }

  const LOS = [['levels', 2, 4, -9], ['moderatie', 25, 0, 7], ['welkom', 49, 8, -4], ['eigenkanaal', 75, 0, 10], ['logboek', 12, 50, 6], ['afscheid', 37, 52, -7], ['autorol', 62, 50, 5]];
  function losseStickers() {
    let boven = 1;
    return el('div', { class: 'los', 'aria-hidden': 'true' }, LOS.map(([m, x, y, hoek]) => {
      const st = glSticker(m);
      st.style.cssText = `left:${x}%;top:${y}%;rotate:${hoek}deg`;
      st.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button) return;   // met een vinger moet je gewoon kunnen scrollen
        e.preventDefault(); st.setPointerCapture(e.pointerId); st.style.zIndex = ++boven; st.classList.add('vast');
        const b = { x: e.clientX, y: e.clientY, dx: st._dx ?? 0, dy: st._dy ?? 0 };
        const mee = v => { st._dx = b.dx + v.clientX - b.x; st._dy = b.dy + v.clientY - b.y; st.style.translate = `${st._dx}px ${st._dy}px`; };
        const los = () => { st.classList.remove('vast'); st.removeEventListener('pointermove', mee); };
        st.addEventListener('pointermove', mee); st.addEventListener('lostpointercapture', los, { once: true });
      });
      return st;
    }));
  }

  function start(fout) {
    account.replaceChildren();
    document.body.className = 'voor';
    document.title = "De Discord-bot van GwnLarss Studio's";
    toon(el('div', { class: 'start' },
      fout && el('div', { class: 'let-op' }, el('p', {}, fout)),
      el('div', { class: 'start-kop' }, el('h1', {}, 'Zet mijn bot in jouw Discord'), losseStickers()),
      el('div', { class: 'start-twee' }, venster(),
        el('div', { class: 'start-tekst' },
          el('p', {}, 'Klik door de kanalen om te zien wat hij doet. Wil je hem ook? Log in, voeg hem toe aan je server en zet aan wat je nodig hebt. Wat je niet aanzet, doet hij niet.'),
          el('a', { class: 'knop', href: INLOGGEN }, 'Inloggen met Discord'),
          el('p', {}, el('a', { class: 'proef', href: '?voorbeeld' }, 'Eerst uitproberen zonder in te loggen')),
          el('p', { class: 'klein' }, 'Het kost niks. Je hebt wel "Server beheren" nodig in de server die je wilt instellen.'),
          el('details', {}, el('summary', {}, 'Wat bewaart de bot?'), el('p', {}, 'Je Discord-naam en je serverlijst (7 dagen, of tot je uitlogt), de instellingen van je server en de punten voor levels. Berichten niet: het logboek staat in je eigen server.'))))));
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
      !VOORBEELD && el('p', { class: 'klein-druk' }, 'Staat je server er niet bij? ', el('a', { href: INLOGGEN }, 'Haal je serverlijst opnieuw op'), '. Je hebt in die server het recht "Server beheren" nodig.')));
  }

  const standEl = m => {
    const [t, k] = srv.problemen[m] ? ['Let op', 'let'] : srv.instellingen[m].aan ? ['Aan', 'aan'] : ['Uit', ''];
    return el('span', { class: `stand ${k}` }, t);
  };

  function tekenServer(module) {
    vuil = false;
    document.title = `${module ? MODULES[module][0] : 'Overzicht'}, ${srv.naam}`;
    const zij = el('aside', { class: 'zij' },
      el('div', { class: 'server' }, icoon(srv), el('div', {}, el('b', {}, srv.naam), el('a', { href: '#' }, 'Andere server'))),
      el('nav', { class: 'menu', 'aria-label': 'Onderdelen' }, el('a', { href: `#${srv.id}`, 'aria-current': !module && 'page' }, 'Overzicht'),
        Object.entries(MODULES).map(([m, [n]]) => el('a', { href: `#${srv.id}/${m}`, 'aria-current': m === module && 'page' }, n, standEl(m)))));
    toon(el('div', { class: 'werk' }, zij, el('section', { class: 'inhoud' }, module ? moduleScherm(module) : overzicht())));
    const menu = app.querySelector('.menu'), nu = menu.querySelector('[aria-current]');
    if (nu) menu.scrollLeft = nu.offsetLeft - menu.offsetLeft - 16;
  }

  function overzicht() {
    const totaal = Object.keys(MODULES).length, aan = Object.keys(MODULES).filter(m => srv.instellingen[m].aan).length;
    return [el('h1', {}, srv.naam), el('p', { class: 'uitleg' }, `${leden(srv.leden)}. ${aan ? `${aan} van de ${totaal} onderdelen ${aan === 1 ? 'staat' : 'staan'} aan.` : 'Alles staat nog uit. Kies hieronder waar je mee wilt beginnen.'}`),
      el('ul', { class: 'vel' }, Object.entries(MODULES).map(([m, [n, t]]) => {
        const aan = srv.instellingen[m].aan, let_op = srv.problemen[m]?.[0];
        return el('li', {}, el('a', { href: `#${srv.id}/${m}` }, glSticker(m, !aan), el('b', {}, n), el('span', { class: `vel-stand${let_op ? ' let' : aan ? ' aan' : ''}` }, let_op ? 'Let op' : aan ? 'Aan' : 'Uit'), el('span', { class: 'vel-tekst' }, let_op ?? t)));
      }), el('li', { class: 'vel-merk', 'aria-hidden': 'true' }, el('img', { src: '/gwnlarss-studios-emote.png', alt: '' }))),
      srv.kanWissen && el('div', { class: 'gevaar' }, el('h3', {}, 'Alles wissen'), el('p', { class: 'dim' }, 'Verwijdert alle instellingen en levels van deze server. Dit kan niet ongedaan worden gemaakt.'),
        el('button', { class: 'knop stil klein', type: 'button', onclick: async () => {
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

  const FORM = {
    welkom: i => [veld('Kanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')), veld('Titel', tekstvak('titel', i.titel, 200, kies('{naam}', '{server}'), true)),
      veld('Tekst', tekstvak('tekst', i.tekst, 1500, LID), 'Zet **sterretjes** om woorden die vet moeten zijn.'), kleurVeld(i.kleur)],
    afscheid: i => [veld('Kanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal')), veld('Tekst', tekstvak('tekst', i.tekst, 1000, kies('{naam}', '{server}', '{aantal}')))],
    autorol: i => {
      const s = el('select', { name: 'rol' }, el('option', { value: '' }, 'Kies een rol'), srv.rollen.map(r => el('option', { value: r.id, disabled: Boolean(r.bezwaar) && r.id !== i.rol }, r.bezwaar ? `${r.naam} (${r.bezwaar})` : r.naam)));
      s.value = i.rol ?? '';
      return [veld('Rol voor nieuwe leden', s, 'Een rol kan alleen als hij lager staat dan de rol van de bot en geen beheerrechten geeft.')];
    },
    logboek: i => [veld('Logkanaal', kanaalLijst('kanaal', i.kanaal, 'Kies een kanaal'), 'Kies een kanaal dat alleen je team kan zien. Hier komen ook verwijderde berichten in.'),
      el('fieldset', {}, el('legend', {}, 'Wat wil je bijhouden?'), Object.entries(SOORTEN).map(([s, n]) => {
        const k = kanaalLijst(`kanaal-${s}`, i.kanalen[s], 'In het logkanaal');
        k.setAttribute('aria-label', `Kanaal voor ${n}`);
        return el('div', { class: 'soort' }, schakel(`soort-${s}`, i.soorten[s], n), k);
      }))],
    moderatie: i => {
      const w = el('textarea', { name: 'woorden' });
      w.value = i.woorden.join('\n');
      return [el('fieldset', {}, el('legend', {}, 'Wat pakt de bot aan?'), schakel('flood', i.flood, 'Spam', '5 of meer berichten binnen 5 seconden'), schakel('mentions', i.mentions, 'Veel vermeldingen', '5 of meer mensen of rollen in één bericht'),
        schakel('invites', i.invites, 'Uitnodigingen', 'Links naar andere Discord-servers'), schakel('ip', i.ip, 'IP-adressen', 'Alleen verwijderen met een waarschuwing, geen time-out')),
      veld('Verboden woorden', w, 'Eén woord per regel. Schrijfwijzen met cijfers of tekens ertussen herkent de bot ook.'),
      veld('Time-out in minuten', el('input', { type: 'number', name: 'timeoutMinuten', min: '1', max: '1440', value: String(i.timeoutMinuten) })),
      schakel('banBijHerhaling', i.banBijHerhaling, 'Verbannen bij herhaling', 'Bij een tweede overtreding binnen 24 uur volgt een ban. Staat dit uit, dan blijft het bij time-outs.'),
      el('p', { class: 'dim' }, 'Beheerders en moderators worden altijd met rust gelaten.')];
    },
    levels: i => [veld('Bericht bij een nieuw level', kanaalLijst('kanaal', i.kanaal, 'Geen bericht sturen')), veld('Tekst', tekstvak('tekst', i.tekst, 500, { ...kies('{lid}', '{naam}'), '{level}': 'Het nieuwe level' }))],
    eigenkanaal: i => [veld('Voicekanaal om in te gaan', kanaalLijst('kanaal', i.kanaal, 'Kies een voicekanaal', srv.voice), 'Maak hiervoor in Discord een los voicekanaal, bijvoorbeeld "Maak je eigen kanaal".'),
      veld('Naam van het nieuwe kanaal', tekstvak('naam', i.naam, 80, kies('{naam}'), true))],
  };
  function lees(module, form) {
    const uit = {};
    for (const [k, v] of new FormData(form)) uit[k] = v;
    for (const c of form.querySelectorAll('input[type=checkbox]')) uit[c.name] = c.checked;
    for (const k of ['kanaal', 'rol']) if (uit[k] === '') uit[k] = null;
    if (module === 'logboek') {
      uit.kanalen = {}; uit.soorten = {};
      for (const s of Object.keys(SOORTEN)) { uit.kanalen[s] = uit[`kanaal-${s}`] || null; uit.soorten[s] = uit[`soort-${s}`]; }
    }
    if (module === 'moderatie') { uit.woorden = uit.woorden.split(/[\n,]/).map(w => w.trim()).filter(Boolean); uit.timeoutMinuten = Number(uit.timeoutMinuten); }
    return uit;
  }

  let netAan = null;
  function moduleScherm(module) {
    const [naam, uitleg] = MODULES[module], i = srv.instellingen[module], letOp = srv.problemen[module];
    const plaatje = glSticker(module, !i.aan);
    if (netAan === module) { plaatje.classList.add('plak'); netAan = null; }
    const kop = [el('div', { class: 'module-kop' }, plaatje, el('div', {}, el('h1', {}, naam), el('p', { class: 'uitleg' }, uitleg))), letOp && el('div', { class: 'let-op' }, letOp.map(t => el('p', {}, t)))];
    if (srv.opSlot[module]) return [...kop, el('p', {}, `Dit onderdeel staat ${i.aan ? 'aan' : 'uit'}. Om het te wijzigen heb je zelf in Discord het recht "${srv.opSlot[module]}" nodig.`)];

    const form = el('form', { novalidate: true }, schakel('aan', i.aan, `${naam} aanzetten`, null, true), FORM[module](i));
    const metVoorbeeld = ['welkom', 'afscheid', 'levels'].includes(module), vb = el('div', { class: 'voorbeeld' });
    const tekenVoorbeeld = () => {
      if (!metVoorbeeld) return;
      const v = lees(module, form), w = gegevens();
      let b;
      if (module === 'welkom') b = welkomVoorbeeld(v, w);
      else if (module === 'afscheid') b = bericht(el('div', { class: 'tekst' }, rijk(v.tekst.replaceAll('{lid}', '**{naam}**'), w)));
      else { const e = el('div', { class: 'embed' }, el('div', { class: 'tekst' }, rijk(v.tekst, w))); e.style.borderLeftColor = '#fee75c'; b = bericht(e); }
      vb.replaceChildren(el('p', {}, 'Zo ziet het eruit'), b);
    };
    if (['welkom', 'afscheid'].includes(module)) {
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
    form.addEventListener('input', () => { vuil = true; balk.hidden = false; tekenVoorbeeld(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!vuil || opslaan.disabled) return;
      const wie = srv.id;
      opslaan.disabled = true; opslaan.textContent = 'Bezig';
      try {
        const nieuw = await api(`server/${wie}/bewaar`, { module, waarden: lees(module, form) });
        meld('Opgeslagen.');
        if (form.isConnected) { if (!i.aan && nieuw.instellingen[module].aan) netAan = module; srv = nieuw; tekenServer(module); }
      } catch (f) { fout(f); opslaan.disabled = false; opslaan.textContent = 'Opslaan'; }
    });
    tekenVoorbeeld();
    const extra = module === 'levels' && srv.levels.aantal > 0 && el('div', {}, el('h2', {}, 'Ranglijst'), el('p', { class: 'uitleg' }, `${srv.levels.aantal} ${srv.levels.aantal === 1 ? 'lid heeft' : 'leden hebben'} punten. Dit is de top 5.`),
      el('table', { class: 'ranglijst' }, el('tbody', {}, srv.levels.top.map(t => el('tr', {}, el('td', {}, t.naam), el('td', {}, `level ${t.level}, ${t.xp} punten`))))));
    return [...kop, metVoorbeeld ? el('div', { class: 'met-voorbeeld' }, form, vb) : form, extra];
  }

  function fout(e) {
    if (e.status === 401) { ik = srv = null; vuil = false; return start('Je bent uitgelogd. Log opnieuw in om verder te gaan.'); }
    meld(e.message, true);
  }

  // ---------- adres (#server/onderdeel) ----------
  let vorigeHash = location.hash, beurt = 0;
  async function ga() {
    if (!ik) return;
    if (vuil && !confirm('Je hebt wijzigingen die nog niet zijn opgeslagen. Toch verder gaan?')) return history.replaceState(null, '', vorigeHash || location.pathname + location.search);
    const [id, module] = location.hash.slice(1).split('/'), deze = ++beurt;
    vuil = false; vorigeHash = location.hash;
    if (!/^\d+$/.test(id)) return kiezen();
    if (srv?.id !== id) {
      toon(el('p', { class: 'laden' }, 'Server laden'));
      try { const s = await api(`server/${id}`); if (deze !== beurt) return; srv = s; } catch (e) { if (deze !== beurt) return; if (e.status !== 401) kiezen(); return fout(e); }
    }
    tekenServer(Object.hasOwn(MODULES, module ?? '') ? module : null);
    scrollTo(0, 0);
  }
  addEventListener('hashchange', ga);
  addEventListener('beforeunload', e => { if (vuil) e.preventDefault(); });
  // terug van het toevoegen in Discord: de lijst meteen bijwerken
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !ik || srv || location.hash.length > 1) return;
    try { ik = await api('ik'); if (!srv && location.hash.length <= 1) kiezen(); } catch { /* volgende keer beter */ }
  });

  const FOUTEN = { verlopen: 'Die inlogpoging is verlopen. Probeer het opnieuw.', geannuleerd: 'Je hebt het inloggen geannuleerd.', mislukt: 'Inloggen bij Discord lukte niet. Probeer het over een minuutje opnieuw.' };
  (async () => {
    const f = new URLSearchParams(location.search).get('fout');
    if (f) history.replaceState(null, '', location.pathname + location.hash);
    try { ik = await api('ik'); } catch (e) {
      return start(f ? FOUTEN[f] ?? FOUTEN.mislukt : e.status === 401 ? null : e.message);
    }
    document.body.className = ''; accountBalk(); await ga();
    if (f) meld(FOUTEN[f] ?? FOUTEN.mislukt, true);
  })();
})();
