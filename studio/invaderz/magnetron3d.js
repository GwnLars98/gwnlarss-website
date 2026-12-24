// Werkende magnetron voor het Microwave-blok. Vlak en strak, in de kleuren van Invaderz (geen glans of gloed).
// De bediening werkt op twee manieren: klikken op de knoppen van de 3D-magnetron, of met de knoppenrij eronder.
// Zonder WebGL blijft de knoppenrij gewoon werken, alleen zonder 3D.
const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mini = document.getElementById('mini'), plaatje = document.getElementById('plaatje'), melding = document.getElementById('mw-melding'), nuSpeelt = document.getElementById('mw-nu');
// [naam, draaisnelheid plaat, kleur binnenlicht, nummer]
// Per stand een volledig nummer van Invaderz' eigen SoundCloud. drop = seconde waarop de drop valt (gemeten:
// Spotify-fragment tegen de SoundCloud-golfvorm gelegd). Het nummer start zo dat de drop precies op 0:00 valt en speelt daarna helemaal uit.
// reserve = het Spotify-fragment van 30 s, voor als de SoundCloud-speler op een toestel niet wil starten.
const SPOT = 'https://p.scdn.co/mp3-preview/', SCURL = 'https://soundcloud.com/invaderz_official/';
const STANDEN = [
  ['Uptempo', 2.4, 0xff8a4a, { titel: 'RAZORBLADE', wie: 'Invaderz & EQUAL2', sc: SCURL + 'razorblade', drop: 73.8, duur: 159.674, golf: 'https://wave.sndcdn.com/z1uh5wyq8ew5_m.json',
    reserve: { titel: 'RAZORBLADE', wie: 'Invaderz & EQUAL2', mp3: SPOT + '598594c4d714205fdb90bf048c15c05ce79165f5', drop: 3.37, link: 'https://open.spotify.com/track/2EJqJeQ3o19AVek3gmtva0' } }],
  ['Microwave', 3.6, 0xff4a1c, { titel: 'TURN ON THE MICROWAVE', wie: 'Opgekonkerd, EQUAL2 & Invaderz', sc: SCURL + 'turn-on-the-microwave', drop: 49.65, duur: 158.446, golf: 'https://wave.sndcdn.com/cz1IIiHusEn5_m.json',
    reserve: { titel: 'TURN ON THE MICROWAVE', wie: 'Opgekonkerd, EQUAL2 & Invaderz', mp3: SPOT + '9ce574735d39f66250ab25e397977fdcef928ef0', drop: 9.97, link: 'https://open.spotify.com/track/5viyUZt4ff4M0UGjEV7OXI' } }],
  // Bouncezaag staat niet volledig op SoundCloud, dus hier het fragment van Spotify (de drop valt ook op 0:00)
  ['Bouncezaag', 5.2, 0xffc13a, { titel: 'Bouncezaag', wie: 'Opgekonkerd, Invaderz & Gezellige Uptempo',
    reserve: { titel: 'Bouncezaag', wie: 'Opgekonkerd, Invaderz & Gezellige Uptempo', mp3: SPOT + '550cfcc493a8400260a10a2135c6f2033bd7629d', drop: 10.3, link: 'https://open.spotify.com/track/6ZsbW6hPDufPTKIQMEK2Tp' } }],
  // de snelste stand: Technozaag, volledig via SoundCloud (reserve: het Bouncezaag-fragment)
  ['Technozaag', 6.6, 0xf2ead8, { titel: 'Techno Bass (Techno Zaag Edit)', wie: 'Sparkz, Invaderz & Inswennity', sc: SCURL + 'sparkz-techno-bass-invaderz-x-inswennity-techno-zaag-edit-inswennity-2024-live-edit-new-wave-2025-re-edit', drop: 29.97, duur: 94.546, golf: 'https://wave.sndcdn.com/RSQaJngnF0Zf_m.json',
    reserve: { titel: 'Bouncezaag', wie: 'Opgekonkerd, Invaderz & Gezellige Uptempo', mp3: SPOT + '550cfcc493a8400260a10a2135c6f2033bd7629d', drop: 10.3, link: 'https://open.spotify.com/track/6ZsbW6hPDufPTKIQMEK2Tp' } }],
];

// ---------- de magnetron zelf: tijd, stand, deur ----------
const mw = { tijd: 0, loopt: false, deurOpen: rustig, stand: 1, geluid: true, intro: false, tikOp: 0, naDrop: false };
const tekstTijd = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const lijsten = new Set(), op = f => lijsten.add(f), meld = () => { lijsten.forEach(f => f()); geluid.zet(); };
let klok = null;
function tik() {
  if (mw.tijd > 0) mw.tijd--;
  mw.tikOp = performance.now();
  if (mw.tijd === 0) { klaar(); return; }
  meld();
}
function start() {
  if (mw.loopt) return;
  if (mw.tijd === 0) mw.tijd = 30;          // zoals een echte magnetron: start zonder tijd = 30 seconden
  mw.deurOpen = false; mw.loopt = true; mw.naDrop = false; plaatje.classList.remove('ding');
  clearInterval(klok); klok = setInterval(tik, mw.intro ? 450 : 1000); mw.tikOp = performance.now();
  meld();
}
function stop() {
  if (mw.loopt) { mw.loopt = false; clearInterval(klok); }
  else { mw.tijd = 0; mw.intro = false; }   // tweede keer stop: tijd wissen
  mw.naDrop = false; meld();
}
function klaar() {
  const wasIntro = mw.intro;
  clearInterval(klok); mw.loopt = false; mw.intro = false; mw.deurOpen = true; mw.klapOp = performance.now();
  mw.naDrop = !wasIntro && geluid.speelt();  // het nummer loopt door na de drop; daarna pas de ding
  if (!mw.naDrop) setTimeout(geluid.ding, 300);
  void plaatje.offsetWidth; plaatje.classList.add('ding');
  melding.textContent = 'Ding! The microwave is done.';
  meld(); mini.textContent = 'End'; led('End');
}
const ACTIES = {
  plus10: () => { if (mw.intro) stop(); mw.tijd = Math.min(599, mw.tijd + 10); mw.deurOpen = false; meld(); },
  plus30: () => { if (mw.intro) stop(); mw.tijd = Math.min(599, mw.tijd + 30); mw.deurOpen = false; meld(); },
  stand: () => { mw.stand = (mw.stand + 1) % STANDEN.length; melding.textContent = `Power: ${STANDEN[mw.stand][0]}`; mw.naDrop = false; meld(); toonStand(); },
  geluid: () => { mw.geluid = !mw.geluid; meld(); },
  stop, start: () => { if (mw.loopt) { mw.intro = false; mw.tijd = Math.min(599, mw.tijd + 30); meld(); } else { mw.intro = false; start(); } },
  deur: () => { if (mw.loopt) stop(); mw.deurOpen = !mw.deurOpen; mw.naDrop = false; meld(); },
};
function doe(actie) { geluid.piep(actie === 'deur'); ACTIES[actie](); }   // de deurknop piept niet, die klikt de deur open

