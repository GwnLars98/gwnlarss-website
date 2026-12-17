/* Voorbeeld van het dashboard (gwnlarss.nl/discord?voorbeeld). Verzonnen servers die alleen in dit tabblad
   bestaan: er gaat geen enkele vraag naar de bot of naar Discord. Herladen zet alles terug. */
const fout = (tekst, status = 400) => { throw Object.assign(new Error(tekst), { status }); };
const kopie = x => structuredClone(x);
const SOORTEN = ['joinleave', 'member', 'server', 'voice', 'message', 'invite', 'default'];
const alle = w => Object.fromEntries(SOORTEN.map(s => [s, w]));

const leeg = () => ({
  welkom: { aan: false, kanaal: null, titel: 'Welkom bij {server}!', tekst: 'Leuk dat je er bent, {lid}!', kleur: '#5865F2' },
  afscheid: { aan: false, kanaal: null, tekst: '{naam} heeft de server verlaten.' },
  autorol: { aan: false, rol: null, rolBots: null },
  rolmenu: { aan: false, kanaal: null, titel: 'Kies je rollen', tekst: '', meerdere: true, rollen: [] },
  socials: { aan: false, kanaal: null, rol: null, opruimen: true, tekstLive: '🔴 **{naam}** is live op {platform}!', tekstPost: '**{naam}** heeft een nieuwe {soort} op {platform}!', lijst: [] },
  logboek: { aan: false, kanaal: null, kanalen: alle(null), soorten: alle(true) },
  moderatie: {
    aan: false, woorden: [], flood: false, floodAantal: 5, floodSeconden: 5, herhaal: false, mentions: false, mentionsMax: 5, caps: false, emoji: false, invites: false, links: false, linksMag: [], ip: false,
    straf: 'timeout', timeoutMinuten: 10, herhaling: 'niets', naAantal: 2, nieuwAccount: 'niets', nieuwDagen: 7, nietKanalen: [], nietRollen: [],
  },
  levels: { aan: false, kanaal: null, tekst: '{lid} is nu **level {level}**!', beloningen: [] },
  tickets: { aan: false, kanaal: null, titel: 'Hulp nodig?', tekst: 'Klik op een knop om een ticket te openen. Alleen jij en het team kunnen het lezen.', categorie: null, staffRol: null, zelfSluiten: true, verslagKanaal: null, soorten: [{ id: 'hulp', naam: 'Ik heb een vraag', begroeting: '' }] },
  giveaways: { aan: false, kanaal: null },
  verjaardagen: { aan: false, kanaal: null, tekst: '{lid} is vandaag jarig{leeftijd}!' },
  radio: { aan: false, djRol: null, volume: 100, kaart: true, kaartKanaal: null, vast: false, kanaal: null, zender: null },
  eigenkanaal: { aan: false, kanaal: null, naam: "🔊 {naam}'s kanaal" },
});
const maak = (id, naam, leden, kanalen, voice, rollen) => ({
  id, naam, icoon: null, leden,
  kanalen: kanalen.map(([k, groep, kan = true], i) => ({ id: `${id}1${i}`, naam: k, groep, kan })),
  voice: voice.map((k, i) => ({ id: `${id}2${i}`, naam: k, groep: 'Voice' })),
  rollen: rollen.map(([r, bezwaar = null], i) => ({ id: `${id}3${i}`, naam: r, kleur: null, bezwaar, ping: true })), magEveryone: true, socialStatus: {}, acties: [], giveaways: [], jarigen: 0,
  zenders: ['NPO Radio 2', 'NPO 3FM', 'Qmusic', 'Radio 538', 'SLAM!', 'Sky Radio', 'Joe'].map(naam => ({ id: naam, naam })), categorieen: [...new Set(kanalen.map(k => k[1]).filter(Boolean))].map((naam, i) => ({ id: `${id}4${i}`, naam })),
  instellingen: leeg(), opSlot: {}, problemen: {}, levels: { aantal: 0, top: [] }, jij: { naam: 'Sam', avatar: null }, kanWissen: true,
});
const ROLLEN = [['Eigenaar', 'geeft beheerrechten'], ['Moderator', 'geeft beheerrechten'], ["GwnLarss Studio's", 'hoort bij een bot of koppeling'], ['Vaste kijker'], ['Meldingen'], ['Minecraft'], ['Lid']];

const huiskamer = maak('1001', 'De Huiskamer', 128, [['welkom', 'Info'], ['mededelingen', 'Info', false], ['algemeen', 'Kletsen'], ['memes', 'Kletsen'], ['levels', 'Kletsen'], ['logboek', 'Team']], ['Maak je eigen kanaal', 'Samen gamen'], ROLLEN);
const kanaal = naam => huiskamer.kanalen.find(k => k.naam === naam).id;
Object.assign(huiskamer.instellingen.welkom, { aan: true, kanaal: kanaal('welkom'), tekst: 'Leuk dat je er bent, {lid}! Stel je even voor in **#algemeen**.', kleur: '#ff4fa3' });
Object.assign(huiskamer.instellingen.logboek, { aan: true, kanaal: kanaal('logboek') });
Object.assign(huiskamer.instellingen.moderatie, { aan: true, invites: true, flood: true, woorden: ['sukkel'] });
Object.assign(huiskamer.instellingen.levels, { aan: true, kanaal: kanaal('levels') });
huiskamer.levels = { aantal: 61, top: [['Noor', 12, 8140], ['Joost', 9, 4890], ['Sam', 7, 3015], ['Bibi', 7, 2870], ['Driss', 5, 1720]].map(([naam, level, xp]) => ({ naam, level, xp })) };

