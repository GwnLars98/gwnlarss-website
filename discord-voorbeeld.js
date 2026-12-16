/* Voorbeeld van het dashboard (gwnlarss.nl/discord?voorbeeld). Verzonnen servers die alleen in dit tabblad
   bestaan: er gaat geen enkele vraag naar de bot of naar Discord. Herladen zet alles terug. */
const fout = (tekst, status = 400) => { throw Object.assign(new Error(tekst), { status }); };
const kopie = x => structuredClone(x);
const SOORTEN = ['joinleave', 'member', 'server', 'voice', 'message', 'invite', 'default'];
const alle = w => Object.fromEntries(SOORTEN.map(s => [s, w]));

const leeg = () => ({
  welkom: { aan: false, kanaal: null, titel: 'Welkom bij {server}!', tekst: 'Leuk dat je er bent, {lid}!', kleur: '#5865F2' },
  afscheid: { aan: false, kanaal: null, tekst: '{naam} heeft de server verlaten.' },
  autorol: { aan: false, rol: null },
  logboek: { aan: false, kanaal: null, kanalen: alle(null), soorten: alle(true) },
  moderatie: { aan: false, woorden: [], invites: false, mentions: false, flood: false, ip: false, timeoutMinuten: 10, banBijHerhaling: false },
  levels: { aan: false, kanaal: null, tekst: '{lid} is nu **level {level}**!' },
  eigenkanaal: { aan: false, kanaal: null, naam: "🔊 {naam}'s kanaal" },
});
const maak = (id, naam, leden, kanalen, voice, rollen) => ({
  id, naam, icoon: null, leden,
  kanalen: kanalen.map(([k, groep, kan = true], i) => ({ id: `${id}1${i}`, naam: k, groep, kan })),
  voice: voice.map((k, i) => ({ id: `${id}2${i}`, naam: k, groep: 'Voice' })),
  rollen: rollen.map(([r, bezwaar = null], i) => ({ id: `${id}3${i}`, naam: r, kleur: null, bezwaar })),
  instellingen: leeg(), opSlot: {}, problemen: {}, levels: { aantal: 0, top: [] }, jij: { naam: 'Sam', avatar: null }, kanWissen: true,
});
const ROLLEN = [['Eigenaar', 'geeft beheerrechten'], ['Moderator', 'geeft beheerrechten'], ["GwnLarss Studio's", 'hoort bij een bot of koppeling'], ['Vaste kijker'], ['Lid']];

const huiskamer = maak('1001', 'De Huiskamer', 128, [['welkom', 'Info'], ['mededelingen', 'Info', false], ['algemeen', 'Kletsen'], ['memes', 'Kletsen'], ['levels', 'Kletsen'], ['logboek', 'Team']], ['Maak je eigen kanaal', 'Samen gamen'], ROLLEN);
const kanaal = naam => huiskamer.kanalen.find(k => k.naam === naam).id;
Object.assign(huiskamer.instellingen.welkom, { aan: true, kanaal: kanaal('welkom'), tekst: `Leuk dat je er bent, {lid}! Stel je even voor in <#${kanaal('algemeen')}>.`, kleur: '#ff4fa3' });
Object.assign(huiskamer.instellingen.logboek, { aan: true, kanaal: kanaal('logboek') });
Object.assign(huiskamer.instellingen.moderatie, { aan: true, invites: true, flood: true, woorden: ['sukkel'] });
Object.assign(huiskamer.instellingen.levels, { aan: true, kanaal: kanaal('levels') });
huiskamer.levels = { aantal: 61, top: [['Noor', 12, 8140], ['Joost', 9, 4890], ['Sam', 7, 3015], ['Bibi', 7, 2870], ['Driss', 5, 1720]].map(([naam, level, xp]) => ({ naam, level, xp })) };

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
    if (module === 'autorol') { if (v.aan && !v.rol) fout('Kies eerst een rol.'); } else if (v.aan && !v.kanaal && !['moderatie', 'levels'].includes(module)) {
      fout(module === 'logboek' ? 'Het logkanaal is nog niet gekozen.' : module === 'eigenkanaal' ? 'Het voicekanaal is nog niet gekozen.' : 'Het kanaal is nog niet gekozen.');
    }
    if (module === 'moderatie') v.timeoutMinuten = Math.min(1440, Math.max(1, Math.round(v.timeoutMinuten) || 10));
    s.instellingen[module] = Object.fromEntries(Object.keys(oud).map(k => [k, v[k] ?? (k === 'kanaal' || k === 'rol' ? null : oud[k])]));
  }
  if (actie === 'wis') { s.instellingen = leeg(); s.levels = { aantal: 0, top: [] }; }
  if (actie === 'test') return { tekst: `In een echte server staat dit bericht nu in #${s.kanalen.find(k => k.id === s.instellingen[body.module].kanaal)?.naam}.` };
  return kopie(s);
}