// ---------- geluid: alleen na een klik, en altijd uit te zetten ----------
// Muziek = het volledige nummer via de SoundCloud-speler onder de magnetron. Is de tijd langer dan het stuk voor de drop,
// dan bromt eerst gewoon de magnetron. Het nummer komt zacht binnen en zwelt aan tot vol volume op de drop.
const geluid = (() => {
  let ctx = null, brom = null, wacht = null, fade = null;
  const zeker = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; };
  const toon = (freq, duur, wanneer = 0, vol = 0.12) => { if (!mw.geluid) return; const c = zeker(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = freq; g.gain.setValueAtTime(vol, c.currentTime + wanneer); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + wanneer + duur); o.connect(g).connect(c.destination); o.start(c.currentTime + wanneer); o.stop(c.currentTime + wanneer + duur + 0.02); };
  // echte opnames van een magnetron (Freesound, CC0: 503571 van nickmaysoundmusic, de knop uit 668982 van vestibule-door): knop, deur open, deur dicht, klaar-piepen en het brommen.
  // Ze worden meteen klaargezet (zonder geluid te maken), zodat ook de eerste klik al de echte piep geeft.
  const buf = {};
  try {
    const los = new OfflineAudioContext(1, 1, 44100);
    ['knop', 'deur-open', 'deur-dicht', 'klaar', 'brom'].forEach(n => fetch(new URL(`geluid/${n}.mp3`, import.meta.url)).then(r => r.arrayBuffer()).then(a => new Promise((ok, nee) => los.decodeAudioData(a, ok, nee))).then(b => { buf[n] = b; }).catch(() => {}));
  } catch {}
  const opname = (naam, vol) => {
    if (!mw.geluid || !buf[naam]) return null; const c = zeker(); if (!c) return null;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf[naam]; g.gain.value = vol; s.connect(g).connect(c.destination); s.start(); return { s, g };
  };
  const ding = () => { if (!opname('klaar', 0.5)) for (let i = 0; i < 3; i++) toon(1320, 0.28, i * 0.42, 0.15); };
  // het brommen van een magnetron die aan staat: de echte opname in een lus, anders zelf gemaakt
  const bromAan = aan => {
    if (aan && !brom && ctx && buf.brom) {
      const c = ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = buf.brom; s.loop = true;
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.7, c.currentTime + 0.25);
      s.connect(g).connect(c.destination); s.start();
      brom = { stop: () => { const t = c.currentTime; g.gain.setTargetAtTime(0.0001, t, 0.08); s.stop(t + 0.5); } };
    } else if (aan && !brom && ctx) {
      const c = ctx, g = c.createGain(), o = c.createOscillator(), lp = c.createBiquadFilter(), n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain();
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      o.type = 'sawtooth'; o.frequency.value = 100; lp.type = 'lowpass'; lp.frequency.value = 260; n.buffer = b; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = 0.7; ng.gain.value = 0.25;
      g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.05, c.currentTime + 0.3);
      o.connect(lp).connect(g); n.connect(nf).connect(ng).connect(g); g.connect(c.destination); o.start(); n.start();
      brom = { stop: () => { const t = c.currentTime; g.gain.setTargetAtTime(0.0001, t, 0.08); o.stop(t + 0.5); n.stop(t + 0.5); } };
    } else if (!aan && brom) { brom.stop(); brom = null; }
  };
  const einde = () => { if (mw.naDrop) { mw.naDrop = false; ding(); meld(); } };

  // --- speler 1: SoundCloud, het volledige nummer ---
  const sc = (() => {
    let widget = null, frame = null, klaar = null, huidig = '', speelt = false, mislukt = false, pos0 = 0, t0 = 0, gecorrigeerd = 0, sindsStart = 0, bijgesteld = false, golf = {}, wilSpelen = false, startTimer = null;
    const api = () => window.SC?.Widget ? Promise.resolve() : new Promise((ok, nee) => { const s = document.createElement('script'); s.src = 'https://w.soundcloud.com/player/api.js'; s.onload = ok; s.onerror = nee; document.head.append(s); });
    const maak = url => {
      if (klaar) return klaar;
      klaar = api().then(() => new Promise(ok => {
        frame = Object.assign(document.createElement('iframe'), { title: 'SoundCloud player', allow: 'autoplay', height: 20 });
        frame.src = 'https://w.soundcloud.com/player/?url=' + encodeURIComponent(url) + '&color=%23ff4a1c&auto_play=false&show_artwork=false&show_comments=false&show_user=true&show_teaser=false&sharing=false&buying=false&download=false&show_playcount=false&hide_related=true';
        document.getElementById('mw-sc').append(frame); huidig = url;
        widget = window.SC.Widget(frame);
        const E = window.SC.Widget.Events;
        widget.bind(E.READY, () => ok());
        widget.bind(E.PLAY, () => { if (!speelt) { sindsStart = performance.now(); bijgesteld = false; } speelt = true; clearTimeout(startTimer); });
        widget.bind(E.PAUSE, () => { speelt = false; });
        widget.bind(E.FINISH, () => { speelt = false; einde(); });
        // houdt de klok en het nummer gelijk. Het starten kost SoundCloud een paar tienden: dat wordt één keer bijgezet, 0,6 s na de start,
        // als het nummer nog bijna stil is (zo hoor je geen sprong). Daarna alleen nog als hij echt hapert (meer dan 0,6 s ernaast).
        widget.bind(E.PLAY_PROGRESS, p => { const echt = p.currentPosition / 1000, moet = pos0 + (performance.now() - t0) / 1000; if (wilSpelen && !mw.naDrop && performance.now() - sindsStart > 600 && (bijgesteld ? Math.abs(echt - moet) > 0.6 && performance.now() - gecorrigeerd > 5000 : (bijgesteld = true, Math.abs(echt - moet) > 0.12))) { gecorrigeerd = performance.now(); widget.seekTo((moet + 0.12) * 1000); } });
      })).catch(() => { mislukt = true; });
      return klaar;
    };
    const fadeIn = sec => { clearInterval(fade); const start = performance.now(); widget.setVolume(2); fade = setInterval(() => { const p = Math.min(1, (performance.now() - start) / (sec * 1000)); widget.setVolume(Math.round(2 * Math.pow(50, p))); if (p >= 1) clearInterval(fade); }, 80); };
    return {
      get mislukt() { return mislukt; },
      get speelt() { return speelt; },
      get bezig() { return wilSpelen; },
      richt(vanaf) { pos0 = vanaf; t0 = performance.now(); },   // waar het nummer volgens de klok hoort te zijn
      speel(nr, vanaf, fadeSec, bijFout) {
        wilSpelen = true; pos0 = vanaf; t0 = performance.now();
        if (!golf[nr.golf]) { golf[nr.golf] = 'laden'; fetch(nr.golf).then(r => r.json()).then(j => { golf[nr.golf] = j.samples; }).catch(() => {}); }
        maak(nr.sc).then(() => {
          if (mislukt || !wilSpelen) return;
          const verder = () => {
            if (!wilSpelen) return;
            const nu = pos0 + (performance.now() - t0) / 1000;
            widget.seekTo(nu * 1000); fadeIn(Math.max(2, fadeSec - (nu - vanaf))); widget.play();
            // speelt hij na 3 s nog niet (sommige telefoons blokkeren dat), dan het fragment van Spotify
            clearTimeout(startTimer); startTimer = setTimeout(() => { if (!speelt && wilSpelen) { mislukt = true; bijFout(); } }, 3000);
          };
          if (huidig !== nr.sc) { huidig = nr.sc; widget.load(nr.sc, { auto_play: false, color: '#ff4a1c', show_artwork: false, sharing: false, buying: false, download: false, show_playcount: false, hide_related: true, callback: verder }); }
          else verder();
        });
      },
      pauze() { wilSpelen = false; clearInterval(fade); clearTimeout(startTimer); if (widget && speelt) widget.pause(); },
      positie() { return speelt ? pos0 + (performance.now() - t0) / 1000 : null; },
      niveau(nr) { const s = golf[nr.golf], p = this.positie(); if (!Array.isArray(s) || p === null) return 0; return Math.max(0, (s[Math.floor(p / (nr.duur || 1) * s.length)] ?? 0) / 140 - 0.6) / 0.4; },
      laatZien(aan) { const v = document.getElementById('mw-sc'); if (v) v.hidden = !aan; },
    };
  })();

  // --- speler 2 (reserve): het Spotify-fragment van 30 s ---
  const fragment = (() => {
    const muziek = new Audio(); muziek.crossOrigin = 'anonymous'; muziek.preload = 'none';
    let volume = null, meter = null, data = null, huidig = '';
    muziek.addEventListener('ended', einde);
    muziek.addEventListener('error', () => { if (muziek.src) melding.textContent = 'The track could not load. The microwave still works, just without music.'; });
    const route = () => { if (volume || !zeker()) return; try { volume = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 256; data = new Uint8Array(meter.frequencyBinCount); ctx.createMediaElementSource(muziek).connect(volume).connect(meter).connect(ctx.destination); } catch { volume = null; } };
    return {
      // in de klik zelf even aanzetten, zodat een telefoon het later ook zonder klik mag afspelen
      ontgrendel() { route(); if (!muziek.src) { muziek.src = STANDEN[mw.stand][3].reserve.mp3; huidig = muziek.src; } const v = muziek.volume; muziek.muted = true; muziek.play().then(() => { if (!this.wil) muziek.pause(); muziek.muted = false; muziek.volume = v; }).catch(() => { muziek.muted = false; }); },
      wil: false,
      get speelt() { return !muziek.paused; },
      speel(r, over) {
        this.wil = true; route();
        if (huidig !== r.mp3) { muziek.src = r.mp3; huidig = r.mp3; }
        const vanaf = r.drop - over;
        if (vanaf < 0) return false;
        if (muziek.paused && volume) { const t = ctx.currentTime, g = volume.gain; g.cancelScheduledValues(t); g.setValueAtTime(0.02, t); g.exponentialRampToValueAtTime(1, t + Math.max(2, over)); }
        if (muziek.paused || Math.abs(muziek.currentTime - vanaf) > 0.2) {
          const zetTijd = () => { try { muziek.currentTime = r.drop - (mw.tijd - (performance.now() - mw.tikOp) / 1000); } catch {} };
          if (muziek.readyState >= 1) zetTijd(); else muziek.addEventListener('loadedmetadata', zetTijd, { once: true });
          muziek.play().catch(() => {});
        }
        return true;
      },
      pauze() { this.wil = false; if (!muziek.paused) muziek.pause(); },
      niveau() { if (!meter || muziek.paused) return 0; meter.getByteFrequencyData(data); return Math.max(0, (data[1] + data[2] + data[3]) / 765 - 0.35) / 0.65; },
    };
  })();

  const stil = () => { clearTimeout(wacht); sc.pauze(); fragment.pauze(); bromAan(false); };
  let eersteKlik = true, vorigeDeur = mw.deurOpen;
  return {
    piep: (stil = false) => { if (!stil && !opname('knop', 0.45)) toon(1760, 0.07); if (eersteKlik && mw.geluid) { eersteKlik = false; fragment.ontgrendel(); } },
    ding: () => { if (ctx) ding(); },
    speelt: () => sc.speelt || fragment.speelt,
    niveau: () => sc.mislukt || !STANDEN[mw.stand][3].sc ? fragment.niveau() : sc.niveau(STANDEN[mw.stand][3]),
    // zet het geluid goed bij de stand van de magnetron
    zet() {
      const nr = STANDEN[mw.stand][3];
      // de deur: klik open of dicht, alleen na een eerste klik (dan bestaat het geluid al)
      if (mw.deurOpen !== vorigeDeur) { vorigeDeur = mw.deurOpen; if (ctx) opname(mw.deurOpen ? 'deur-open' : 'deur-dicht', 0.6); }
      if (!mw.geluid) { stil(); toonNu(null); return; }
      if (mw.naDrop) { bromAan(false); return; }       // na de drop: het nummer speelt helemaal uit
      if (!mw.loopt || mw.intro) { stil(); toonNu(null); return; }
      zeker();
      const over = mw.tijd - (performance.now() - mw.tikOp) / 1000;
      clearTimeout(wacht);
      if (!sc.mislukt && nr.sc) {
        fragment.pauze(); sc.laatZien(true);
        const vanaf = nr.drop - over;
        if (vanaf < 0) { sc.pauze(); bromAan(true); toonNu(nr, 'sc'); wacht = setTimeout(() => geluid.zet(), -vanaf * 1000); return; }
        bromAan(false); toonNu(nr, 'sc');
        if (sc.bezig) sc.richt(vanaf); else sc.speel(nr, vanaf, over, () => geluid.zet());
        return;
      }
      // reserve: het fragment van Spotify
      sc.pauze(); sc.laatZien(false);
      const r = nr.reserve;
      if (!fragment.speel(r, over)) { fragment.pauze(); bromAan(true); toonNu(r, 'spotify'); wacht = setTimeout(() => geluid.zet(), (over - r.drop) * 1000); return; }
      bromAan(false); toonNu(r, 'spotify');
    },
  };
})();
// onder de magnetron: de SoundCloud-speler, of bij de reserve welk fragment er speelt
function toonNu(nr, bron) {
  if (!nuSpeelt) return;
  if (!nr) { if (!mw.naDrop) nuSpeelt.hidden = true; return; }
  nuSpeelt.hidden = false;
  nuSpeelt.querySelector('.mw-fragment').hidden = bron !== 'spotify';
  if (bron === 'spotify') { nuSpeelt.querySelector('a').href = nr.link; nuSpeelt.querySelector('b').textContent = nr.titel; nuSpeelt.querySelector('span').textContent = nr.wie; }
}