const rol = naam => huiskamer.rollen.find(x => x.naam === naam).id;
Object.assign(huiskamer.instellingen.rolmenu, { aan: true, kanaal: kanaal('welkom'), tekst: 'Klik aan wat bij je past.', rollen: [{ rol: rol('Meldingen'), uitleg: 'wil een ping als er iemand live is' }, { rol: rol('Minecraft'), uitleg: 'speelt mee op de server' }] });
Object.assign(huiskamer.instellingen.levels, { beloningen: [{ level: 10, rol: rol('Vaste kijker') }] });
Object.assign(huiskamer.instellingen.socials, { aan: true, kanaal: kanaal('algemeen'), rol: rol('Meldingen'), lijst: [{ platform: 'twitch', id: 'a', login: 'daan_plays', naam: 'daan_plays', avatar: null, live: true, posts: false }, { platform: 'tiktok', id: 'b', login: 'daanplays', naam: 'Daan', avatar: null, live: true, posts: true }] });
huiskamer.socialStatus = { 'twitch:a': { live: true, fout: null } };
huiskamer.acties = [['free_nitro_4820', 'Discord-invite link gepost', 'Timeout (10 min), 1e overtreding', 12], ['xKevinx', 'Flood (5 berichten in 5s)', 'Timeout (10 min), 1e overtreding', 340], ['bram.exe', 'Verboden taalgebruik gebruikt', 'Timeout (10 min), 2e overtreding', 1600]].map(([wie, reden, actie, min]) => ({ wie, reden, actie, op: Date.now() - min * 60000 }));

Object.assign(huiskamer.instellingen.giveaways, { aan: true, kanaal: kanaal('algemeen') });
Object.assign(huiskamer.instellingen.verjaardagen, { aan: true, kanaal: kanaal('algemeen') });
Object.assign(huiskamer.instellingen.tickets, { soorten: [{ id: 'a', naam: 'Ik heb een vraag', begroeting: 'Hoi {lid}! Wat wil je weten?' }, { id: 'b', naam: 'Iets melden', begroeting: 'Hoi {lid}, vertel wat er gebeurde. Een screenshot helpt.' }] });
huiskamer.jarigen = 19;
huiskamer.giveaways = [{ id: 'g1', prijs: 'Minecraft Java', eindTijd: Date.now() + 2 * 864e5, actief: true, deelnemers: 34, winnaars: 1, gewonnen: [], kanaal: 'algemeen' }, { id: 'g2', prijs: 'Discord Nitro, 1 maand', eindTijd: Date.now() - 6 * 864e5, actief: false, deelnemers: 51, winnaars: 1, gewonnen: ['mirthe'], kanaal: 'algemeen' }];

const servers = [huiskamer, maak('1002', 'Minecraft-avond', 23, [['algemeen', null], ['bouwplannen', null], ['staf', null]], ['Maak je eigen kanaal', 'Mijnschacht'], ROLLEN)];
const zonderBot = [maak('1003', 'Voetbal op zondag', 16, [['algemeen', null], ['opstelling', null]], ['Maak je eigen kanaal'], ROLLEN)];
const kaart = ({ id, naam, icoon, leden }) => ({ id, naam, icoon, leden });