// ---------- knoppenrij in html ----------
const rij = document.getElementById('mw-knoppen');
rij.addEventListener('click', e => { const k = e.target.closest('[data-actie]'); if (k) doe(k.dataset.actie); });
function toonStand() { rij.querySelector('[data-actie="stand"] span').textContent = STANDEN[mw.stand][0]; }
op(() => {
  rij.querySelector('[data-actie="geluid"]').setAttribute('aria-pressed', String(!mw.geluid));
  rij.querySelector('[data-actie="geluid"] span').textContent = mw.geluid ? 'Sound on' : 'Sound off';
  rij.querySelector('[data-actie="deur"] span').textContent = mw.deurOpen ? 'Close door' : 'Open door';
  rij.querySelector('[data-actie="start"]').textContent = mw.loopt ? '+30 s' : 'Start';
  // lampjes: aan bij geluid aan, deur open, en bij de stand zolang de oven loopt
  rij.querySelector('[data-actie="geluid"]').classList.toggle('brandt', mw.geluid);
  rij.querySelector('[data-actie="deur"]').classList.toggle('brandt', mw.deurOpen);
  rij.querySelector('[data-actie="stand"]').classList.toggle('brandt', mw.loopt);
  if (mw.tijd || mw.loopt) mini.textContent = tekstTijd(mw.tijd);
  led(mw.tijd || mw.loopt ? tekstTijd(mw.tijd) : mw.deurOpen ? 'End' : '0:00');
});
toonStand();

// ---------- 3D: echte magnetron in geborsteld rvs ----------
let led = () => {};
(async () => {
  let THREE, RoundedBoxGeometry, RoomEnvironment;
  try {
    THREE = await import('three');
    ({ RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js'));
    ({ RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'));
  } catch { return; }
  const vak = document.getElementById('magnetron3d');
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { vak.remove(); return; }
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  vak.append(r.domElement);

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  cam.position.set(0.5, 1.9, 9); cam.lookAt(0, -0.15, 0);
  // weerspiegelingen van een neutrale kamer, zodat rvs en glas echt ogen
  // plus twee lichtbakken (rechts en boven), zodat ook de zijkant en de bovenkant licht spiegelen
  const kamer = new RoomEnvironment(), bak = (b, h, x, y, z, kracht) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setScalar(kracht); m.position.set(x, y, z); m.lookAt(0, 0, 0); kamer.add(m); };
  bak(6, 5, 9, 1.5, 3, 6); bak(8, 4, -1, 9, 1, 3);
  const pm = new THREE.PMREMGenerator(r); scene.environment = pm.fromScene(kamer, 0.04).texture;
  // licht als in een fotostudio: één hoofdlamp met een echte schaduw, zacht vullicht en een randlicht van achteren
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a1d3d, 0.22));
  const zon = new THREE.DirectionalLight(0xfff6ea, 2.4); zon.position.set(-4, 6, 5); zon.castShadow = true;
  zon.shadow.mapSize.set(2048, 2048); zon.shadow.radius = 6; zon.shadow.bias = -0.0004; zon.shadow.normalBias = 0.02;
  Object.assign(zon.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); scene.add(zon);
  const rand = new THREE.DirectionalLight(0xdfe8ff, 1.1); rand.position.set(5, 3, -5); scene.add(rand);

  const doekTex = (b, h, teken, kleur = true) => { const d = Object.assign(document.createElement('canvas'), { width: b, height: h }); teken(d.getContext('2d'), b, h); const t = new THREE.CanvasTexture(d); if (kleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  // geborsteld staal: fijne horizontale streepjes
  const streep = doekTex(512, 512, (c, b, h) => { c.fillStyle = '#d4d7dc'; c.fillRect(0, 0, b, h); for (let i = 0; i < 2600; i++) { const y = Math.random() * h, l = 40 + Math.random() * 220, v = 190 + Math.random() * 50; c.fillStyle = `rgba(${v},${v + 2},${v + 6},.35)`; c.fillRect(Math.random() * b - 40, y, l, 1); } });
  streep.wrapS = streep.wrapT = THREE.RepeatWrapping; streep.repeat.set(2, 2);
  const ruw = doekTex(512, 512, (c, b, h) => { c.fillStyle = '#6a6a6a'; c.fillRect(0, 0, b, h); for (let i = 0; i < 3200; i++) { const v = 70 + Math.random() * 90; c.fillStyle = `rgba(${v},${v},${v},.5)`; c.fillRect(Math.random() * b - 40, Math.random() * h, 40 + Math.random() * 260, 1); } }, false);
  ruw.wrapS = ruw.wrapT = THREE.RepeatWrapping; ruw.repeat.set(2, 2);
  const RVS = new THREE.MeshPhysicalMaterial({ color: 0xe6e8ec, map: streep, roughnessMap: ruw, metalness: 0.88, roughness: 0.5, anisotropy: 0.6, envMapIntensity: 2.6 });
  const RVS_DONKER = new THREE.MeshPhysicalMaterial({ color: 0xc2c6cc, map: streep, roughnessMap: ruw, metalness: 0.85, roughness: 0.6, anisotropy: 0.4, envMapIntensity: 2.2 });
  const ZWART_GLAS = new THREE.MeshPhysicalMaterial({ color: 0x060607, roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  const ZWART = new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.6 });
  const BINNEN = new THREE.MeshStandardMaterial({ color: 0xb9b7b2, roughness: 0.75, metalness: 0.1, side: THREE.DoubleSide });
  const rond = (b, h, d, radius, m) => new THREE.Mesh(new RoundedBoxGeometry(b, h, d, 4, radius), m);
  const zet = (m, x, y, z) => { m.position.set(x, y, z); return m; };

  // maten zoals een gewone 20-liter magnetron
  const W = 3.7, H = 2.15, D = 2.7, F = D / 2, PANEEL = 0.92, OVEN = W - PANEEL, ox = -W / 2 + OVEN / 2, px = W / 2 - PANEEL / 2;
  const magnetron = new THREE.Group(); scene.add(magnetron);
  // kast: boven, onder, links, achter en het paneelblok, zodat de oven echt hol is
  magnetron.add(zet(rond(W, 0.12, D, 0.05, RVS), 0, H / 2 - 0.06, 0), zet(rond(W, 0.12, D, 0.05, RVS), 0, -H / 2 + 0.06, 0));
  magnetron.add(zet(rond(0.12, H, D, 0.05, RVS), -W / 2 + 0.06, 0, 0), zet(rond(W, H, 0.12, 0.05, RVS), 0, 0, -F + 0.06));
  magnetron.add(zet(rond(PANEEL, H, D, 0.05, RVS), px, 0, 0));
  // binnenkant van de oven, licht grijs zoals emaille
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(OVEN - 0.3, H - 0.3, 0.02), BINNEN), ox + 0.03, 0, -F + 0.14));
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(OVEN - 0.3, 0.02, D - 0.3), BINNEN), ox + 0.03, -H / 2 + 0.14, 0));
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(OVEN - 0.3, 0.02, D - 0.3), BINNEN), ox + 0.03, H / 2 - 0.14, 0));
  magnetron.add(zet(new THREE.Mesh(new THREE.BoxGeometry(0.02, H - 0.3, D - 0.3), BINNEN), -W / 2 + 0.14, 0, 0));
  // voorlijst achter de deur: dicht rond de ovenopening, zodat je langs de deur niet naar binnen kijkt
  { const lijst = new THREE.Shape(), open = new THREE.Path(), b = OVEN + 0.04, h = H - 0.02, ob = OVEN - 0.62, oh = H - 0.5;
    lijst.moveTo(-b / 2, -h / 2); lijst.lineTo(b / 2, -h / 2); lijst.lineTo(b / 2, h / 2); lijst.lineTo(-b / 2, h / 2); lijst.lineTo(-b / 2, -h / 2);
    open.moveTo(-ob / 2 - 0.1, -oh / 2); open.lineTo(-ob / 2 - 0.1, oh / 2); open.lineTo(ob / 2 - 0.1, oh / 2); open.lineTo(ob / 2 - 0.1, -oh / 2); open.lineTo(-ob / 2 - 0.1, -oh / 2); lijst.holes.push(open);
    magnetron.add(zet(new THREE.Mesh(new THREE.ExtrudeGeometry(lijst, { depth: 0.03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x141416, roughness: 0.7 })), ox + 0.02, 0, F - 0.045)); }
  const binnenLicht = new THREE.PointLight(0xffb070, 0, 5, 1.3); binnenLicht.position.set(ox, 0.5, 0.3); magnetron.add(binnenLicht);

  // draaiplateau van glas met een plaat erop
  const plateau = zet(new THREE.Group(), ox + 0.03, -H / 2 + 0.2, 0.05); magnetron.add(plateau);
  plateau.add(new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.04, 48), new THREE.MeshStandardMaterial({ color: 0xdfe6e4, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.45 })));
  const plaat = zet(new THREE.Group(), 0, 0.05, 0); plateau.add(plaat);
  const groef = doekTex(512, 512, (c, b) => { c.fillStyle = '#121212'; c.fillRect(0, 0, b, b); for (let rr = 150; rr < 250; rr += 3) { c.strokeStyle = rr % 9 ? '#1d1d1d' : '#2a2a2a'; c.beginPath(); c.arc(b / 2, b / 2, rr, 0, Math.PI * 2); c.stroke(); } });
  plaat.add(new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.025, 64), [new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 }), new THREE.MeshStandardMaterial({ map: groef, roughness: 0.35 }), new THREE.MeshStandardMaterial({ color: 0x111111 })]));
  const logoBeeld = Object.assign(new Image(), { src: 'img/logo-teken.png' });
  await new Promise(ok => { logoBeeld.onload = logoBeeld.onerror = ok; });
  await document.fonts.load('900 60px "Big Shoulders Display"').catch(() => {});
  const labelTex = doekTex(256, 256, (c, b) => { c.fillStyle = '#ff4a1c'; c.beginPath(); c.arc(b / 2, b / 2, b / 2, 0, Math.PI * 2); c.fill(); if (logoBeeld.naturalWidth) { const h = 140, w = h * logoBeeld.naturalWidth / logoBeeld.naturalHeight; c.filter = 'brightness(0)'; c.drawImage(logoBeeld, b / 2 - w / 2, b / 2 - h / 2, w, h); } });
  const labelZij = new THREE.MeshStandardMaterial({ color: 0xff4a1c, roughness: 0.7 });
  plaat.add(zet(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.03, 40), [labelZij, new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.7 }), labelZij]), 0, 0.003, 0));

  // deur: zwart glas met gaatjesraster, rvs-greep op twee pootjes
  const scharnier = zet(new THREE.Group(), -W / 2 + 0.02, 0, F + 0.05); magnetron.add(scharnier);
  const deur = zet(new THREE.Group(), OVEN / 2, 0, 0); scharnier.add(deur);
  const DB = OVEN - 0.04, DH = H - 0.04, RB = OVEN - 0.95, RH = H - 0.62, rx = -0.12, rY = 0.04;
  const vorm = new THREE.Shape(), gat = new THREE.Path(), hoek = (p, x0, y0, b, h, rr) => { p.moveTo(x0 + rr, y0); p.lineTo(x0 + b - rr, y0); p.quadraticCurveTo(x0 + b, y0, x0 + b, y0 + rr); p.lineTo(x0 + b, y0 + h - rr); p.quadraticCurveTo(x0 + b, y0 + h, x0 + b - rr, y0 + h); p.lineTo(x0 + rr, y0 + h); p.quadraticCurveTo(x0, y0 + h, x0, y0 + h - rr); p.lineTo(x0, y0 + rr); p.quadraticCurveTo(x0, y0, x0 + rr, y0); };
  hoek(vorm, -DB / 2, -DH / 2, DB, DH, 0.05); hoek(gat, rx - RB / 2, rY - RH / 2, RB, RH, 0.04); vorm.holes.push(gat);
  const deurlijst = new THREE.Mesh(new THREE.ExtrudeGeometry(vorm, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 8 }), ZWART_GLAS);
  deurlijst.position.z = -0.045; deurlijst.castShadow = true; deur.add(deurlijst);
  // het raam: getint glas voor, het metalen gaatjesrooster erachter
  deur.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(RB + 0.02, RH + 0.02), new THREE.MeshPhysicalMaterial({ color: 0x050506, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false })), rx, rY, 0.03));
  const gaatjes = doekTex(512, 384, (c, b, h) => { c.fillStyle = '#000'; c.fillRect(0, 0, b, h); c.fillStyle = '#fff'; for (let y = 4; y < h; y += 7) for (let x = (y / 7) % 2 ? 7 : 3.5; x < b; x += 7) { c.beginPath(); c.arc(x, y, 1.8, 0, Math.PI * 2); c.fill(); } }, false);
  // gaatjes = wit in de textuur; omgedraaid zodat het rooster dicht is en de gaatjes doorzichtig
  gaatjes.image.getContext('2d').globalCompositeOperation = 'difference'; { const c = gaatjes.image.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 384); } gaatjes.needsUpdate = true;
  const raam = zet(new THREE.Mesh(new THREE.PlaneGeometry(RB + 0.02, RH + 0.02), new THREE.MeshStandardMaterial({ color: 0x1a1b1e, metalness: 0.6, roughness: 0.5, alphaMap: gaatjes, transparent: true, alphaTest: 0.4 })), rx, rY, -0.01); deur.add(raam);
  
  const merk = doekTex(512, 64, (c, b, h) => { c.fillStyle = '#e9e9ec'; c.font = '600 30px Barlow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.letterSpacing = '3px'; c.fillText('INVADERZ', b / 2, h / 2); });
  deur.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.11), new THREE.MeshBasicMaterial({ map: merk, transparent: true })), -0.12, -H / 2 + 0.19, 0.04));
  const greepX = OVEN / 2 - 0.36, staaf = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.45, 24), RVS);
  deur.add(zet(staaf, greepX, 0.02, 0.2));
  for (const y of [0.62, -0.58]) { const poot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.17, 16), RVS); poot.rotation.x = Math.PI / 2; deur.add(zet(poot, greepX, y, 0.12)); }

  // bedieningspaneel: rvs met opschrift, led in zwart glas, ovale knoppen en een geribbelde draaiknop
  const fz = F + 0.004;
  const opschrift = doekTex(360, 860, (c, b) => {
    c.fillStyle = '#2b2d32'; c.font = '600 22px Barlow, sans-serif'; c.textBaseline = 'alphabetic';
    const rij = (y, l, rr) => { c.textAlign = 'left'; c.fillText(l, 44, y); c.textAlign = 'right'; c.fillText(rr, b - 44, y); };
    rij(318, 'power', 'sound'); rij(420, '+10 s', 'stop'); c.textAlign = 'center'; c.fillText('start / +30 sec', b / 2, 522);
    c.font = '500 19px Barlow, sans-serif'; c.save(); c.translate(b / 2, 712); const woorden = ['time', 'power', 'menu']; woorden.forEach((w, i) => { c.save(); c.rotate(-0.62 + i * 0.62); c.fillText(w, 0, -98); c.restore(); }); c.restore();
    c.strokeStyle = '#3c3f45'; c.lineWidth = 2; c.beginPath(); c.arc(b / 2, 712, 108, Math.PI * 0.78, Math.PI * 0.95); c.stroke(); c.beginPath(); c.arc(b / 2, 712, 108, Math.PI * 0.05, Math.PI * 0.22); c.stroke();
  });
  magnetron.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(PANEEL - 0.12, (PANEEL - 0.12) * 860 / 360), new THREE.MeshBasicMaterial({ map: opschrift, transparent: true })), px, 0.0, fz));
  const ledDoek = Object.assign(document.createElement('canvas'), { width: 256, height: 112 }), ledTex = new THREE.CanvasTexture(ledDoek); ledTex.colorSpace = THREE.SRGBColorSpace;
  magnetron.add(zet(rond(0.5, 0.26, 0.03, 0.02, ZWART_GLAS), px, 0.74, F + 0.005));
  magnetron.add(zet(new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.19), new THREE.MeshBasicMaterial({ map: ledTex, transparent: true })), px, 0.74, F + 0.022));
  led = tekst => { const c = ledDoek.getContext('2d'); c.clearRect(0, 0, 256, 112); c.font = '64px DSEG7, monospace'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#ff2a1a'; c.fillText(tekst, 236, 58); ledTex.needsUpdate = true; };
  // vier led-puntjes voor de stand
  const puntjes = [0, 1, 2, 3].map(i => zet(new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), new THREE.MeshBasicMaterial({ color: 0x3a1010 })), px - 0.18 + i * 0.04, 0.6, F + 0.024));
  puntjes.forEach(p => magnetron.add(p));

  const klikbaar = [];
  // elke knop krijgt een onzichtbaar groter vlak eromheen, zodat hij ook op een telefoon goed te raken is
  const knop = (b, x, y, actie) => { const k = zet(rond(b, 0.12, 0.06, 0.055, RVS), x, y, F + 0.02); k.userData = { actie, z: k.position.z }; magnetron.add(k); klikbaar.push(k);
    const vang = new THREE.Mesh(new THREE.BoxGeometry(b + 0.06, 0.2, 0.08), new THREE.MeshBasicMaterial({ visible: false })); vang.userData = { actie, knop: k }; k.add(vang); klikbaar.push(vang); return k; };
  const kx = 0.18, schaal = (PANEEL - 0.12) / 360, ry = v => ((860 / 2) - v) * schaal;
  knop(0.3, px - kx, ry(345), 'stand'); knop(0.3, px + kx, ry(345), 'geluid');
  knop(0.3, px - kx, ry(447), 'plus10'); knop(0.3, px + kx, ry(447), 'stop');
  knop(0.66, px, ry(549), 'start');
  // draaiknop met ribbels
  const draaiknop = new THREE.Group(); draaiknop.position.set(px, ry(712), F + 0.06); magnetron.add(draaiknop);
  const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.175, 0.1, 48, 1), RVS_DONKER); rib.rotation.x = Math.PI / 2; draaiknop.add(rib);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.1), RVS); s.position.set(Math.cos(a) * 0.172, Math.sin(a) * 0.172, 0); draaiknop.add(s); }
  const kapje = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 48), RVS); kapje.rotation.x = Math.PI / 2; kapje.position.z = 0.055; draaiknop.add(kapje);
  draaiknop.add(zet(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 0.01), ZWART), 0, 0.09, 0.066));
  draaiknop.userData = { actie: 'plus10' }; draaiknop.traverse(m => { if (m.isMesh) { m.userData.actie = 'plus10'; klikbaar.push(m); } });
  deur.traverse(m => { if (m.isMesh) { m.userData.actie = 'deur'; klikbaar.push(m); } });

  // zijkant: ingeperst ventilatievak zoals op een echte magnetron, met een geperforeerde speaker die meepompt
  // ingeperste ventilatiesleuven achteraan, zoals bij een echte magnetron
  const SLEUF = new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.9 });
  for (let i = 0; i < 11; i++) magnetron.add(zet(rond(0.02, 0.045, 0.62, 0.02, SLEUF), W / 2 + 0.001, 0.72 - i * 0.13, -0.92));
  const perfo = doekTex(256, 256, (c, b) => { c.fillStyle = '#0b0b0c'; c.beginPath(); c.arc(b / 2, b / 2, b / 2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#5b5e64'; for (let y = 8; y < b; y += 10) for (let x = 8; x < b; x += 10) { if ((x - b / 2) ** 2 + (y - b / 2) ** 2 < (b / 2 - 10) ** 2) { c.beginPath(); c.arc(x, y, 2.6, 0, Math.PI * 2); c.fill(); } } });
  const speaker = zet(new THREE.Group(), W / 2 + 0.022, -0.08, 0.1); speaker.rotation.y = Math.PI / 2; magnetron.add(speaker);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.022, 12, 64), RVS_DONKER); speaker.add(ring);
  const grill = new THREE.Mesh(new THREE.CircleGeometry(0.46, 64), new THREE.MeshStandardMaterial({ map: perfo, metalness: 0.6, roughness: 0.5 })); speaker.add(grill);
  // pootjes en een zachte schaduw
  for (const x of [-1.5, 1.5]) for (const z of [-1, 1]) magnetron.add(zet(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 20), ZWART), x, -H / 2 - 0.035, z));
  const schaduw = zet(new THREE.Mesh(new THREE.PlaneGeometry(W * 1.6, D * 1.6), new THREE.MeshBasicMaterial({ map: doekTex(256, 256, (c, b) => { const g = c.createRadialGradient(b / 2, b / 2, 10, b / 2, b / 2, b / 2); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, b, b); }), transparent: true, depthWrite: false })), 0, -H / 2 - 0.07, 0);
  schaduw.rotation.x = -Math.PI / 2; magnetron.add(schaduw);
  const vloer = zet(new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.32 })), 0, -H / 2 - 0.071, 0); vloer.rotation.x = -Math.PI / 2; vloer.receiveShadow = true; magnetron.add(vloer);
  magnetron.traverse(m => { if (m.isMesh && m !== vloer && m !== schaduw && !m.material.transparent) { m.castShadow = true; m.receiveShadow = true; } });
  magnetron.rotation.set(0.04, -0.55, 0);

  // klikken op de 3D-knoppen
  const ray = new THREE.Raycaster(), wijs = new THREE.Vector2();
  const raak = e => { const b = r.domElement.getBoundingClientRect(); wijs.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(wijs, cam); return ray.intersectObjects(klikbaar, false)[0]?.object; };
  // bediening op de magnetron zelf. Op een smal scherm zoomt de eerste tik in op het paneel, daarna zijn de knoppen groot genoeg
  const NAMEN = { stand: 'Power', geluid: 'Sound on or off', plus10: '+10 seconds', stop: 'Stop', start: 'Start, or +30 s while running', deur: 'Open or close the door' };
  const tip = Object.assign(document.createElement('span'), { className: 'mw-tip', hidden: true }); vak.append(tip);
  const heel = Object.assign(document.createElement('button'), { type: 'button', className: 'mw-heel', hidden: true, textContent: 'Show the whole microwave' }); vak.append(heel);
  const smal = () => vak.clientWidth < 480 || matchMedia('(pointer: coarse)').matches;
  let zoomAan = false, gewezen = null;
  const zoom = aan => { zoomAan = aan; heel.hidden = !aan; vak.classList.toggle('ingezoomd', aan); };
  heel.addEventListener('click', () => zoom(false));
  op(() => { if (!mw.loopt && mw.klapOp && performance.now() - mw.klapOp < 200) zoom(false); });   // bij de drop weer de hele magnetron
  const druk = m => { const k = m.userData.knop || m; if (k.userData.z !== undefined) { k.position.z = k.userData.z - 0.025; setTimeout(() => { k.position.z = k.userData.z; }, 120); } if (m.userData.actie === 'plus10' && (m.parent === draaiknop || m.parent?.parent === draaiknop)) draaiknop.rotation.z -= 0.5; };
  r.domElement.addEventListener('pointermove', e => {
    const m = raak(e); r.domElement.style.cursor = m ? 'pointer' : 'default';
    if (e.pointerType === 'mouse' && m) { const b = vak.getBoundingClientRect(); tip.hidden = false; tip.textContent = NAMEN[m.userData.actie]; tip.style.left = (e.clientX - b.left) + 'px'; tip.style.top = (e.clientY - b.top) + 'px'; } else tip.hidden = true;
    gewezen = m ? (m.userData.knop || m) : null;
  });
  r.domElement.addEventListener('pointerleave', () => { tip.hidden = true; gewezen = null; });
  r.domElement.addEventListener('click', e => {
    const m = raak(e);
    if (smal() && !zoomAan) { if (m && m.userData.actie !== 'deur') { zoom(true); return; } }
    else if (smal() && zoomAan && (!m || m.userData.actie === 'deur')) { zoom(false); if (!m) return; }
    if (!m) return;
    doe(m.userData.actie); druk(m);
  });
  const panPunt = new THREE.Vector3(), voor = new THREE.Vector3(), camBasis = new THREE.Vector3(), camZoom = new THREE.Vector3(), kijk = new THREE.Vector3(), kijkBasis = new THREE.Vector3(0, -0.15, 0);
  let zoomNu = 0;

  let mx = 0, my = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  const maat = () => { const b = vak.clientWidth, h = vak.clientHeight; if (!b || !h) return; r.setSize(b, h, false); cam.aspect = b / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(maat).observe(vak); maat();
  rij.classList.add('achter-3d'); document.getElementById('mw-hint').hidden = false;
  await document.fonts.load('64px DSEG7').catch(() => {}); meld();

  let zichtbaar = false, draai = 0, licht = 0, deurV = 0, opzij = 0;
  new IntersectionObserver(x => { zichtbaar = x[0].isIntersecting; }).observe(vak);
  const klokje = new THREE.Clock();
  r.setAnimationLoop(() => {
    if (!zichtbaar) return;
    const dt = Math.min(klokje.getDelta(), 0.05), [, snel, kleur] = STANDEN[mw.stand];
    draai += ((mw.loopt ? snel : 0) - draai) * Math.min(1, dt * 3);
    plaat.rotation.y += draai * dt;
    licht += (((mw.loopt || mw.deurOpen) ? 1 : 0) - licht) * Math.min(1, dt * 6);
    binnenLicht.color.setHex(mw.loopt ? kleur : 0xfff0dc); binnenLicht.intensity = licht * 7;
    // deur open: magnetron schuift opzij en de camera gaat wat terug, zodat de deur niet uit beeld valt
    const deurUit = Math.min(1, Math.max(0, -scharnier.rotation.y / 1.2)); opzij += (deurUit * 0.85 - opzij) * Math.min(1, dt * 6);
    camBasis.set(0.5, 1.9, 9 + deurUit * 1.1);
    zoomNu += ((zoomAan ? 1 : 0) - zoomNu) * Math.min(1, dt * (rustig ? 60 : 5));
    magnetron.updateMatrixWorld(); panPunt.set(px, 0.02, F).applyMatrix4(magnetron.matrixWorld); voor.set(0, 0, 1).applyQuaternion(magnetron.quaternion);
    camZoom.copy(panPunt).addScaledVector(voor, 4.6); camZoom.y += 0.25;
    cam.position.lerpVectors(camBasis, camZoom, zoomNu); kijk.lerpVectors(kijkBasis, panPunt, zoomNu); cam.lookAt(kijk);
    klikbaar.forEach(k => { if (k.userData.z !== undefined && k !== gewezen && k.position.z < k.userData.z - 0.001 && k.position.z > k.userData.z - 0.02) k.position.z = k.userData.z; });
    if (gewezen && gewezen.userData.z !== undefined && gewezen.position.z === gewezen.userData.z) gewezen.position.z = gewezen.userData.z - 0.012;
    const sindsKlap = mw.klapOp ? (performance.now() - mw.klapOp) / 1000 : 9, klapt = sindsKlap < 1.2 && !rustig;
    if (klapt) {
      // deur knalt open: harde veer met een beetje terugslag
      deurV = (deurV ?? 0) + ((-1.35 - scharnier.rotation.y) * 260 - deurV * 9) * dt; scharnier.rotation.y = Math.max(-1.55, scharnier.rotation.y + deurV * dt);
      const schok = Math.exp(-sindsKlap * 5); magnetron.position.set(opzij + (Math.random() - 0.5) * 0.12 * schok, (Math.random() - 0.5) * 0.08 * schok, 0);
      plaat.position.y = 0.05 + Math.max(0, Math.sin(Math.min(1, sindsKlap / 0.45) * Math.PI)) * 0.35;
    } else {
      deurV = 0; magnetron.position.set(opzij, 0, 0); plaat.position.y = 0.05;
      scharnier.rotation.y += ((mw.deurOpen ? -1.2 : 0) - scharnier.rotation.y) * Math.min(1, dt * 8);
    }
    const pomp = rustig ? 0 : geluid.niveau();
    grill.scale.setScalar(1 + pomp * 0.05); grill.position.z = pomp * 0.03;
    puntjes.forEach((p, i) => p.material.color.setHex(i <= mw.stand ? 0xff2a1a : 0x3a1010));
    const kantel = rustig || zoomAan ? 0 : 1; { magnetron.rotation.y += ((-0.55 + mx * 0.4 * kantel) - magnetron.rotation.y) * 0.06; magnetron.rotation.x += ((0.04 + my * 0.12 * kantel) - magnetron.rotation.x) * 0.06; }
    r.render(scene, cam);
  });
})();

// ---------- intro: snel aftellen van 0:10 zodra je het blok ziet ----------
if (rustig) { mini.textContent = 'End'; meld(); }
else new IntersectionObserver((x, o) => {
  if (!x[0].isIntersecting) return; o.disconnect();
  setTimeout(() => { if (mw.loopt || mw.tijd) return; mw.tijd = 10; mw.intro = true; start(); }, 400);
}, { threshold: .6 }).observe(plaatje);