export async function api(pad, body) {
  await new Promise(klaar => setTimeout(klaar, 150));
  const [deel, id, actie] = pad.split('/');
  if (deel === 'ik') return { naam: 'Sam', avatar: null, servers: servers.map(kaart), zonderBot: zonderBot.map(kaart), uitnodigen: null };
  if (deel === 'toevoegen') { const i = zonderBot.findIndex(s => s.id === id); if (i >= 0) servers.push(...zonderBot.splice(i, 1)); return api('ik'); }
  const s = servers.find(x => x.id === id) ?? fout('Deze server bestaat niet in het voorbeeld.', 403);
  if (actie === 'bewaar') {
    const { module, waarden: v } = kopie(body), oud = s.instellingen[module];
    if (module === 'autorol') { if (v.aan && !v.rol && !v.rolBots) fout('Kies eerst een rol.'); } else if (v.aan && !v.kanaal && !['moderatie', 'levels', 'giveaways'].includes(module) && !(module === 'radio' && !v.vast)) {
      fout(module === 'logboek' ? 'Het logkanaal is nog niet gekozen.' : ['eigenkanaal', 'radio'].includes(module) ? 'Het voicekanaal is nog niet gekozen.' : 'Het kanaal is nog niet gekozen.');
    }
    if (module === 'radio' && v.aan && v.vast && !v.zender) fout('Kies een zender.');
    if (module === 'tickets' && v.aan && !v.soorten.length) fout('Voeg minstens één soort ticket toe.');
    if (module === 'rolmenu' && v.aan && !v.rollen.length) fout('Voeg minstens één rol toe.');
    for (const k of ['timeoutMinuten', 'floodAantal', 'floodSeconden', 'mentionsMax', 'naAantal', 'nieuwDagen']) if (k in v) v[k] = Math.max(1, Math.round(v[k]) || oud[k]);
    s.instellingen[module] = Object.fromEntries(Object.keys(oud).map(k => [k, v[k] ?? (['kanaal', 'rol', 'rolBots', 'staffRol', 'categorie', 'verslagKanaal', 'djRol', 'zender', 'kaartKanaal'].includes(k) ? null : oud[k])]));
  }
  if (actie === 'zoek') {
    const login = String(body.invoer).trim().replace(/^https?:\/\//, '').replace(/[/?#]+$/, '').split('/').pop().replace(/^@/, '').slice(0, 30);
    if (!/^[\w.-]{2,}$/.test(login)) fout('Niet gevonden. Controleer de naam of plak de link van het profiel.', 404);
    return { account: { platform: body.platform, id: login.toLowerCase(), login: login.toLowerCase(), naam: login, avatar: null, live: true, posts: ['youtube', 'tiktok'].includes(body.platform) } };
  }
  if (actie === 'muziek') {
    const m = (s.muziek ??= { kanaal: null, nu: null, pauze: false, rij: [] }), zenderNaam = s.zenders.find(z => z.id === body.zender)?.naam;
    if (body.wat === 'zoek') return { gevonden: [['Zomeravond', 'DJ Pannenkoek', 212], ['Zomeravond (remix)', 'Mirthe B.', 187], ['Nachtbus naar huis', 'De Huisband', 244]].map(([titel, wie, duur], i) => ({ titel, wie, duur, url: `nep${i}`, plaatje: null })) };
    if (body.wat === 'nummer' || body.wat === 'radio') {
      if (!m.kanaal && !body.kanaal) fout('Kies eerst een voicekanaal.');
      m.kanaal ??= s.voice.filter(k => k.id === body.kanaal).map(k => ({ id: k.id, naam: k.naam }))[0];
      const [naam, wie, duur] = { nep0: ['Zomeravond', 'DJ Pannenkoek', 212], nep1: ['Zomeravond (remix)', 'Mirthe B.', 187], nep2: ['Nachtbus naar huis', 'De Huisband', 244] }[body.url] ?? [zenderNaam, null, null];
      const x = { id: `m${Math.random()}`, naam, wie, duur, plaatje: null, radio: body.wat === 'radio', door: 'Sam', tijd: 0 };
      if (x.radio) { m.nu = x; m.rij = []; } else if (!m.nu || m.nu.radio) m.nu = x; else m.rij.push(x);
    }
    if (body.wat === 'volume') s.instellingen.radio.volume = body.volume;
    m.volume = s.instellingen.radio.volume;
    if (body.wat === 'pauze') m.pauze = true;
    if (body.wat === 'verder') m.pauze = false;
    if (body.wat === 'skip') m.nu = m.rij.shift() ?? null;
    if (body.wat === 'stop') Object.assign(m, { kanaal: null, nu: null, pauze: false, rij: [] });
    if (body.wat === 'weg') m.rij.splice(body.plek - 1, 1);
    return kopie(m);
  }
  if (actie === 'giveaway') {
    const g = s.giveaways.find(x => x.id === body.id), winnaar = niet => ['Noor', 'sjoerdje04', 'pannenkoek_', 'Bibi', 'Driss'].filter(n => !niet.includes(n)).sort(() => Math.random() - 0.5)[0];
    if (body.wat === 'start') {
      if (!String(body.prijs).trim()) fout('Vul in wat er te winnen is.');
      if (!body.kanaal) fout('Het kanaal is nog niet gekozen.');
      s.giveaways.unshift({ id: `g${Date.now()}`, prijs: body.prijs, eindTijd: Date.now() + body.duur * 60000, actief: true, deelnemers: 0, winnaars: body.winnaars, gewonnen: [], kanaal: s.kanalen.find(k => k.id === body.kanaal)?.naam });
    } else if (body.wat === 'stop') Object.assign(g, { actief: false, eindTijd: Date.now(), gewonnen: g.deelnemers ? [winnaar([])] : [] });
    else if (winnaar(g.gewonnen)) g.gewonnen.push(winnaar(g.gewonnen)); else fout('Er is niemand meer over om te loten.');
  }
  if (actie === 'deel') { if (!/^https:\/\//.test(String(body.link).trim())) fout('Plak de hele link, beginnend met https://'); return { tekst: 'In een echte server staat deze post nu in je kanaal.' }; }
  if (actie === 'wis') { s.instellingen = leeg(); s.levels = { aantal: 0, top: [] }; s.acties = []; s.socialStatus = {}; s.giveaways = []; s.jarigen = 0; }
  if (actie === 'test') return { tekst: `In een echte server staat dit bericht nu in #${s.kanalen.find(k => k.id === s.instellingen[body.module].kanaal)?.naam}.` };
  return kopie(s);
}
